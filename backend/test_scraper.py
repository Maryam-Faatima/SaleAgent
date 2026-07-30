import asyncio
import os
from playwright.async_api import async_playwright
from bs4 import BeautifulSoup
import json, sys

async def test():
    headless_exe = os.path.join(
        os.environ.get('LOCALAPPDATA', ''),
        'ms-playwright', 'chromium_headless_shell-1228',
        'chrome-headless-shell-win64', 'chrome-headless-shell.exe'
    )
    
    url = 'https://sowears.net/products/lyric-swirl-twirl-beige-co-ord-set'
    print(f'Testing: {url}')
    
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            executable_path=headless_exe,
            args=['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
        )
        context = await browser.new_context(
            user_agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        )
        page = await context.new_page()
        resp = await page.goto(url, wait_until='domcontentloaded', timeout=25000)
        print('HTTP status:', resp.status)
        await page.wait_for_timeout(3000)
        html = await page.content()
        await browser.close()

    soup = BeautifulSoup(html, 'html.parser')
    og_title = soup.find('meta', property='og:title')
    og_image = soup.find('meta', property='og:image')
    og_price = soup.find('meta', property='product:price:amount')
    title_tag = soup.find('title')
    
    print('title:', (title_tag.text.strip()[:100] if title_tag else None))
    print('og:title:', (og_title['content'][:100] if og_title else None))
    print('og:image:', ('YES - ' + og_image['content'][:100] if og_image else 'None'))
    print('og:price:', (og_price['content'] if og_price else None))
    
    scripts = soup.find_all('script', type='application/ld+json')
    print('JSON-LD scripts:', len(scripts))
    for s in scripts[:5]:
        try:
            d = json.loads(s.string or '')
            items = d if isinstance(d, list) else [d]
            for item in items:
                if isinstance(item, dict):
                    t = item.get('@type', '')
                    offers = item.get('offers')
                    img = item.get('image')
                    print(f'  type={t}, offers={bool(offers)}, image={bool(img)}')
                    if offers:
                        offer = offers if isinstance(offers, dict) else (offers[0] if offers else {})
                        print(f'    price={offer.get("price")}, currency={offer.get("priceCurrency")}')
                    if img:
                        print(f'    image={str(img)[:80]}')
        except Exception as e:
            print(f'  parse error: {e}')

asyncio.run(test())
