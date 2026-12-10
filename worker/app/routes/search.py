"""POST /search {search_id} → {"status": "running"}; the work continues in the background."""
from fastapi import APIRouter, Depends

from .. import db
from ..auth import User, current_user, own_search
from ..budget import require_budget
from ..jobs import queue, search_job
from ..models import SearchBody, SearchStarted

router = APIRouter()


@router.post("/search", response_model=SearchStarted)
async def search(body: SearchBody, user: User = Depends(current_user)):
    await own_search(body.search_id, user)
    row = await db.fetchone(
        "select id, image_hash, source_filter, market from searches where id = %s", body.search_id)
    if not await search_job.cached_source(row):
        await require_budget(user)  # only a new photo costs anything
    await search_job.set_status(body.search_id, "running")
    queue.submit_search(lambda: search_job.run(body.search_id, user.id))
    return SearchStarted(status="running")
