"""
Pydantic Schemas — DRY: BaseResponse wraps every API response consistently.
"""
from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, Field


# ── Shared envelope ───────────────────────────────────────────────────────────

class BaseResponse(BaseModel):
    success: bool = True
    message: str = "OK"


# ── User / Onboarding ─────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    session_id: str
    name: str = Field(..., min_length=1, max_length=100)
    exam_type: str
    exam_date: Optional[str] = None


class UserOut(BaseModel):
    id: int
    session_id: str
    name: str
    exam_type: str
    exam_date: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class UserResponse(BaseResponse):
    data: UserOut


# ── Mood Log ──────────────────────────────────────────────────────────────────

class MoodCreate(BaseModel):
    user_id: int
    date: str                          # YYYY-MM-DD
    emoji: str
    score: int = Field(..., ge=1, le=10)
    triggers: Optional[List[str]] = []
    freetext: Optional[str] = None


class MoodOut(BaseModel):
    id: int
    user_id: int
    date: str
    emoji: str
    score: int
    triggers: Optional[str]
    freetext: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class MoodResponse(BaseResponse):
    data: MoodOut


class MoodHistoryResponse(BaseResponse):
    data: List[MoodOut]


# ── Journal ───────────────────────────────────────────────────────────────────

class JournalCreate(BaseModel):
    user_id: int
    date: str
    prompt: str
    response: str = Field(..., min_length=1)


class JournalOut(BaseModel):
    id: int
    user_id: int
    date: str
    prompt: str
    response: str
    created_at: datetime

    model_config = {"from_attributes": True}


class JournalResponse(BaseResponse):
    data: JournalOut


class JournalHistoryResponse(BaseResponse):
    data: List[JournalOut]


# ── Dashboard ─────────────────────────────────────────────────────────────────

class TriggerCount(BaseModel):
    trigger: str
    count: int


class DashboardSummary(BaseModel):
    streak: int
    burnout_risk: str                  # Low | Medium | High
    weekly_avg: float
    mood_trend: List[MoodOut]
    trigger_frequency: List[TriggerCount]
    total_entries: int


class DashboardResponse(BaseResponse):
    data: DashboardSummary


# ── AI Support ────────────────────────────────────────────────────────────────

class AISupportRequest(BaseModel):
    user_id: int
    current_triggers: Optional[List[str]] = []


class AISupportOut(BaseModel):
    motivational_message: str
    breathing_tip: str
    study_tip: str


class AISupportResponse(BaseResponse):
    data: AISupportOut


class CheckinMessageRequest(BaseModel):
    user_id: int
    score: int
    emoji: str
    exam_type: str
    name: str


class CheckinMessageResponse(BaseResponse):
    data: str
