"""
ORM Models — DRY: TimestampMixin shared across all tables.
Schema: users → mood_logs → journal_entries
"""
from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from database import Base


class TimestampMixin:
    """Adds created_at to every model — avoids repeating the column definition."""
    created_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


class User(TimestampMixin, Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String(64), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    exam_type = Column(String(50), nullable=False)   # NEET, JEE, CUET, CAT, GATE, UPSC, Board
    exam_date = Column(String(20), nullable=True)    # ISO date string YYYY-MM-DD

    mood_logs = relationship("MoodLog", back_populates="user", cascade="all, delete-orphan")
    journal_entries = relationship("JournalEntry", back_populates="user", cascade="all, delete-orphan")


class MoodLog(TimestampMixin, Base):
    __tablename__ = "mood_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    date = Column(String(20), nullable=False)         # YYYY-MM-DD
    emoji = Column(String(10), nullable=False)        # 😊 😐 😰 😤 😞
    score = Column(Integer, nullable=False)           # 1-10 stress/mood intensity
    triggers = Column(Text, nullable=True)            # JSON array string
    freetext = Column(Text, nullable=True)

    user = relationship("User", back_populates="mood_logs")


class JournalEntry(TimestampMixin, Base):
    __tablename__ = "journal_entries"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    date = Column(String(20), nullable=False)         # YYYY-MM-DD
    prompt = Column(Text, nullable=False)             # Guided prompt shown to student
    response = Column(Text, nullable=False)           # Student's freewrite

    user = relationship("User", back_populates="journal_entries")
