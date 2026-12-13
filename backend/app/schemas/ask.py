"""Pydantic schemas for AskFred grounded meeting Q&A."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class AskHistoryTurn(BaseModel):
    """Single prior conversation turn (restricted to user or assistant)."""

    model_config = ConfigDict(extra="forbid")

    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=1200)

    @field_validator("content")
    @classmethod
    def _validate_content(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Conversation history messages cannot be blank.")
        return trimmed


class AskRequest(BaseModel):
    """AskFred meeting question payload."""

    model_config = ConfigDict(extra="forbid")

    question: str = Field(..., min_length=2, max_length=1000)
    history: list[AskHistoryTurn] = Field(default_factory=list, max_length=6)

    @field_validator("question")
    @classmethod
    def _validate_question(cls, value: str) -> str:
        trimmed = value.strip()
        if len(trimmed) < 2:
            raise ValueError("Question must contain at least 2 non-whitespace characters.")
        if len(trimmed) > 1000:
            raise ValueError("Question cannot exceed 1000 characters.")
        return trimmed


class AskCitation(BaseModel):
    """Database-resolved transcript reference supporting an AskFred answer."""

    meeting_id: int | None = None
    meeting_title: str | None = None
    segment_id: int
    sequence_number: int
    speaker_name: str
    start_ms: int = Field(..., ge=0)
    quote: str


class AskResponse(BaseModel):
    """AskFred answer response with provenance and validated citations."""

    meeting_id: int | None = None
    question: str
    answer: str
    answer_mode: Literal["llm", "transcript_fallback"]
    provider_label: str
    grounded: bool
    fallback_reason: str | None = None
    citations: list[AskCitation] = Field(default_factory=list)


class LLMAskPayload(BaseModel):
    """Strict schema validated against raw structured JSON from the LLM provider."""

    model_config = ConfigDict(extra="ignore")

    answered: bool
    answer: str = Field(..., min_length=1, max_length=3000)
    cited_sequences: list[int] = Field(default_factory=list)

    @field_validator("answer")
    @classmethod
    def _trim_answer(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("LLM returned an empty answer.")
        return trimmed
