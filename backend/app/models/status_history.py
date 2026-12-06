"""Status history model - full audit trail of request status changes."""
from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, String, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base
from app.models.enums import RequestStatus


class RequestStatusHistory(Base):
    __tablename__ = "request_status_history"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    request_id: Mapped[int] = mapped_column(
        ForeignKey("waste_requests.id", ondelete="CASCADE"), nullable=False, index=True
    )
    previous_status: Mapped[RequestStatus | None] = mapped_column(Enum(RequestStatus), nullable=True)
    new_status: Mapped[RequestStatus] = mapped_column(Enum(RequestStatus), nullable=False)
    changed_by_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    notes: Mapped[str | None] = mapped_column(String(500), nullable=True)
    timestamp: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    request = relationship("WasteRequest", back_populates="history")
