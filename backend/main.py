import hmac
import os
from fastapi import FastAPI, Depends, HTTPException, BackgroundTasks, Request, Header
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from typing import List

import models, schemas, database
from database import engine, get_db
from repositories import (
    UserRepository,
    ProductRepository,
    ProductGroupRepository,
    DiscountCodeRepository,
    DeviceTokenRepository,
    NotificationRepository,
    FeedbackRepository,
)
from scheduler import start_scheduler
from contextlib import asynccontextmanager
from auth import verify_password, create_access_token, get_current_user
from security import SimpleRateLimiter

models.Base.metadata.create_all(bind=engine)

_auth_limiter = SimpleRateLimiter(max_requests=15, window_seconds=60)
_reset_limiter = SimpleRateLimiter(max_requests=5, window_seconds=300)
_refresh_limiter = SimpleRateLimiter(max_requests=2, window_seconds=60)


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _enforce_rate_limit(limiter: SimpleRateLimiter, key: str):
    if not limiter.allow(key):
        raise HTTPException(
            status_code=429,
            detail="Too many requests. Please wait a moment and try again.",
        )

def _run_migrations():
    """Add new columns to existing tables without Alembic."""
    from sqlalchemy import text, inspect
    try:
        with engine.connect() as conn:
            inspector = inspect(conn)
            existing_columns = [col["name"] for col in inspector.get_columns("products")]
            
            if "image_url" not in existing_columns:
                conn.execute(text("ALTER TABLE products ADD COLUMN image_url VARCHAR"))
            if "currency_symbol" not in existing_columns:
                conn.execute(text("ALTER TABLE products ADD COLUMN currency_symbol VARCHAR DEFAULT 'Rs'"))
            if "group_id" not in existing_columns:
                conn.execute(text("ALTER TABLE products ADD COLUMN group_id INTEGER"))
            conn.commit()
            # Backfill legacy single group_id into many-to-many product_group_items table
            rows = conn.execute(
                text("SELECT id, group_id FROM products WHERE group_id IS NOT NULL")
            ).fetchall()
            for pid, gid in rows:
                exists = conn.execute(
                    text("SELECT 1 FROM product_group_items WHERE product_id = :pid AND group_id = :gid"),
                    {"pid": pid, "gid": gid},
                ).first()
                if not exists:
                    conn.execute(
                        text("INSERT INTO product_group_items (product_id, group_id) VALUES (:pid, :gid)"),
                        {"pid": pid, "gid": gid},
                    )
            conn.commit()
    except Exception as e:
        print(f"[Migration] Note during table migration: {e}")

@asynccontextmanager
async def lifespan(app: FastAPI):
    _run_migrations()
    start_scheduler()
    yield

app = FastAPI(title="SaleAgent API", lifespan=lifespan)

_default_origins = [
    "https://sale-agent-chi.vercel.app",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]
_frontend_url = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
if _frontend_url and _frontend_url not in _default_origins:
    _default_origins.append(_frontend_url)

_env_origins = os.getenv("CORS_ORIGINS", "").strip()
_allowed_origins = (
    [o.strip().rstrip("/") for o in _env_origins.split(",") if o.strip()]
    if _env_origins
    else _default_origins
)
print(f"[CORS] Allowed origins: {_allowed_origins}")

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Permissions-Policy", "geolocation=(), microphone=(), camera=()")
    return response


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/signup", response_model=schemas.UserResponse)
def signup(request: Request, user: schemas.UserCreate, db: Session = Depends(get_db)):
    _enforce_rate_limit(_auth_limiter, f"signup:{_client_ip(request)}")
    repo = UserRepository(db)
    if repo.get_user_by_username(user.username) or repo.get_user_by_email(user.email):
        raise HTTPException(status_code=400, detail="Username or email already registered")
    try:
        return repo.create_user(user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="Username or email already registered")


@app.post("/login", response_model=schemas.Token)
def login(request: Request, form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    _enforce_rate_limit(_auth_limiter, f"login:{_client_ip(request)}")
    repo = UserRepository(db)
    user = repo.get_user_by_username(form_data.username)
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect username or password")

    access_token = create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}


@app.post("/forgot-password")
def forgot_password(
    request: Request,
    request_data: schemas.PasswordResetRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    _enforce_rate_limit(_reset_limiter, f"forgot:{_client_ip(request)}")
    repo = UserRepository(db)
    user = repo.get_user_by_email(request_data.email)
    if user:
        from auth import create_password_reset_token
        from email_service import email_service
        token = create_password_reset_token(user.email, user.hashed_password)
        background_tasks.add_task(email_service.send_password_reset_email, user.email, token)
    # Always return a generic success message to prevent user enumeration
    return {"message": "If this email is registered, a password reset link has been sent."}


@app.post("/reset-password")
def reset_password(request: Request, request_data: schemas.PasswordResetConfirm, db: Session = Depends(get_db)):
    _enforce_rate_limit(_reset_limiter, f"reset:{_client_ip(request)}")
    from auth import verify_password_reset_token, verify_reset_token_for_user
    email = verify_password_reset_token(request_data.token)
    if not email:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")

    repo = UserRepository(db)
    user = repo.get_user_by_email(email)
    if not user or not verify_reset_token_for_user(request_data.token, user.hashed_password):
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")

    repo.update_password(user.id, request_data.new_password)
    return {"message": "Password successfully updated"}


@app.post("/products/", response_model=schemas.Product)
async def track_product(
    product: schemas.ProductCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    product_repo = ProductRepository(db)
    try:
        return await product_repo.create_product(product, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/products/", response_model=List[schemas.Product])
def get_products(
    group_id: int | None = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    product_repo = ProductRepository(db)
    return product_repo.get_by_user(current_user.id, group_id=group_id)


@app.post("/products/refresh")
async def refresh_user_prices(
    request: Request,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    _enforce_rate_limit(_refresh_limiter, f"refresh:{current_user.id}:{_client_ip(request)}")
    from scraper import check_prices
    summary = await check_prices(db, user_id=current_user.id)
    products = ProductRepository(db).get_by_user(current_user.id)
    return {"summary": summary, "products": [schemas.Product.model_validate(p) for p in products]}


@app.patch("/products/{product_id}/group", response_model=schemas.Product)
def assign_product_group(
    product_id: int,
    payload: schemas.ProductGroupAssign,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    product_repo = ProductRepository(db)
    try:
        updated = product_repo.set_group(product_id, current_user.id, payload.group_id, action=payload.action)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    if not updated:
        raise HTTPException(status_code=404, detail="Product not found")
    return updated


@app.get("/groups/", response_model=List[schemas.ProductGroup])
def get_groups(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    repo = ProductGroupRepository(db)
    return repo.get_by_user(current_user.id)


@app.post("/groups/", response_model=schemas.ProductGroup)
def create_group(
    group: schemas.ProductGroupCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    repo = ProductGroupRepository(db)
    return repo.create(group, current_user.id)


@app.delete("/groups/{group_id}")
def delete_group(
    group_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    repo = ProductGroupRepository(db)
    if not repo.delete(group_id, current_user.id):
        raise HTTPException(status_code=404, detail="Group not found")
    return {"ok": True}
@app.delete("/products/{product_id}")

def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    product_repo = ProductRepository(db)
    if not product_repo.delete(product_id, current_user.id):
        raise HTTPException(status_code=404, detail="Product not found")
    return {"ok": True}

@app.post("/discount_codes/", response_model=schemas.DiscountCode)
def create_discount_code(
    code: schemas.DiscountCodeCreate, 
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    repo = DiscountCodeRepository(db)
    return repo.create(code, current_user.id)

@app.get("/discount_codes/", response_model=List[schemas.DiscountCode])
def get_discount_codes(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    repo = DiscountCodeRepository(db)
    return repo.get_all_for_user(current_user.id)

@app.delete("/discount_codes/{code_id}")
def delete_discount_code(
    code_id: int, 
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    repo = DiscountCodeRepository(db)
    if not repo.delete(code_id, current_user.id):
        raise HTTPException(status_code=404, detail="Code not found")
    return {"ok": True}


@app.post("/push-tokens/", response_model=schemas.PushTokenResponse)
def register_push_token(
    payload: schemas.PushTokenCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    repo = DeviceTokenRepository(db)
    return repo.register(current_user.id, payload.token, payload.platform)


@app.get("/notifications/", response_model=List[schemas.Notification])
def get_notifications(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    repo = NotificationRepository(db)
    return repo.get_for_user(current_user.id)


@app.post("/notifications/mark-read")
def mark_all_notifications_read(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    repo = NotificationRepository(db)
    updated = repo.mark_all_read(current_user.id)
    return {"ok": True, "updated": updated}


@app.delete("/notifications/read")
def delete_read_notifications(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    repo = NotificationRepository(db)
    deleted = repo.delete_read(current_user.id)
    return {"ok": True, "deleted": deleted}


@app.patch("/notifications/{notification_id}/read", response_model=schemas.Notification)
def mark_notification_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    repo = NotificationRepository(db)
    notification = repo.mark_read(notification_id, current_user.id)
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    return notification


@app.delete("/notifications/{notification_id}")
def delete_notification(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    repo = NotificationRepository(db)
    if not repo.delete(notification_id, current_user.id):
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"ok": True}


# ─── Feedback & Admin Portal ──────────────────────────────────────────────────

_ADMIN_EMAILS = {
    e.strip().lower()
    for e in os.getenv("ADMIN_EMAIL", "maryam.faatim4@gmail.com,maryamfaatim4@gmail.com").split(",")
    if e.strip()
}
_FEEDBACK_NOTIFY_EMAIL = next(iter(_ADMIN_EMAILS), "maryam.faatim4@gmail.com")
_feedback_limiter = SimpleRateLimiter(max_requests=10, window_seconds=300)


def _is_admin_user(current_user: models.User, x_admin_key: str | None) -> bool:
    env_admin_key = os.getenv("ADMIN_KEY", "").strip()
    if env_admin_key and x_admin_key and hmac.compare_digest(x_admin_key.strip(), env_admin_key):
        return True
    return (current_user.email or "").strip().lower() in _ADMIN_EMAILS


@app.post("/feedback/", response_model=schemas.Feedback)
def submit_feedback(
    request: Request,
    payload: schemas.FeedbackCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    _enforce_rate_limit(_feedback_limiter, f"feedback:{current_user.id}:{_client_ip(request)}")
    repo = FeedbackRepository(db)
    fb = repo.create(current_user, payload)
    from email_service import email_service
    background_tasks.add_task(
        email_service.send_feedback_notification,
        _FEEDBACK_NOTIFY_EMAIL,
        current_user.username,
        current_user.email,
        payload.category,
        payload.rating,
        payload.message,
    )
    return fb


@app.get("/admin/me")
def check_admin(
    current_user: models.User = Depends(get_current_user),
    x_admin_key: str | None = Header(default=None),
):
    return {"is_admin": _is_admin_user(current_user, x_admin_key)}


@app.get("/admin/feedback", response_model=List[schemas.Feedback])
def list_all_feedback(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
    x_admin_key: str | None = Header(default=None),
):
    if not _is_admin_user(current_user, x_admin_key):
        raise HTTPException(status_code=403, detail="Admin access required")
    return FeedbackRepository(db).get_all()


@app.patch("/admin/feedback/{feedback_id}/resolve", response_model=schemas.Feedback)
def resolve_feedback(
    feedback_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
    x_admin_key: str | None = Header(default=None),
):
    if not _is_admin_user(current_user, x_admin_key):
        raise HTTPException(status_code=403, detail="Admin access required")
    fb = FeedbackRepository(db).resolve(feedback_id)
    if not fb:
        raise HTTPException(status_code=404, detail="Feedback not found")
    return fb


@app.delete("/admin/feedback/{feedback_id}")
def delete_feedback(
    feedback_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
    x_admin_key: str | None = Header(default=None),
):
    if not _is_admin_user(current_user, x_admin_key):
        raise HTTPException(status_code=403, detail="Admin access required")
    if not FeedbackRepository(db).delete(feedback_id):
        raise HTTPException(status_code=404, detail="Feedback not found")
    return {"ok": True}
