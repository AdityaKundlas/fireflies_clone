"""Action item CRUD and status transition service."""

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import NotFoundError
from app.models import ActionItem
from app.models.meeting import utcnow
from app.schemas.action_item import ActionItemCreate, ActionItemResponse, ActionItemUpdate
from app.services.helpers import (
    get_meeting_or_404,
    validate_participant_in_meeting,
    validate_segment_in_meeting,
)
from app.services.meeting_service import serialize_action_item


def _load_action_item_or_404(db: Session, action_item_id: int) -> ActionItem:
    item = db.scalar(
        select(ActionItem)
        .where(ActionItem.id == action_item_id)
        .options(
            selectinload(ActionItem.assignee),
            selectinload(ActionItem.source_segment),
        )
    )
    if item is None:
        raise NotFoundError(
            f"Action item {action_item_id} not found.",
            code="ACTION_ITEM_NOT_FOUND",
        )
    return item


def list_action_items(db: Session, meeting_id: int) -> list[ActionItemResponse]:
    get_meeting_or_404(db, meeting_id)
    items = db.scalars(
        select(ActionItem)
        .where(ActionItem.meeting_id == meeting_id)
        .options(
            selectinload(ActionItem.assignee),
            selectinload(ActionItem.source_segment),
        )
        .order_by(ActionItem.created_at.asc(), ActionItem.id.asc())
    ).all()
    return [serialize_action_item(item) for item in items]


def create_action_item(
    db: Session, meeting_id: int, payload: ActionItemCreate
) -> ActionItemResponse:
    get_meeting_or_404(db, meeting_id)

    assignee = None
    if payload.assignee_id is not None:
        assignee = validate_participant_in_meeting(db, meeting_id, payload.assignee_id)

    source_seg = None
    if payload.source_segment_id is not None:
        source_seg = validate_segment_in_meeting(db, meeting_id, payload.source_segment_id)

    item = ActionItem(
        meeting_id=meeting_id,
        assignee_id=assignee.id if assignee else None,
        source_segment_id=source_seg.id if source_seg else None,
        description=payload.description.strip(),
        status="pending",
        due_date=payload.due_date,
    )
    db.add(item)
    db.commit()
    return serialize_action_item(_load_action_item_or_404(db, item.id))


def update_action_item(
    db: Session, action_item_id: int, payload: ActionItemUpdate
) -> ActionItemResponse:
    item = _load_action_item_or_404(db, action_item_id)

    if payload.description is not None:
        item.description = payload.description.strip()

    if "assignee_id" in payload.model_fields_set:
        if payload.assignee_id is None:
            item.assignee_id = None
        else:
            validate_participant_in_meeting(db, item.meeting_id, payload.assignee_id)
            item.assignee_id = payload.assignee_id

    if "source_segment_id" in payload.model_fields_set:
        if payload.source_segment_id is None:
            item.source_segment_id = None
        else:
            validate_segment_in_meeting(db, item.meeting_id, payload.source_segment_id)
            item.source_segment_id = payload.source_segment_id

    if "due_date" in payload.model_fields_set:
        item.due_date = payload.due_date

    if payload.status is not None:
        if payload.status == "completed" and item.status != "completed":
            item.completed_at = utcnow()
        elif payload.status == "pending":
            item.completed_at = None
        item.status = payload.status

    db.commit()
    return serialize_action_item(_load_action_item_or_404(db, item.id))


def delete_action_item(db: Session, action_item_id: int) -> None:
    item = _load_action_item_or_404(db, action_item_id)
    db.delete(item)
    db.commit()
