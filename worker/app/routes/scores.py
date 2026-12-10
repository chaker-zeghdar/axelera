"""POST /scores/refresh {product_id?} → {"updated": n} (admin)."""
import uuid

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from ..auth import User, admin_user
from ..jobs import scores_job

router = APIRouter()


class RefreshBody(BaseModel):
    product_id: uuid.UUID | None = None


class Updated(BaseModel):
    updated: int


@router.post("/scores/refresh", response_model=Updated)
async def refresh(body: RefreshBody, user: User = Depends(admin_user)):
    return Updated(updated=await scores_job.refresh(str(body.product_id) if body.product_id else None))
