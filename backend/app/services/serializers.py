"""Convert ORM objects into API response dictionaries."""
from typing import Optional

from app.models.batch import Batch
from app.models.collection import Collection
from app.models.distributor import Distributor
from app.models.driver import Driver
from app.models.facility import Facility
from app.models.processing import ProcessingRecord
from app.models.user import User
from app.models.vehicle import Vehicle
from app.models.waste_request import WasteRequest


def _to_float(value) -> Optional[float]:
    return float(value) if value is not None else None


def serialize_request(request: WasteRequest) -> dict:
    distributor: Optional[Distributor] = request.distributor
    market_name = None
    stall = None
    distributor_name = None
    if distributor:
        stall = distributor.stall_number
        if distributor.market:
            market_name = distributor.market.name
        if distributor.user:
            distributor_name = distributor.user.name

    assigned_vehicle = None
    expected_pickup = None
    for collection in request.collections:
        if collection.batch and collection.batch.vehicle:
            assigned_vehicle = collection.batch.vehicle.registration_number
        if collection.pickup_time:
            expected_pickup = collection.pickup_time
        break

    return {
        "id": request.id,
        "request_number": request.request_number,
        "distributor_id": request.distributor_id,
        "vegetable_type": request.vegetable_type,
        "estimated_weight": _to_float(request.estimated_weight),
        "condition": request.condition,
        "image_url": request.image_url,
        "ai_classification": request.ai_classification,
        "ai_condition": request.ai_condition,
        "ai_confidence": _to_float(request.ai_confidence),
        "ai_is_demo": request.ai_is_demo,
        "notes": request.notes,
        "latitude": request.latitude,
        "longitude": request.longitude,
        "status": request.status,
        "priority": request.priority,
        "created_at": request.created_at,
        "distributor_name": distributor_name,
        "market_name": market_name,
        "stall_number": stall,
        "assigned_vehicle": assigned_vehicle,
        "expected_pickup": expected_pickup,
    }


def serialize_vehicle(vehicle: Vehicle) -> dict:
    driver_name = None
    if vehicle.driver and vehicle.driver.user:
        driver_name = vehicle.driver.user.name
    return {
        "id": vehicle.id,
        "registration_number": vehicle.registration_number,
        "capacity_kg": _to_float(vehicle.capacity_kg),
        "availability_status": vehicle.availability_status,
        "current_load_kg": _to_float(vehicle.current_load_kg) or 0.0,
        "driver_name": driver_name,
    }


def serialize_driver(driver: Driver) -> dict:
    return {
        "id": driver.id,
        "user_id": driver.user_id,
        "vehicle_id": driver.vehicle_id,
        "name": driver.user.name if driver.user else None,
        "email": driver.user.email if driver.user else None,
        "phone": driver.user.phone if driver.user else None,
        "vehicle_registration": (
            driver.vehicle.registration_number if driver.vehicle else None
        ),
    }


def serialize_facility(facility: Facility, incoming: int = 0) -> dict:
    return {
        "id": facility.id,
        "name": facility.name,
        "facility_type": facility.facility_type,
        "capacity": _to_float(facility.capacity),
        "address": facility.address,
        "latitude": facility.latitude,
        "longitude": facility.longitude,
        "current_incoming_batches": incoming,
    }


def serialize_batch(batch: Batch) -> dict:
    return {
        "id": batch.id,
        "batch_number": batch.batch_number,
        "vehicle_id": batch.vehicle_id,
        "facility_id": batch.facility_id,
        "total_estimated_weight": _to_float(batch.total_estimated_weight),
        "actual_weight": _to_float(batch.actual_weight),
        "status": batch.status,
        "created_at": batch.created_at,
        "vehicle_registration": (
            batch.vehicle.registration_number if batch.vehicle else None
        ),
        "facility_name": batch.facility.name if batch.facility else None,
    }


def serialize_batch_stops(batch: Batch) -> list:
    stops = []
    for collection in batch.collections:
        request = collection.request
        distributor = request.distributor if request else None
        stops.append(
            {
                "collection_id": collection.id,
                "request_id": request.id,
                "request_number": request.request_number,
                "distributor_name": (
                    distributor.user.name if distributor and distributor.user else None
                ),
                "stall_number": distributor.stall_number if distributor else None,
                "latitude": request.latitude,
                "longitude": request.longitude,
                "estimated_weight": _to_float(request.estimated_weight),
                "status": collection.status.value,
            }
        )
    return stops


def serialize_collection(collection: Collection) -> dict:
    return {
        "id": collection.id,
        "request_id": collection.request_id,
        "batch_id": collection.batch_id,
        "vehicle_id": collection.vehicle_id,
        "driver_id": collection.driver_id,
        "actual_weight": _to_float(collection.actual_weight),
        "status": collection.status,
        "proof_url": collection.proof_url,
        "pickup_time": collection.pickup_time,
        "delivery_time": collection.delivery_time,
    }


def serialize_processing(record: ProcessingRecord) -> dict:
    return {
        "id": record.id,
        "batch_id": record.batch_id,
        "facility_id": record.facility_id,
        "received_weight": _to_float(record.received_weight),
        "accepted_weight": _to_float(record.accepted_weight),
        "rejected_weight": _to_float(record.rejected_weight) or 0.0,
        "contamination_notes": record.contamination_notes,
        "inspection_notes": record.inspection_notes,
        "processing_method": record.processing_method,
        "input_quantity": _to_float(record.input_quantity),
        "output_quantity": _to_float(record.output_quantity),
        "status": record.status,
        "received_at": record.received_at,
        "completed_at": record.completed_at,
    }


def serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "phone": user.phone,
        "role": user.role,
        "is_active": user.is_active,
        "created_at": user.created_at,
    }
