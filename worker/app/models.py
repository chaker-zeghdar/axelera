"""Pydantic models mirroring the dashboard: request bodies = web/lib/worker/contract.ts,
response rows = web/lib/types.ts (database rows, snake_case columns)."""
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

SupplierSite = Literal["1688", "alibaba", "aliexpress"]


class ErrorBody(BaseModel):
    error: str
    message: str


class Health(BaseModel):
    ok: bool
    db: bool


# ---------------------------------------------------------------- request bodies

class _Body(BaseModel):
    model_config = ConfigDict(extra="ignore")


class SearchBody(_Body):
    search_id: int = Field(gt=0)


class StoresBody(_Body):
    search_id: int = Field(gt=0)
    country: str

    @field_validator("country")
    @classmethod
    def two_letters(cls, v: str) -> str:
        v = v.strip().lower()
        if len(v) != 2 or not v.isalpha():
            raise ValueError("must be a 2-letter country code")
        return v


class SuppliersBody(_Body):
    search_id: int = Field(gt=0)
    sites: list[SupplierSite] = Field(min_length=1)


class SupplierDetailsBody(_Body):
    product_url: str

    @field_validator("product_url")
    @classmethod
    def http_url(cls, v: str) -> str:
        v = v.strip()
        if not v.startswith(("http://", "https://")) or len(v) > 2000:
            raise ValueError("must be a URL")
        return v


# ---------------------------------------------------------------- responses (table rows)

class SearchStarted(BaseModel):
    status: str


class StoreResult(BaseModel):
    id: int
    image_hash: str
    country: str
    rank: int | None
    title: str | None
    url: str | None
    shop: str | None
    shop_icon: str | None
    image_url: str | None
    price_text: str | None
    price_value: float | None
    currency: str | None
    in_stock: bool | None
    fetched_at: datetime


class SupplierOffer(BaseModel):
    id: int
    image_hash: str
    site: SupplierSite
    rank: int | None
    product_url: str
    title: str | None
    price_usd: float | None
    price_max_usd: float | None
    original_price_usd: float | None
    discount_pct: int | None
    moq: int | None
    sold: int | None
    rating: float | None
    reviews: int | None
    supplier_name: str | None
    supplier_url: str | None
    supplier_location: str | None
    supplier_years: int | None
    badge: str | None
    similarity: float | None
    images: list[str] | None
    specs: Any
    extra: Any
    fetched_at: datetime


class PriceTier(BaseModel):
    min_qty: int
    max_qty: int | None
    price_usd: float


class SupplierOfferDetails(BaseModel):
    product_url: str
    site: SupplierSite
    title: str | None
    images: list[str] | None
    video_url: str | None
    price_tiers: list[PriceTier] | None
    moq: int | None
    unit: str | None
    variants: Any
    sku_count: int | None
    stock: int | None
    sold: int | None
    specs: Any
    shipping: Any
    sample: Any
    services: list[str] | None
    supplier: Any
    reviews: Any
    fetched_at: datetime
