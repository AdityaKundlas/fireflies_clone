"""Global search Pydantic schemas."""

from typing import Literal

from pydantic import BaseModel

from app.schemas.common import UTCDatetime


class GlobalSearchResultItem(BaseModel):
    meeting_id: int
    meeting_title: str
    meeting_date: UTCDatetime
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
