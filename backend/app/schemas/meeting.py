"""Meeting and transcript import Pydantic schemas."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.action_item import ActionItemResponse
from app.schemas.bookmark import BookmarkResponse
from app.schemas.chapter import ChapterResponse
from app.schemas.common import ORMModel, UTCDatetime
from app.schemas.participant import ParticipantCreate, ParticipantResponse, ParticipantUpdate
from app.schemas.summary import SummaryResponse


class MeetingCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    meeting_date: datetime
    duration_ms: int = Field(default=0, ge=0)
    media_url: str | None = Field(default=None, max_length=500)
    language: str | None = Field(default="English (Global)", max_length=64)
    participants: list[ParticipantCreate] = Field(default_factory=list)


class MeetingUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    meeting_date: datetime | None = None
    duration_ms: int | None = Field(default=None, ge=0)
    language: str | None = Field(default=None, max_length=64)
    participants: list[ParticipantUpdate] | None = None


class MeetingListItem(ORMModel):
    id: int
    title: str
    meeting_date: UTCDatetime
    duration_ms: int
    media_url: str | None = None
    source_type: Literal["seeded", "imported", "manual"]
    language: str | None = None
    participants: list[ParticipantResponse]
    action_items_count: int
    pending_action_items_count: int
    summary_preview: str
    created_at: UTCDatetime
    updated_at: UTCDatetime


class MeetingListResponse(BaseModel):
    items: list[MeetingListItem]
    total: int
    page: int
    limit: int
    total_pages: int


class MeetingDetailResponse(ORMModel):
    id: int
    title: str
    meeting_date: UTCDatetime
    duration_ms: int
    media_url: str | None = None
    source_type: Literal["seeded", "imported", "manual"]
    language: str | None = None
    participants: list[ParticipantResponse]
    summary: SummaryResponse | None = None
    chapters: list[ChapterResponse]
    action_items: list[ActionItemResponse]
    bookmarks: list[BookmarkResponse]
    segments_count: int
    created_at: UTCDatetime
    updated_at: UTCDatetime


class ImportTextPayload(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    meeting_date: datetime | None = None
    language: str | None = Field(default="English (Global)", max_length=64)
    format: Literal["txt", "json"] = "txt"
    content: str = Field(..., min_length=1)


class ParsedSegmentPreview(BaseModel):
    speaker: str
    start_ms: int
    end_ms: int
    text: str


class ImportPreviewResponse(BaseModel):
    title: str
    language: str
    duration_ms: int
    estimated_timestamps: bool
    participants: list[str]
    segments: list[ParsedSegmentPreview]
