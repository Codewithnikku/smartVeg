"""Notification schemas."""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel

from app.models.enums import NotificationType
from app.schemas.common import ORMModel


class NotificationOut(ORMModel):
    id: int
    message: str
    notification_type: NotificationType
    link: Optional[str] = None
    is_read: bool
    created_at: datetime


class NotificationCreate(BaseModel):
    user_id: int
    message: str
    notification_type: NotificationType = NotificationType.INFO
    link: Optional[str] = None
