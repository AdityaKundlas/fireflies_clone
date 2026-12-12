"""Summary ORM model."""

from datetime import datetime
from typing import Any

from sqlalchemy import JSON, CheckConstraint, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.meeting import utcnow


class Summary(Base):
    """Represents a meeting's structured summary (1:1 with Meeting)."""

    __tablename__ = "summaries"
    __table_args__ = (
        CheckConstraint(
            "generation_method IN ('seeded', 'mock', 'manual', 'LLM')",
            name="ck_summaries_generation_method",
        ),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    meeting_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("meetings.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
    )
    overview: Mapped[str] = mapped_column(Text, nullable=False, default="")
    key_points: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON, nullable=False, default=list
    )
    decisions: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON, nullable=False, default=list
    )
    generation_method: Mapped[str] = mapped_column(
        String(20), nullable=False, default="manual"
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, default=utcnow, onupdate=utcnow
    )

    meeting = relationship("Meeting", back_populates="summary")
