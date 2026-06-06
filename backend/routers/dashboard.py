"""
Dashboard router — aggregated stats: streak, burnout risk, trends, trigger frequency.
All logic is pure Python — no extra DB joins needed.
"""
import json
from collections import Counter
from datetime import date, timedelta
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc

from database import get_db
from models import MoodLog, User
from schemas import DashboardResponse, DashboardSummary, TriggerCount

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


def _compute_streak(logs: list) -> int:
    """Count consecutive days (from today backwards) that have a mood log."""
    if not logs:
        return 0

    logged_dates = {log.date for log in logs}
    streak = 0
    check = date.today()

    while str(check) in logged_dates:
        streak += 1
        check -= timedelta(days=1)

    return streak


def _compute_burnout(logs: list) -> str:
    """
    Burnout risk:
    - High   → 3+ consecutive entries with score ≤ 4
    - Medium → 1-2 consecutive entries with score ≤ 4
    - Low    → no consecutive low-score entries
    """
    if not logs:
        return "Low"

    recent = sorted(logs, key=lambda l: l.date, reverse=True)[:7]
    consecutive_low = 0
    max_consecutive = 0

    for log in recent:
        if log.score <= 4:
            consecutive_low += 1
            max_consecutive = max(max_consecutive, consecutive_low)
        else:
            consecutive_low = 0

    if max_consecutive >= 3:
        return "High"
    if max_consecutive >= 1:
        return "Medium"
    return "Low"


def _compute_weekly_avg(logs: list) -> float:
    """Average mood score over the last 7 days."""
    week_ago = str(date.today() - timedelta(days=7))
    recent = [l for l in logs if l.date >= week_ago]
    if not recent:
        return 0.0
    return round(sum(l.score for l in recent) / len(recent), 1)


def _compute_trigger_freq(logs: list) -> list:
    """Count trigger occurrences across all logs, sorted by frequency."""
    counter: Counter = Counter()
    for log in logs:
        if log.triggers:
            try:
                tags = json.loads(log.triggers)
                counter.update(tags)
            except (json.JSONDecodeError, TypeError):
                pass
    return [TriggerCount(trigger=t, count=c) for t, c in counter.most_common(6)]


@router.get("/summary/{user_id}", response_model=DashboardResponse)
def get_summary(user_id: int, days: int = 30, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    logs = (
        db.query(MoodLog)
        .filter(MoodLog.user_id == user_id)
        .order_by(desc(MoodLog.created_at))
        .limit(days)
        .all()
    )
    logs_asc = list(reversed(logs))

    summary = DashboardSummary(
        streak=_compute_streak(logs_asc),
        burnout_risk=_compute_burnout(logs_asc),
        weekly_avg=_compute_weekly_avg(logs_asc),
        mood_trend=logs_asc,
        trigger_frequency=_compute_trigger_freq(logs_asc),
        total_entries=len(logs_asc),
    )
    return DashboardResponse(data=summary)
