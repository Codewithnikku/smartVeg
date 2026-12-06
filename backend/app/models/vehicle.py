"""Vehicle model."""
from sqlalchemy import Enum, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base
from app.models.enums import VehicleStatus


class Vehicle(Base):
    __tablename__ = "vehicles"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    registration_number: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    capacity_kg: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    availability_status: Mapped[VehicleStatus] = mapped_column(
        Enum(VehicleStatus), default=VehicleStatus.AVAILABLE, nullable=False
    )
    # Denormalized current load, kept in sync by the collection service.
    current_load_kg: Mapped[float] = mapped_column(Numeric(10, 2), default=0, nullable=False)

    driver = relationship("Driver", back_populates="vehicle", uselist=False)
    batches = relationship("Batch", back_populates="vehicle")
    route_assignments = relationship("RouteAssignment", back_populates="vehicle")
