# SaleAgent — Deployment & Environment Configuration

## Backend Deployment (Render.com)

### 1. Web Service Settings
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`

### 2. Required Environment Variables on Render
| Variable Name | Description | Example Value |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@host/dbname` |
| `RESEND_API_KEY` | Resend HTTPS API Key | `re_1234567890abcdef...` |
| `FRONTEND_URL` | Vercel production frontend URL | `https://sale-agent-chi.vercel.app` |

---

## Email Service Troubleshooting (Resend vs SMTP)

### Why Resend HTTPS API is Used
PaaS providers like Render block outbound SMTP ports (`465`, `587`, `25`) on free/standard tiers to prevent spam, resulting in `[Errno 101] Network is unreachable` errors.

SaleAgent routes all transactional emails via Resend's HTTPS endpoint (`https://api.resend.com/emails`), which bypasses port blocks and delivers HTML emails instantly.

---

## Web Frontend Deployment (Vercel)

### 1. Framework Preset
Select **Next.js**.

### 2. Environment Variables
- `NEXT_PUBLIC_API_URL` = `https://saleagent-0fnd.onrender.com`
