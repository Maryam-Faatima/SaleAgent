import math
import re
from pydantic import BaseModel, Field, field_validator
from typing import List, Optional
from datetime import datetime
from security import is_valid_email, is_safe_http_url, MAX_URL_LENGTH

USERNAME_RE = re.compile(r"^[A-Za-z0-9._-]{3,50}$")


class ProductGroupBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)


class ProductGroupCreate(ProductGroupBase):
    @field_validator("name")
    @classmethod
    def clean_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Group name cannot be blank.")
        return cleaned


class ProductGroup(ProductGroupBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class ProductGroupAssign(BaseModel):
    group_id: Optional[int] = None
    action: str = Field(default="add", pattern="^(add|remove|set)$")


class ProductBase(BaseModel):
    url: str = Field(..., min_length=1, max_length=MAX_URL_LENGTH)
    title: Optional[str] = Field(default=None, max_length=300)
    target_price: Optional[float] = None


class ProductCreate(ProductBase):
    group_id: Optional[int] = None

    @field_validator("url")
    @classmethod
    def check_url(cls, v: str) -> str:
        cleaned = v.strip()
        if not is_safe_http_url(cleaned):
            raise ValueError("URL must be a valid http:// or https:// address.")
        return cleaned

    @field_validator("title")
    @classmethod
    def clean_title(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        return cleaned or None

    @field_validator("target_price")
    @classmethod
    def check_target_price(cls, v: Optional[float]) -> Optional[float]:
        if v is None:
            return None
        if not math.isfinite(v) or v <= 0 or v > 100_000_000:
            raise ValueError("Target price must be a positive finite number.")
        return v


class Product(ProductBase):
    id: int
    image_url: Optional[str] = None
    currency_symbol: Optional[str] = "Rs"
    initial_price: Optional[float] = None
    current_price: Optional[float] = None
    is_active: bool
    user_id: int
    group_id: Optional[int] = None
    group_name: Optional[str] = None
    group_ids: List[int] = []
    group_names: List[str] = []

    class Config:
        from_attributes = True


class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: str = Field(..., min_length=3, max_length=254)


class UserCreate(UserBase):
    password: str = Field(..., min_length=8, max_length=128)

    @field_validator("username")
    @classmethod
    def check_username(cls, v: str) -> str:
        cleaned = v.strip()
        if not USERNAME_RE.match(cleaned):
            raise ValueError("Username must be 3-50 characters using letters, numbers, '.', '_', or '-'.")
        return cleaned

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if not is_valid_email(cleaned):
            raise ValueError("Please provide a valid email address.")
        return cleaned


class UserResponse(UserBase):
    id: int

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str


class DiscountCodeBase(BaseModel):
    brand: str = Field(..., min_length=1, max_length=100)
    code: str = Field(..., min_length=1, max_length=64)
    description: Optional[str] = Field(default=None, max_length=300)


class DiscountCodeCreate(DiscountCodeBase):
    @field_validator("brand", "code")
    @classmethod
    def strip_required(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned

    @field_validator("description")
    @classmethod
    def strip_optional(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        return v.strip() or None


class DiscountCode(DiscountCodeBase):
    id: int

    class Config:
        from_attributes = True


class PasswordResetRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=254)

    @field_validator("email")
    @classmethod
    def check_email(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if not is_valid_email(cleaned):
            raise ValueError("Please provide a valid email address.")
        return cleaned


class PasswordResetConfirm(BaseModel):
    token: str = Field(..., min_length=1, max_length=2048)
    new_password: str = Field(..., min_length=8, max_length=128)


class PushTokenCreate(BaseModel):
    token: str = Field(..., min_length=1, max_length=512)
    platform: Optional[str] = Field(default=None, max_length=32)


class PushTokenResponse(PushTokenCreate):
    id: int

    class Config:
        from_attributes = True


class Notification(BaseModel):
    id: int
    title: str
    body: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True


class FeedbackCreate(BaseModel):
    category: str = Field(default="general", min_length=1, max_length=40)
    rating: Optional[int] = Field(default=5, ge=1, le=5)
    message: str = Field(..., min_length=3, max_length=2000)

    @field_validator("category", "message")
    @classmethod
    def clean_text(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned


class Feedback(BaseModel):
    id: int
    username: str
    email: str
    category: str
    rating: Optional[int] = None
    message: str
    is_resolved: bool
    created_at: datetime

    class Config:
        from_attributes = True
