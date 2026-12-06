"""Notification creation helpers."""
from typing import Optional

from sqlalchemy.orm import Session

from app.models.enums import NotificationType
from app.models.notification import Notification


def notify(
    db: Session,
    user_id: int,
    message: str,
    notification_type: NotificationType = NotificationType.INFO,
    link: Optional[str] = None,
    commit: bool = False,
) -> Notification:
    notification = Notification(
        user_id=user_id,
        message=message,
        notification_type=notification_type,
        link=link,
    )
    db.add(notification)
    if commit:
        db.commit()
    return notification
