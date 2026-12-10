"""POST /products/from-search {search_id, name, category_id} → {"product_id"}.
One transaction: the product, its cover photo, the search linked to it, and the matched items
(score ≥ likely_match_threshold, not yet linked to another product). Then a score refresh."""
import asyncio

import psycopg
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field, field_validator

from .. import db, storage
from ..auth import User, current_user, own_search
from ..config import app_setting
from ..errors import ApiError
from ..jobs import queue, scores_job
from ..jobs.search_job import UPLOAD_BUCKET

router = APIRouter()
PRODUCT_BUCKET = "product-images"


class FromSearchBody(BaseModel):
    search_id: int = Field(gt=0)
    name: str
    category_id: int = Field(gt=0)

    @field_validator("name")
    @classmethod
    def clean_name(cls, v: str) -> str:
        v = " ".join(v.split())
        if not 2 <= len(v) <= 120:
            raise ValueError("must be 2 to 120 characters")
        return v


class ProductCreated(BaseModel):
    product_id: str


async def create_from_search(search: dict, name: str, category_id: int, user_id: str, threshold: float) -> str:
    async with db.transaction() as conn:
        try:
            cur = await conn.execute(
                "insert into products (name, category_id, created_by) values (%s, %s, %s) returning id::text",
                (name, category_id, user_id))
        except psycopg.errors.ForeignKeyViolation as e:
            raise ApiError(400, "invalid_body", "Unknown category.") from e
        product_id = (await cur.fetchone())["id"]
        cover = None
        if search["image_path"]:
            try:
                photo = await storage.download(UPLOAD_BUCKET, search["image_path"])
                cover = await storage.upload(PRODUCT_BUCKET, f"{product_id}.jpg", photo)
            except Exception:
                cover = None  # the product still works without a cover
        await conn.execute("update products set cover_path = %s where id = %s", (cover, product_id))
        await conn.execute("update searches set product_id = %s where id = %s", (product_id, search["id"]))
        await conn.execute(
            "update items set product_id = %s where product_id is null and id in "
            "(select item_id from search_results where search_id = %s and score >= %s)",
            (product_id, search["id"], threshold))
    return product_id


@router.post("/products/from-search", response_model=ProductCreated)
async def from_search(body: FromSearchBody, user: User = Depends(current_user)):
    await own_search(body.search_id, user)
    search = await db.fetchone("select id, image_path, status from searches where id = %s", body.search_id)
    if search["status"] != "done":
        raise ApiError(400, "invalid_body", "Wait for the search to finish first.")
    threshold = float(await app_setting("likely_match_threshold", 0.6) or 0.6)
    product_id = await create_from_search(search, body.name, body.category_id, user.id, threshold)
    queue.submit_search(lambda: scores_job.refresh(product_id))
    return ProductCreated(product_id=product_id)
