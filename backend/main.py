from fastapi import FastAPI, Depends, HTTPException, BackgroundTasks
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List

import models, schemas, database
from database import engine, get_db
from repositories import UserRepository, ProductRepository, DiscountCodeRepository
from scheduler import start_scheduler
from contextlib import asynccontextmanager
from auth import verify_password, create_access_token, get_current_user

models.Base.metadata.create_all(bind=engine)

@asynccontextmanager
async def lifespan(app: FastAPI):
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
