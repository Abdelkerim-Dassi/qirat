"""The "remind me in a week" calendar file, for Apple devices.

Other phones and computers open Google Calendar on a filled-in event
(``frontend/src/lib/reminder.ts``). iPhones, iPads and Macs open a calendar file
instead, and only a real address shows them the "add" sheet, so it is written
here. Nothing is stored and nobody is written to: the reminder lives in the
visitor's own calendar.
"""

from __future__ import annotations

import re
import secrets
from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter
from fastapi.responses import JSONResponse, Response

# the same two lines are in frontend/src/lib/reminder.ts
TITLE = {
    "en": "Qirat: 4 minutes of practice",
    "fr": "Qirat : 4 minutes d’entraînement",
    "ar": "قيراط: 4 دقائق من التدريب",
}
NOTE = {
    "en": "Pretend money, real prices. Nothing here is advice.",
    "fr": "Argent fictif, vrais prix. Rien ici n’est un conseil.",
    "ar": "مال تجريبي وأسعار حقيقية. لا شيء هنا نصيحة.",
}
PLACES = {"replay", "practice"}
HOUR = 19  # the visitor's own time: the event carries no time zone
MAX_DAYS = 40

router = APIRouter()


def link(lang: str, place: str) -> str:
    return f"https://qirat.tn/r?lang={lang}#{place}"


def _text(value: str) -> str:
    """Escape a value as the calendar format asks (RFC 5545, 3.3.11)."""
    return value.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")


def _fold(line: str) -> str:
    """Lines longer than 75 bytes continue on the next one after a space, never inside a letter."""
    out: list[str] = []
    part = ""
    for ch in line:
        if len((part + ch).encode("utf-8")) > (75 if not out else 74):
            out.append(part)
            part = ""
        part += ch
    out.append(part)
    return "\r\n ".join(out)


def calendar_file(lang: str, place: str, day: date, now: datetime | None = None) -> str:
    stamp = (now or datetime.now(timezone.utc)).strftime("%Y%m%dT%H%M%SZ")
    d = day.strftime("%Y%m%d")
    url = link(lang, place)
    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Qirat//qirat.tn//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "BEGIN:VEVENT",
        f"UID:{secrets.token_hex(12)}@qirat.tn",
        f"DTSTAMP:{stamp}",
        f"DTSTART:{d}T{HOUR:02d}0000",
        f"DTEND:{d}T{HOUR:02d}1500",
        f"SUMMARY:{_text(TITLE[lang])}",
        f"DESCRIPTION:{_text(url + chr(10) + NOTE[lang])}",
        f"URL:{url}",
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        f"DESCRIPTION:{_text(TITLE[lang])}",
        "TRIGGER:PT0M",
        "END:VALARM",
        "END:VEVENT",
        "END:VCALENDAR",
    ]
    return "\r\n".join(_fold(x) for x in lines) + "\r\n"


@router.get("/api/reminder.ics")
async def reminder(day: str, lang: str = "ar", place: str = "replay") -> Response:
    bad = JSONResponse({"ok": False, "error": "bad reminder"}, status_code=422)
    if lang not in TITLE or place not in PLACES or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", day):
        return bad
    try:
        when = date.fromisoformat(day)
    except ValueError:
        return bad
    today = datetime.now(timezone.utc).date()
    if not today - timedelta(days=1) <= when <= today + timedelta(days=MAX_DAYS):
        return bad
    return Response(
        calendar_file(lang, place, when),
        media_type="text/calendar; charset=utf-8",
        headers={"Content-Disposition": 'inline; filename="qirat.ics"', "Cache-Control": "no-store"},
    )
