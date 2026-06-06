from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase, Session
from typing import Generator

import os

if os.environ.get("VERCEL"):
    DATABASE_URL = "sqlite:////tmp/mindmap.db"
else:
    DATABASE_URL = "sqlite:///./mindmap.db"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    """Declarative base — all models inherit from this."""
    pass


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency: yields a DB session, always closes it after request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
