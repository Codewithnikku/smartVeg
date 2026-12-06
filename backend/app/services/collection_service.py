"""Collection workflow service: vehicle assignment, pickup and delivery."""
from datetime import datetime
from typing import List, Optional

from fastapi import HTTPException, status as http_status
from sqlalchemy.orm import Session, joinedload

from app.models.batch import Batch
from app.models.collection import Collection
from app.models.driver import Driver
from app.models.enums import BatchStatus, CollectionStatus, RequestStatus, VehicleStatus
from app.models.vehicle import Vehicle
from app.models.waste_request import WasteRequest
from app.services import audit_service, waste_request_service
from app.utils.ids import generate_batch_number


def _vehicle_load(db: Session, vehicle_id: int) -> float:
    """Sum of estimated weights still assigned to a vehicle (not yet collected)."""
    rows = (
        db.query(WasteRequest)
        .join(Collection, Collection.request_id == WasteRequest.id)
        .filter(
            Collection.vehicle_id == vehicle_id,
            Collection.status == CollectionStatus.PENDING,
        )
        .all()
    )
    return sum(float(r.estimated_weight) for r in rows)


def assign_requests(
    db: Session,
    actor_user_id: int,
    vehicle_id: int,
    request_ids: List[int],
    facility_id: Optional[int] = None,
    batch: Optional[Batch] = None,
) -> Batch:
    vehicle = db.get(Vehicle, vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    if vehicle.availability_status in {VehicleStatus.MAINTENANCE, VehicleStatus.INACTIVE}:
        raise HTTPException(status_code=400, detail="Vehicle is not available for assignment")

    requests = (
        db.query(WasteRequest)
        .options(joinedload(WasteRequest.collections))
        .filter(WasteRequest.id.in_(request_ids))
        .all()
    )
    if len(requests) != len(set(request_ids)):
        raise HTTPException(status_code=404, detail="One or more requests were not found")

    for request in requests:
        if request.status not in {RequestStatus.VERIFIED, RequestStatus.ASSIGNED}:
            raise HTTPException(
                status_code=http_status.HTTP_409_CONFLICT,
                detail=(
                    f"Request {request.request_number} must be verified before assignment "
                    f"(current status: {request.status.value})"
                ),
            )

    # Capacity validation against the vehicle's real capacity.
    prospective = _vehicle_load(db, vehicle_id)
    new_weight = sum(float(r.estimated_weight) for r in requests)
    if prospective + new_weight > float(vehicle.capacity_kg):
        raise HTTPException(
            status_code=http_status.HTTP_409_CONFLICT,
            detail=(
                f"Vehicle capacity exceeded: {prospective + new_weight:.1f}kg requested "
                f"but capacity is {float(vehicle.capacity_kg):.1f}kg"
            ),
        )

    if batch is None:
        batch = Batch(
            batch_number=generate_batch_number(),
            vehicle_id=vehicle_id,
            facility_id=facility_id,
            status=BatchStatus.OPEN,
        )
        db.add(batch)
        db.flush()

    driver = db.query(Driver).filter(Driver.vehicle_id == vehicle_id).first()

    for request in requests:
        existing = None
        for collection in request.collections:
            if collection.status == CollectionStatus.PENDING:
                existing = collection
                break
        if existing:
            existing.vehicle_id = vehicle_id
            existing.batch_id = batch.id
            existing.driver_id = driver.id if driver else None
        else:
            db.add(
                Collection(
                    request_id=request.id,
                    batch_id=batch.id,
                    vehicle_id=vehicle_id,
                    driver_id=driver.id if driver else None,
                    status=CollectionStatus.PENDING,
                )
            )
        if request.status != RequestStatus.ASSIGNED:
            waste_request_service.change_status(
                db, request, RequestStatus.ASSIGNED, actor_user_id, f"Assigned to {vehicle.registration_number}"
            )

    batch.total_estimated_weight = _batch_estimated_total(db, batch.id)
    vehicle.availability_status = VehicleStatus.ASSIGNED
    vehicle.current_load_kg = _vehicle_load(db, vehicle_id)
    audit_service.record(
        db, actor_user_id, "batch", batch.id, "assign", f"vehicle={vehicle_id} requests={request_ids}"
    )
    return batch


def _batch_estimated_total(db: Session, batch_id: int) -> float:
    rows = (
        db.query(WasteRequest)
        .join(Collection, Collection.request_id == WasteRequest.id)
        .filter(Collection.batch_id == batch_id)
        .all()
    )
    return sum(float(r.estimated_weight) for r in rows)


def record_pickup(
    db: Session,
    actor_user_id: int,
    collection: Collection,
    actual_weight: float,
    proof_url: Optional[str],
    notes: Optional[str],
) -> Collection:
    if collection.status != CollectionStatus.PENDING:
        raise HTTPException(status_code=409, detail="Collection is not pending pickup")
    vehicle = db.get(Vehicle, collection.vehicle_id) if collection.vehicle_id else None

    collection.actual_weight = actual_weight
    collection.proof_url = proof_url
    collection.notes = notes
    collection.status = CollectionStatus.PICKED_UP
    collection.pickup_time = datetime.utcnow()

    if vehicle:
        # Free the estimated slot, then hold the actual collected weight.
        vehicle.current_load_kg = max(
            0.0, float(vehicle.current_load_kg) - float(collection.request.estimated_weight)
        )

    waste_request_service.change_status(
        db, collection.request, RequestStatus.COLLECTED, actor_user_id, "Pickup confirmed"
    )
    if collection.batch:
        collection.batch.status = BatchStatus.IN_TRANSIT
    audit_service.record(
        db, actor_user_id, "collection", collection.id, "pickup", f"weight={actual_weight}"
    )
    return collection


def record_delivery(
    db: Session,
    actor_user_id: int,
    collection: Collection,
    facility_id: Optional[int],
    notes: Optional[str],
) -> Collection:
    if collection.status != CollectionStatus.PICKED_UP:
        raise HTTPException(status_code=409, detail="Collection must be picked up before delivery")
    collection.status = CollectionStatus.DELIVERED
    collection.delivery_time = datetime.utcnow()
    if notes:
        collection.notes = notes

    batch = collection.batch
    if batch:
        if facility_id:
            batch.facility_id = facility_id
        batch.actual_weight = (float(batch.actual_weight or 0)) + float(collection.actual_weight or 0)
        remaining = [c for c in batch.collections if c.status != CollectionStatus.DELIVERED]
        if not remaining:
            batch.status = BatchStatus.DELIVERED
            vehicle = db.get(Vehicle, batch.vehicle_id) if batch.vehicle_id else None
            if vehicle:
                vehicle.current_load_kg = 0
                vehicle.availability_status = VehicleStatus.AVAILABLE

    waste_request_service.change_status(
        db, collection.request, RequestStatus.DELIVERED, actor_user_id, "Delivered to facility"
    )
    audit_service.record(db, actor_user_id, "collection", collection.id, "delivery", None)
    return collection
