"""Processing record model - facility reception and processing of a batch."""
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base
from app.models.enums import ProcessingMethod


class ProcessingRecord(Base):
    __tablename__ = "processing_records"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    batch_id: Mapped[int] = mapped_column(
        ForeignKey("batches.id", ondelete="CASCADE"), nullable=False, index=True
    )
    facility_id: Mapped[int] = mapped_column(
        ForeignKey("facilities.id", ondelete="CASCADE"), nullable=False, index=True
    )
    received_weight: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    accepted_weight: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    rejected_weight: Mapped[float] = mapped_column(Numeric(12, 2), default=0, nullable=False)
    contamination_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    inspection_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    processing_method: Mapped[ProcessingMethod | None] = mapped_column(
        Enum(ProcessingMethod), nullable=True
    )
    input_quantity: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    output_quantity: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    status: Mapped[str] = mapped_column(String(30), default="pending", nullable=False)
    received_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    batch = relationship("Batch", back_populates="processing_records")
    facility = relationship("Facility", back_populates="processing_records")
