"""Market and distributor schemas."""
from typing import Optional

from pydantic import BaseModel, Field

from app.schemas.common import ORMModel


class MarketOut(ORMModel):
    id: int
    name: str
    address: str
    latitude: float
    longitude: float


class DistributorProfile(BaseModel):
    stall_number: Optional[str] = Field(default=None, max_length=40)
    market_id: Optional[int] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class DistributorOut(ORMModel):
    id: int
    user_id: int
    market_id: Optional[int] = None
    stall_number: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
