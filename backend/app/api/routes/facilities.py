"""Facility endpoints."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.deps import get_current_user, require_roles
from app.database.session import get_db
from app.models.batch import Batch
from app.models.enums import BatchStatus, UserRole
from app.models.facility import Facility
from app.models.user import User
from app.schemas.facility import BatchOut, FacilityCreate, FacilityOut
from app.services import audit_service
from app.services.serializers import serialize_batch, serialize_facility

router = APIRouter(prefix="/facilities", tags=["Facilities"])

INCOMING_STATUSES = {BatchStatus.DELIVERED, BatchStatus.IN_TRANSIT, BatchStatus.OPEN}


@router.get("", response_model=list[FacilityOut])
def list_facilities(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    facilities = db.query(Facility).order_by(Facility.name).all()
    result = []
    for facility in facilities:
        incoming = (
            db.query(Batch)
            .filter(Batch.facility_id == facility.id, Batch.status.in_(INCOMING_STATUSES))
            .count()
        )
        result.append(serialize_facility(facility, incoming))
    return result


@router.post("", response_model=FacilityOut, status_code=status.HTTP_201_CREATED)
def create_facility(
    payload: FacilityCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles(UserRole.ADMIN)),
):
    facility = Facility(**payload.model_dump())
    db.add(facility)
    audit_service.record(db, admin.id, "facility", None, "create", payload.name)
    db.commit()
    db.refresh(facility)
    return serialize_facility(facility)


@router.get("/{facility_id}", response_model=FacilityOut)
def get_facility(
    facility_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    facility = db.get(Facility, facility_id)
    if not facility:
        raise HTTPException(status_code=404, detail="Facility not found")
    incoming = (
        db.query(Batch)
        .filter(Batch.facility_id == facility.id, Batch.status.in_(INCOMING_STATUSES))
        .count()
    )
    return serialize_facility(facility, incoming)


@router.get("/{facility_id}/incoming-batches", response_model=list[BatchOut])
def incoming_batches(
    facility_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    batches = (
        db.query(Batch)
        .options(joinedload(Batch.vehicle), joinedload(Batch.facility))
        .filter(Batch.facility_id == facility_id)
        .order_by(Batch.created_at.desc())
        .all()
    )
    return [serialize_batch(b) for b in batches]
