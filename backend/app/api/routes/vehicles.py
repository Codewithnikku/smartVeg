"""Vehicle endpoints (administrator management)."""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.deps import get_current_user, require_roles
from app.database.session import get_db
from app.models.enums import UserRole, VehicleStatus
from app.models.user import User
from app.models.vehicle import Vehicle
from app.schemas.common import Message, Page
from app.schemas.vehicle import VehicleCreate, VehicleOut, VehicleUpdate
from app.services import audit_service
from app.services.serializers import serialize_vehicle

router = APIRouter(prefix="/vehicles", tags=["Vehicles"])


@router.get("", response_model=Page[VehicleOut])
def list_vehicles(
    availability_status: VehicleStatus | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(Vehicle).options(joinedload(Vehicle.driver))
    if availability_status:
        query = query.filter(Vehicle.availability_status == availability_status)
    total = query.count()
    rows = query.offset((page - 1) * page_size).limit(page_size).all()
    pages = (total + page_size - 1) // page_size
    return Page(
        items=[serialize_vehicle(v) for v in rows],
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@router.post("", response_model=VehicleOut, status_code=status.HTTP_201_CREATED)
def create_vehicle(
    payload: VehicleCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles(UserRole.ADMIN)),
):
    if db.query(Vehicle).filter(Vehicle.registration_number == payload.registration_number).first():
        raise HTTPException(status_code=409, detail="Registration number already exists")
    vehicle = Vehicle(**payload.model_dump())
    db.add(vehicle)
    audit_service.record(db, admin.id, "vehicle", None, "create", payload.registration_number)
    db.commit()
    db.refresh(vehicle)
    return serialize_vehicle(vehicle)


@router.get("/{vehicle_id}", response_model=VehicleOut)
def get_vehicle(
    vehicle_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    vehicle = db.get(Vehicle, vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    return serialize_vehicle(vehicle)


@router.patch("/{vehicle_id}", response_model=VehicleOut)
def update_vehicle(
    vehicle_id: int,
    payload: VehicleUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles(UserRole.ADMIN)),
):
    vehicle = db.get(Vehicle, vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    data = payload.model_dump(exclude_unset=True)
    if "capacity_kg" in data and float(vehicle.current_load_kg) > float(data["capacity_kg"]):
        raise HTTPException(
            status_code=400, detail="Capacity cannot be lower than current load"
        )
    for key, value in data.items():
        setattr(vehicle, key, value)
    audit_service.record(db, admin.id, "vehicle", vehicle.id, "update", str(data))
    db.commit()
    db.refresh(vehicle)
    return serialize_vehicle(vehicle)


@router.delete("/{vehicle_id}", response_model=Message)
def delete_vehicle(
    vehicle_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles(UserRole.ADMIN)),
):
    vehicle = db.get(Vehicle, vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    audit_service.record(db, admin.id, "vehicle", vehicle.id, "delete")
    db.delete(vehicle)
    db.commit()
    return Message(detail="Vehicle deleted")
