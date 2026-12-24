import hashlib
import os
import hmac
import secrets
from datetime import datetime, timedelta, timezone
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from database import get_db
import models

_INSECURE_DEFAULTS = {"", "my_super_secret_key_change_in_production", "change-me", "secret"}
_env_secret = os.getenv("SECRET_KEY", "").strip()
if _env_secret in _INSECURE_DEFAULTS:
    print(
        "[Security] WARNING: SECRET_KEY env var is missing or insecure. "
        "Using an ephemeral cryptographically random key for this process. "
        "Set SECRET_KEY in your environment variables for persistent sessions."
    )
    SECRET_KEY = secrets.token_urlsafe(48)
else:
    SECRET_KEY = _env_secret

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 1 week
MAX_PASSWORD_LENGTH = 128

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")


def get_password_hash(password: str) -> str:
    """Hash a password using PBKDF2-HMAC-SHA256 with a random salt."""
    if not isinstance(password, str) or len(password) > MAX_PASSWORD_LENGTH:
        raise ValueError("Password exceeds maximum allowed length.")
    salt = os.urandom(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 260000)
    # Store as hex: <salt_hex>:<hash_hex>
    return salt.hex() + ":" + dk.hex()


def verify_password(plain_password: str, stored_hash: str) -> bool:
    """Verify a password against a stored PBKDF2 hash."""
    if not isinstance(plain_password, str) or len(plain_password) > MAX_PASSWORD_LENGTH:
        return False
    try:
        salt_hex, hash_hex = stored_hash.split(":")
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(hash_hex)
        actual = hashlib.pbkdf2_hmac("sha256", plain_password.encode("utf-8"), salt, 260000)
        return hmac.compare_digest(actual, expected)
    except Exception:
        return False


def _password_fingerprint(hashed_password: str) -> str:
    """Short HMAC fingerprint of current password hash so reset tokens are single-use."""
    return hmac.new(
        SECRET_KEY.encode("utf-8"),
        (hashed_password or "").encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()[:16]


def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire, "type": "access"})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        # Never accept password-reset tokens as session tokens
        if payload.get("action") == "password_reset" or payload.get("type") == "password_reset":
            raise credentials_exception
        username: str = payload.get("sub")
        if not username:
            raise credentials_exception
    except jwt.PyJWTError:
        raise credentials_exception

    user = db.query(models.User).filter(models.User.username == username).first()
    if user is None:
        raise credentials_exception
    return user


def create_password_reset_token(email: str, hashed_password: str = "") -> str:
    """Generate a temporary 1-hour single-use JWT token for password reset."""
    expire = datetime.now(timezone.utc) + timedelta(hours=1)
    to_encode = {
        "sub": email,
        "exp": expire,
        "action": "password_reset",
        "type": "password_reset",
        "pwd_fp": _password_fingerprint(hashed_password),
    }
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def verify_password_reset_token(token: str, return_payload: bool = False):
    """Verify reset token and extract user email (or full payload). Returns None if invalid."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        if payload.get("action") != "password_reset":
            return None
        email: str = payload.get("sub")
        if not email:
            return None
        return payload if return_payload else email
    except jwt.PyJWTError:
        return None


def verify_reset_token_for_user(token: str, user_hashed_password: str) -> bool:
    """Ensure a password reset token matches the user's current password fingerprint."""
    payload = verify_password_reset_token(token, return_payload=True)
    if not payload:
        return False
    expected_fp = _password_fingerprint(user_hashed_password)
    actual_fp = payload.get("pwd_fp")
    if not actual_fp or not isinstance(actual_fp, str):
        return False
    return hmac.compare_digest(actual_fp, expected_fp)
