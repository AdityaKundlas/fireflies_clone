"""Transcript segment Pydantic schemas."""

from pydantic import BaseModel, Field

from app.schemas.common import ORMModel


class TranscriptSegmentCreate(BaseModel):
    participant_id: int
    start_ms: int = Field(..., ge=0)
    end_ms: int = Field(..., gt=0)
    text: str = Field(..., min_length=1)
    sequence_number: int | None = Field(default=None, ge=1)


class TranscriptSegmentUpdate(BaseModel):
    participant_id: int | None = None
    start_ms: int | None = Field(default=None, ge=0)
    end_ms: int | None = Field(default=None, gt=0)
    text: str | None = Field(default=None, min_length=1)


class TranscriptSegmentResponse(ORMModel):
    id: int
    meeting_id: int
    participant_id: int
    speaker_name: str
    speaker_avatar_color: str | None = None
    speaker_role: str | None = None
    start_ms: int
    end_ms: int
    sequence_number: int
    text: str


class TranscriptListResponse(BaseModel):
    meeting_id: int
    segments: list[TranscriptSegmentResponse]
    total: int
