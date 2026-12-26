"""Groups (a trainer's class, totals only) and the "remind me in a week" calendar file."""

import hashlib
import re
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from server import groups, reminder, stats

SRC = Path(__file__).resolve().parent.parent / "frontend/src/lib"


@pytest.fixture(autouse=True)
def memory_store(monkeypatch):
    """Run every test against the in-memory store, never a real Redis."""
    monkeypatch.setattr(stats.upstash, "enabled", lambda: False)
    monkeypatch.setattr(stats, "_memory", {})
    monkeypatch.setattr(groups, "_cache", groups.TTLCache(default_ttl=0.0))
    monkeypatch.setattr(groups, "_limiter", groups.RateLimiter(max_requests=30, window_seconds=60))
    monkeypatch.setitem(groups.KEY_SHA256, "olive", hashlib.sha256(b"olive-key").hexdigest())
    monkeypatch.setitem(groups.KEY_SHA256, "dune", hashlib.sha256(b"dune-key").hexdigest())


@pytest.fixture
def client():
    from server.main import app

    return TestClient(app)


def _step(client, value):
    assert client.post("/api/stats/event", json={"event": "group", "value": value}).json() == {"ok": True}


def test_a_trainer_reads_the_totals_of_their_own_group(client):
    for value in ("olive:open", "olive:open", "olive:start", "dune:open", "olive:won", "acme:open"):
        _step(client, value)
    res = client.post("/api/group/totals", json={"group": "olive", "key": "olive-key"})
    assert res.status_code == 200 and res.headers["cache-control"] == "no-store"
    assert res.json() == {
        "ok": True,
        "group": "olive",
        "steps": {"open": 2, "start": 1, "done": 0, "trade": 0, "day2": 0, "week2": 0},
    }


@pytest.mark.parametrize("group,key", [("olive", "wrong"), ("olive", ""), ("dune", "olive-key"), ("acme", "olive-key")])
def test_a_key_opens_one_group_and_nothing_else(client, group, key):
    res = client.post("/api/group/totals", json={"group": group, "key": key})
    assert res.status_code == 404 and res.json() == {"ok": False, "code": "unknown"}


def test_a_trainers_key_does_not_open_the_owners_counters(client, monkeypatch):
    monkeypatch.setenv("JOBS_SECRET", "s3cret")
    assert client.get("/api/stats", headers={"X-Stats-Key": "olive-key"}).status_code == 401


def test_guessing_keys_is_slowed_down(client):
    codes = [client.post("/api/group/totals", json={"group": "olive", "key": f"guess{n}"}).status_code for n in range(31)]
    assert codes[:30] == [404] * 30 and codes[30] == 429


def test_the_page_says_when_the_store_is_down(client, monkeypatch):
    monkeypatch.setattr(stats, "read", lambda days: {"ok": False, "error": "down"})
    assert client.post("/api/group/totals", json={"group": "olive", "key": "olive-key"}).status_code == 503


def test_totals_add_up_over_days():
    today = datetime.now(timezone.utc).date()
    for back in (0, 8, 89, 95):
        stats.bump("group:olive:week2", day=(today - timedelta(days=back)).isoformat())
    assert stats.group_totals("olive")["week2"] == 3  # 95 days ago is outside a group's 90 days


def test_every_group_has_a_key_and_the_app_knows_the_same_groups_and_steps():
    assert set(groups.KEY_SHA256) == set(stats.GROUP_CODES)
    assert all(re.fullmatch(r"[0-9a-f]{64}", h) for h in groups.KEY_SHA256.values())
    source = (SRC / "source.ts").read_text(encoding="utf-8")
    block = re.search(r"export const GROUPS[^=]*= \{([^}]*)\}", source)
    assert block and tuple(re.findall(r"(\w+): '(?:en|fr|ar)'", block.group(1))) == stats.GROUP_CODES
    steps = re.search(r"export const STEPS = \[([^\]]*)\]", (SRC / "group.ts").read_text(encoding="utf-8"))
    assert steps and tuple(re.findall(r"'(\w+)'", steps.group(1))) == stats.GROUP_STEPS


def test_the_owner_report_names_groups_and_reminders():
    stats.bump("group:olive:open")
    stats.bump("remind:replay")
    stats.bump("visit:r")
    report = stats.owner_report(7)
    assert "Groups: olive:open 1" in report
    assert "Reminders asked for: 1  (replay 1) · visits from them: 1" in report


# ── the reminder ────────────────────────────────────────────────────────────


def _unfold(text):
    return text.replace("\r\n ", "").split("\r\n")


@pytest.mark.parametrize("lang", ["en", "fr", "ar"])
@pytest.mark.parametrize("place", ["replay", "practice"])
def test_the_calendar_file(client, lang, place):
    day = datetime.now(timezone.utc).date() + timedelta(days=7)
    res = client.get("/api/reminder.ics", params={"day": day.isoformat(), "lang": lang, "place": place})
    assert res.status_code == 200 and res.headers["content-type"].startswith("text/calendar")
    text = res.content.decode("utf-8")
    assert all(len(line.encode("utf-8")) <= 75 for line in text.split("\r\n"))
    lines = _unfold(text)
    assert lines[0] == "BEGIN:VCALENDAR" and lines[-2:] == ["END:VCALENDAR", ""]
    assert f"DTSTART:{day:%Y%m%d}T190000" in lines
    assert f"SUMMARY:{reminder.TITLE[lang]}" in lines
    assert f"URL:https://qirat.tn/r?lang={lang}#{place}" in lines
    assert "keep-" not in text  # never the private link of a kept wallet


@pytest.mark.parametrize(
    "params",
    [
        {"day": "tomorrow"},
        {"day": "2027-02-31"},
        {"day": "2020-01-01"},
        {"day": "2099-01-01"},
        {"day": date.today().isoformat(), "lang": "de"},
        {"day": date.today().isoformat(), "place": "home"},
        {"day": date.today().isoformat() + "\r\nX:1"},
    ],
)
def test_a_reminder_that_makes_no_sense_is_refused(client, params):
    assert client.get("/api/reminder.ics", params=params).status_code == 422


def test_the_reminder_says_the_same_on_every_device():
    text = (SRC / "reminder.ts").read_text(encoding="utf-8")
    for words in (*reminder.TITLE.values(), *reminder.NOTE.values()):
        assert words in text, words
