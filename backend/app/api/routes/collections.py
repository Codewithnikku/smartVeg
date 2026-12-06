"""Collection endpoints: assignment, pickup and delivery."""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.deps import get_current_driver, get_current_user, require_roles
from app.database.session import get_db
from app.models.batch import Batch
from app.models.collection import Collection
from app.models.driver import Driver
from app.models.enums import UserRole
from app.models.user import User
from app.schemas.common import Page
from app.schemas.facility import (
    BatchDetail,
    BatchOut,
    DeliveryRequest,
    PickupRequest,
)
from app.services import collection_service
from app.services.serializers import (
    serialize_batch,
    serialize_batch_stops,
    serialize_collection,
)

router = APIRouter(prefix="/collections", tags=["Collections"])


class AssignRequest(BaseModel):
    vehicle_id: int
    request_ids: list[int] = Field(min_length=1)
    facility_id: int | None = None


@router.get("", response_model=Page[dict])
def list_collections(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Collection)
    if current_user.role == UserRole.DRIVER:
        driver = db.query(Driver).filter(Driver.user_id == current_user.id).first()
        query = query.filter(Collection.driver_id == (driver.id if driver else -1))
    total = query.count()
    rows = query.offset((page - 1) * page_size).limit(page_size).all()
    pages = (total + page_size - 1) // page_size
    return Page(
        items=[serialize_collection(c) for c in rows],
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@router.get("/batches", response_model=Page[BatchOut])
def list_batches(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Batch).options(joinedload(Batch.vehicle), joinedload(Batch.facility))
    if current_user.role == UserRole.DRIVER:
        driver = db.query(Driver).filter(Driver.user_id == current_user.id).first()
        assigned_batches = select(Collection.batch_id).where(
            Collection.driver_id == (driver.id if driver else -1)
        )
        query = query.filter(Batch.id.in_(assigned_batches))
    total = query.count()
    rows = query.order_by(Batch.created_at.desc()).offset((page - 1) * page_size).limit(page_size).all()
    pages = (total + page_size - 1) // page_size
    return Page(
        items=[serialize_batch(b) for b in rows],
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@router.post("/assign", response_model=BatchDetail, status_code=status.HTTP_201_CREATED)
def assign_vehicle(
    payload: AssignRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles(UserRole.ADMIN)),
):
    batch = collection_service.assign_requests(
        db, admin.id, payload.vehicle_id, payload.request_ids, payload.facility_id
    )
    db.commit()
    batch = db.get(Batch, batch.id)
    data = serialize_batch(batch)
    data["stops"] = serialize_batch_stops(batch)
    return data


@router.get("/{collection_id}", response_model=dict)
def get_collection(
    collection_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    collection = db.get(Collection, collection_id)
    if not collection:
        raise HTTPException(status_code=404, detail="Collection not found")
    if current_user.role == UserRole.DRIVER:
        driver = db.query(Driver).filter(Driver.user_id == current_user.id).first()
        if not driver or collection.driver_id != driver.id:
            raise HTTPException(status_code=404, detail="Collection not found")
    return serialize_collection(collection)


@router.post("/{collection_id}/pickup", response_model=dict)
def confirm_pickup(
    collection_id: int,
    payload: PickupRequest,
    db: Session = Depends(get_db),
    driver_user: User = Depends(require_roles(UserRole.DRIVER, UserRole.ADMIN)),
):
    collection = db.get(Collection, collection_id)
    if not collection:
        raise HTTPException(status_code=404, detail="Collection not found")
    if driver_user.role == UserRole.DRIVER:
        driver = db.query(Driver).filter(Driver.user_id == driver_user.id).first()
        if not driver or collection.driver_id != driver.id:
            raise HTTPException(status_code=404, detail="Collection not found")
    collection_service.record_pickup(
        db, driver_user.id, collection, payload.actual_weight, payload.proof_url, payload.notes
    )
    db.commit()
    db.refresh(collection)
    return serialize_collection(collection)


@router.post("/{collection_id}/delivery", response_model=dict)
def confirm_delivery(
    collection_id: int,
    payload: DeliveryRequest,
    db: Session = Depends(get_db),
    driver_user: User = Depends(require_roles(UserRole.DRIVER, UserRole.ADMIN)),
):
    collection = db.get(Collection, collection_id)
    if not collection:
        raise HTTPException(status_code=404, detail="Collection not found")
    if driver_user.role == UserRole.DRIVER:
        driver = db.query(Driver).filter(Driver.user_id == driver_user.id).first()
        if not driver or collection.driver_id != driver.id:
            raise HTTPException(status_code=404, detail="Collection not found")
    collection_service.record_delivery(
        db, driver_user.id, collection, payload.facility_id, payload.notes
    )
    db.commit()
    db.refresh(collection)
    return serialize_collection(collection)
