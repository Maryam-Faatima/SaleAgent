import httpx
from bs4 import BeautifulSoup
from sqlalchemy.orm import Session
import models
from email_service import email_service
from repositories import DeviceTokenRepository, NotificationRepository
from push_service import send_push_notifications
import json
import re


async def scrape_product_data(url: str) -> dict:
    """
    Scrapes a product page and returns a dict with:
      - price (float | None)
      - title (str | None)
      - image_url (str | None)

    Tries Open Graph meta tags first, then JSON-LD structured data,
    then fallback HTML selectors.
    """
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/124.0.0.0 Safari/537.36"
        )
    }
    result = {"price": None, "title": None, "image_url": None}

    try:
        async with httpx.AsyncClient(follow_redirects=True) as client:
            response = await client.get(url, headers=headers, timeout=15.0)
            response.raise_for_status()
            soup = BeautifulSoup(response.content, "html.parser")

            # ── Title ──────────────────────────────────────────────────────────
            # 1. og:title
            og_title = soup.find("meta", property="og:title")
            if og_title and og_title.get("content"):
                result["title"] = og_title["content"].strip()

            # 2. <title> tag fallback
            if not result["title"]:
                title_tag = soup.find("title")
                if title_tag and title_tag.text:
                    result["title"] = title_tag.text.strip()

            # ── Image ──────────────────────────────────────────────────────────
            # 1. og:image (highest quality, used by all major e-commerce sites)
            og_image = soup.find("meta", property="og:image")
            if og_image and og_image.get("content"):
                result["image_url"] = og_image["content"].strip()

            # 2. twitter:image fallback
            if not result["image_url"]:
                tw_image = soup.find("meta", {"name": "twitter:image"})
                if tw_image and tw_image.get("content"):
                    result["image_url"] = tw_image["content"].strip()

            # ── Price ──────────────────────────────────────────────────────────
            # Strategy 1: Open Graph product price meta tag
            meta_price = soup.find("meta", property="product:price:amount")
            if meta_price and meta_price.get("content"):
                try:
                    result["price"] = float(meta_price["content"])
                except (ValueError, TypeError):
                    pass

            # Strategy 2: og:price meta tag
            if result["price"] is None:
                meta_og = soup.find("meta", property="og:price:amount")
                if meta_og and meta_og.get("content"):
                    try:
                        result["price"] = float(meta_og["content"])
                    except (ValueError, TypeError):
                        pass

            # Strategy 3: JSON-LD structured data
            if result["price"] is None:
                scripts = soup.find_all("script", type="application/ld+json")
                for script in scripts:
                    try:
                        data = json.loads(script.string or "")
                        if isinstance(data, dict):
                            # Grab image from JSON-LD if not found yet
                            if not result["image_url"]:
                                ld_image = data.get("image")
                                if isinstance(ld_image, str):
                                    result["image_url"] = ld_image
                                elif isinstance(ld_image, list) and ld_image:
                                    result["image_url"] = ld_image[0]

                            # Grab title from JSON-LD if not found yet
                            if not result["title"]:
                                result["title"] = data.get("name") or data.get("title")

                            # Grab price
                            offers = data.get("offers", {})
                            if isinstance(offers, dict):
                                price = offers.get("price")
                                if price:
                                    result["price"] = float(price)
                            elif isinstance(offers, list) and offers:
                                price = offers[0].get("price")
                                if price:
                                    result["price"] = float(price)
                    except Exception:
                        pass

            return result

    except Exception as e:
        print(f"[Scraper] Error scraping {url}: {e}")
        return result


# Keep backward-compatible alias used by the scheduler
async def scrape_price(url: str):
    """Returns just the price float (or None) for scheduler use."""
    data = await scrape_product_data(url)
    return data["price"]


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
