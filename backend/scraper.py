import httpx
from bs4 import BeautifulSoup
from sqlalchemy.orm import Session
import models
from email_service import email_service
from repositories import DeviceTokenRepository, NotificationRepository
from push_service import send_push_notifications
import json
import re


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


def _guess_currency_from_url(url: str) -> str:
    url_lower = url.lower()
    if any(d in url_lower for d in ["daraz.pk", ".pk/", "pk.", "olx.com.pk", "symbios.pk", "audionic.pk"]):
        return "Rs"
    elif any(d in url_lower for d in ["amazon.in", "flipkart.com", "myntra.com"]):
        return "₹"
    elif "amazon.com" in url_lower:
        return "$"
    return "Rs"  # default


def _parse_price(val) -> float:
    """Robustly parse a price value that may be int, float, or string like '1,299'."""
    if isinstance(val, (int, float)):
        return float(val)
    cleaned = str(val).replace(",", "").strip()
    match = re.search(r'\d+(\.\d+)?', cleaned)
    if match:
        return float(match.group())
    raise ValueError(f"Could not parse price: {val!r}")


def _clean_image_url(raw_url) -> str | None:
    if not raw_url:
        return None
    if isinstance(raw_url, dict):
        raw_url = raw_url.get("url") or raw_url.get("contentUrl")
    if isinstance(raw_url, list) and raw_url:
        raw_url = raw_url[0]
    if isinstance(raw_url, dict):
        raw_url = raw_url.get("url") or raw_url.get("contentUrl")
    if not isinstance(raw_url, str):
        return None
    url_str = raw_url.strip()
    if url_str.startswith("//"):
        url_str = "https:" + url_str
    elif url_str.startswith("http://"):
        url_str = "https://" + url_str[7:]
    elif not url_str.startswith("http://") and not url_str.startswith("https://"):
        return None
    return url_str


def _extract_from_soup(soup: BeautifulSoup, url: str) -> dict:
    """Extract price, title, image_url, currency_symbol from a parsed BeautifulSoup object.
    Supports: OG meta, JSON-LD, Shopify JS meta, WooCommerce, HTML selectors, script regex.
    """
    result = {"price": None, "title": None, "image_url": None, "currency_symbol": None}

    # ── Currency ───────────────────────────────────────────────────────────────
    meta_curr = (
        soup.find("meta", property="product:price:currency")
        or soup.find("meta", property="og:price:currency")
    )
    if meta_curr and meta_curr.get("content"):
        result["currency_symbol"] = CURRENCY_SYMBOL_MAP.get(
            meta_curr["content"].strip().upper(), meta_curr["content"].strip()
        )

    # ── Title ──────────────────────────────────────────────────────────────────
    og_title = soup.find("meta", property="og:title")
    if og_title and og_title.get("content"):
        result["title"] = og_title["content"].strip()
    if not result["title"]:
        tag = soup.find("title")
        if tag and tag.text:
            result["title"] = tag.text.strip()

    # ── Image ──────────────────────────────────────────────────────────────────
    og_image = soup.find("meta", property="og:image")
    if og_image and og_image.get("content"):
        result["image_url"] = _clean_image_url(og_image["content"])
    if not result["image_url"]:
        tw_image = soup.find("meta", {"name": "twitter:image"})
        if tw_image and tw_image.get("content"):
            result["image_url"] = _clean_image_url(tw_image["content"])

    # ── Price ─ Strategy 1: OG / Open Graph meta ──────────────────────────────
    meta_price = soup.find("meta", property="product:price:amount")
    if meta_price and meta_price.get("content"):
        try:
            result["price"] = _parse_price(meta_price["content"])
        except Exception:
            pass

    if result["price"] is None:
        meta_og = soup.find("meta", property="og:price:amount")
        if meta_og and meta_og.get("content"):
            try:
                result["price"] = _parse_price(meta_og["content"])
            except Exception:
                pass

    # ── Price ─ Strategy 2: JSON-LD structured data ───────────────────────────
    for script in soup.find_all("script", type="application/ld+json"):
        try:
            data = json.loads(script.string or "")
            items = data if isinstance(data, list) else [data]
            for item in items:
                if not isinstance(item, dict):
                    continue
                if not result["image_url"]:
                    ld_img = item.get("image")
                    result["image_url"] = _clean_image_url(ld_img)
                if not result["title"]:
                    result["title"] = item.get("name") or item.get("title")
                offers = item.get("offers", {})
                offer = offers if isinstance(offers, dict) else (offers[0] if isinstance(offers, list) and offers else {})
                curr = offer.get("priceCurrency")
                price = offer.get("price")
                if curr and not result["currency_symbol"]:
                    result["currency_symbol"] = CURRENCY_SYMBOL_MAP.get(curr.upper(), curr)
                if price and result["price"] is None:
                    try:
                        result["price"] = _parse_price(price)
                    except Exception:
                        pass
        except Exception:
            pass

    # ── Price ─ Strategy 3: Shopify embedded JS product data ─────────────────
    # Shopify sites embed data in: var meta = {"product": {"price": X}} or
    # window.ShopifyAnalytics / window.meta / __st = {p: X}
    if result["price"] is None:
        for script in soup.find_all("script"):
            text = script.string or ""
            if not text or len(text) > 200000:
                continue

            # Pattern: "price": 5500 or "price":5500 or price: 550000 (in cents)
            # Shopify stores price in cents, e.g. 550000 = Rs 5500
            shopify_patterns = [
                # var meta = {..., "price": 550000, ...}
                (r'"price"\s*:\s*(\d+)', 100),   # price in cents (divide by 100)
                (r"'price'\s*:\s*(\d+)", 100),
                # var meta = {..., "price_min": 550000, ...}
                (r'"price_min"\s*:\s*(\d+)', 100),
                # window.__PRODUCT_PRICE__ = 5500
                (r'__PRODUCT_PRICE__\s*=\s*([0-9,.]+)', 1),
                # data-price="5500"
            ]

            for pattern, divisor in shopify_patterns:
                matches = re.findall(pattern, text)
                for m in matches:
                    try:
                        val = float(str(m).replace(",", ""))
                        # Shopify prices in cents are usually > 100 * expected price
                        # Only divide if value looks like cents (>= 10000 for a Rs 100 item)
                        if divisor == 100 and val >= 100:
                            price = val / 100
                        else:
                            price = val
                        # Sanity check: price should be reasonable (Rs 1 to Rs 10,000,000)
                        if 1 <= price <= 10_000_000:
                            result["price"] = price
                            break
                    except Exception:
                        continue
                if result["price"] is not None:
                    break
            if result["price"] is not None:
                break

    # ── Price ─ Strategy 4: Common HTML & Shopify CSS selectors ──────────────
    if result["price"] is None:
        price_selectors = [
            {"class": re.compile(r'price-item|pdp-price|product-price|product__price|offer-price|selling-price|price-box|finalPrice|price--regular|price--sale|\bmoney\b|woocommerce-Price-amount|product_price|current-price|sale-price', re.I)},
            {"id": re.compile(r'^price$|pdpPrice|ProductPrice|product-price', re.I)},
            {"itemprop": "price"},
            {"data-product-price": True},
            {"data-price": True},
        ]
        for sel in price_selectors:
            elements = soup.find_all(attrs=sel)
            for el in elements:
                text = (
                    el.get("content")
                    or el.get("data-product-price")
                    or el.get("data-price")
                    or el.get_text(strip=True)
                )
                if text:
                    try:
                        parsed = _parse_price(text)
                        if parsed > 0:
                            result["price"] = parsed
                            break
                    except Exception:
                        pass
            if result["price"] is not None:
                break

    # ── Price ─ Strategy 5: Regex scan across all script tags ─────────────────
    # Last resort: look for any price-like pattern in inline script text
    if result["price"] is None:
        for script in soup.find_all("script"):
            text = script.string or ""
            if not text or len(text) > 50000:
                continue
            # Look for patterns like "currentPrice":1299, "salePrice":"1,299", etc.
            matches = re.findall(
                r'(?:currentPrice|salePrice|discountedPrice|finalPrice|sellingPrice|regular_price|sale_price)["\']?\s*[:=]\s*["\']?\s*([\d,]+(?:\.\d+)?)',
                text, re.I
            )
            for m in matches:
                try:
                    val = _parse_price(m)
                    if 1 <= val <= 10_000_000:
                        result["price"] = val
                        break
                except Exception:
                    continue
            if result["price"] is not None:
                break

    # ── Currency fallback ──────────────────────────────────────────────────────
    if not result["currency_symbol"]:
        result["currency_symbol"] = _guess_currency_from_url(url)

    return result



async def _scrape_with_playwright(url: str) -> dict:
    """Use headless Chromium to render JS-heavy pages and extract data.
    Works on both Linux (Render) and Windows (local dev).
    """
    import os
    from playwright.async_api import async_playwright

    result = {"price": None, "title": None, "image_url": None, "currency_symbol": None}

    # On Windows (local dev), point to the downloaded Chrome binary.
    # On Linux (Render), playwright install puts browsers in the default location
    # and no explicit executable_path is needed.
    launch_kwargs: dict = dict(
        headless=True,
        args=[
            "--no-sandbox",
            "--disable-setuid-sandbox",
            "--disable-dev-shm-usage",
            "--disable-gpu",
            "--single-process",
        ],
    )

    if os.name == "nt":  # Windows
        # Try headless-shell first, then fall back to full Chrome
        headless_exe = os.path.join(
            os.environ.get("LOCALAPPDATA", ""),
            "ms-playwright", "chromium_headless_shell-1228",
            "chrome-headless-shell-win64", "chrome-headless-shell.exe"
        )
        chrome_exe = os.path.join(
            os.environ.get("LOCALAPPDATA", ""),
            "ms-playwright", "chromium-1228", "chrome-win64", "chrome.exe"
        )
        exe = headless_exe if os.path.exists(headless_exe) else (chrome_exe if os.path.exists(chrome_exe) else None)
        if exe:
            launch_kwargs["executable_path"] = exe

    try:
        async with async_playwright() as p:
            browser = await p.chromium.launch(**launch_kwargs)
            context = await browser.new_context(
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
                viewport={"width": 1280, "height": 800},
            )
            page = await context.new_page()
            # Block heavy resources to speed up loading
            await page.route("**/*.{png,jpg,jpeg,gif,svg,ico,woff,woff2,ttf,css}", lambda r: r.abort())
            await page.goto(url, wait_until="domcontentloaded", timeout=45000)
            await page.wait_for_timeout(3000)
            html = await page.content()
            await browser.close()

            soup = BeautifulSoup(html, "html.parser")
            result = _extract_from_soup(soup, url)
            print(f"[Scraper][Playwright] price={result['price']} image={'yes' if result['image_url'] else 'no'} title={result['title']}")
    except Exception as e:
        print(f"[Scraper][Playwright] Error: {e!r}")
    return result


async def _scrape_with_httpx(url: str) -> dict:
    """Fast HTTP-only scrape — works for server-side rendered pages."""
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept-Encoding": "gzip, deflate, br",
        "Connection": "keep-alive",
        "Upgrade-Insecure-Requests": "1",
    }
    result = {"price": None, "title": None, "image_url": None, "currency_symbol": None}
    try:
        async with httpx.AsyncClient(follow_redirects=True) as client:
            response = await client.get(url, headers=headers, timeout=15.0)
            response.raise_for_status()
            soup = BeautifulSoup(response.content, "html.parser")
            result = _extract_from_soup(soup, url)
            print(f"[Scraper][httpx] price={result['price']} image={'yes' if result['image_url'] else 'no'} title={result['title']}")
    except Exception as e:
        print(f"[Scraper][httpx] Error: {e}")
    return result


async def scrape_product_data(url: str) -> dict:
    """
    Scrapes a product page using a two-stage approach:
    1. Fast httpx scrape (works for SSR pages like Amazon)
    2. If price/image missing, fall back to Playwright headless browser (for JS-rendered SPAs like Daraz)
    """
    # Stage 1: Try fast HTTP scrape
    result = await _scrape_with_httpx(url)

    # Stage 2: If we got no price OR no image, use Playwright
    if result["price"] is None or not result["image_url"]:
        print(f"[Scraper] httpx incomplete (price={result['price']}, image={bool(result['image_url'])}), trying Playwright...")
        pw_result = await _scrape_with_playwright(url)

        # Merge: take Playwright values where httpx failed
        if result["price"] is None and pw_result["price"] is not None:
            result["price"] = pw_result["price"]
        if not result["image_url"] and pw_result["image_url"]:
            result["image_url"] = pw_result["image_url"]
        if not result["title"] and pw_result["title"]:
            result["title"] = pw_result["title"]
        if not result["currency_symbol"] and pw_result["currency_symbol"]:
            result["currency_symbol"] = pw_result["currency_symbol"]

    # Final currency fallback
    if not result["currency_symbol"]:
        result["currency_symbol"] = _guess_currency_from_url(url)

    return result


# Keep backward-compatible alias used by the scheduler
async def scrape_price(url: str):
    """Returns just the price float (or None) for scheduler use."""
    data = await scrape_product_data(url)
    return data["price"]


async def check_prices(db: Session):
    """
    Runs on a schedule. Re-scrapes all active products.
    Sends an email & push alert if:
    1. The price drops below the previous recorded current_price, OR
    2. The price reaches or falls below the user's target_price.
    """
    products = db.query(models.Product).filter(models.Product.is_active == True).all()

    for product in products:
        new_price = await scrape_price(product.url)
        if new_price is None:
            continue

        prev_price = product.current_price
        price_dropped = prev_price is not None and new_price < prev_price
        target_hit = product.target_price is not None and new_price <= product.target_price

        # Trigger notification if price dropped OR if target price was hit
        if price_dropped or (prev_price is None and target_hit):
            user_email = product.user.email if product.user and product.user.email else None
            sym = getattr(product, "currency_symbol", None) or "Rs"
            
            if target_hit:
                notification_title = f"🎯 Target Hit: {product.title}"
                notification_body = f"Great news! {product.title} has reached your target price of {sym}{product.target_price:.2f}! Current price: {sym}{new_price:.2f}."
            else:
                notification_title = f"📉 Price Drop Alert: {product.title}"
                notification_body = f"Price dropped from {sym}{prev_price:.2f} to {sym}{new_price:.2f} for {product.title}!"

            if user_email:
                try:
                    email_service.send_price_drop_alert(
                        recipient_email=user_email,
                        product_title=product.title,
                        product_url=product.url,
                        initial_price=product.initial_price or prev_price or new_price,
                        current_price=new_price,
                        target_price=product.target_price or new_price,
                        currency_symbol=sym,
                    )
                except Exception as e:
                    print(f"[EmailService] Failed to send email to {user_email}: {e}")

            try:
                notification_repo = NotificationRepository(db)
                notification_repo.create(product.user_id, notification_title, notification_body)

                token_repo = DeviceTokenRepository(db)
                tokens = token_repo.get_tokens_for_user(product.user_id)
                if tokens:
                    send_push_notifications(tokens, notification_title, notification_body)
            except Exception as e:
                print(f"[NotificationService] Failed to save/send notification: {e}")

        # Always update current_price in database
        if product.current_price is None:
            product.initial_price = new_price
        product.current_price = new_price
        db.commit()

