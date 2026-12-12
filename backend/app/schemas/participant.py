"""Participant Pydantic schemas."""

from pydantic import BaseModel, Field

from app.schemas.common import ORMModel


class ParticipantCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: str | None = Field(default=None, max_length=255)
    avatar_color: str | None = Field(default=None, max_length=32)
    role: str | None = Field(default=None, max_length=100)


class ParticipantUpdate(BaseModel):
    id: int | None = None
    name: str = Field(..., min_length=1, max_length=120)
    email: str | None = Field(default=None, max_length=255)
    avatar_color: str | None = Field(default=None, max_length=32)
    role: str | None = Field(default=None, max_length=100)


class ParticipantResponse(ORMModel):
    id: int
    meeting_id: int
    name: str
    email: str | None = None
    avatar_color: str | None = None
    role: str | None = None
