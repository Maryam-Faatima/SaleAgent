# SaleAgent — Backend API Specification & Setup

## Overview
The backend is built with **FastAPI** (`Python 3.10+`) and **SQLAlchemy**.

## Environment Setup & Requirements
- **Dependencies**: `fastapi`, `uvicorn`, `sqlalchemy`, `psycopg2-binary`, `pydantic`, `pyjwt`, `passlib`, `requests`.

### Local Execution
```bash
cd d:\SaleAgent\backend
.\venv\Scripts\Activate.ps1
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

---

## Complete API Reference

### 🔐 Authentication (`/login`, `/signup`, `/forgot-password`, `/reset-password`)

#### `POST /signup`
- **Body**: `{ "username": "string", "email": "string", "password": "string" }`
- **Response**: `200 OK` -> User Object.

#### `POST /login`
- **Content-Type**: `application/x-www-form-urlencoded`
- **Body**: `username=...&password=...`
- **Response**: `{ "access_token": "<jwt>", "token_type": "bearer" }`

#### `POST /forgot-password`
- **Body**: `{ "email": "user@example.com" }`
- **Response**: `{ "message": "Password reset email sent if account exists" }`

#### `POST /reset-password`
- **Body**: `{ "token": "<jwt_reset_token>", "new_password": "newpassword123" }`
- **Response**: `{ "message": "Password updated successfully" }`

---

### 📦 Products (`/products/`)

#### `GET /products/`
- **Headers**: `Authorization: Bearer <token>`
- **Response**: Array of tracked product objects.

#### `POST /products/`
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ "title": "Headphones", "url": "https://example.com/item", "target_price": 99.99 }`

#### `DELETE /products/{id}`
- **Headers**: `Authorization: Bearer <token>`
- **Response**: `200 OK` / `204 No Content`

---

### 🏷️ Discount Codes (`/discount_codes/`)

#### `GET /discount_codes/`
- **Headers**: `Authorization: Bearer <token>`

#### `POST /discount_codes/`
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ "brand": "Nike", "code": "SUMMER20", "description": "20% off all shoes" }`

#### `DELETE /discount_codes/{id}`
- **Headers**: `Authorization: Bearer <token>`

---

### 🔔 Notifications & Push Tokens

#### `GET /notifications/`
- **Headers**: `Authorization: Bearer <token>`

#### `POST /push-tokens/`
- **Headers**: `Authorization: Bearer <token>`
- **Body**: `{ "token": "ExponentPushToken[...]", "platform": "android" }`
