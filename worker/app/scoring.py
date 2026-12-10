"""Winning score v1: pure functions, no I/O (WORKER_PROMPT §5, SUPABASE_WORKFLOW §4.4).

Four parts from 0 to 100, each may be missing (None):
  delivered    round(delivered_rate × 100), only with ≥ 20 orders
  demand       percentile of the product's demand signal inside its category
  margin       (sell − unit cost − delivery fee) / sell, 0 % → 0 and 50 %+ → 100
  competition  distinct pages selling it, log scale, 50 pages = 100 (higher = more crowded)
winning = weighted sum (delivered .35, demand .25, margin .25, competition .15 on 100 − competition),
re-weighted over the parts that exist; fewer than 2 parts → no score.
"""
import math
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field
from statistics import median

PARTS = ("delivered", "demand", "margin", "competition")
DEFAULT_WEIGHTS = {"delivered": 0.35, "demand": 0.25, "margin": 0.25, "competition": 0.15}
MIN_ORDERS = 20
MIN_CATEGORY_SIZE = 5


# ---------------------------------------------------------------- the four parts

def half_up(x: float) -> int:
    """Postgres round(): halves go away from zero (Python's round() goes to even)."""
    return int(math.floor(x + 0.5)) if x >= 0 else -int(math.floor(-x + 0.5))


def delivered_part(delivered_rate: float | None, orders: int | None) -> int | None:
    if delivered_rate is None or not orders or orders < MIN_ORDERS:
        return None
    return half_up(float(delivered_rate) * 100)


def tiktok_signal(plays: int | None, shares: int | None, saves: int | None) -> float:
    return math.log10(1 + (plays or 0)) + 2 * math.log10(1 + (shares or 0) + (saves or 0))


def meta_signal(days_running: int | None, is_active: bool | None) -> float:
    return min((days_running or 0) / 7, 8) + (2 if is_active else 0)


def percentile_rank(value: float, population: Sequence[float]) -> float:
    """Mid-rank percentile of `value` in `population` (which includes it), 0–100."""
    n = len(population)
    if n <= 1:
        return 50.0
    below = sum(1 for v in population if v < value)
    equal = sum(1 for v in population if v == value) - 1  # others with the same value
    return 100 * (below + 0.5 * equal) / (n - 1)


def demand_parts(signals: dict[str, float], category_of: dict[str, int | None]) -> dict[str, int]:
    """{product: demand signal} → {product: demand 0–100}, ranked inside the category, or
    against all products when the category has fewer than 5 with a signal."""
    by_cat: dict[int | None, list[float]] = {}
    for p, s in signals.items():
        by_cat.setdefault(category_of.get(p), []).append(s)
    everyone = list(signals.values())
    out = {}
    for p, s in signals.items():
        peers = by_cat[category_of.get(p)]
        out[p] = half_up(percentile_rank(s, peers if len(peers) >= MIN_CATEGORY_SIZE else everyone))
    return out


def margin_part(sell_da: float | None, unit_cost_da: float | None, delivery_fee_da: float | None) -> int | None:
    if not sell_da or unit_cost_da is None or delivery_fee_da is None:
        return None
    m = (sell_da - unit_cost_da - delivery_fee_da) / sell_da
    return half_up(min(max(m / 0.5, 0.0), 1.0) * 100)


def competition_part(active_pages: int | None) -> int | None:
    if active_pages is None:
        return None
    return min(100, half_up(100 * math.log10(1 + active_pages) / math.log10(51)))


# ---------------------------------------------------------------- the winning score

def winning(parts: dict[str, float | None], weights: dict[str, float] | None = None) -> int | None:
    """`delivered` may be the exact rate × 100 (e.g. 79.04): the seed's SQL weights the exact value."""
    w = {**DEFAULT_WEIGHTS, **(weights or {})}
    have = {k: v for k, v in parts.items() if k in PARTS and v is not None}
    if len(have) < 2:
        return None
    value = {k: (100 - v if k == "competition" else v) for k, v in have.items()}
    total_w = sum(w[k] for k in have)
    if total_w <= 0:
        return None
    return half_up(sum(w[k] * value[k] for k in have) / total_w)


@dataclass
class Inputs:
    """Everything known about one product (for one wilaya, or all of Algeria)."""
    name: str
    wilaya_name: str | None = None
    delivered_rate: float | None = None
    orders: int = 0
    sellers: int = 0
    demand: int | None = None
    tiktok_items: int = 0
    meta_items: int = 0
    active_ads: int = 0
    max_plays: int = 0
    longest_days: int = 0
    sell_da: float | None = None
    unit_cost_da: float | None = None
    delivery_fee_da: float | None = None
    active_pages: int | None = None
    notes: list[str] = field(default_factory=list)


@dataclass
class Score:
    winning_score: int
    demand_score: int | None
    delivered_rate: float | None
    margin_score: int | None
    competition_score: int | None
    active_pages: int | None
    sample_orders: int
    sample_sellers: int
    explanation: dict


def _fmt_int(n: int) -> str:
    if n >= 1_000_000:
        return f"{n / 1_000_000:.1f}M".replace(".0M", "M")
    if n >= 1_000:
        return f"{n / 1_000:.0f}k"
    return str(n)


def explain(x: Inputs, parts: dict[str, int | None], score: int) -> dict:
    where = x.wilaya_name or "Algeria"
    why: list[str] = []
    if parts["delivered"] is not None:
        why.append(f"Delivered {parts['delivered']}% in {where} ({x.orders} orders, {x.sellers} sellers)")
    if parts["demand"] is not None:
        bits = []
        if x.max_plays:
            bits.append(f"top TikTok {_fmt_int(x.max_plays)} views")
        if x.active_ads:
            bits.append(f"{x.active_ads} ads running now")
        elif x.longest_days:
            bits.append(f"ads ran up to {x.longest_days} days")
        why.append(f"Demand {parts['demand']}/100 vs similar products" + (f" ({', '.join(bits)})" if bits else ""))
    if x.active_pages is not None:
        if x.active_pages == 0:
            why.append("No page selling it this month")
        else:
            why.append(f"{x.active_pages} page{'s' if x.active_pages != 1 else ''} selling it this month")
    if parts["margin"] is not None:
        why.append(f"Margin score {parts['margin']}/100 after buying and delivery")
    missing = [p for p in PARTS if parts[p] is None]

    comp = parts["competition"]
    if parts["delivered"] is None:
        step = "Log your first delivered and returned parcels to unlock the delivered score"
    elif comp is not None and comp >= 65:
        step = "Crowded: look for a less crowded wilaya or a new angle before testing"
    elif score >= 70:
        step = f"Strong candidate: run a small test in {where}"
    elif parts["margin"] is not None and parts["margin"] < 40:
        step = "Thin margin: find a cheaper supplier before testing"
    else:
        step = "Watch it: test only with a small budget"
    return {"why": why[:3], "next_step": step, "missing": missing}


def compute(x: Inputs, weights: dict[str, float] | None = None) -> Score | None:
    parts = {
        "delivered": delivered_part(x.delivered_rate, x.orders),
        "demand": x.demand,
        "margin": margin_part(x.sell_da, x.unit_cost_da, x.delivery_fee_da),
        "competition": competition_part(x.active_pages),
    }
    exact = dict(parts)
    if parts["delivered"] is not None:
        exact["delivered"] = float(x.delivered_rate) * 100
    score = winning(exact, weights)
    if score is None:
        return None
    return Score(
        winning_score=score,
        demand_score=parts["demand"],
        delivered_rate=round(float(x.delivered_rate), 4) if parts["delivered"] is not None else None,
        margin_score=parts["margin"],
        competition_score=parts["competition"],
        active_pages=x.active_pages,
        sample_orders=x.orders,
        sample_sellers=x.sellers,
        explanation=explain(x, parts, score),
    )


def median_or_none(values: Iterable[float | None]) -> float | None:
    vals = [v for v in values if v is not None]
    return float(median(vals)) if vals else None
