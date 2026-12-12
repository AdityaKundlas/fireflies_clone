"""Transcript segment endpoints."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.transcript import (
    TranscriptListResponse,
    TranscriptSegmentCreate,
    TranscriptSegmentResponse,
    TranscriptSegmentUpdate,
)
from app.services import transcript_service

router = APIRouter(prefix="/meetings/{meeting_id}/transcript", tags=["transcript"])


@router.get("", response_model=TranscriptListResponse)
def get_transcript(
    meeting_id: int,
    db: Session = Depends(get_db),
) -> TranscriptListResponse:
    return transcript_service.list_transcript(db, meeting_id)


@router.post(
    "",
    response_model=TranscriptSegmentResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_segment(
    meeting_id: int,
    payload: TranscriptSegmentCreate,
    db: Session = Depends(get_db),
) -> TranscriptSegmentResponse:
    return transcript_service.create_segment(db, meeting_id, payload)


@router.patch("/{segment_id}", response_model=TranscriptSegmentResponse)
def update_segment(
    meeting_id: int,
    segment_id: int,
    payload: TranscriptSegmentUpdate,
    db: Session = Depends(get_db),
) -> TranscriptSegmentResponse:
    return transcript_service.update_segment(db, meeting_id, segment_id, payload)


@router.delete("/{segment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_segment(
    meeting_id: int,
    segment_id: int,
    db: Session = Depends(get_db),
) -> None:
    transcript_service.delete_segment(db, meeting_id, segment_id)
