"""Google Lens visual matches through SerpApi, parsed like the Product Finder (pf/lens.py)."""
import httpx

from ..config import get_settings
from .base import ProviderError, retrying

URL = "https://serpapi.com/search.json"
TIMEOUT = 30.0
COST_PER_SEARCH = 0.015  # estimate (paid plans ≈ $15 per 1,000 searches); free plan = 250/month


def parse_lens(data: dict) -> list[dict]:
    """visual_matches → store rows (column names of store_results), priced shops first."""
    out = []
    for x in data.get("visual_matches") or []:
        p = x.get("price") or {}
        out.append({
            "title": (x.get("title") or "")[:160],
            "url": x.get("link"),
            "shop": x.get("source") or "",
            "shop_icon": x.get("source_icon"),
            "image_url": x.get("thumbnail") or x.get("image"),
            "price_text": p.get("value"),
            "price_value": p.get("extracted_value"),
            "currency": p.get("currency"),
            "in_stock": x.get("in_stock"),
        })
    out.sort(key=lambda o: o["price_value"] is None)  # priced first, Google's order otherwise
    return out


async def lens(image_url: str, country: str) -> list[dict]:
    params = {"engine": "google_lens", "url": image_url, "country": country,
              "api_key": get_settings().serpapi_key.get_secret_value()}
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            async for attempt in retrying():
                with attempt:
                    r = await client.get(URL, params=params)
                    r.raise_for_status()
        data = r.json()
    except (httpx.HTTPError, ValueError) as e:  # never echo the URL: it holds the key
        raise ProviderError("serpapi") from e
    if data.get("error"):
        if "hasn't returned any results" in str(data["error"]).lower():
            return []
        raise ProviderError("serpapi")
    return parse_lens(data)
