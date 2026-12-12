"""Global search Pydantic schemas."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class GlobalSearchResultItem(BaseModel):
    meeting_id: int
    meeting_title: str
    meeting_date: datetime
    segment_id: int
    speaker_name: str
    speaker_avatar_color: str | None = None
    start_ms: int
    text: str
    rank: float


class GlobalSearchResponse(BaseModel):
    query: str
    engine: Literal["fts5", "like"]
    results: list[GlobalSearchResultItem]
    total: int
