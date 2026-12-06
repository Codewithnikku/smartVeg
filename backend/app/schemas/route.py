"""Route optimization schemas."""
from datetime import date
from typing import List, Optional

from pydantic import BaseModel, Field

from app.schemas.common import ORMModel


class RouteOptimizeRequest(BaseModel):
    vehicle_id: int
    request_ids: List[int] = Field(default_factory=list)
    facility_id: Optional[int] = None
    assigned_date: Optional[date] = None
    start_latitude: Optional[float] = None
    start_longitude: Optional[float] = None


class RouteStop(BaseModel):
    sequence: int
    request_id: int
    request_number: str
    distributor_name: Optional[str] = None
    latitude: float
    longitude: float
    location_is_approximate: bool = False
    estimated_weight: float
    distance_from_previous_m: float
    cumulative_weight: float


class RouteResult(BaseModel):
    vehicle_id: int
    vehicle_registration: Optional[str] = None
    is_simulated: bool
    stops: List[RouteStop]
    total_distance_m: float
    estimated_duration_s: float
    total_estimated_weight: float
    facility_id: Optional[int] = None
    geometry: Optional[list] = None


class RouteAssignmentOut(ORMModel):
    id: int
    vehicle_id: int
    driver_id: Optional[int] = None
    assigned_date: date
    route_sequence: list
    total_distance_m: Optional[float] = None
    estimated_duration_s: Optional[float] = None
    total_estimated_weight: Optional[float] = None
    is_simulated: bool
    route_status: str
