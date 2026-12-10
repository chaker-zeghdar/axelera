"""Pydantic models mirroring the dashboard (web/lib/worker/contract.ts, web/lib/types.ts).
Request bodies and response rows are added route by route (steps 3–6)."""
from pydantic import BaseModel


class ErrorBody(BaseModel):
    error: str
    message: str


class Health(BaseModel):
    ok: bool
    db: bool
