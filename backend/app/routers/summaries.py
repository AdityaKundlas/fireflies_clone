"""Meeting summary endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.summary import SummaryGenerateRequest, SummaryResponse, SummaryUpdate
from app.services import summary_service

router = APIRouter(prefix="/meetings/{meeting_id}/summary", tags=["summary"])


@router.get("", response_model=SummaryResponse)
def get_summary(
    meeting_id: int,
    db: Session = Depends(get_db),
) -> SummaryResponse:
    return summary_service.get_summary(db, meeting_id)


@router.patch("", response_model=SummaryResponse)
def update_summary(
    meeting_id: int,
    payload: SummaryUpdate,
    db: Session = Depends(get_db),
) -> SummaryResponse:
    return summary_service.update_summary(db, meeting_id, payload)


@router.post("/generate", response_model=SummaryResponse)
def generate_summary(
    meeting_id: int,
    payload: SummaryGenerateRequest | None = None,
    db: Session = Depends(get_db),
) -> SummaryResponse:
    force = payload.force if payload is not None else False
    return summary_service.generate_summary(db, meeting_id, force=force)
