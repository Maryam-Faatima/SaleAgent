from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy.orm import Session
from database import SessionLocal
import scraper
import asyncio

scheduler = AsyncIOScheduler()

def job_wrapper():
    # We need a new DB session per job
    db: Session = SessionLocal()
    try:
        # Check prices is async, so we need to run it in the event loop
        # But APScheduler AsyncIOScheduler handles async functions natively
        pass
    finally:
        db.close()

async def check_prices_job():
    db: Session = SessionLocal()
    try:
        await scraper.check_prices(db)
    finally:
        db.close()

def start_scheduler():
    scheduler.add_job(check_prices_job, 'interval', hours=1)
    scheduler.start()
    print("Scheduler started!")
