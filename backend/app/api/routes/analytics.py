"""Analytics endpoints."""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.deps import get_current_distributor, get_current_user
from app.database.session import get_db
from app.models.collection import Collection
from app.models.enums import CollectionStatus
from app.models.user import User
from app.models.waste_request import WasteRequest
from app.schemas.analytics import (
    DashboardStats,
    EnvironmentalImpact,
    VehicleAnalytics,
    WasteAnalytics,
    CategoryBreakdown,
)
from app.services import analytics_service

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/dashboard", response_model=DashboardStats)
def dashboard(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return analytics_service.dashboard_stats(db)


@router.get("/public")
def public_impact(db: Session = Depends(get_db)):
    """Public, unauthenticated impact figures for the landing page."""
    impact = analytics_service.environmental_impact(db)
    stats = analytics_service.dashboard_stats(db)
    return {
        "total_waste_collected_kg": impact["total_collected_kg"],
        "total_recovered_kg": impact["total_recovered_kg"],
        "completed_collections": stats["completed_collections"],
        "co2_saved_kg": impact["co2_saved_kg"],
        "processing_facilities": stats["processing_facilities"],
        "total_distributors": stats["total_distributors"],
    }


@router.get("/waste", response_model=WasteAnalytics)
def waste(
    days: int = Query(14, ge=1, le=90),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    return analytics_service.waste_analytics(db, days=days)


@router.get("/vehicles", response_model=VehicleAnalytics)
def vehicles(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return analytics_service.vehicle_analytics(db)


@router.get("/environment", response_model=EnvironmentalImpact)
def environment(db: Session = Depends(get_db), _: User = Depends(get_current_user)):
    return analytics_service.environmental_impact(db)


@router.get("/distributor", response_model=dict)
def distributor_stats(
    db: Session = Depends(get_db),
    distributor=Depends(get_current_distributor),
):
    requests = (
        db.query(WasteRequest).filter(WasteRequest.distributor_id == distributor.id).all()
    )
    request_ids = [r.id for r in requests]
    collections = (
        db.query(Collection).filter(Collection.request_id.in_(request_ids)).all()
        if request_ids
        else []
    )
    total_collected = sum(
        float(c.actual_weight) for c in collections if c.actual_weight is not None
    )
    by_category: dict[str, dict] = {}
    for r in requests:
        entry = by_category.setdefault(r.vegetable_type, {"category": r.vegetable_type, "weight_kg": 0.0, "count": 0})
        entry["weight_kg"] += float(r.estimated_weight)
        entry["count"] += 1

    return {
        "total_requests": len(requests),
        "total_registered_kg": round(sum(float(r.estimated_weight) for r in requests), 2),
        "pending_requests": len(
            [r for r in requests if r.status.value in {"submitted", "verified", "assigned"}]
        ),
        "completed_collections": len(
            [c for c in collections if c.status == CollectionStatus.DELIVERED]
        ),
        "total_collected_kg": round(total_collected, 2),
        "by_category": [CategoryBreakdown(**v).model_dump() for v in by_category.values()],
    }
