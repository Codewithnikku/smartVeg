"""Route assignment model - optimized collection route for a vehicle/day."""
from datetime import date, datetime

from sqlalchemy import Date, DateTime, ForeignKey, JSON, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base


class RouteAssignment(Base):
    __tablename__ = "route_assignments"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    vehicle_id: Mapped[int] = mapped_column(
        ForeignKey("vehicles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    driver_id: Mapped[int | None] = mapped_column(
        ForeignKey("drivers.id", ondelete="SET NULL"), nullable=True
    )
    assigned_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    # Ordered list of collection request ids, plus per-stop metadata.
    route_sequence: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    total_distance_m: Mapped[float | None] = mapped_column(nullable=True)
    estimated_duration_s: Mapped[float | None] = mapped_column(nullable=True)
    total_estimated_weight: Mapped[float | None] = mapped_column(nullable=True)
    is_simulated: Mapped[bool] = mapped_column(default=False, nullable=False)
    route_status: Mapped[str] = mapped_column(String(30), default="planned", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

    vehicle = relationship("Vehicle", back_populates="route_assignments")
