from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class ProductBase(BaseModel):
    url: str
    title: Optional[str] = None
    target_price: Optional[float] = None

class ProductCreate(ProductBase):
    pass

class Product(ProductBase):
    id: int
    image_url: Optional[str] = None
    currency_symbol: Optional[str] = "Rs"
    initial_price: Optional[float] = None
    current_price: Optional[float] = None
    is_active: bool
    user_id: int

    class Config:
        from_attributes = True

class UserBase(BaseModel):
    username: str
    email: str

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class DiscountCodeBase(BaseModel):
    brand: str
    code: str
    description: Optional[str] = None

class DiscountCodeCreate(DiscountCodeBase):
    pass

class DiscountCode(DiscountCodeBase):
    id: int

    class Config:
        from_attributes = True

class PasswordResetRequest(BaseModel):
    email: str

class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str


class PushTokenCreate(BaseModel):
    token: str
    platform: Optional[str] = None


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
