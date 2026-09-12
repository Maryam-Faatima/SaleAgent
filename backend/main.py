from fastapi import FastAPI, Depends, HTTPException, BackgroundTasks
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List

import models, schemas, database
from database import engine, get_db
from repositories import UserRepository, ProductRepository, DiscountCodeRepository, DeviceTokenRepository, NotificationRepository
from scheduler import start_scheduler
from contextlib import asynccontextmanager
from auth import verify_password, create_access_token, get_current_user

models.Base.metadata.create_all(bind=engine)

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
            conn.commit()
    except Exception as e:
        print(f"[Migration] Note during table migration: {e}")

@asynccontextmanager
async def lifespan(app: FastAPI):
    _run_migrations()
    start_scheduler()
    yield

app = FastAPI(title="SaleAgent API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
@app.get("/health")
def health_check():
    return {"status": "ok"}
@app.post("/signup", response_model=schemas.UserResponse)
def signup(user: schemas.UserCreate, db: Session = Depends(get_db)):
    repo = UserRepository(db)
    if repo.get_user_by_username(user.username):
        raise HTTPException(status_code=400, detail="Username already registered")
    return repo.create_user(user)

@app.post("/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    repo = UserRepository(db)
    user = repo.get_user_by_username(form_data.username)
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect username or password")
    
    access_token = create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}


@app.post("/forgot-password")
def forgot_password(
    request_data: schemas.PasswordResetRequest, 
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    repo = UserRepository(db)
    user = repo.get_user_by_email(request_data.email)
    if user:
        from auth import create_password_reset_token
        from email_service import email_service
        token = create_password_reset_token(user.email)
        background_tasks.add_task(email_service.send_password_reset_email, user.email, token)
    # Always return a generic success message to prevent user enumeration
    return {"message": "If this email is registered, a password reset link has been sent."}


@app.post("/reset-password")
def reset_password(request_data: schemas.PasswordResetConfirm, db: Session = Depends(get_db)):
    from auth import verify_password_reset_token
    email = verify_password_reset_token(request_data.token)
    if not email:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    
    repo = UserRepository(db)
    user = repo.get_user_by_email(email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    repo.update_password(user.id, request_data.new_password)
    return {"message": "Password successfully updated"}


@app.post("/products/", response_model=schemas.Product)
async def track_product(
    product: schemas.ProductCreate, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(get_current_user)
):
    product_repo = ProductRepository(db)
    return await product_repo.create_product(product, current_user.id)

@app.get("/products/", response_model=List[schemas.Product])
def get_products(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    product_repo = ProductRepository(db)
    return product_repo.get_by_user(current_user.id)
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
