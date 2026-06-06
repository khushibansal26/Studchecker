import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base, get_db
from main import app

# Set up clean in-memory SQLite database for test runs
SQLALCHEMY_DATABASE_URL = "sqlite://"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()


# Override the dependency in the FastAPI application
app.dependency_overrides[get_db] = override_get_db

client = TestClient(app)


@pytest.fixture(autouse=True)
def setup_database():
    # Create tables before each test runs
    Base.metadata.create_all(bind=engine)
    yield
    # Drop tables after each test runs to keep tests isolated
    Base.metadata.drop_all(bind=engine)


def test_root():
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "app": "MindMap API",
        "version": "1.0.0",
    }


def test_create_user_and_get():
    # 1. Register a user
    payload = {
        "session_id": "test-session-123",
        "name": "Arjun",
        "exam_type": "JEE",
        "exam_date": "2026-06-06",
    }
    response = client.post("/api/users", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["message"] == "User created"
    assert data["data"]["name"] == "Arjun"
    assert data["data"]["exam_type"] == "JEE"
    user_id = data["data"]["id"]

    # 2. Get the registered user via session ID
    response = client.get("/api/users/test-session-123")
    assert response.status_code == 200
    user_data = response.json()["data"]
    assert user_data["id"] == user_id
    assert user_data["name"] == "Arjun"


def test_create_user_idempotent():
    payload = {
        "session_id": "test-session-456",
        "name": "Priya",
        "exam_type": "NEET",
        "exam_date": "2026-05-05",
    }
    # Create first time
    res1 = client.post("/api/users", json=payload)
    assert res1.status_code == 201

    # Create second time (should return existing user info)
    res2 = client.post("/api/users", json=payload)
    assert res2.status_code == 201
    assert res2.json()["message"] == "User already exists"
    assert res2.json()["data"]["id"] == res1.json()["data"]["id"]


def test_user_not_found():
    response = client.get("/api/users/non-existent-session-id")
    assert response.status_code == 404
    assert response.json()["detail"] == "User not found"


def test_log_mood_and_get_history():
    # 1. Create a user
    user_payload = {
        "session_id": "session-mood-test",
        "name": "Karan",
        "exam_type": "UPSC",
    }
    user_res = client.post("/api/users", json=user_payload)
    user_id = user_res.json()["data"]["id"]

    # 2. Log mood
    mood_payload = {
        "user_id": user_id,
        "date": "2026-06-06",
        "emoji": "😊",
        "score": 8,
        "triggers": ["revision", "sleep"],
        "freetext": "Had a productive study session today.",
    }
    mood_res = client.post("/api/mood", json=mood_payload)
    assert mood_res.status_code == 201
    assert mood_res.json()["message"] == "Mood logged"
    assert mood_res.json()["data"]["score"] == 8

    # 3. Retrieve mood history
    history_res = client.get(f"/api/mood/history/{user_id}?days=7")
    assert history_res.status_code == 200
    history_data = history_res.json()["data"]
    assert len(history_data) == 1
    assert history_data[0]["emoji"] == "😊"
    assert history_data[0]["score"] == 8


def test_log_mood_invalid_user():
    mood_payload = {
        "user_id": 9999,
        "date": "2026-06-06",
        "emoji": "😰",
        "score": 3,
    }
    response = client.post("/api/mood", json=mood_payload)
    assert response.status_code == 404
    assert response.json()["detail"] == "User not found"
