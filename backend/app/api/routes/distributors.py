"""Distributor endpoints."""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.deps import get_current_distributor, require_roles
from app.database.session import get_db
from app.models.distributor import Distributor
from app.models.enums import UserRole
from app.models.user import User
from app.schemas.common import Page
from app.schemas.distributor import DistributorOut, DistributorProfile
from app.schemas.user import UserOut
from app.services.serializers import serialize_user

router = APIRouter(prefix="/distributors", tags=["Distributors"])


@router.get("", response_model=Page[dict])
def list_distributors(
    search: str | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
):
    query = db.query(Distributor).join(User, Distributor.user_id == User.id)
    if search:
        like = f"%{search}%"
        query = query.filter(
            or_(User.name.ilike(like), User.email.ilike(like), Distributor.stall_number.ilike(like))
        )
    total = query.count()
    rows = query.offset((page - 1) * page_size).limit(page_size).all()
    items = []
    for d in rows:
        items.append(
            {
                "id": d.id,
                "user_id": d.user_id,
                "market_id": d.market_id,
                "stall_number": d.stall_number,
                "latitude": d.latitude,
                "longitude": d.longitude,
                "name": d.user.name if d.user else None,
                "email": d.user.email if d.user else None,
                "phone": d.user.phone if d.user else None,
                "market_name": d.market.name if d.market else None,
                "is_active": d.user.is_active if d.user else None,
            }
        )
    pages = (total + page_size - 1) // page_size
    return Page(items=items, total=total, page=page, page_size=page_size, pages=pages)


@router.get("/profile", response_model=DistributorOut)
def my_profile(distributor: Distributor = Depends(get_current_distributor)):
    return distributor


@router.put("/profile", response_model=DistributorOut)
def update_profile(
    payload: DistributorProfile,
    distributor: Distributor = Depends(get_current_distributor),
    db: Session = Depends(get_db),
):
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(distributor, key, value)
    db.commit()
    db.refresh(distributor)
    return distributor


@router.get("/{distributor_id}", response_model=dict)
def get_distributor(
    distributor_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
):
    d = db.get(Distributor, distributor_id)
    if not d:
        raise HTTPException(status_code=404, detail="Distributor not found")
    return {
        "id": d.id,
        "user_id": d.user_id,
        "market_id": d.market_id,
        "stall_number": d.stall_number,
        "latitude": d.latitude,
        "longitude": d.longitude,
        "name": d.user.name if d.user else None,
        "email": d.user.email if d.user else None,
    }
