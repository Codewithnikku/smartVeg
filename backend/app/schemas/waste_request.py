"""Waste request schemas."""
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field

from app.models.enums import RequestStatus, WasteCondition
from app.schemas.common import ORMModel


class WasteRequestCreate(BaseModel):
    vegetable_type: str = Field(min_length=2, max_length=60)
    estimated_weight: float = Field(gt=0, le=100000)
    condition: WasteCondition
    image_url: Optional[str] = Field(default=None, max_length=500)
    ai_classification: Optional[str] = Field(default=None, max_length=60)
    ai_condition: Optional[str] = Field(default=None, max_length=40)
    ai_confidence: Optional[float] = Field(default=None, ge=0, le=1)
    ai_is_demo: bool = False
    notes: Optional[str] = Field(default=None, max_length=1000)
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class StatusChangeRequest(BaseModel):
    status: RequestStatus
    notes: Optional[str] = Field(default=None, max_length=500)
    vegetable_type: Optional[str] = Field(default=None, max_length=60)


class RejectRequest(BaseModel):
    notes: Optional[str] = Field(default=None, max_length=500)


class StatusHistoryOut(ORMModel):
    id: int
    previous_status: Optional[RequestStatus] = None
    new_status: RequestStatus
    changed_by_user_id: Optional[int] = None
    notes: Optional[str] = None
    timestamp: datetime


class WasteRequestOut(ORMModel):
    id: int
    request_number: str
    distributor_id: int
    vegetable_type: str
    estimated_weight: float
    condition: WasteCondition
    image_url: Optional[str] = None
    ai_classification: Optional[str] = None
    ai_condition: Optional[str] = None
    ai_confidence: Optional[float] = None
    ai_is_demo: bool
    notes: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    status: RequestStatus
    priority: str
    created_at: datetime
    distributor_name: Optional[str] = None
    market_name: Optional[str] = None
    stall_number: Optional[str] = None
    assigned_vehicle: Optional[str] = None
    expected_pickup: Optional[datetime] = None


class WasteRequestDetail(WasteRequestOut):
    history: List[StatusHistoryOut] = []
