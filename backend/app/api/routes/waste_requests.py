"""Waste request endpoints."""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.deps import get_current_distributor, get_current_user, require_roles
from app.database.session import get_db
from app.models.collection import Collection
from app.models.distributor import Distributor
from app.models.driver import Driver
from app.models.enums import RequestStatus, UserRole
from app.models.user import User
from app.models.waste_request import WasteRequest
from app.schemas.common import Page
from app.schemas.waste_request import (
    RejectRequest,
    StatusChangeRequest,
    WasteRequestCreate,
    WasteRequestDetail,
    WasteRequestOut,
)
from app.services import audit_service, waste_request_service
from app.services.serializers import serialize_request
from app.utils.ids import generate_request_number

router = APIRouter(prefix="/waste-requests", tags=["Waste Requests"])


def _load(db: Session, request_id: int) -> WasteRequest:
    request = (
        db.query(WasteRequest)
        .options(
            joinedload(WasteRequest.distributor).joinedload(Distributor.user),
            joinedload(WasteRequest.distributor).joinedload(Distributor.market),
            joinedload(WasteRequest.collections).joinedload(Collection.batch),
            joinedload(WasteRequest.history),
        )
        .filter(WasteRequest.id == request_id)
        .first()
    )
    if not request:
        raise HTTPException(status_code=404, detail="Waste request not found")
    return request


@router.post("", response_model=WasteRequestOut, status_code=status.HTTP_201_CREATED)
def create_request(
    payload: WasteRequestCreate,
    distributor: Distributor = Depends(get_current_distributor),
    db: Session = Depends(get_db),
):
    request = WasteRequest(
        request_number=generate_request_number(),
        distributor_id=distributor.id,
        vegetable_type=payload.vegetable_type,
        estimated_weight=payload.estimated_weight,
        condition=payload.condition,
        image_url=payload.image_url,
        ai_classification=payload.ai_classification,
        ai_condition=payload.ai_condition,
        ai_confidence=payload.ai_confidence,
        ai_is_demo=payload.ai_is_demo,
        notes=payload.notes,
        latitude=payload.latitude if payload.latitude is not None else distributor.latitude,
        longitude=payload.longitude if payload.longitude is not None else distributor.longitude,
        status=RequestStatus.SUBMITTED,
    )
    db.add(request)
    db.flush()
    from app.models.status_history import RequestStatusHistory

    db.add(
        RequestStatusHistory(
            request_id=request.id,
            previous_status=None,
            new_status=RequestStatus.SUBMITTED,
            changed_by_user_id=distributor.user_id,
            notes="Request submitted",
        )
    )
    audit_service.record(
        db, distributor.user_id, "waste_request", request.id, "create", request.request_number
    )
    db.commit()
    return serialize_request(_load(db, request.id))


@router.get("", response_model=Page[WasteRequestOut])
def list_requests(
    status_filter: RequestStatus | None = Query(None, alias="status"),
    search: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(WasteRequest).options(
        joinedload(WasteRequest.distributor).joinedload(Distributor.user),
        joinedload(WasteRequest.distributor).joinedload(Distributor.market),
        joinedload(WasteRequest.collections).joinedload(Collection.batch),
    )

    # Role-based scoping
    if current_user.role == UserRole.DISTRIBUTOR:
        distributor = (
            db.query(Distributor).filter(Distributor.user_id == current_user.id).first()
        )
        query = query.filter(WasteRequest.distributor_id == (distributor.id if distributor else -1))
    elif current_user.role == UserRole.DRIVER:
        driver = db.query(Driver).filter(Driver.user_id == current_user.id).first()
        if driver:
            request_ids = select(Collection.request_id).where(Collection.driver_id == driver.id)
            query = query.filter(WasteRequest.id.in_(request_ids))
        else:
            query = query.filter(WasteRequest.id == -1)
    # admin and facility operators see everything

    if status_filter:
        query = query.filter(WasteRequest.status == status_filter)
    if search:
        like = f"%{search}%"
        query = query.filter(
            or_(
                WasteRequest.request_number.ilike(like),
                WasteRequest.vegetable_type.ilike(like),
            )
        )

    total = query.count()
    rows = (
        query.order_by(WasteRequest.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    pages = (total + page_size - 1) // page_size
    return Page(
        items=[serialize_request(r) for r in rows],
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@router.get("/{request_id}", response_model=WasteRequestDetail)
def get_request(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    request = _load(db, request_id)
    if current_user.role == UserRole.DISTRIBUTOR:
        distributor = (
            db.query(Distributor).filter(Distributor.user_id == current_user.id).first()
        )
        if not distributor or request.distributor_id != distributor.id:
            raise HTTPException(status_code=403, detail="Not your request")
    elif current_user.role == UserRole.DRIVER:
        driver = db.query(Driver).filter(Driver.user_id == current_user.id).first()
        assigned = (
            db.query(Collection.id)
            .filter(
                Collection.request_id == request.id,
                Collection.driver_id == (driver.id if driver else -1),
            )
            .first()
        )
        if not assigned:
            raise HTTPException(status_code=404, detail="Waste request not found")
    data = serialize_request(request)
    data["history"] = [
        {
            "id": h.id,
            "previous_status": h.previous_status,
            "new_status": h.new_status,
            "changed_by_user_id": h.changed_by_user_id,
            "notes": h.notes,
            "timestamp": h.timestamp,
        }
        for h in request.history
    ]
    return data


@router.get("/{request_id}/history", response_model=WasteRequestDetail)
def get_history(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return get_request(request_id, db, current_user)


@router.patch("/{request_id}/status", response_model=WasteRequestOut)
def change_status(
    request_id: int,
    payload: StatusChangeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role == UserRole.DISTRIBUTOR:
        raise HTTPException(status_code=403, detail="Distributors cannot change status")
    if current_user.role == UserRole.FACILITY_OPERATOR and payload.status not in {
        RequestStatus.PROCESSING,
        RequestStatus.PROCESSED,
    }:
        raise HTTPException(
            status_code=403, detail="Facility operators can only update processing statuses"
        )
    if current_user.role == UserRole.DRIVER and payload.status not in {
        RequestStatus.COLLECTED,
        RequestStatus.DELIVERED,
        RequestStatus.FAILED_PICKUP,
        RequestStatus.EXCEPTION,
    }:
        raise HTTPException(
            status_code=403, detail="Drivers can only update collection statuses"
        )

    request = _load(db, request_id)
    if current_user.role == UserRole.DRIVER:
        driver = db.query(Driver).filter(Driver.user_id == current_user.id).first()
        assigned = (
            db.query(Collection.id)
            .filter(
                Collection.request_id == request.id,
                Collection.driver_id == (driver.id if driver else -1),
            )
            .first()
        )
        if not assigned:
            raise HTTPException(status_code=404, detail="Waste request not found")

    # optional AI/manual classification correction when verifying
    if payload.vegetable_type:
        request.vegetable_type = payload.vegetable_type

    waste_request_service.change_status(db, request, payload.status, current_user.id, payload.notes)
    db.commit()
    return serialize_request(_load(db, request.id))


@router.post("/{request_id}/verify", response_model=WasteRequestOut)
def verify_request(
    request_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles(UserRole.ADMIN)),
    corrected_category: str | None = Query(None),
):
    request = _load(db, request_id)
    if corrected_category:
        request.vegetable_type = corrected_category
    waste_request_service.change_status(
        db, request, RequestStatus.VERIFIED, admin.id, "AI classification verified"
    )
    db.commit()
    return serialize_request(_load(db, request.id))


@router.post("/{request_id}/reject", response_model=WasteRequestOut)
def reject_request(
    request_id: int,
    payload: RejectRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles(UserRole.ADMIN)),
):
    request = _load(db, request_id)
    waste_request_service.change_status(
        db, request, RequestStatus.REJECTED, admin.id, payload.notes or "Rejected by admin"
    )
    db.commit()
    return serialize_request(_load(db, request.id))
