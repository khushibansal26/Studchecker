"""Journal router — save and retrieve daily reflection entries."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc

from database import get_db
from models import JournalEntry, User
from schemas import JournalCreate, JournalResponse, JournalHistoryResponse

router = APIRouter(prefix="/journal", tags=["journal"])


@router.post("", response_model=JournalResponse, status_code=201)
def create_entry(payload: JournalCreate, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == payload.user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    entry = JournalEntry(
        user_id=payload.user_id,
        date=payload.date,
        prompt=payload.prompt,
        response=payload.response,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return JournalResponse(message="Journal entry saved", data=entry)


@router.get("/history/{user_id}", response_model=JournalHistoryResponse)
def get_history(user_id: int, limit: int = 20, db: Session = Depends(get_db)):
    entries = (
        db.query(JournalEntry)
        .filter(JournalEntry.user_id == user_id)
        .order_by(desc(JournalEntry.created_at))
        .limit(limit)
        .all()
    )
    return JournalHistoryResponse(data=entries)
