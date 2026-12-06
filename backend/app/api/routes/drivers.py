"""Driver endpoints (administrator management + driver self view)."""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.core.deps import get_current_driver, require_roles
from app.database.session import get_db
from app.models.collection import Collection
from app.models.driver import Driver
from app.models.enums import CollectionStatus, UserRole, VehicleStatus
from app.models.route_assignment import RouteAssignment
from app.models.user import User
from app.models.vehicle import Vehicle
from app.schemas.common import Message, Page
from app.schemas.vehicle import DriverCreate, DriverOut, DriverUpdate
from app.services import audit_service
from app.services.serializers import serialize_driver

router = APIRouter(prefix="/drivers", tags=["Drivers"])


@router.get("", response_model=Page[DriverOut])
def list_drivers(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
):
    query = db.query(Driver).options(joinedload(Driver.user), joinedload(Driver.vehicle))
    total = query.count()
    rows = query.offset((page - 1) * page_size).limit(page_size).all()
    pages = (total + page_size - 1) // page_size
    return Page(
        items=[serialize_driver(d) for d in rows],
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@router.post("", response_model=DriverOut)
def create_driver(
    payload: DriverCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles(UserRole.ADMIN)),
):
    user = db.get(User, payload.user_id)
    if not user or user.role != UserRole.DRIVER:
        raise HTTPException(status_code=400, detail="User is not a driver account")
    if db.query(Driver).filter(Driver.user_id == payload.user_id).first():
        raise HTTPException(status_code=409, detail="Driver profile already exists")
    driver = Driver(user_id=payload.user_id, vehicle_id=payload.vehicle_id)
    db.add(driver)
    audit_service.record(db, admin.id, "driver", None, "create", str(payload.user_id))
    db.commit()
    db.refresh(driver)
    return serialize_driver(driver)


@router.get("/me", response_model=DriverOut)
def my_driver_profile(driver: Driver = Depends(get_current_driver)):
    return serialize_driver(driver)


@router.patch("/{driver_id}", response_model=DriverOut)
def update_driver(
    driver_id: int,
    payload: DriverUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles(UserRole.ADMIN)),
):
    driver = db.get(Driver, driver_id)
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")

    data = payload.model_dump(exclude_unset=True)
    if "vehicle_id" in data:
        vehicle_id = data["vehicle_id"]
        if vehicle_id is not None:
            vehicle = db.get(Vehicle, vehicle_id)
            if not vehicle:
                raise HTTPException(status_code=404, detail="Vehicle not found")
            assigned_driver = (
                db.query(Driver)
                .filter(Driver.vehicle_id == vehicle_id, Driver.id != driver.id)
                .first()
            )
            if assigned_driver:
                raise HTTPException(status_code=409, detail="Vehicle is already assigned to another driver")

        previous_vehicle_id = driver.vehicle_id
        if previous_vehicle_id and previous_vehicle_id != vehicle_id:
            previous = db.get(Vehicle, previous_vehicle_id)
            if previous:
                previous.availability_status = VehicleStatus.AVAILABLE
            db.query(Collection).filter(
                Collection.vehicle_id == previous_vehicle_id,
                Collection.driver_id == driver.id,
                Collection.status == CollectionStatus.PENDING,
            ).update({Collection.driver_id: None}, synchronize_session=False)
            db.query(RouteAssignment).filter(
                RouteAssignment.vehicle_id == previous_vehicle_id,
                RouteAssignment.driver_id == driver.id,
                RouteAssignment.route_status == "planned",
            ).update({RouteAssignment.driver_id: None}, synchronize_session=False)

        driver.vehicle_id = vehicle_id
        if vehicle_id is not None:
            db.query(Collection).filter(
                Collection.vehicle_id == vehicle_id,
                Collection.status == CollectionStatus.PENDING,
            ).update({Collection.driver_id: driver.id}, synchronize_session=False)
            db.query(RouteAssignment).filter(
                RouteAssignment.vehicle_id == vehicle_id,
                RouteAssignment.route_status == "planned",
            ).update({RouteAssignment.driver_id: driver.id}, synchronize_session=False)
    audit_service.record(db, admin.id, "driver", driver.id, "assign_vehicle", str(driver.vehicle_id))
    db.commit()
    db.refresh(driver)
    return serialize_driver(driver)
