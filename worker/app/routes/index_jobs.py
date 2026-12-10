"""POST /index-jobs {source, keywords[], hashtags[], profiles[], country, per_source} → index_jobs row (admin).
The row is returned at once (status 'queued'); the job runs in the background, one at a time,
and its status/counters reach the admin page through Realtime."""
import asyncio
from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field, field_validator

from .. import db
from ..auth import User, admin_user
from ..budget import require_budget
from ..jobs import index_job, queue

router = APIRouter()


def _clean(values: list[str], strip: str = "") -> list[str]:
    out = []
    for v in values:
        v = v.strip().lstrip(strip).strip()
        if v and v not in out:
            out.append(v)
    return out


class IndexJobBody(BaseModel):
    source: Literal["tiktok", "meta"]
    keywords: list[str] = Field(default_factory=list, max_length=20)
    hashtags: list[str] = Field(default_factory=list, max_length=20)
    profiles: list[str] = Field(default_factory=list, max_length=20)
    country: str | None = Field(default=None, max_length=3)
    per_source: int = Field(ge=1, le=500)

    @field_validator("country")
    @classmethod
    def country_code(cls, v):
        v = (v or "").strip().upper()
        if v and v != "ALL" and not (len(v) == 2 and v.isalpha()):
            raise ValueError("must be ALL or a 2-letter country code")
        return v or None


class IndexJob(BaseModel):
    id: int
    user_id: str | None
    source: str
    keywords: list[str]
    hashtags: list[str]
    profiles: list[str]
    country: str | None
    per_source: int | None
    apify_run_id: str | None
    status: str
    found: int
    added: int
    skipped: int
    error: str | None
    created_at: datetime
    started_at: datetime | None
    finished_at: datetime | None


@router.post("/index-jobs", response_model=IndexJob)
async def create_job(body: IndexJobBody, user: User = Depends(admin_user)):
    from ..errors import ApiError

    keywords = _clean(body.keywords)
    hashtags = _clean(body.hashtags, "#") if body.source == "tiktok" else []
    profiles = _clean(body.profiles, "@") if body.source == "tiktok" else []
    if not (keywords or hashtags or profiles):
        raise ApiError(400, "invalid_body", "Add at least one keyword" + (", hashtag or profile." if body.source == "tiktok" else "."))
    await require_budget(user)
    row = await db.fetchone(
        "insert into index_jobs (user_id, source, keywords, hashtags, profiles, country, per_source) "
        "values (%s, %s, %s, %s, %s, %s, %s) returning *, user_id::text as user_id",
        user.id, body.source, keywords, hashtags, profiles,
        (body.country or "ALL") if body.source == "meta" else None, body.per_source)
    queue._keep(asyncio.create_task(index_job.run(row["id"], user.id)))
    return row
