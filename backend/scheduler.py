import os
from datetime import datetime, timedelta, timezone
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
    except Exception as e:
        print(f"[Scheduler] check_prices_job error: {e}")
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
    # Run first price check 20s after startup, then every 30 minutes
    first_run = datetime.now(timezone.utc) + timedelta(seconds=20)
    scheduler.add_job(
        check_prices_job,
        "interval",
        minutes=30,
        next_run_time=first_run,
        max_instances=1,
        coalesce=True,
        id="price_check",
    )

    # Self-ping every 10 minutes to keep the Render free instance awake
    scheduler.add_job(
        keep_alive_job,
        "interval",
        minutes=10,
        max_instances=1,
        coalesce=True,
        id="keep_alive",
    )

    scheduler.start()
    print("Scheduler started! (price check every 30min + startup, keep-alive ping every 10min)")
