import json
from pathlib import Path

import pytest

from app.scoring import (
    Inputs, competition_part, compute, delivered_part, demand_parts, half_up, margin_part,
    meta_signal, percentile_rank, tiktok_signal, winning,
)


# ---------------------------------------------------------------- one test per part

def test_delivered_needs_20_orders():
    assert delivered_part(0.79, 19) is None
    assert delivered_part(0.79, 20) == 79
    assert delivered_part(0.785, 30) == 79  # halves round up, like Postgres
    assert delivered_part(None, 100) is None


def test_demand_signals():
    assert tiktok_signal(999, 9, 0) == pytest.approx(3 + 2 * 1)
    assert meta_signal(14, False) == 2 and meta_signal(100, True) == 8 + 2
    assert meta_signal(None, None) == 0


def test_demand_percentile_inside_category_or_all():
    signals = {"a": 1, "b": 2, "c": 3, "d": 4, "e": 5, "x": 10}
    cats = {"a": 1, "b": 1, "c": 1, "d": 1, "e": 1, "x": 2}
    d = demand_parts(signals, cats)
    assert d["a"] == 0 and d["e"] == 100 and d["c"] == 50   # ranked among the 5 of category 1
    assert d["x"] == 100                                     # category 2 has < 5 → ranked among all 6
    assert percentile_rank(3, [3, 3, 3]) == 50 and percentile_rank(7, [7]) == 50


def test_margin_mapping():
    assert margin_part(3000, 1000, 500) == 100   # 50 % margin → 100
    assert margin_part(3000, 1950, 300) == 50    # 25 % → 50
    assert margin_part(3000, 3000, 500) == 0     # negative → clamped to 0
    assert margin_part(None, 1000, 500) is None and margin_part(3000, None, 500) is None
    assert margin_part(3000, 1000, None) is None


def test_competition_log_scale():
    assert competition_part(0) == 0 and competition_part(50) == 100 and competition_part(500) == 100
    assert competition_part(12) == half_up(100 * __import__("math").log10(13) / __import__("math").log10(51))
    assert competition_part(None) is None


# ---------------------------------------------------------------- winning score

def test_spec_example_is_75():
    assert winning({"delivered": 79, "demand": 84, "margin": 72, "competition": 46}) == 75


def test_reweighting_when_parts_are_missing():
    # demand 80 (w .25) + competition 20 → 100-20 = 80 (w .15): (0.25·80 + 0.15·80)/0.40 = 80
    assert winning({"delivered": None, "demand": 80, "margin": None, "competition": 20}) == 80
    assert winning({"delivered": 50, "demand": 100, "margin": None, "competition": None}) == half_up((0.35 * 50 + 0.25 * 100) / 0.6)


def test_fewer_than_two_parts_gives_no_score():
    assert winning({"delivered": None, "demand": 90, "margin": None, "competition": None}) is None
    assert compute(Inputs(name="x", demand=90)) is None


def test_every_seed_row_is_reproduced_exactly():
    """All 56 rows of supabase/seed/demo_seed.sql (as written in Supabase): same winning score."""
    rows = json.loads((Path(__file__).parent / "seed_scores.json").read_text())
    assert len(rows) == 56
    for delivered, demand, margin, comp, expected in rows:
        assert winning({"delivered": delivered * 100, "demand": demand, "margin": margin, "competition": comp}) == expected


def test_compute_explanation():
    s = compute(Inputs(name="Lamp", demand=72, active_pages=3, max_plays=1_400_000, active_ads=4, orders=0))
    assert s.winning_score == winning({"demand": 72, "competition": competition_part(3)})
    assert s.delivered_rate is None and s.active_pages == 3
    e = s.explanation
    assert e["missing"] == ["delivered", "margin"] and len(e["why"]) <= 3
    assert e["why"][0].startswith("Demand 72/100") and "1.4M views" in e["why"][0]
    assert "3 pages selling it" in e["why"][1] and "delivered" in e["next_step"]


def test_compute_with_delivery_data():
    s = compute(Inputs(name="x", wilaya_name="Oran", delivered_rate=0.7826, orders=31, sellers=3,
                       demand=84, active_pages=12))
    assert s.delivered_rate == 0.7826 and s.sample_orders == 31
    assert s.explanation["why"][0] == "Delivered 78% in Oran (31 orders, 3 sellers)"
