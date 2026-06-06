"""
Vercel serverless entrypoint.
Adds the backend/ directory to the Python path so FastAPI routers/models/services
can be found, then wraps the FastAPI app with Mangum (ASGI → Lambda/serverless adapter).
"""
import sys
import os

# Make the backend package importable from this api/ function
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "backend"))

# pyrefly: ignore [missing-import]
from main import app  # noqa: E402 — import must come after sys.path manipulation
# pyrefly: ignore [missing-import]
from mangum import Mangum  # noqa: E402

handler = Mangum(app, lifespan="off")
