"""AI router — Grok-powered wellness support and check-in messages."""
import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc

from database import get_db
from models import MoodLog, User
from schemas import (
    AISupportRequest, AISupportResponse, AISupportOut,
    CheckinMessageRequest, CheckinMessageResponse,
)
from services.grok import get_wellness_support, get_checkin_message

router = APIRouter(prefix="/ai", tags=["ai"])


@router.post("/support", response_model=AISupportResponse)
def ai_support(payload: AISupportRequest, db: Session = Depends(get_db)):
    """Return personalised motivational message, breathing tip, and study tip."""
    user = db.query(User).filter(User.id == payload.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Fetch last 3 mood logs for context
    recent_logs = (
        db.query(MoodLog)
        .filter(MoodLog.user_id == payload.user_id)
        .order_by(desc(MoodLog.created_at))
        .limit(3)
        .all()
    )

    logs_dicts = [
        {
            "date": log.date,
            "emoji": log.emoji,
            "score": log.score,
            "freetext": log.freetext,
        }
        for log in reversed(recent_logs)
    ]

    result = get_wellness_support(
        name=user.name,
        exam_type=user.exam_type,
        mood_logs=logs_dicts,
        triggers=payload.current_triggers or [],
    )

    return AISupportResponse(
        message="Wellness advice ready",
        data=AISupportOut(**result),
    )


@router.post("/checkin-message", response_model=CheckinMessageResponse)
def checkin_message(payload: CheckinMessageRequest):
    """Quick motivational message shown immediately after a mood check-in."""
    msg = get_checkin_message(
        name=payload.name,
        exam_type=payload.exam_type,
        score=payload.score,
        emoji=payload.emoji,
    )
    return CheckinMessageResponse(message="Message ready", data=msg)
