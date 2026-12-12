"""Chapter Pydantic schemas."""

from pydantic import BaseModel, Field

from app.schemas.common import (
    NonEmptyChapterTitleStr,
    ORMModel,
    OptionalNonEmptyChapterTitleStr,
)


class ChapterCreate(BaseModel):
    title: NonEmptyChapterTitleStr
    description: str | None = None
    start_ms: int = Field(..., ge=0)
    end_ms: int = Field(..., gt=0)


class ChapterUpdate(BaseModel):
    title: OptionalNonEmptyChapterTitleStr = None
    description: str | None = None
    start_ms: int | None = Field(default=None, ge=0)
    end_ms: int | None = Field(default=None, gt=0)


class ChapterResponse(ORMModel):
    id: int
    meeting_id: int
    title: str
    description: str | None = None
    start_ms: int
    end_ms: int
