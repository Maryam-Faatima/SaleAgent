import httpx
from bs4 import BeautifulSoup
from sqlalchemy.orm import Session
import models
from email_service import email_service
from repositories import DeviceTokenRepository, NotificationRepository
from push_service import send_push_notifications
import json
import math
import re
from urllib.parse import urlparse, urljoin
from security import validate_product_url

MAX_RESPONSE_BYTES = 5 * 1024 * 1024  # 5 MB safety cap
MAX_REDIRECTS = 5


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

SYMBOL_TO_LOCALE = {
    "Rs": ("PKR", "PK"),
    "PKR": ("PKR", "PK"),
    "₹": ("INR", "IN"),
    "INR": ("INR", "IN"),
    "$": ("USD", "US"),
    "USD": ("USD", "US"),
    "€": ("EUR", "DE"),
    "EUR": ("EUR", "DE"),
    "£": ("GBP", "GB"),
    "GBP": ("GBP", "GB"),
    "AED": ("AED", "AE"),
    "CA$": ("CAD", "CA"),
    "AU$": ("AUD", "AU"),
}


def _resolve_target_locale(url: str, expected_currency: str | None = None) -> tuple[str, str]:
    """Return (currency_code, country_code) for Shopify/store localization cookies & params."""
    sym = expected_currency or _guess_currency_from_url(url)
    return SYMBOL_TO_LOCALE.get(sym, ("PKR", "PK"))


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
    """Robustly parse a price value such as 1299, '1,299.50', '1.299,50', 'Rs. 5,500/-'."""
    if isinstance(val, bool) or val is None:
        raise ValueError(f"Could not parse price: {val!r}")
    if isinstance(val, (int, float)):
        num = float(val)
        if not math.isfinite(num) or num <= 0 or num > 100_000_000:
            raise ValueError(f"Price out of range: {val!r}")
        return num

    raw = str(val).strip()
    # Extract the first numeric token containing digits, commas, or dots
    match = re.search(r'\d[\d.,]*', raw)
    if not match:
        raise ValueError(f"Could not parse price: {val!r}")
    num_str = match.group().rstrip(".,")

    if "," in num_str and "." in num_str:
        # Decide decimal separator by whichever appears last
        if num_str.rfind(",") > num_str.rfind("."):
            # European format: 1.299,50
            num_str = num_str.replace(".", "").replace(",", ".")
        else:
            # US/UK/PK format: 1,299.50
            num_str = num_str.replace(",", "")
    elif "," in num_str:
        parts = num_str.split(",")
        # Single comma followed by 1-2 digits -> likely decimal comma (e.g. 99,50)
        if len(parts) == 2 and len(parts[1]) in (1, 2):
            num_str = num_str.replace(",", ".")
        else:
            # Thousands separator: 5,500 or 1,250,000
            num_str = num_str.replace(",", "")
    elif "." in num_str:
        parts = num_str.split(".")
        # Multiple dots -> thousands separators (e.g. 1.250.000)
        if len(parts) > 2:
            num_str = num_str.replace(".", "")

    num = float(num_str)
    if not math.isfinite(num) or num <= 0 or num > 100_000_000:
        raise ValueError(f"Price out of range: {val!r}")
    return num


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


def _flatten_json_ld(data) -> list[dict]:
    """Flatten JSON-LD lists, @graph containers, and ProductGroup variants."""
    nodes: list[dict] = []
    if isinstance(data, list):
        for entry in data:
            nodes.extend(_flatten_json_ld(entry))
    elif isinstance(data, dict):
        if "@graph" in data and isinstance(data["@graph"], list):
            nodes.extend(_flatten_json_ld(data["@graph"]))
        nodes.append(data)
        if "hasVariant" in data:
            nodes.extend(_flatten_json_ld(data["hasVariant"]))
    return nodes


def _extract_offer_price_and_currency(offers) -> tuple[float | None, str | None]:
    """Extract price and currency from a Schema.org Offer / AggregateOffer / list of Offers."""
    if not offers:
        return None, None
    offer_list = offers if isinstance(offers, list) else [offers]
    for offer in offer_list:
        if not isinstance(offer, dict):
            continue
        curr = offer.get("priceCurrency")
        curr_symbol = CURRENCY_SYMBOL_MAP.get(curr.strip().upper(), curr.strip()) if isinstance(curr, str) and curr.strip() else None

        candidates = [offer.get("price"), offer.get("lowPrice")]
        price_spec = offer.get("priceSpecification")
        if isinstance(price_spec, dict):
            candidates.append(price_spec.get("price"))
            if not curr_symbol and isinstance(price_spec.get("priceCurrency"), str):
                pc = price_spec["priceCurrency"].strip()
                curr_symbol = CURRENCY_SYMBOL_MAP.get(pc.upper(), pc)
        elif isinstance(price_spec, list):
            for spec in price_spec:
                if isinstance(spec, dict):
                    candidates.append(spec.get("price"))
                    if not curr_symbol and isinstance(spec.get("priceCurrency"), str):
                        pc = spec["priceCurrency"].strip()
                        curr_symbol = CURRENCY_SYMBOL_MAP.get(pc.upper(), pc)

        for cand in candidates:
            if cand is not None and str(cand).strip() != "":
                try:
                    return _parse_price(cand), curr_symbol
                except Exception:
                    continue
        if curr_symbol:
            return None, curr_symbol
    return None, None


def _is_strikethrough_or_old_price(el) -> bool:
    """Return True if an HTML element represents a crossed-out/compare-at/irrelevant price."""
    old_pattern = re.compile(
        r'compare|old[-_]?price|was[-_]?price|strike|line[-_]?through|original[-_]?price|list[-_]?price|rrp|msrp|cross|price[-_]?item--regular',
        re.I,
    )
    skip_ancestors = {"del", "s", "strike", "header", "footer", "nav"}
    node = el
    for depth in range(5):
        if node is None or not getattr(node, "name", None):
            break
        tag_name = node.name.lower()
        if tag_name in skip_ancestors:
            return True
        if tag_name in ("script", "style", "noscript", "template"):
            return True
        cls = " ".join(node.get("class", []) or [])
        el_id = node.get("id") or ""
        # Check for cart drawer / recommendation / related product containers
        if re.search(r'cart[-_]?drawer|mini[-_]?cart|related[-_]?product|upsell|recommend|cross[-_]?sell|free[-_]?shipping', f"{cls} {el_id}", re.I):
            return True
        # Only reject price--regular if element itself looks like a compare/old price or is wrapped in a sale container
        if old_pattern.search(cls):
            if "price-item--regular" in cls.lower():
                # In Shopify Dawn theme, price--on-sale wraps the crossed-out regular price
                parent = el.find_parent(class_=re.compile(r'price--on-sale|price__sale', re.I))
                if parent is not None:
                    return True
            else:
                return True
        if depth > 0 and tag_name == "body":
            break
        node = node.parent
    return False


def _extract_shopify_meta_price(soup: BeautifulSoup) -> float | None:
    """Extract price strictly from confirmed Shopify cent-based product JSON metadata."""
    # 1. Dedicated Shopify product JSON script tags (prices are strings like "5500.00" or cent ints)
    for script in soup.find_all("script", type="application/json"):
        text = (script.string or "").strip()
        if not text or len(text) > 500_000:
            continue
        attrs_str = " ".join(f"{k}={v}" for k, v in script.attrs.items()).lower()
        if not any(k in attrs_str for k in ("productjson", "product-json", "data-product")):
            continue
        try:
            data = json.loads(text)
            if isinstance(data, dict) and isinstance(data.get("variants"), list) and data["variants"]:
                variant = data["variants"][0]
                raw_price = variant.get("price") or data.get("price")
                if isinstance(raw_price, int) and raw_price >= 100:
                    return raw_price / 100.0
                if isinstance(raw_price, (str, float)):
                    return _parse_price(raw_price)
        except Exception:
            continue

    # 2. ShopifyAnalytics `var meta = {"product":{"id":...,"variants":[{"price":550000,...}]}};`
    for script in soup.find_all("script"):
        text = script.string or ""
        if not text or ("ShopifyAnalytics" not in text and "var meta =" not in text):
            continue
        if len(text) > 200_000:
            continue
        # Only parse confirmed var meta = {...} JSON objects containing "product" and "variants"
        for match in re.finditer(r'var\s+meta\s*=\s*(\{.*?\});', text, re.S):
            try:
                meta_obj = json.loads(match.group(1))
                product_obj = meta_obj.get("product") if isinstance(meta_obj, dict) else None
                if isinstance(product_obj, dict):
                    variants = product_obj.get("variants")
                    if isinstance(variants, list) and variants and isinstance(variants[0], dict):
                        raw_p = variants[0].get("price")
                        if isinstance(raw_p, int) and raw_p >= 100:
                            price = raw_p / 100.0
                            if 1 <= price <= 100_000_000:
                                return price
            except Exception:
                continue
    return None


def _extract_from_soup(soup: BeautifulSoup, url: str) -> dict:
    """Extract price, title, image_url, currency_symbol from a parsed BeautifulSoup object.
    Supports: OG/meta tags, JSON-LD (@graph/AggregateOffer), HTML CSS selectors,
    Shopify embedded product metadata, and safe script regex fallback.
    """
    result = {"price": None, "title": None, "image_url": None, "currency_symbol": None}

    # ── Currency ───────────────────────────────────────────────────────────────
    meta_curr = (
        soup.find("meta", property="product:price:currency")
        or soup.find("meta", property="og:price:currency")
        or soup.find("meta", attrs={"itemprop": "priceCurrency"})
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

    # ── Price ─ Strategy 1: Structured meta tags ──────────────────────────────
    for meta_attrs in (
        {"property": "product:price:amount"},
        {"property": "og:price:amount"},
        {"itemprop": "price"},
        {"name": "twitter:data1"},
    ):
        meta_price = soup.find("meta", attrs=meta_attrs)
        if meta_price and meta_price.get("content"):
            content = meta_price["content"].strip()
            # For twitter:data1, only accept it if it looks like a price (contains a digit)
            if meta_attrs.get("name") == "twitter:data1" and not re.search(r'(?:rs|pkr|usd|inr|eur|gbp|aed|[\$€£₹])\s*\d|\d+\.\d{2}', content, re.I):
                continue
            try:
                result["price"] = _parse_price(content)
                break
            except Exception:
                pass

    # ── Price ─ Strategy 2: JSON-LD structured data (supports @graph & AggregateOffer) ─
    product_nodes: list[dict] = []
    other_nodes: list[dict] = []
    for script in soup.find_all("script", type="application/ld+json"):
        raw = (script.string or "").strip()
        if not raw:
            continue
        try:
            data = json.loads(raw)
        except Exception:
            continue
        for node in _flatten_json_ld(data):
            node_type = node.get("@type", "")
            types = [t.lower() for t in (node_type if isinstance(node_type, list) else [node_type]) if isinstance(t, str)]
            if any("product" in t for t in types):
                product_nodes.append(node)
            elif node.get("offers"):
                other_nodes.append(node)

    for item in product_nodes + other_nodes:
        if not result["image_url"] and item.get("image"):
            result["image_url"] = _clean_image_url(item.get("image"))
        if not result["title"] and (item.get("name") or item.get("title")):
            result["title"] = str(item.get("name") or item.get("title")).strip()
        price, curr_sym = _extract_offer_price_and_currency(item.get("offers"))
        if curr_sym and not result["currency_symbol"]:
            result["currency_symbol"] = curr_sym
        if price is not None and result["price"] is None:
            result["price"] = price

    # ── Price ─ Strategy 3: Confirmed Shopify embedded product metadata ───────
    if result["price"] is None:
        shopify_price = _extract_shopify_meta_price(soup)
        if shopify_price is not None:
            result["price"] = shopify_price

    # ── Price ─ Strategy 3.5: Explicit visible sale price override ──────────
    # Many Shopify/e-commerce themes keep the regular/compare-at price in
    # og:price:amount or JSON-LD while rendering the discounted sale price in
    # .price-item--sale / .sale-price / .special-price. Prefer the visible
    # active sale price when present and lower than the meta/JSON-LD price.
    sale_selectors = [
        {"class": re.compile(r'price-item--sale|price--sale|\bsale[-_]?price\b|\bspecial[-_]?price\b|\bfinal[-_]?price\b|pdp-price_color_orange', re.I)},
    ]
    for sel in sale_selectors:
        for el in soup.find_all(attrs=sel):
            if _is_strikethrough_or_old_price(el):
                continue
            text = el.get("content") or el.get("data-price") or el.get_text(" ", strip=True)
            if not text:
                continue
            if re.search(r'%\s*off|free\s+shipping|save\s+\d', text, re.I) and not re.search(r'rs|pkr|usd|inr|[\$€£₹]', text, re.I):
                continue
            try:
                sale_val = _parse_price(text)
                if sale_val > 0 and (result["price"] is None or (sale_val < result["price"] and sale_val >= result["price"] * 0.15)):
                    result["price"] = sale_val
                    break
            except Exception:
                continue
        if result["price"] is not None:
            break

    # ── Price ─ Strategy 4: Common HTML & CSS selectors (sale/current first) ──
    if result["price"] is None:
        price_selectors = [
            # Sale / final / active price selectors first
            {"class": re.compile(r'price-item--sale|final[-_]?price|sale[-_]?price|special[-_]?price|current[-_]?price|offer[-_]?price|selling[-_]?price|pdp-price_color_orange|pdp-price_type_normal|pdp-price|product[-_]+price', re.I)},
            {"id": re.compile(r'^price$|pdpPrice|ProductPrice|product-price', re.I)},
            {"itemprop": "price"},
            # Generic price selectors fallback
            {"class": re.compile(r'price-item|price-box|price--regular|woocommerce-Price-amount|product_price|\bmoney\b', re.I)},
            {"data-product-price": True},
            {"data-price": True},
        ]
        for sel in price_selectors:
            elements = soup.find_all(attrs=sel)
            for el in elements:
                if _is_strikethrough_or_old_price(el):
                    continue
                # For Shopify Dawn sale block, prefer inner sale price over container text
                text = (
                    el.get("content")
                    or el.get("data-product-price")
                    or el.get("data-price")
                    or el.get_text(" ", strip=True)
                )
                if not text:
                    continue
                # Skip strings that look like shipping promos or percentages only
                if re.search(r'%\s*off|free\s+shipping|save\s+\d', text, re.I) and not re.search(r'rs|pkr|usd|inr|[\$€£₹]', text, re.I):
                    continue
                try:
                    parsed = _parse_price(text)
                    if parsed > 0:
                        result["price"] = parsed
                        break
                except Exception:
                    continue
            if result["price"] is not None:
                break

    # ── Price ─ Strategy 5: Safe script regex fallback (NO /100 division!) ────
    if result["price"] is None:
        for script in soup.find_all("script"):
            text = script.string or ""
            if not text or len(text) > 100_000:
                continue
            matches = re.findall(
                r'(?:currentPrice|salePrice|discountedPrice|finalPrice|sellingPrice|regular_price|sale_price|__PRODUCT_PRICE__|pdt_price)["\']?\s*[:=]\s*["\']?\s*([\d,]+(?:\.\d+)?)',
                text,
                re.I,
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


async def _safe_http_get(
    url: str,
    headers: dict,
    timeout: float = 15.0,
    cookies: dict | None = None,
) -> tuple[int | None, str | None, bytes | None]:
    """Perform an SSRF-safe GET with manual redirect validation and response size cap."""
    current_url = validate_product_url(url)
    async with httpx.AsyncClient(follow_redirects=False, cookies=cookies) as client:
        for _ in range(MAX_REDIRECTS + 1):
            async with client.stream("GET", current_url, headers=headers, timeout=timeout) as resp:
                if resp.status_code in (301, 302, 303, 307, 308):
                    location = resp.headers.get("location")
                    if not location:
                        return resp.status_code, resp.headers.get("content-encoding"), None
                    next_url = urljoin(current_url, location)
                    current_url = validate_product_url(next_url)
                    continue

                enc = resp.headers.get("content-encoding")
                if resp.status_code >= 400:
                    return resp.status_code, enc, None

                chunks = []
                total = 0
                async for chunk in resp.aiter_bytes():
                    total += len(chunk)
                    if total > MAX_RESPONSE_BYTES:
                        raise ValueError("Response exceeded maximum allowed size.")
                    chunks.append(chunk)
                return resp.status_code, enc, b"".join(chunks)

    raise ValueError("Too many redirects.")


async def _scrape_shopify_json(url: str, expected_currency: str | None = None) -> dict:
    """For Shopify product URLs (/products/<handle>), fetch the public .json endpoint."""
    result = {"price": None, "title": None, "image_url": None, "currency_symbol": None}
    parsed = urlparse(url)
    if "/products/" not in parsed.path:
        return result
    curr_code, country_code = _resolve_target_locale(url, expected_currency)
    json_url = f"{parsed.scheme}://{parsed.netloc}{parsed.path.rstrip('/')}.json?currency={curr_code}&country={country_code}"
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept": "application/json",
    }
    cookies = {"cart_currency": curr_code, "localization": country_code}
    try:
        status, _, body = await _safe_http_get(json_url, headers=headers, timeout=10.0, cookies=cookies)
        if status != 200 or not body:
            return result
        payload = json.loads(body)
        product = payload.get("product") if isinstance(payload, dict) else None
        if not isinstance(product, dict):
            return result
        result["title"] = product.get("title")
        img = product.get("image")
        if isinstance(img, dict):
            result["image_url"] = _clean_image_url(img.get("src"))
        elif isinstance(product.get("images"), list) and product["images"]:
            result["image_url"] = _clean_image_url(product["images"][0].get("src"))
        variants = product.get("variants") or []
        if variants and isinstance(variants[0], dict) and variants[0].get("price"):
            result["price"] = _parse_price(variants[0]["price"])
        print(f"[Scraper][ShopifyJSON] price={result['price']} image={'yes' if result['image_url'] else 'no'} title={result['title']}")
    except Exception as e:
        print(f"[Scraper][ShopifyJSON] Error: {e}")
    return result


def _find_windows_playwright_exe() -> str | None:
    """Dynamically locate an installed Playwright Chromium binary on Windows."""
    import glob
    import os

    base = os.path.join(os.environ.get("LOCALAPPDATA", ""), "ms-playwright")
    if not os.path.isdir(base):
        return None
    patterns = [
        os.path.join(base, "chromium_headless_shell-*", "*", "chrome-headless-shell.exe"),
        os.path.join(base, "chromium-*", "*", "chrome.exe"),
    ]
    for pattern in patterns:
        matches = sorted(glob.glob(pattern), reverse=True)
        if matches:
            return matches[0]
    return None


async def _scrape_with_playwright(url: str, expected_currency: str | None = None) -> dict:
    """Use headless Chromium to render JS-heavy pages and extract data.
    Works on both Linux (Render) and Windows (local dev).
    """
    import os
    from playwright.async_api import async_playwright

    result = {"price": None, "title": None, "image_url": None, "currency_symbol": None}

    args = [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
    ]

    launch_kwargs: dict = dict(headless=True, args=args)

    try:
        async with async_playwright() as p:
            try:
                browser = await p.chromium.launch(**launch_kwargs)
            except Exception as launch_err:
                if os.name == "nt":
                    exe = _find_windows_playwright_exe()
                    if exe:
                        launch_kwargs["executable_path"] = exe
                        browser = await p.chromium.launch(**launch_kwargs)
                    else:
                        raise launch_err
                else:
                    raise launch_err

            context = await browser.new_context(
                user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
                viewport={"width": 1280, "height": 800},
            )
            curr_code, country_code = _resolve_target_locale(url, expected_currency)
            parsed_u = urlparse(url)
            if parsed_u.hostname:
                try:
                    await context.add_cookies([
                        {"name": "cart_currency", "value": curr_code, "domain": parsed_u.hostname, "path": "/"},
                        {"name": "localization", "value": country_code, "domain": parsed_u.hostname, "path": "/"},
                    ])
                except Exception:
                    pass
            page = await context.new_page()

            async def _safe_route(route):
                req_url = route.request.url
                # Abort heavy assets to speed up loading
                if re.search(r"\.(?:png|jpe?g|gif|svg|ico|woff2?|ttf|mp4|webm)(?:\?|$)", req_url, re.I):
                    await route.abort()
                    return
                try:
                    validate_product_url(req_url, resolve_dns=True)
                except ValueError:
                    await route.abort()
                    return
                await route.continue_()

            await page.route("**/*", _safe_route)
            safe_url = validate_product_url(url)
            resp = await page.goto(safe_url, wait_until="domcontentloaded", timeout=45000)
            status = resp.status if resp else None
            try:
                await page.wait_for_load_state("networkidle", timeout=8000)
            except Exception:
                await page.wait_for_timeout(2500)
            html = await page.content()
            await browser.close()

            soup = BeautifulSoup(html, "html.parser")
            result = _extract_from_soup(soup, safe_url)
            print(f"[Scraper][Playwright] status={status} price={result['price']} image={'yes' if result['image_url'] else 'no'} title={result['title']}")
    except Exception as e:
        print(f"[Scraper][Playwright] Error: {e!r}")
    return result


async def _scrape_with_httpx(url: str, expected_currency: str | None = None) -> dict:
    """Fast HTTP-only scrape — works for server-side rendered pages."""
    # Do NOT send Accept-Encoding: br because brotli is not installed;
    # let httpx advertise only encodings it can decompress (gzip, deflate).
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Connection": "keep-alive",
        "Upgrade-Insecure-Requests": "1",
    }
    curr_code, country_code = _resolve_target_locale(url, expected_currency)
    cookies = {"cart_currency": curr_code, "localization": country_code}
    result = {"price": None, "title": None, "image_url": None, "currency_symbol": None}
    try:
        status, enc, body = await _safe_http_get(url, headers=headers, timeout=15.0, cookies=cookies)
        if status is None or status >= 400 or not body:
            print(f"[Scraper][httpx] status={status} encoding={enc} url={url}")
            return result
        soup = BeautifulSoup(body, "html.parser")
        result = _extract_from_soup(soup, url)
        print(f"[Scraper][httpx] status={status} encoding={enc} price={result['price']} image={'yes' if result['image_url'] else 'no'} title={result['title']}")
    except Exception as e:
        print(f"[Scraper][httpx] Error: {e}")
    return result


def _merge_scrape_results(primary: dict, fallback: dict) -> dict:
    if primary["price"] is None and fallback["price"] is not None:
        primary["price"] = fallback["price"]
    if not primary["image_url"] and fallback["image_url"]:
        primary["image_url"] = fallback["image_url"]
    if not primary["title"] and fallback["title"]:
        primary["title"] = fallback["title"]
    if not primary["currency_symbol"] and fallback["currency_symbol"]:
        primary["currency_symbol"] = fallback["currency_symbol"]
    return primary


async def scrape_product_data(url: str, expected_currency: str | None = None) -> dict:
    """
    Scrapes a product page using a multi-stage approach:
    1. Fast httpx HTML scrape (SSR pages)
    2. Shopify public .json endpoint fallback (for /products/<handle> URLs)
    3. Playwright headless Chromium fallback (for JS-rendered SPAs like Daraz)
    """
    # Always validate URL before any outbound network request (SSRF protection)
    safe_url = validate_product_url(url)

    # Stage 1: Try fast HTTP scrape
    result = await _scrape_with_httpx(safe_url, expected_currency=expected_currency)

    # Stage 2: If Shopify product URL and still missing price/image, try .json endpoint
    if (result["price"] is None or not result["image_url"]) and "/products/" in urlparse(safe_url).path:
        shopify_result = await _scrape_shopify_json(safe_url, expected_currency=expected_currency)
        result = _merge_scrape_results(result, shopify_result)

    # Stage 3: If we still have no price OR no image, use Playwright
    if result["price"] is None or not result["image_url"]:
        print(f"[Scraper] incomplete (price={result['price']}, image={bool(result['image_url'])}), trying Playwright...")
        pw_result = await _scrape_with_playwright(safe_url, expected_currency=expected_currency)
        result = _merge_scrape_results(result, pw_result)

    # Final currency fallback
    if not result["currency_symbol"]:
        result["currency_symbol"] = expected_currency or _guess_currency_from_url(safe_url)

    return result


# Keep backward-compatible alias used by the scheduler
async def scrape_price(url: str, expected_currency: str | None = None):
    """Returns just the price float (or None) without wasting time on Playwright if price is already found."""
    data = await scrape_price_and_currency(url, expected_currency=expected_currency)
    return data["price"]


async def scrape_price_and_currency(url: str, expected_currency: str | None = None) -> dict:
    """Returns {'price': float|None, 'currency_symbol': str|None} with target-locale cookies."""
    safe_url = validate_product_url(url)

    # Stage 1: Fast HTTP HTML scrape
    result = await _scrape_with_httpx(safe_url, expected_currency=expected_currency)
    if result["price"] is not None:
        return {"price": result["price"], "currency_symbol": result["currency_symbol"]}

    # Stage 2: Shopify public .json endpoint
    if "/products/" in urlparse(safe_url).path:
        shopify_result = await _scrape_shopify_json(safe_url, expected_currency=expected_currency)
        if shopify_result["price"] is not None:
            return {
                "price": shopify_result["price"],
                "currency_symbol": expected_currency or _guess_currency_from_url(safe_url),
            }

    # Stage 3: Playwright headless Chromium fallback
    pw_result = await _scrape_with_playwright(safe_url, expected_currency=expected_currency)
    return {"price": pw_result["price"], "currency_symbol": pw_result["currency_symbol"]}


async def check_prices(db: Session, user_id: int | None = None) -> dict:
    """
    Re-scrapes all active products (or a single user's active products).
    Sends an email & push alert if:
    1. The price drops below the previous recorded current_price, OR
    2. The price reaches or falls below the user's target_price.
    """
    query = db.query(models.Product).filter(models.Product.is_active == True)
    if user_id is not None:
        query = query.filter(models.Product.user_id == user_id)
    products = query.all()

    checked = 0
    updated = 0
    drops = 0

    for product in products:
        checked += 1
        expected_sym = getattr(product, "currency_symbol", None) or "Rs"
        try:
            scraped = await scrape_price_and_currency(product.url, expected_currency=expected_sym)
            new_price = scraped.get("price")
            scraped_sym = scraped.get("currency_symbol")
        except Exception as e:
            print(f"[Scraper] Error scraping product {product.id} ({product.url}): {e}")
            continue
        if new_price is None:
            print(f"[Scraper] No price found for product {product.id} ({product.url})")
            continue

        # Guard 1: Reject foreign-currency conversions (e.g. Render US IP returning USD "$" for an "Rs" product)
        if scraped_sym and expected_sym and scraped_sym != expected_sym:
            print(
                f"[Scraper] Skipping product {product.id}: currency mismatch "
                f"(expected {expected_sym}, got {scraped_sym} {new_price})"
            )
            continue

        # Guard 2: Reject implausible >90% single-step drops against initial_price (geolocation/cent glitch)
        baseline = product.initial_price or product.current_price
        if baseline and baseline > 0 and new_price < baseline * 0.1:
            print(
                f"[Scraper] Skipping product {product.id}: implausible drop "
                f"{baseline} -> {new_price} (likely currency/geolocation mismatch)"
            )
            continue

        prev_price = product.current_price
        price_dropped = prev_price is not None and new_price < prev_price
        target_hit = product.target_price is not None and new_price <= product.target_price

        # Trigger notification if price dropped OR if target price was hit for the first time
        if price_dropped or (prev_price is None and target_hit):
            drops += 1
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
        if product.current_price != new_price:
            updated += 1
        product.current_price = new_price
        db.commit()

    print(f"[Scheduler] Price check complete: checked={checked}, updated={updated}, drops={drops}")
    return {"checked": checked, "updated": updated, "drops": drops}

