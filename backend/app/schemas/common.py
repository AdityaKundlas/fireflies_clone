"""Shared Pydantic schemas and validators."""

from datetime import datetime, timezone
from typing import Annotated

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, Field


def ensure_utc_iso(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _strip_text(value: object) -> object:
    if isinstance(value, str):
        return value.strip()
    return value


UTCDatetime = Annotated[datetime, AfterValidator(ensure_utc_iso)]

NonEmptyStr = Annotated[str, BeforeValidator(_strip_text), Field(..., min_length=1)]
NonEmptyTitleStr = Annotated[str, BeforeValidator(_strip_text), Field(..., min_length=1, max_length=255)]
NonEmptyNameStr = Annotated[str, BeforeValidator(_strip_text), Field(..., min_length=1, max_length=120)]
NonEmptyChapterTitleStr = Annotated[str, BeforeValidator(_strip_text), Field(..., min_length=1, max_length=200)]

OptionalNonEmptyStr = Annotated[str | None, BeforeValidator(_strip_text), Field(default=None, min_length=1)]
OptionalNonEmptyTitleStr = Annotated[str | None, BeforeValidator(_strip_text), Field(default=None, min_length=1, max_length=255)]
OptionalNonEmptyChapterTitleStr = Annotated[str | None, BeforeValidator(_strip_text), Field(default=None, min_length=1, max_length=200)]


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class ErrorResponse(BaseModel):
    detail: str
    code: str
