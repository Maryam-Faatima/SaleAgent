from sqlalchemy.orm import Session
import models
import schemas
from typing import List, Optional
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
        from scraper import scrape_product_data
        from urllib.parse import urlparse

        # Scrape title, image, and price in one HTTP request
        scraped = await scrape_product_data(product_data.url)

        # User-supplied title takes priority; fall back to scraped title then domain
        resolved_title = (
            product_data.title
            or scraped.get("title")
            or urlparse(product_data.url).hostname
            or "Untitled Product"
        )

        initial_price = scraped.get("price")

        db_product = models.Product(
            url=product_data.url,
            title=resolved_title,
            image_url=scraped.get("image_url"),
            currency_symbol=scraped.get("currency_symbol", "Rs"),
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

    def delete(self, product_id: int, user_id: int) -> bool:
        product = self.db.query(models.Product).filter(
            models.Product.id == product_id,
            models.Product.user_id == user_id
        ).first()
        if not product:
            return False
        self.db.delete(product)
        self.db.commit()
        return True

class DiscountCodeRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, code_data: schemas.DiscountCodeCreate, user_id: int) -> models.DiscountCode:
        db_code = models.DiscountCode(**code_data.model_dump(), user_id=user_id)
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


class DeviceTokenRepository:
    def __init__(self, db: Session):
        self.db = db

    def register(self, user_id: int, token: str, platform: Optional[str] = None) -> models.DeviceToken:
        existing = self.db.query(models.DeviceToken).filter(models.DeviceToken.token == token).first()
        if existing:
            existing.user_id = user_id
            existing.platform = platform
            device_token = existing
        else:
            device_token = models.DeviceToken(token=token, platform=platform, user_id=user_id)
            self.db.add(device_token)

        self.db.commit()
        self.db.refresh(device_token)
        return device_token

    def get_tokens_for_user(self, user_id: int) -> List[str]:
        tokens = self.db.query(models.DeviceToken.token).filter(models.DeviceToken.user_id == user_id).all()
        return [token for (token,) in tokens]


class NotificationRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, user_id: int, title: str, body: str) -> models.Notification:
        notification = models.Notification(user_id=user_id, title=title, body=body)
        self.db.add(notification)
        self.db.commit()
        self.db.refresh(notification)
        return notification

    def get_for_user(self, user_id: int, limit: int = 50) -> List[models.Notification]:
        return (
            self.db.query(models.Notification)
            .filter(models.Notification.user_id == user_id)
            .order_by(models.Notification.created_at.desc())
            .limit(limit)
            .all()
        )

    def mark_read(self, notification_id: int, user_id: int) -> Optional[models.Notification]:
        notification = (
            self.db.query(models.Notification)
            .filter(
                models.Notification.id == notification_id,
                models.Notification.user_id == user_id,
            )
            .first()
        )
        if not notification:
            return None
        notification.is_read = True
        self.db.commit()
        self.db.refresh(notification)
        return notification

    def mark_all_read(self, user_id: int) -> int:
        updated = (
            self.db.query(models.Notification)
            .filter(
                models.Notification.user_id == user_id,
                models.Notification.is_read == False,
            )
            .update({models.Notification.is_read: True}, synchronize_session=False)
        )
        self.db.commit()
        return updated

    def delete(self, notification_id: int, user_id: int) -> bool:
        notification = (
            self.db.query(models.Notification)
            .filter(
                models.Notification.id == notification_id,
                models.Notification.user_id == user_id,
            )
            .first()
        )
        if not notification:
            return False
        self.db.delete(notification)
        self.db.commit()
        return True

    def delete_read(self, user_id: int) -> int:
        deleted = (
            self.db.query(models.Notification)
            .filter(
                models.Notification.user_id == user_id,
                models.Notification.is_read == True,
            )
            .delete(synchronize_session=False)
        )
        self.db.commit()
        return deleted
