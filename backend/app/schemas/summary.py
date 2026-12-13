"""Summary Pydantic schemas."""

from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.common import NonEmptyStr, ORMModel, UTCDatetime


class SourceLinkedPoint(BaseModel):
    text: NonEmptyStr
    source_segment_id: int | None = None
    timestamp_ms: int | None = Field(default=None, ge=0)


class SummaryUpdate(BaseModel):
    overview: str | None = None
    key_points: list[SourceLinkedPoint] | None = None
    decisions: list[SourceLinkedPoint] | None = None


class SummaryGenerateRequest(BaseModel):
    force: bool = False


class SummaryResponse(ORMModel):
    id: int
    meeting_id: int
    overview: str
    key_points: list[SourceLinkedPoint]
    decisions: list[SourceLinkedPoint]
    generation_method: Literal["seeded", "mock", "manual", "LLM"]
    updated_at: UTCDatetime
