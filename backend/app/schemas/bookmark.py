"""Bookmark Pydantic schemas."""

from datetime import datetime
from pydantic import BaseModel

from app.schemas.common import ORMModel


class BookmarkCreate(BaseModel):
    segment_id: int
    note: str | None = None


class BookmarkResponse(ORMModel):
    id: int
    meeting_id: int
    segment_id: int
    start_ms: int | None = None
    speaker_name: str | None = None
    segment_text: str | None = None
    note: str | None = None
    created_at: datetime
