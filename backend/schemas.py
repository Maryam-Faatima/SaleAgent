from pydantic import BaseModel
from typing import List, Optional

class ProductBase(BaseModel):
    url: str
    title: str
    target_price: Optional[float] = None

class ProductCreate(ProductBase):
    pass

class Product(ProductBase):
    id: int
    initial_price: Optional[float] = None
    current_price: Optional[float] = None
    is_active: bool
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
