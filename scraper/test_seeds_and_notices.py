"""Tests for recurring-seed ``skip_dates`` and app-wide ``notices``.

Same plain-assert style as the other tests here — no pytest dependency.
Run directly:

    python scraper/test_seeds_and_notices.py
"""
from __future__ import annotations

import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from scrape import _expand_recurring_seed, active_notices

TODAY = date(2026, 12, 12)  # a Saturday
MARKET = {"title": "Market", "recurrence": "weekly", "day_of_week": "Thursday"}


def test_weekly_seed_without_skips_is_unchanged() -> None:
    out = _expand_recurring_seed(MARKET, TODAY, 14)
    assert [e["date"] for e in out] == ["2026-12-17", "2026-12-24"], out


def test_skip_dates_drop_only_that_occurrence() -> None:
    seed = dict(MARKET, skip_dates=["2026-12-24"])
    out = _expand_recurring_seed(seed, TODAY, 14)
    assert [e["date"] for e in out] == ["2026-12-17"], out
    assert all("skip_dates" not in e for e in out), out


def test_notice_shows_through_show_until_inclusive() -> None:
    raw = [{"text": "Moved", "show_until": "2026-12-22"}]
    assert active_notices(raw, date(2026, 12, 22)) == raw
    assert active_notices(raw, date(2026, 12, 23)) == []


def test_notice_show_from_and_bad_entries() -> None:
    raw = [
        {"text": "Later", "show_from": "2026-12-20"},
        {"text": "", "show_until": "2026-12-30"},
        {"text": "Bad date", "show_until": "Dec 22"},
        "not a dict",
    ]
    assert active_notices(raw, TODAY) == []
    assert active_notices(raw, date(2026, 12, 20)) == [raw[0]]
    assert active_notices(None, TODAY) == []


if __name__ == "__main__":
    tests = [v for k, v in dict(globals()).items() if k.startswith("test_")]
    for t in tests:
        t()
    print(f"{len(tests)} tests passed")
