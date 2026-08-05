import os
import asyncio
import httpx
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy.orm import Session
from database import SessionLocal
import scraper

scheduler = AsyncIOScheduler()


async def check_prices_job():
    db: Session = SessionLocal()
    try:
        await scraper.check_prices(db)
    finally:
        db.close()


async def keep_alive_job():
    """
    Pings the backend's own /health endpoint every 10 minutes to prevent
    Render's free tier from spinning the service down after 15 minutes of inactivity.
    """
    # Render sets RENDER_EXTERNAL_URL automatically; fall back to localhost for local dev
    base_url = os.getenv("RENDER_EXTERNAL_URL", "http://localhost:8000")
    ping_url = f"{base_url}/health"
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            r = await client.get(ping_url)
            print(f"[KeepAlive] Pinged {ping_url} → {r.status_code}")
    except Exception as e:
        print(f"[KeepAlive] Ping failed: {e}")


def start_scheduler():
    # Price-check every hour
    scheduler.add_job(check_prices_job, "interval", hours=1, id="price_check")

    # Self-ping every 10 minutes to keep the Render free instance awake
    scheduler.add_job(keep_alive_job, "interval", minutes=10, id="keep_alive")

    scheduler.start()
    print("Scheduler started! (price check every 1h, keep-alive ping every 10min)")
