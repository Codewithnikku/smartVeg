"""Audit log helpers."""
from typing import Optional

from sqlalchemy.orm import Session

from app.models.audit_log import AuditLog


def record(
    db: Session,
    actor_user_id: Optional[int],
    entity_type: str,
    entity_id: Optional[str],
    action: str,
    details: Optional[str] = None,
    commit: bool = False,
) -> AuditLog:
    log = AuditLog(
        actor_user_id=actor_user_id,
        entity_type=entity_type,
        entity_id=str(entity_id) if entity_id is not None else None,
        action=action,
        details=details,
    )
    db.add(log)
    if commit:
        db.commit()
    return log
