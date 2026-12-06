"""Vehicle and driver schemas."""
from typing import Optional

from pydantic import BaseModel, Field

from app.models.enums import VehicleStatus
from app.schemas.common import ORMModel


class VehicleCreate(BaseModel):
    registration_number: str = Field(min_length=2, max_length=20)
    capacity_kg: float = Field(gt=0)
    availability_status: VehicleStatus = VehicleStatus.AVAILABLE


class VehicleUpdate(BaseModel):
    registration_number: Optional[str] = Field(default=None, max_length=20)
    capacity_kg: Optional[float] = Field(default=None, gt=0)
    availability_status: Optional[VehicleStatus] = None


class VehicleOut(ORMModel):
    id: int
    registration_number: str
    capacity_kg: float
    availability_status: VehicleStatus
    current_load_kg: float
    driver_name: Optional[str] = None


class DriverOut(ORMModel):
    id: int
    user_id: int
    vehicle_id: Optional[int] = None
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    vehicle_registration: Optional[str] = None


class DriverCreate(BaseModel):
    user_id: int
    vehicle_id: Optional[int] = None


class DriverUpdate(BaseModel):
    vehicle_id: Optional[int] = None


class VehicleAssignmentCreate(BaseModel):
    vehicle_id: int
    driver_id: Optional[int] = None
