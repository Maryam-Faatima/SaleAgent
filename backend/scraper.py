import httpx
from bs4 import BeautifulSoup
from sqlalchemy.orm import Session
import models
from email_service import email_service
from repositories import DeviceTokenRepository, NotificationRepository
from push_service import send_push_notifications


async def scrape_price(url: str):
    """
    Attempts to scrape a product price from a URL using common metadata patterns.
    Returns a float price or None if scraping fails.
    """
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/124.0.0.0 Safari/537.36"
        )
    }
    try:
        async with httpx.AsyncClient(follow_redirects=True) as client:
            response = await client.get(url, headers=headers, timeout=15.0)
            response.raise_for_status()
            soup = BeautifulSoup(response.content, "html.parser")

            # Strategy 1: Open Graph / Facebook product price meta tag
            meta_price = soup.find("meta", property="product:price:amount")
            if meta_price and meta_price.get("content"):
                return float(meta_price["content"])

            # Strategy 2: og:price meta tag
            meta_og = soup.find("meta", property="og:price:amount")
            if meta_og and meta_og.get("content"):
                return float(meta_og["content"])

            # Strategy 3: JSON-LD structured data
            import json, re
            scripts = soup.find_all("script", type="application/ld+json")
            for script in scripts:
                try:
                    data = json.loads(script.string or "")
                    if isinstance(data, dict):
                        offers = data.get("offers", {})
                        price = offers.get("price") if isinstance(offers, dict) else None
                        if price:
                            return float(price)
                except Exception:
                    pass

            return None

    except Exception as e:
        print(f"[Scraper] Error scraping {url}: {e}")
        return None


async def check_prices(db: Session):
    """
    Runs on a schedule. Re-scrapes all active products.
    Sends an email alert if the price drops to or below the user's target.
    """
    products = db.query(models.Product).filter(models.Product.is_active == True).all()

    for product in products:
        new_price = await scrape_price(product.url)
        if new_price is None:
            continue

        price_dropped = product.current_price is None or new_price < product.current_price
        target_hit = product.target_price is not None and new_price <= product.target_price

        # Only alert if: target was set AND price just hit or beat it
        if price_dropped and target_hit:
            user_email = product.user.email if product.user else None
            notification_title = f"Price drop for {product.title}"
            notification_body = f"{product.title} is now ${new_price:.2f}. Your target was ${product.target_price:.2f}."
            if user_email:
                email_service.send_price_drop_alert(
                    recipient_email=user_email,
                    product_title=product.title,
                    product_url=product.url,
                    initial_price=product.initial_price,
                    current_price=new_price,
                    target_price=product.target_price,
                )

            notification_repo = NotificationRepository(db)
            notification_repo.create(product.user_id, notification_title, notification_body)

            token_repo = DeviceTokenRepository(db)
            tokens = token_repo.get_tokens_for_user(product.user_id)
            send_push_notifications(tokens, notification_title, notification_body)

        # Always update the stored price
        product.current_price = new_price
        db.commit()
