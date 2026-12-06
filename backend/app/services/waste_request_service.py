"""Waste-request lifecycle service.

Centralises status transitions so every change is validated and recorded
in the status history table. Mandatory workflow stages cannot be skipped.
"""
from typing import Optional

from fastapi import HTTPException, status as http_status
from sqlalchemy.orm import Session

from app.models.enums import ALLOWED_TRANSITIONS, RequestStatus
from app.models.status_history import RequestStatusHistory
from app.models.waste_request import WasteRequest
from app.services import audit_service, notification_service


def change_status(
    db: Session,
    request: WasteRequest,
    new_status: RequestStatus,
    actor_user_id: Optional[int],
    notes: Optional[str] = None,
) -> WasteRequest:
    previous = request.status
    if previous == new_status:
        return request

    allowed = ALLOWED_TRANSITIONS.get(previous, set())
    if new_status not in allowed:
        raise HTTPException(
            status_code=http_status.HTTP_409_CONFLICT,
            detail=(
                f"Invalid status transition: cannot move from "
                f"'{previous.value}' to '{new_status.value}'"
            ),
        )

    request.status = new_status
    history = RequestStatusHistory(
        request_id=request.id,
        previous_status=previous,
        new_status=new_status,
        changed_by_user_id=actor_user_id,
        notes=notes,
    )
    db.add(history)
    audit_service.record(
        db,
        actor_user_id,
        "waste_request",
        request.id,
        f"status:{previous.value}->{new_status.value}",
        notes,
    )
    # Notify the owning distributor about meaningful changes.
    if request.distributor and request.distributor.user_id:
        notification_service.notify(
            db,
            request.distributor.user_id,
            f"Request {request.request_number} is now '{new_status.value}'",
            link=f"/distributor/requests/{request.id}",
        )
    return request
