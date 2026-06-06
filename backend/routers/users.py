"""Users router — onboarding: create or fetch user profile."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import User
from schemas import UserCreate, UserResponse

router = APIRouter(prefix="/users", tags=["users"])


@router.post("", response_model=UserResponse, status_code=201)
def create_user(payload: UserCreate, db: Session = Depends(get_db)):
    # Return existing user for the same session (idempotent onboarding)
    existing = db.query(User).filter(User.session_id == payload.session_id).first()
    if existing:
        return UserResponse(message="User already exists", data=existing)

    user = User(
        session_id=payload.session_id,
        name=payload.name,
        exam_type=payload.exam_type,
        exam_date=payload.exam_date,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return UserResponse(message="User created", data=user)


@router.get("/{session_id}", response_model=UserResponse)
def get_user(session_id: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.session_id == session_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserResponse(data=user)
