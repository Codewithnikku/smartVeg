"""Facility, batch, collection and processing schemas."""
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field

from app.models.enums import (
    BatchStatus,
    CollectionStatus,
    FacilityType,
    ProcessingMethod,
)
from app.schemas.common import ORMModel


class FacilityCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    facility_type: FacilityType
    capacity: float = Field(gt=0)
    address: str = Field(min_length=2, max_length=255)
    latitude: float
    longitude: float


class FacilityOut(ORMModel):
    id: int
    name: str
    facility_type: FacilityType
    capacity: float
    address: str
    latitude: float
    longitude: float
    current_incoming_batches: Optional[int] = 0


class BatchStop(BaseModel):
    collection_id: int
    request_id: int
    request_number: str
    distributor_name: Optional[str] = None
    stall_number: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    estimated_weight: float
    status: str


class BatchOut(ORMModel):
    id: int
    batch_number: str
    vehicle_id: Optional[int] = None
    facility_id: Optional[int] = None
    total_estimated_weight: float
    actual_weight: Optional[float] = None
    status: BatchStatus
    created_at: datetime
    vehicle_registration: Optional[str] = None
    facility_name: Optional[str] = None


class BatchDetail(BatchOut):
    stops: List[BatchStop] = []


class PickupRequest(BaseModel):
    actual_weight: float = Field(gt=0)
    proof_url: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=500)


class DeliveryRequest(BaseModel):
    facility_id: Optional[int] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class CollectionOut(ORMModel):
    id: int
    request_id: int
    batch_id: Optional[int] = None
    vehicle_id: Optional[int] = None
    driver_id: Optional[int] = None
    actual_weight: Optional[float] = None
    status: CollectionStatus
    proof_url: Optional[str] = None
    pickup_time: Optional[datetime] = None
    delivery_time: Optional[datetime] = None


class InspectionRequest(BaseModel):
    received_weight: float = Field(gt=0)
    rejected_weight: float = Field(default=0, ge=0)
    contamination_notes: Optional[str] = Field(default=None, max_length=1000)
    inspection_notes: Optional[str] = Field(default=None, max_length=1000)


class ProcessingCreate(BaseModel):
    processing_method: ProcessingMethod
    input_quantity: float = Field(gt=0)
    output_quantity: Optional[float] = Field(default=None, ge=0)
    processing_date: Optional[datetime] = None


class ProcessingComplete(BaseModel):
    output_quantity: float = Field(gt=0)


class ProcessingRecordOut(ORMModel):
    id: int
    batch_id: int
    facility_id: int
    received_weight: Optional[float] = None
    accepted_weight: Optional[float] = None
    rejected_weight: float
    contamination_notes: Optional[str] = None
    inspection_notes: Optional[str] = None
    processing_method: Optional[ProcessingMethod] = None
    input_quantity: Optional[float] = None
    output_quantity: Optional[float] = None
    status: str
    received_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
