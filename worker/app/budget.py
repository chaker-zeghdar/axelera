"""Monthly spend check before paid calls, and api_usage logging after them."""
from . import db
from .auth import User
from .errors import ApiError


async def spent_this_month(user_id: str) -> float:
    row = await db.fetchone(
        "select coalesce(sum(cost_usd), 0) as spent from api_usage "
        "where user_id = %s and created_at >= date_trunc('month', now())",
        user_id,
    )
    return float(row["spent"]) if row else 0.0


async def require_budget(user: User) -> None:
    """Call right before a paid provider call. Cached results never call this."""
    if await spent_this_month(user.id) >= user.monthly_budget_usd:
        raise ApiError(402)


async def log_usage(
    user_id: str | None,
    provider: str,
    action: str,
    cost_usd: float,
    units: float | None = None,
    ref: str | None = None,
) -> None:
    await db.execute(
        "insert into api_usage (user_id, provider, action, units, cost_usd, ref) "
        "values (%s, %s, %s, %s, %s, %s)",
        user_id, provider, action, units, round(cost_usd, 6), ref,
    )
