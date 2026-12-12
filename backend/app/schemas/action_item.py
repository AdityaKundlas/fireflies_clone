"""ActionItem Pydantic schemas."""

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import ORMModel, UTCDatetime


class ActionItemCreate(BaseModel):
    description: str = Field(..., min_length=1)
    assignee_id: int | None = None
    source_segment_id: int | None = None
    due_date: date | None = None


class ActionItemUpdate(BaseModel):
    description: str | None = Field(default=None, min_length=1)
    assignee_id: int | None = None
    source_segment_id: int | None = None
    status: Literal["pending", "completed"] | None = None
    due_date: date | None = None


class ActionItemResponse(ORMModel):
    id: int
    meeting_id: int
    assignee_id: int | None = None
    assignee_name: str | None = None
    assignee_avatar_color: str | None = None
    source_segment_id: int | None = None
    source_start_ms: int | None = None
    description: str
    status: Literal["pending", "completed"]
    due_date: date | None = None
    completed_at: UTCDatetime | None = None
    created_at: UTCDatetime
    updated_at: UTCDatetime
