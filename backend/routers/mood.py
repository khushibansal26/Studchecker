"""Mood router — log daily mood check-ins and retrieve history."""
import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc

from database import get_db
from models import MoodLog, User
from schemas import MoodCreate, MoodResponse, MoodHistoryResponse

router = APIRouter(prefix="/mood", tags=["mood"])


@router.post("", response_model=MoodResponse, status_code=201)
def log_mood(payload: MoodCreate, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == payload.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    entry = MoodLog(
        user_id=payload.user_id,
        date=payload.date,
        emoji=payload.emoji,
        score=payload.score,
        triggers=json.dumps(payload.triggers or []),
        freetext=payload.freetext,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return MoodResponse(message="Mood logged", data=entry)


@router.get("/history/{user_id}", response_model=MoodHistoryResponse)
def get_mood_history(user_id: int, days: int = 30, db: Session = Depends(get_db)):
    entries = (
        db.query(MoodLog)
        .filter(MoodLog.user_id == user_id)
        .order_by(desc(MoodLog.created_at))
        .limit(days)
        .all()
    )
    return MoodHistoryResponse(data=list(reversed(entries)))
