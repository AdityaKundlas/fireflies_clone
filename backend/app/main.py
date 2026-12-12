"""FastAPI application entrypoint."""

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database import get_db

settings = get_settings()

app = FastAPI(
    title="Fireflies.ai Clone API",
    version="0.1.0",
    description="Post-meeting workspace REST API backed by SQLite + SQLAlchemy 2.0.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["health"])
def health_check(db: Session = Depends(get_db)) -> dict[str, object]:
    """Verify database connectivity and FTS5 availability."""
    db.execute(text("SELECT 1"))
    fts_row = db.execute(
        text(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='transcript_segments_fts'"
        )
    ).first()
    return {
        "status": "ok",
        "database": "connected",
        "fts5_available": fts_row is not None,
    }
