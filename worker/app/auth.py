"""Every request: shared secret → JWT → profile → rate limit. Plus ownership and admin checks."""
import hmac
from dataclasses import dataclass

from fastapi import Depends, Request

from . import db, ratelimit
from .config import get_settings
from .errors import ApiError


@dataclass(frozen=True)
class User:
    id: str
    role: str
    plan: str
    monthly_budget_usd: float

    @property
    def is_admin(self) -> bool:
        return self.role == "admin"


_supabase = None


async def verify_jwt(token: str) -> str | None:
    """User id for a Supabase access token, or None if it is not valid."""
    global _supabase
    if _supabase is None:
        from supabase import acreate_client

        s = get_settings()
        _supabase = await acreate_client(s.supabase_url, s.supabase_service_role_key.get_secret_value())
    try:
        res = await _supabase.auth.get_user(token)
    except Exception:
        return None
    return res.user.id if res and res.user else None


async def load_profile(user_id: str) -> dict | None:
    return await db.fetchone(
        "select id::text, role, plan, monthly_budget_usd from profiles where id = %s", user_id
    )


def check_secret(request: Request) -> None:
    expected = get_settings().worker_shared_secret.get_secret_value()
    given = request.headers.get("x-worker-secret", "")
    if not expected or not hmac.compare_digest(given.encode(), expected.encode()):
        raise ApiError(401)


async def current_user(request: Request) -> User:
    check_secret(request)
    header = request.headers.get("authorization", "")
    scheme, _, token = header.partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise ApiError(401)
    user_id = await verify_jwt(token)
    if not user_id:
        raise ApiError(401)
    profile = await load_profile(user_id)
    if not profile:
        raise ApiError(401)
    ratelimit.check(user_id)
    request.state.user_id = user_id
    return User(
        id=user_id,
        role=profile["role"],
        plan=profile["plan"],
        monthly_budget_usd=float(profile["monthly_budget_usd"]),
    )


async def admin_user(user: User = Depends(current_user)) -> User:
    if not user.is_admin:
        raise ApiError(404)  # don't reveal that the route exists
    return user


async def search_owner(search_id: int) -> str | None:
    row = await db.fetchone("select user_id::text from searches where id = %s", search_id)
    return row["user_id"] if row else None


async def own_search(search_id: int, user: User) -> None:
    """404 unless the search exists AND belongs to this user (never say which)."""
    if await search_owner(search_id) != user.id:
        raise ApiError(404)
