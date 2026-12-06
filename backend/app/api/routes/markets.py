"""Market endpoints."""
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.deps import require_roles
from app.database.session import get_db
from app.models.enums import UserRole
from app.models.market import Market
from app.models.user import User
from app.schemas.distributor import MarketOut

router = APIRouter(prefix="/markets", tags=["Markets"])


class MarketCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    address: str = Field(min_length=2, max_length=255)
    latitude: float
    longitude: float


@router.get("", response_model=list[MarketOut])
def list_markets(
    db: Session = Depends(get_db),
):
    return db.query(Market).order_by(Market.name).all()


@router.post("", response_model=MarketOut)
def create_market(
    payload: MarketCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
):
    market = Market(**payload.model_dump())
    db.add(market)
    db.commit()
    db.refresh(market)
    return market
