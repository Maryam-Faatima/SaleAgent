from sqlalchemy.orm import Session
import models
import schemas
from typing import List, Optional
from scraper import scrape_price
from auth import get_password_hash

class UserRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_user_by_username(self, username: str) -> Optional[models.User]:
        return self.db.query(models.User).filter(models.User.username == username).first()

    def get_user_by_email(self, email: str) -> Optional[models.User]:
        return self.db.query(models.User).filter(models.User.email == email).first()

    def update_password(self, user_id: int, new_password: str) -> bool:
        user = self.db.query(models.User).filter(models.User.id == user_id).first()
        if not user:
            return False
        user.hashed_password = get_password_hash(new_password)
        self.db.commit()
        return True

    def create_user(self, user: schemas.UserCreate) -> models.User:
        hashed_password = get_password_hash(user.password)
        db_user = models.User(
            username=user.username,
            email=user.email,
            hashed_password=hashed_password
        )
        self.db.add(db_user)
        self.db.commit()
        self.db.refresh(db_user)
        return db_user

class ProductRepository:
    def __init__(self, db: Session):
        self.db = db

    async def create_product(self, product_data: schemas.ProductCreate, user_id: int) -> models.Product:
        initial_price = await scrape_price(product_data.url)
        
        db_product = models.Product(
            url=product_data.url,
            title=product_data.title,
            target_price=product_data.target_price,
            initial_price=initial_price,
            current_price=initial_price,
            user_id=user_id
        )
        self.db.add(db_product)
        self.db.commit()
        self.db.refresh(db_product)
        return db_product

    def get_by_user(self, user_id: int) -> List[models.Product]:
        return self.db.query(models.Product).filter(models.Product.user_id == user_id).all()

class DiscountCodeRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, code_data: schemas.DiscountCodeCreate, user_id: int) -> models.DiscountCode:
        db_code = models.DiscountCode(**code_data.dict(), user_id=user_id)
        self.db.add(db_code)
        self.db.commit()
        self.db.refresh(db_code)
        return db_code

    def get_all_for_user(self, user_id: int) -> List[models.DiscountCode]:
        return self.db.query(models.DiscountCode).filter(models.DiscountCode.user_id == user_id).all()

    def delete(self, code_id: int, user_id: int) -> bool:
        db_code = self.db.query(models.DiscountCode).filter(
            models.DiscountCode.id == code_id,
            models.DiscountCode.user_id == user_id
        ).first()
        if not db_code:
            return False
        self.db.delete(db_code)
        self.db.commit()
        return True
