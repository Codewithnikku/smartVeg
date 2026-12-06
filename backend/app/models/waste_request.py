"""Waste request model - the entry point of the waste lifecycle."""
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, Numeric, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base
from app.models.enums import RequestStatus, WasteCondition


class WasteRequest(Base):
    __tablename__ = "waste_requests"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    request_number: Mapped[str] = mapped_column(String(30), unique=True, index=True, nullable=False)
    distributor_id: Mapped[int] = mapped_column(
        ForeignKey("distributors.id", ondelete="CASCADE"), nullable=False, index=True
    )
    vegetable_type: Mapped[str] = mapped_column(String(60), nullable=False)
    estimated_weight: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    condition: Mapped[WasteCondition] = mapped_column(Enum(WasteCondition), nullable=False)
    image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    ai_classification: Mapped[str | None] = mapped_column(String(60), nullable=True)
    ai_condition: Mapped[str | None] = mapped_column(String(40), nullable=True)
    ai_confidence: Mapped[float | None] = mapped_column(Numeric(5, 4), nullable=True)
    ai_is_demo: Mapped[bool] = mapped_column(default=False, nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    latitude: Mapped[float | None] = mapped_column(nullable=True)
    longitude: Mapped[float | None] = mapped_column(nullable=True)
    status: Mapped[RequestStatus] = mapped_column(
        Enum(RequestStatus), default=RequestStatus.SUBMITTED, nullable=False, index=True
    )
    priority: Mapped[str] = mapped_column(String(20), default="normal", nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    distributor = relationship("Distributor", back_populates="waste_requests")
    collections = relationship("Collection", back_populates="request")
    history = relationship(
        "RequestStatusHistory",
        back_populates="request",
        order_by="RequestStatusHistory.timestamp",
        cascade="all, delete-orphan",
    )
