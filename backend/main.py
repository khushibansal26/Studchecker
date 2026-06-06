"""MindMap FastAPI — main application entrypoint."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import engine, Base
from routers import users, mood, journal, dashboard, ai

# Create all SQLite tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="MindMap API",
    description="Mental Wellness Tracker for Indian exam students",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# All routes under /api prefix
for router in [users.router, mood.router, journal.router, dashboard.router, ai.router]:
    app.include_router(router, prefix="/api")


@app.get("/", tags=["health"])
def root():
    return {"status": "ok", "app": "MindMap API", "version": "1.0.0"}
