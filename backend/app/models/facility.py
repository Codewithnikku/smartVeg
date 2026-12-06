"""Processing facility model."""
from sqlalchemy import Enum, Float, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base
from app.models.enums import FacilityType


class Facility(Base):
    __tablename__ = "facilities"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    facility_type: Mapped[FacilityType] = mapped_column(Enum(FacilityType), nullable=False)
    capacity: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    address: Mapped[str] = mapped_column(String(255), nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)

    batches = relationship("Batch", back_populates="facility")
    processing_records = relationship("ProcessingRecord", back_populates="facility")
