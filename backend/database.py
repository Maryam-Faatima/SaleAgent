import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.ext.declarative import declarative_base
from urllib.parse import quote_plus

_DB_PASSWORD = quote_plus("I$b2311323*")
_DB_USER = "postgres.bwnppiorbtihcgnipiuy"
_DB_HOST = "aws-0-ap-southeast-2.pooler.supabase.com"
_DB_PORT = "6543"
_DB_NAME = "postgres"

SQLALCHEMY_DATABASE_URL = os.getenv(
    "DATABASE_URL",
    f"postgresql://{_DB_USER}:{_DB_PASSWORD}@{_DB_HOST}:{_DB_PORT}/{_DB_NAME}"
)

try:
    engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"connect_timeout": 5})
    with engine.connect() as conn:
        pass
    print("[Database] Successfully connected to PostgreSQL database.")
except Exception as e:
    print(f"[Database] Remote DB connection failed ({e}). Using local SQLite database.")
    SQLALCHEMY_DATABASE_URL = "sqlite:///./saleagent.db"
    engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
