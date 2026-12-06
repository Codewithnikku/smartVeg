"""Batch model - groups several waste requests collected in a single trip."""
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Numeric, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base
from app.models.enums import BatchStatus


class Batch(Base):
    __tablename__ = "batches"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    batch_number: Mapped[str] = mapped_column(String(30), unique=True, index=True, nullable=False)
    vehicle_id: Mapped[int | None] = mapped_column(
        ForeignKey("vehicles.id", ondelete="SET NULL"), nullable=True
    )
    facility_id: Mapped[int | None] = mapped_column(
        ForeignKey("facilities.id", ondelete="SET NULL"), nullable=True
    )
    total_estimated_weight: Mapped[float] = mapped_column(Numeric(12, 2), default=0, nullable=False)
    actual_weight: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    status: Mapped[BatchStatus] = mapped_column(
        Enum(BatchStatus), default=BatchStatus.OPEN, nullable=False, index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    vehicle = relationship("Vehicle", back_populates="batches")
    facility = relationship("Facility", back_populates="batches")
    collections = relationship("Collection", back_populates="batch")
    processing_records = relationship("ProcessingRecord", back_populates="batch")
