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
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept-Encoding": "gzip, deflate, br",
        "Connection": "keep-alive",
        "Upgrade-Insecure-Requests": "1"
    }
    result = {"price": None, "title": None, "image_url": None, "currency_symbol": None}

    CURRENCY_SYMBOL_MAP = {
        "INR": "₹",
        "USD": "$",
        "EUR": "€",
        "GBP": "£",
        "PKR": "Rs",
        "AED": "AED",
        "CAD": "CA$",
        "AUD": "AU$",
    }

    try:
        def parse_price(val):
            if isinstance(val, (int, float)):
                return float(val)
            cleaned = str(val).replace(",", "").strip()
            match = re.search(r'\d+(\.\d+)?', cleaned)
            if match:
                return float(match.group())
            raise ValueError(f"Could not parse {val}")

        async with httpx.AsyncClient(follow_redirects=True) as client:
            response = await client.get(url, headers=headers, timeout=15.0)
            response.raise_for_status()
            soup = BeautifulSoup(response.content, "html.parser")

            # ── Currency Detection ──────────────────────────────────────────────
            meta_curr = soup.find("meta", property="product:price:currency") or soup.find("meta", property="og:price:currency")
            if meta_curr and meta_curr.get("content"):
                curr_code = meta_curr["content"].strip().upper()
                result["currency_symbol"] = CURRENCY_SYMBOL_MAP.get(curr_code, curr_code)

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
                    result["price"] = parse_price(meta_price["content"])
                except Exception:
                    pass

            # Strategy 2: og:price meta tag
            if result["price"] is None:
                meta_og = soup.find("meta", property="og:price:amount")
                if meta_og and meta_og.get("content"):
                    try:
                        result["price"] = parse_price(meta_og["content"])
                    except Exception:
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

                            # Grab price & currency
                            offers = data.get("offers", {})
                            if isinstance(offers, dict):
                                price = offers.get("price")
                                curr = offers.get("priceCurrency")
                                if curr and isinstance(curr, str):
                                    result["currency_symbol"] = CURRENCY_SYMBOL_MAP.get(curr.upper(), curr)
                                if price:
                                    result["price"] = parse_price(price)
                            elif isinstance(offers, list) and offers:
                                price = offers[0].get("price")
                                curr = offers[0].get("priceCurrency")
                                if curr and isinstance(curr, str):
                                    result["currency_symbol"] = CURRENCY_SYMBOL_MAP.get(curr.upper(), curr)
                                if price:
                                    result["price"] = parse_price(price)
                    except Exception:
                        pass

            # Domain-specific fallbacks — only if no currency was detected from
            # structured data (meta tags or JSON-LD)
            if not result["currency_symbol"]:
                url_lower = url.lower()
                if any(d in url_lower for d in ["daraz.pk", ".pk/", "pk.", "olx.com.pk"]):
                    result["currency_symbol"] = "Rs"
                elif any(d in url_lower for d in ["amazon.in", "flipkart.com", "myntra.com", ".in/"]):
                    result["currency_symbol"] = "₹"
                elif "amazon.com" in url_lower:
                    result["currency_symbol"] = "$"
                else:
                    result["currency_symbol"] = "Rs"  # default for unrecognized sites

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
            sym = getattr(product, "currency_symbol", None) or "Rs"
            notification_body = f"{product.title} is now {sym}{new_price:.2f}. Your target was {sym}{product.target_price:.2f}."
            if user_email:
                email_service.send_price_drop_alert(
                    recipient_email=user_email,
                    product_title=product.title,
                    product_url=product.url,
                    initial_price=product.initial_price,
                    current_price=new_price,
                    target_price=product.target_price,
                    currency_symbol=sym,
                )

            notification_repo = NotificationRepository(db)
            notification_repo.create(product.user_id, notification_title, notification_body)

            token_repo = DeviceTokenRepository(db)
            tokens = token_repo.get_tokens_for_user(product.user_id)
            send_push_notifications(tokens, notification_title, notification_body)

        # Always update the stored price
        product.current_price = new_price
        db.commit()
