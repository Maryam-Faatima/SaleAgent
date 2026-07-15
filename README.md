# SaleAgent 🎯

SaleAgent is a full-stack, multi-user SaaS application that automatically tracks product prices across the web and sends you beautiful HTML email alerts when a price drops to or below your target.

## 🚀 Tech Stack

**Frontend (Web App)**
- **Framework:** Next.js (App Router)
- **Styling:** Vanilla CSS (Soft Premium UI)
- **State & Data Fetching:** React Hooks + Fetch API

**Backend (API)**
- **Framework:** FastAPI (Python)
- **Database:** PostgreSQL (Hosted on Supabase)
- **ORM:** SQLAlchemy
- **Authentication:** JWT (JSON Web Tokens) with PBKDF2-HMAC-SHA256 hashing
- **Scraping:** httpx & BeautifulSoup4 (Metadata & JSON-LD parsing)
- **Scheduler:** APScheduler (Background tasks)
- **Emails:** Native `smtplib` via Gmail SMTP

---

## 📁 Project Structure

```
SaleAgent/
├── backend/            # FastAPI backend application
│   ├── auth.py         # JWT and password hashing logic
│   ├── database.py     # SQLAlchemy setup and Supabase connection
│   ├── email_service.py# Gmail SMTP integration for HTML alerts
│   ├── main.py         # API Endpoints (Auth, Products, Codes)
│   ├── models.py       # Database models (User, Product, DiscountCode)
│   ├── repositories.py # Data access layer (Repository Pattern)
│   ├── scheduler.py    # Background worker for price checking
│   ├── schemas.py      # Pydantic validation schemas
│   └── scraper.py      # Web scraping logic
│
└── web_app/            # Next.js frontend application
    ├── src/
    │   ├── app/        # Next.js App Router (Dashboard, Products, Codes)
    │   ├── components/ # Reusable React components (Auth, Sidebar, etc.)
    │   └── services/   # api.js (Service layer for HTTP requests)
    └── package.json    # NPM dependencies
```

---

## 💻 Local Development Setup

### 1. Database Setup (Supabase)
1. Create a free PostgreSQL database on [Supabase](https://supabase.com/).
2. Get the **Transaction Pooler** connection string.
3. Update `SQLALCHEMY_DATABASE_URL` in `backend/database.py` with your credentials (ensure the password is URL-encoded if it contains special characters).

### 2. Email Setup (Gmail)
1. Generate an **App Password** for your Gmail account.
2. Update `SENDER_EMAIL` and `SENDER_APP_PASSWORD` in `backend/email_service.py`.

### 3. Run the Backend
```bash
cd backend
python -m venv venv
# Windows:
.\venv\Scripts\Activate.ps1
# Mac/Linux:
# source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --reload
```
*(The backend runs on port 8000. It will automatically create the database tables on first boot).*

### 4. Run the Frontend
```bash
cd web_app
npm install
npm run dev
```
*(The frontend runs on port 3000).*

---

## 🌐 Deployment Guide

### Deploying the Frontend (Next.js) to Vercel
1. Push this repository to GitHub.
2. Go to [Vercel](https://vercel.com/), click **Add New Project**, and import your repository.
3. In the setup, set the **Framework Preset** to Next.js.
4. Set the **Root Directory** to `web_app`.
5. Before deploying, you will need to update `API_URL` in `web_app/src/services/api.js` to point to your deployed backend URL instead of localhost.
6. Click **Deploy**.

### Deploying the Backend (FastAPI)
Because the backend runs a continuous background scheduler (`APScheduler`), it cannot be deployed to serverless environments like Vercel Functions. 
It must be deployed to a platform that supports long-running processes (e.g., **Render, Railway, or Heroku**).

**Deploying to Render (Example):**
1. Create a new "Web Service" on [Render](https://render.com/).
2. Connect your GitHub repository.
3. Set the Root Directory to `backend`.
4. Set the Build Command to: `pip install -r requirements.txt`
5. Set the Start Command to: `uvicorn main:app --host 0.0.0.0 --port $PORT`
6. Click Deploy!
