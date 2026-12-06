"""Analytics schemas."""
from typing import List, Optional

from pydantic import BaseModel


class DashboardStats(BaseModel):
    total_waste_collected_kg: float
    pending_requests: int
    active_vehicles: int
    completed_collections: int
    recovery_rate: float
    processing_facilities: int
    total_requests: int
    total_distributors: int


class TimeSeriesPoint(BaseModel):
    label: str
    value: float


class CategoryBreakdown(BaseModel):
    category: str
    weight_kg: float
    count: int


class VehicleUtilization(BaseModel):
    vehicle_id: int
    registration_number: str
    trips: int
    total_weight_kg: float
    utilization_pct: float


class FacilityPerformance(BaseModel):
    facility_id: int
    name: str
    batches_received: int
    input_kg: float
    output_kg: float
    recovery_pct: float


class EnvironmentalImpact(BaseModel):
    total_collected_kg: float
    total_recovered_kg: float
    total_rejected_kg: float
    co2_saved_kg: float
    compost_produced_kg: float
    landfill_diversion_kg: float
    recovery_rate_pct: float


class WasteAnalytics(BaseModel):
    daily: List[TimeSeriesPoint]
    weekly: List[TimeSeriesPoint]
    monthly: List[TimeSeriesPoint]
    by_category: List[CategoryBreakdown]
    by_stall: List[CategoryBreakdown]


class VehicleAnalytics(BaseModel):
    utilization: List[VehicleUtilization]
    facilities: List[FacilityPerformance]
