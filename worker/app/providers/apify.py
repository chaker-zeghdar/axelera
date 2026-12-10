"""Apify: supplier image search (1688 / Alibaba / AliExpress) and supplier product details.

The actors, their inputs and the parsers are the Product Finder's (pf/suppliers.py,
pf/details.py), chosen after a side-by-side test on 2026-12-10. Only the output changes: rows
named like the supplier_offers / supplier_offer_details columns.

The actors need a public image URL ending in .jpg (1688 returns nothing otherwise) and refuse
some hosts, so the photo is put in an Apify key-value store readable by link for the duration
of the search, then deleted.
"""
import asyncio
import secrets

import httpx

from ..config import get_settings
from .base import ProviderError, retrying

API = "https://api.apify.com/v2"
STORE_NAME = "product-finder-uploads"
PER_SITE = 30
RUN_TIMEOUT_S = 240
SITES = ("1688", "alibaba", "aliexpress")

# Measured cost per call (Product Finder notes, 2026-12-10); Apify's run-sync answer has no price.
SEARCH_COST = {"1688": 0.006, "alibaba": 0.005, "aliexpress": 0.020}
DETAILS_COST = {"1688": 0.005, "alibaba": 0.005, "aliexpress": 0.008}

_store_id: str | None = None


def _token() -> str:
    return get_settings().apify_token.get_secret_value()


# ---------------------------------------------------------------- transport

async def _store(client: httpx.AsyncClient) -> str:
    global _store_id
    if not _store_id:
        t = {"token": _token()}
        r = await client.post(f"{API}/key-value-stores", params={**t, "name": STORE_NAME})
        r.raise_for_status()
        st = r.json()["data"]
        if st.get("generalAccess") != "ANYONE_WITH_ID_CAN_READ":
            await client.put(f"{API}/key-value-stores/{st['id']}", params=t,
                             json={"generalAccess": "ANYONE_WITH_ID_CAN_READ"})
        _store_id = st["id"]
    return _store_id


async def host(client: httpx.AsyncClient, jpg: bytes) -> str:
    """Public link to the photo (key ends in .jpg: some actors need it)."""
    key = "q-" + secrets.token_urlsafe(16).replace("_", "x").replace("-", "y") + ".jpg"
    url = f"{API}/key-value-stores/{await _store(client)}/records/{key}"
    r = await client.put(url, params={"token": _token()}, content=jpg, headers={"Content-Type": "image/jpeg"})
    r.raise_for_status()
    return url


async def unhost(client: httpx.AsyncClient, url: str) -> None:
    try:
        await client.delete(url, params={"token": _token()})
    except httpx.HTTPError:
        pass


async def run_actor(client: httpx.AsyncClient, actor: str, body: dict) -> list[dict]:
    """Run an actor and return its dataset items (notices and errors dropped)."""
    async for attempt in retrying():
        with attempt:
            r = await client.post(
                f"{API}/acts/{actor}/run-sync-get-dataset-items",
                params={"token": _token(), "timeout": RUN_TIMEOUT_S, "clean": "true"},
                json=body,
                timeout=RUN_TIMEOUT_S + 60,
            )
            r.raise_for_status()
    return [x for x in r.json() if isinstance(x, dict) and x.get("type") not in ("notice", "error")]


# ---------------------------------------------------------------- supplier search (pf/suppliers.py)

def _num(x):
    try:
        return round(float(x), 2)
    except (TypeError, ValueError):
        return None


def _int(x):
    try:
        return None if x in (None, "") else int(float(x))
    except (TypeError, ValueError):
        return None


def _p1688(it):
    sup = it.get("supplier") or {}
    return {
        "title": it.get("titleEn") or it.get("title"),
        "price": _num(it.get("priceUsd")),
        "moq": it.get("minOrderQuantity"),
        "sold": it.get("soldCount"),
        "image": it.get("image"),
        "url": it.get("detailUrl"),
        "supplier": sup.get("companyName") or sup.get("loginId") or "",
        "supplierUrl": sup.get("shopUrl") or "",
        "location": " ".join(x for x in (sup.get("province"), sup.get("city")) if x) or "CN",
        "years": sup.get("yearsOnPlatform"),
        "badge": sup.get("bizTypeEn") or "",
        "images": [u for u in [it.get("image")] + (it.get("images") or []) if u][:8],
        "specs": [(a.get("name"), a.get("value")) for a in (it.get("attributesEn") or [])][:12],
        "similarity": it.get("similarityScore"),
        "factoryInspected": sup.get("factoryInspection"),
    }


def _palibaba(it):
    lo, hi = _num(it.get("priceMin")), _num(it.get("priceMax"))
    return {
        "title": it.get("title"),
        "price": lo,
        "priceMax": hi if hi and hi != lo else None,
        "moq": it.get("minOrderQuantity"),
        "sold": it.get("soldCount"),
        "image": it.get("imageUrl"),
        "url": it.get("productUrl"),
        "supplier": it.get("supplierName") or "",
        "supplierUrl": it.get("supplierUrl") or "",
        "location": it.get("supplierCountry") or "",
        "years": it.get("supplierYears"),
        "badge": "verified" if it.get("verifiedSupplier") else "",
        "images": (it.get("images") or [it.get("imageUrl")])[:8],
        "rating": it.get("reviewScore"), "reviews": it.get("reviewCount"),
        "serviceScore": it.get("supplierServiceScore"), "onTimeScore": it.get("onTimeDeliveryScore"),
        "tradeAssurance": it.get("tradeAssurance"), "contactUrl": it.get("contactSupplierUrl"),
    }


def _paliexpress(it):
    return {
        "title": it.get("title"),
        "price": _num(it.get("price")),
        "moq": 1,
        "sold": it.get("sold"),
        "image": it.get("image"),
        "url": it.get("url"),
        "supplier": "",
        "supplierUrl": "",
        "location": "",
        "years": None,
        "badge": "Choice" if it.get("isChoice") else "",
        "images": [it.get("image")] if it.get("image") else [],
        "originalPrice": _num(it.get("originalPrice")), "discount": it.get("discountPercent"),
        "rating": it.get("rating"), "sellingPoints": it.get("sellingPoints") or [],
        "launched": it.get("launchedAt"),
    }


SEARCH_TOOLS = {
    "1688": ("topapi~1688-image-search-scraper",
             lambda u: {"imageUrls": [u], "maxResultsPerImage": PER_SITE, "maxItems": PER_SITE}, _p1688),
    "alibaba": ("apimy~alibaba-image-search-scraper",
                lambda u: {"imageUrls": [u], "maxItemsPerImage": PER_SITE, "currency": "USD"}, _palibaba),
    "aliexpress": ("piotrv1001~aliexpress-image-search-scraper",
                   lambda u: {"imageUrls": [u], "maxResultsPerImage": PER_SITE, "currency": "USD"}, _paliexpress),
}

_OFFER_KEYS = {"title", "price", "priceMax", "originalPrice", "discount", "moq", "sold", "rating", "reviews",
               "supplier", "supplierUrl", "location", "years", "badge", "similarity", "image", "images",
               "specs", "url", "currency"}


def offer_row(site: str, rank: int, o: dict) -> dict:
    """Old offer dict → supplier_offers columns (anything else goes to `extra`)."""
    extra = {k: v for k, v in o.items() if k not in _OFFER_KEYS and v not in (None, "", [])}
    images = o.get("images") or ([o["image"]] if o.get("image") else None)
    return {
        "site": site, "rank": rank, "product_url": o["url"], "title": o.get("title"),
        "price_usd": _num(o.get("price")), "price_max_usd": _num(o.get("priceMax")),
        "original_price_usd": _num(o.get("originalPrice")), "discount_pct": _int(o.get("discount")),
        "moq": _int(o.get("moq")), "sold": _int(o.get("sold")), "rating": _num(o.get("rating")),
        "reviews": _int(o.get("reviews")), "supplier_name": o.get("supplier") or None,
        "supplier_url": o.get("supplierUrl") or None, "supplier_location": o.get("location") or None,
        "supplier_years": _int(o.get("years")), "badge": o.get("badge") or None,
        "similarity": _num(o.get("similarity")), "images": images or None,
        "specs": [list(s) for s in o["specs"]] if o.get("specs") else None,
        "extra": extra or None,
    }


async def search_site(client: httpx.AsyncClient, image_url: str, site: str) -> list[dict]:
    actor, make_input, parse = SEARCH_TOOLS[site]
    try:
        items = await run_actor(client, actor, make_input(image_url))
    except (httpx.HTTPError, ValueError) as e:  # never echo the URL: it holds the token
        raise ProviderError("apify") from e
    offers = [o for o in (parse(it) for it in items) if o.get("url")][:PER_SITE]
    return [offer_row(site, rank, o) for rank, o in enumerate(offers, 1)]


async def search_suppliers(jpg: bytes, sites: list[str]) -> dict[str, list[dict] | ProviderError]:
    """{site: rows} for each site; a site that failed maps to its ProviderError."""
    async with httpx.AsyncClient(timeout=60) as client:
        try:
            url = await host(client, jpg)
        except httpx.HTTPError as e:
            raise ProviderError("apify") from e
        try:
            results = await asyncio.gather(*(search_site(client, url, s) for s in sites), return_exceptions=True)
        finally:
            await unhost(client, url)
    out = {}
    for site, res in zip(sites, results):
        if isinstance(res, ProviderError):
            out[site] = res
        elif isinstance(res, BaseException):
            out[site] = ProviderError("apify")
        else:
            out[site] = res
    return out


# ---------------------------------------------------------------- product details (pf/details.py)

DETAILS_TOOLS = {
    "1688": ("blueskyscraper~1688-product-details-scraper",
             lambda u: {"mode": "details", "productUrls": [u], "maxItems": 1}),
    "alibaba": ("piotrv1001~alibaba-product-details-scraper", lambda u: {"productUrls": [{"url": u}], "maxItems": 1}),
    "aliexpress": ("piotrv1001~aliexpress-product-details-scraper",
                   lambda u: {"productUrls": [{"url": u}], "maxItems": 1, "currency": "USD", "shipTo": "US"}),
}


def _variants(props, name_key="name", values_key="values"):
    out = []
    for p in props or []:
        vals = [v.get("name") if isinstance(v, dict) else v for v in (p.get(values_key) or [])]
        out.append({"name": p.get(name_key), "values": [v for v in vals if v][:40]})
    return out


def _n1688(x):
    tiers = [{"min": t.get("minQuantity") or t.get("min"), "price": t.get("priceUsd") or t.get("price")}
             for t in (x.get("priceTiers") or [])]
    if not tiers and x.get("priceMinUsd"):
        tiers = [{"min": x.get("minOrder"), "price": x.get("priceMinUsd"), "priceMax": x.get("priceMaxUsd")}]
    rs = x.get("reviewSummary") or {}
    return {
        "title": x.get("titleEn") or x.get("title"),
        "images": (x.get("images") or [])[:12], "video": x.get("videoUrl"),
        "tiers": tiers, "moq": x.get("minOrder"), "unit": x.get("unitEn") or x.get("unit"),
        "variants": [{"name": k, "values": v[:40]} for k, v in (x.get("variantsEn") or {}).items()],
        "skuCount": x.get("skuCount"), "stock": x.get("stock"), "sold": x.get("soldCount"),
        "specs": [(a.get("name"), a.get("value")) for a in (x.get("attributesEn") or x.get("attributes") or [])][:30],
        "shipping": [{"method": x.get("shipsFromEn") or x.get("shipsFrom"), "note": x.get("shippingPromiseEn")}]
        if x.get("shipsFromEn") or x.get("shipsFrom") else [],
        "services": x.get("servicesEn") or [],
        "supplier": {"name": x.get("supplierName"), "url": x.get("supplierUrl"),
                     "type": "factory dealer" if x.get("factoryDealer") else "", "country": "CN"},
        "reviews": {"rating": rs.get("rating"), "count": rs.get("reviewCount"),
                    "latest": [r.get("text") for r in (rs.get("latestReviews") or [])[:5] if r.get("text")]},
    }


def _nalibaba(x):
    s = x.get("supplier") or {}
    return {
        "title": x.get("title"),
        "images": (x.get("images") or [])[:12], "video": x.get("video"),
        "tiers": [{"min": t.get("minQuantity"), "max": t.get("maxQuantity"), "price": t.get("promotionPrice") or t.get("price")}
                  for t in (x.get("priceTiers") or [])],
        "moq": x.get("moq"), "unit": x.get("unit"),
        "variants": _variants(x.get("skuAttributes")), "skuCount": len(x.get("skus") or []),
        "stock": x.get("totalStock"), "sold": x.get("soldCount") or x.get("salesVolume"),
        "specs": [(a.get("name"), a.get("value")) for a in (x.get("attributes") or [])][:30],
        "shipping": [{"method": f"Lead time {lt.get('days')} days for {lt.get('minQuantity')}–{lt.get('maxQuantity') or '+'} pcs"}
                     for lt in (x.get("leadTime") or [])],
        "sample": x.get("sample"),
        "services": ["Trade Assurance"] if x.get("tradeAssurance") else [],
        "supplier": {"name": s.get("name"), "url": s.get("url"), "type": s.get("businessType"),
                     "years": s.get("yearsOnAlibaba"), "country": s.get("country")},
        "reviews": {"rating": x.get("rating"), "count": x.get("reviewCount"), "latest": []},
    }


def _pv(p):  # AliExpress gives prices as a number or {"min", "max"}
    return p.get("min") if isinstance(p, dict) else p


def _naliexpress(x):
    s = x.get("store") or {}
    skus = x.get("skus") or []
    return {
        "title": x.get("title"),
        "images": (x.get("images") or [])[:12], "video": x.get("video"),
        "tiers": [{"min": 1, "price": _pv(x.get("price")), "was": _pv(x.get("originalPrice"))}],
        "moq": 1, "unit": "piece",
        "variants": _variants(x.get("skuProperties")), "skuCount": len(skus),
        "stock": x.get("totalStock"), "sold": x.get("soldCount") or x.get("sold"),
        "specs": [(a.get("name"), a.get("value")) for a in (x.get("attributes") or [])][:30],
        "shipping": [{"method": (sh.get("method") or "").strip(), "fee": sh.get("fee"), "free": sh.get("freeShipping"),
                      "days": f"{sh.get('deliveryDaysMin')}–{sh.get('deliveryDaysMax')}" if sh.get("deliveryDaysMin") else None,
                      "from": sh.get("shipFrom")} for sh in (x.get("shipping") or [])[:4]],
        "services": x.get("coupons") or [],
        "supplier": {"name": s.get("name"), "url": s.get("url"), "type": "AliExpress store",
                     "country": s.get("country"), "rating": s.get("positiveRate"), "sold180": s.get("soldLast180Days")},
        "reviews": {"rating": x.get("rating"), "count": x.get("reviewCount"), "latest": []},
        "wishlist": x.get("wishlistCount"),
    }


NORMALIZE = {"1688": _n1688, "alibaba": _nalibaba, "aliexpress": _naliexpress}


def price_tiers(tiers) -> list[dict] | None:
    """Old {min, max, price} → the dashboard's PriceTier {min_qty, max_qty, price_usd}.
    A missing max is the next tier's min − 1 (open-ended for the last tier)."""
    clean = [(_int(t.get("min")) or 1, _int(t.get("max")), _num(t.get("price"))) for t in tiers or []]
    clean = sorted((t for t in clean if t[2] is not None), key=lambda t: t[0])
    out = []
    for i, (lo, hi, price) in enumerate(clean):
        if hi is None and i + 1 < len(clean):
            hi = clean[i + 1][0] - 1
        out.append({"min_qty": lo, "max_qty": hi, "price_usd": price})
    return out or None


def _days(text) -> tuple[int | None, int | None]:
    """'8–15' / '8-15' → (8, 15)."""
    import re

    nums = [int(n) for n in re.findall(r"\d+", str(text or ""))]
    return (nums[0], nums[-1]) if nums else (None, None)


def ui_variants(variants) -> list[dict] | None:
    """The dashboard reads variants as {name, options}."""
    out = [{"name": v.get("name"), "options": v.get("options") or v.get("values") or []}
           for v in variants or [] if isinstance(v, dict) and v.get("name")]
    return out or None


def ui_shipping(shipping) -> dict | None:
    """The dashboard shows one shipping line {method, days_min, days_max, cost_usd};
    every option the site gave is kept under `options`."""
    if isinstance(shipping, dict):
        return shipping
    opts = [o for o in shipping or [] if isinstance(o, dict)]
    if not opts:
        return None
    first = opts[0]
    lo, hi = _days(first.get("days"))
    fee = first.get("fee")
    return {"method": first.get("method") or first.get("note") or None, "days_min": lo, "days_max": hi,
            "cost_usd": 0.0 if first.get("free") else _num(fee if not isinstance(fee, dict) else fee.get("value")),
            "options": opts}


def ui_sample(sample) -> dict | None:
    if not isinstance(sample, dict):
        return None
    if "available" in sample:
        return sample
    price = _num(sample.get("price") or sample.get("priceUsd") or sample.get("samplePrice"))
    return {"available": True, "price_usd": price, **{k: v for k, v in sample.items() if k not in ("price",)}}


def ui_supplier(supplier) -> dict | None:
    if not isinstance(supplier, dict):
        return None
    return {**supplier, "location": supplier.get("location") or supplier.get("country")}


def details_row(site: str, url: str, d: dict) -> dict:
    services = d.get("services") or []
    return {
        "product_url": url, "site": site, "title": d.get("title"), "images": d.get("images") or None,
        "video_url": d.get("video"), "price_tiers": price_tiers(d.get("tiers")), "moq": _int(d.get("moq")),
        "unit": d.get("unit"), "variants": ui_variants(d.get("variants")), "sku_count": _int(d.get("skuCount")),
        "stock": _int(d.get("stock")), "sold": _int(d.get("sold")),
        "specs": [list(s) for s in d["specs"]] if d.get("specs") else None,
        "shipping": ui_shipping(d.get("shipping")), "sample": ui_sample(d.get("sample")),
        "services": [s if isinstance(s, str) else str(s) for s in services] or None,
        "supplier": ui_supplier(d.get("supplier")), "reviews": d.get("reviews"),
    }


async def product_details(site: str, url: str) -> dict:
    actor, make_input = DETAILS_TOOLS[site]
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            items = await run_actor(client, actor, make_input(url))
    except (httpx.HTTPError, ValueError) as e:
        raise ProviderError("apify") from e
    if not items:
        raise ProviderError("apify", "The site returned no details for this product.")
    return details_row(site, url, NORMALIZE[site](items[0]))
