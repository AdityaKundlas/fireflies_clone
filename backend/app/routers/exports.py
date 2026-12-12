"""Meeting export endpoint."""

from typing import Literal

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.services import export_service

router = APIRouter(prefix="/meetings/{meeting_id}/export", tags=["export"])


@router.get("")
def export_meeting(
    meeting_id: int,
    format: Literal["md", "txt"] = Query(default="md"),
    db: Session = Depends(get_db),
) -> Response:
    content, media_type, filename = export_service.export_meeting(db, meeting_id, format)
    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
