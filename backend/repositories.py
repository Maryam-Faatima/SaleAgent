from sqlalchemy.orm import Session, joinedload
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

class ProductGroupRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, group_data: schemas.ProductGroupCreate, user_id: int) -> models.ProductGroup:
        group = models.ProductGroup(name=group_data.name, user_id=user_id)
        self.db.add(group)
        self.db.commit()
        self.db.refresh(group)
        return group

    def get_by_user(self, user_id: int) -> List[models.ProductGroup]:
        return (
            self.db.query(models.ProductGroup)
            .filter(models.ProductGroup.user_id == user_id)
            .order_by(models.ProductGroup.name.asc())
            .all()
        )

    def get_one(self, group_id: int, user_id: int) -> Optional[models.ProductGroup]:
        return (
            self.db.query(models.ProductGroup)
            .filter(
                models.ProductGroup.id == group_id,
                models.ProductGroup.user_id == user_id,
            )
            .first()
        )

    def delete(self, group_id: int, user_id: int) -> bool:
        group = self.get_one(group_id, user_id)
        if not group:
            return False
        # Unlink products so they remain in "All Items"
        (
            self.db.query(models.Product)
            .filter(
                models.Product.group_id == group_id,
                models.Product.user_id == user_id,
            )
            .update({models.Product.group_id: None}, synchronize_session=False)
        )
        self.db.execute(
            models.product_group_items.delete().where(
                models.product_group_items.c.group_id == group_id
            )
        )
        self.db.delete(group)
        self.db.commit()
        return True


class ProductRepository:
    def __init__(self, db: Session):
        self.db = db

    async def create_product(self, product_data: schemas.ProductCreate, user_id: int) -> models.Product:
        from scraper import scrape_product_data
        from urllib.parse import urlparse

        group = None
        if product_data.group_id is not None:
            group = ProductGroupRepository(self.db).get_one(product_data.group_id, user_id)
            if not group:
                raise ValueError("Selected group was not found.")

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
            user_id=user_id,
            group_id=product_data.group_id,
        )
        if group is not None:
            db_product.groups.append(group)
        self.db.add(db_product)
        self.db.commit()
        self.db.refresh(db_product)
        return db_product


    def get_by_user(self, user_id: int, group_id: Optional[int] = None) -> List[models.Product]:
        query = (
            self.db.query(models.Product)
            .options(joinedload(models.Product.groups))
            .filter(models.Product.user_id == user_id)
        )
        if group_id is not None:
            query = query.filter(models.Product.groups.any(models.ProductGroup.id == group_id))
        return query.all()

    def set_group(
        self,
        product_id: int,
        user_id: int,
        group_id: Optional[int],
        action: str = "add",
    ) -> Optional[models.Product]:
        product = (
            self.db.query(models.Product)
            .options(joinedload(models.Product.groups))
            .filter(
                models.Product.id == product_id,
                models.Product.user_id == user_id,
            )
            .first()
        )
        if not product:
            return None

        if action == "remove":
            if group_id is None:
                product.groups.clear()
            else:
                product.groups = [g for g in product.groups if g.id != group_id]
        elif action == "set":
            if group_id is None:
                product.groups.clear()
            else:
                group = ProductGroupRepository(self.db).get_one(group_id, user_id)
                if not group:
                    raise ValueError("Selected group was not found.")
                product.groups = [group]
        else:  # "add"
            if group_id is None:
                raise ValueError("Group ID is required to add to a group.")
            group = ProductGroupRepository(self.db).get_one(group_id, user_id)
            if not group:
                raise ValueError("Selected group was not found.")
            if all(g.id != group_id for g in product.groups):
                product.groups.append(group)

        product.group_id = product.groups[0].id if product.groups else None
        self.db.commit()
        self.db.refresh(product)
        return product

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


class FeedbackRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, user: models.User, payload: schemas.FeedbackCreate) -> models.Feedback:
        fb = models.Feedback(
            user_id=user.id,
            username=user.username,
            email=user.email,
            category=payload.category,
            rating=payload.rating,
            message=payload.message,
        )
        self.db.add(fb)
        self.db.commit()
        self.db.refresh(fb)
        return fb

    def get_all(self, limit: int = 200) -> List[models.Feedback]:
        return (
            self.db.query(models.Feedback)
            .order_by(models.Feedback.created_at.desc())
            .limit(limit)
            .all()
        )

    def resolve(self, feedback_id: int) -> Optional[models.Feedback]:
        fb = self.db.query(models.Feedback).filter(models.Feedback.id == feedback_id).first()
        if not fb:
            return None
        fb.is_resolved = True
        self.db.commit()
        self.db.refresh(fb)
        return fb

    def delete(self, feedback_id: int) -> bool:
        fb = self.db.query(models.Feedback).filter(models.Feedback.id == feedback_id).first()
        if not fb:
            return False
        self.db.delete(fb)
        self.db.commit()
        return True
