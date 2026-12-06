"""Analytics computed directly from the database (no hardcoded numbers).

Time-series aggregation is performed in Python so the same code runs on
MySQL and on the SQLite development fallback.
"""
from collections import defaultdict
from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from app.models.collection import Collection
from app.models.distributor import Distributor
from app.models.enums import (
    CollectionStatus,
    ProcessingMethod,
    RequestStatus,
    VehicleStatus,
)
from app.models.facility import Facility
from app.models.processing import ProcessingRecord
from app.models.vehicle import Vehicle
from app.models.waste_request import WasteRequest

# Documented environmental conversion factors (kg CO2e avoided per kg of waste).
CO2_FACTOR_COMPOST = 0.55
CO2_FACTOR_BIOGAS = 0.70
CO2_FACTOR_LANDFILL_DIVERSION = 0.45

PENDING_STATUSES = {
    RequestStatus.SUBMITTED,
    RequestStatus.VERIFIED,
    RequestStatus.ASSIGNED,
}


def _as_float(value) -> float:
    return float(value) if value is not None else 0.0


def dashboard_stats(db: Session) -> dict:
    collections = db.query(Collection).all()
    total_collected = sum(_as_float(c.actual_weight) for c in collections if c.actual_weight is not None)

    pending = db.query(WasteRequest).filter(WasteRequest.status.in_(PENDING_STATUSES)).count()
    active_vehicles = (
        db.query(Vehicle)
        .filter(
            Vehicle.availability_status.in_(
                [
                    VehicleStatus.AVAILABLE,
                    VehicleStatus.ASSIGNED,
                    VehicleStatus.IN_TRANSIT,
                ]
            )
        )
        .count()
    )
    completed_collections = (
        db.query(Collection).filter(Collection.status == CollectionStatus.DELIVERED).count()
    )
    facilities = db.query(Facility).count()

    records = db.query(ProcessingRecord).all()
    total_input = sum(_as_float(r.input_quantity) for r in records)
    total_output = sum(_as_float(r.output_quantity) for r in records)
    recovery_rate = (total_output / total_input * 100.0) if total_input else 0.0

    return {
        "total_waste_collected_kg": round(total_collected, 2),
        "pending_requests": pending,
        "active_vehicles": active_vehicles,
        "completed_collections": completed_collections,
        "recovery_rate": round(recovery_rate, 2),
        "processing_facilities": facilities,
        "total_requests": db.query(WasteRequest).count(),
        "total_distributors": db.query(Distributor).count(),
    }


def waste_analytics(db: Session, days: int = 14) -> dict:
    requests = db.query(WasteRequest).all()
    now = datetime.utcnow()

    # Daily (last N days)
    daily_buckets = defaultdict(float)
    for i in range(days):
        day = (now - timedelta(days=i)).date()
        daily_buckets[day] = 0.0
    for r in requests:
        day = r.created_at.date()
        if day in daily_buckets:
            daily_buckets[day] += _as_float(r.estimated_weight)
    daily = [
        {"label": day.strftime("%Y-%m-%d"), "value": round(daily_buckets[day], 2)}
        for day in sorted(daily_buckets.keys())
    ]

    # Weekly (last 8 weeks)
    weekly_buckets = defaultdict(float)
    for i in range(8):
        week_start = (now - timedelta(weeks=i)).date() - timedelta(days=(now - timedelta(weeks=i)).weekday())
        weekly_buckets[week_start] = 0.0
    for r in requests:
        week_start = r.created_at.date() - timedelta(days=r.created_at.weekday())
        if week_start in weekly_buckets:
            weekly_buckets[week_start] += _as_float(r.estimated_weight)
    weekly = [
        {"label": f"W/C {ws.strftime('%Y-%m-%d')}", "value": round(weekly_buckets[ws], 2)}
        for ws in sorted(weekly_buckets.keys())
    ]

    # Monthly (last 6 months)
    monthly_buckets = defaultdict(float)
    months = []
    for i in range(6):
        year = now.year
        month = now.month - i
        while month <= 0:
            month += 12
            year -= 1
        months.append((year, month))
    months = sorted(months)
    for year, month in months:
        monthly_buckets[(year, month)] = 0.0
    for r in requests:
        key = (r.created_at.year, r.created_at.month)
        if key in monthly_buckets:
            monthly_buckets[key] += _as_float(r.estimated_weight)
    monthly = [
        {"label": f"{year}-{month:02d}", "value": round(monthly_buckets[(year, month)], 2)}
        for year, month in months
    ]

    # By category
    cat_weight = defaultdict(float)
    cat_count = defaultdict(int)
    for r in requests:
        cat_weight[r.vegetable_type] += _as_float(r.estimated_weight)
        cat_count[r.vegetable_type] += 1
    by_category = [
        {"category": k, "weight_kg": round(v, 2), "count": cat_count[k]}
        for k, v in sorted(cat_weight.items(), key=lambda kv: kv[1], reverse=True)
    ]

    # By stall
    stall_weight = defaultdict(float)
    stall_count = defaultdict(int)
    distributors = {d.id: d for d in db.query(Distributor).all()}
    for r in requests:
        d = distributors.get(r.distributor_id)
        label = d.stall_number if d else f"distributor-{r.distributor_id}"
        stall_weight[label] += _as_float(r.estimated_weight)
        stall_count[label] += 1
    by_stall = [
        {"category": k, "weight_kg": round(v, 2), "count": stall_count[k]}
        for k, v in sorted(stall_weight.items(), key=lambda kv: kv[1], reverse=True)[:10]
    ]

    return {"daily": daily, "weekly": weekly, "monthly": monthly, "by_category": by_category, "by_stall": by_stall}


def vehicle_analytics(db: Session) -> dict:
    vehicles = db.query(Vehicle).all()
    utilization = []
    for vehicle in vehicles:
        collections = (
            db.query(Collection).filter(Collection.vehicle_id == vehicle.id).all()
        )
        trips = len({c.batch_id for c in collections if c.batch_id})
        total_weight = sum(_as_float(c.actual_weight) for c in collections)
        capacity = _as_float(vehicle.capacity_kg)
        utilization.append(
            {
                "vehicle_id": vehicle.id,
                "registration_number": vehicle.registration_number,
                "trips": trips,
                "total_weight_kg": round(total_weight, 2),
                "utilization_pct": round(
                    min(100.0, (total_weight / (capacity * max(trips, 1)) * 100.0)) if capacity else 0.0,
                    2,
                ),
            }
        )

    facilities = []
    for facility in db.query(Facility).all():
        records = (
            db.query(ProcessingRecord).filter(ProcessingRecord.facility_id == facility.id).all()
        )
        input_kg = sum(_as_float(r.input_quantity) for r in records)
        output_kg = sum(_as_float(r.output_quantity) for r in records)
        facilities.append(
            {
                "facility_id": facility.id,
                "name": facility.name,
                "batches_received": len(records),
                "input_kg": round(input_kg, 2),
                "output_kg": round(output_kg, 2),
                "recovery_pct": round((output_kg / input_kg * 100.0) if input_kg else 0.0, 2),
            }
        )

    return {"utilization": utilization, "facilities": facilities}


def environmental_impact(db: Session) -> dict:
    collections = db.query(Collection).all()
    total_collected = sum(_as_float(c.actual_weight) for c in collections if c.actual_weight is not None)

    records = db.query(ProcessingRecord).all()
    total_recovered = sum(_as_float(r.output_quantity) for r in records)
    total_rejected = sum(_as_float(r.rejected_weight) for r in records)
    total_accepted = sum(_as_float(r.accepted_weight) for r in records)

    compost = sum(
        _as_float(r.output_quantity)
        for r in records
        if r.processing_method
        in {ProcessingMethod.COMPOSTING, ProcessingMethod.VERMICOMPOSTING}
    )
    biogas = sum(
        _as_float(r.output_quantity)
        for r in records
        if r.processing_method == ProcessingMethod.BIOMETHANATION
    )

    co2_saved = (
        compost * CO2_FACTOR_COMPOST
        + biogas * CO2_FACTOR_BIOGAS
        + (total_accepted - total_rejected) * CO2_FACTOR_LANDFILL_DIVERSION
    )
    landfill_diversion = max(0.0, total_accepted - total_rejected)
    total_input = sum(_as_float(r.input_quantity) for r in records)

    return {
        "total_collected_kg": round(total_collected, 2),
        "total_recovered_kg": round(total_recovered, 2),
        "total_rejected_kg": round(total_rejected, 2),
        "co2_saved_kg": round(co2_saved, 2),
        "compost_produced_kg": round(compost, 2),
        "landfill_diversion_kg": round(landfill_diversion, 2),
        "recovery_rate_pct": round((total_recovered / total_input * 100.0) if total_input else 0.0, 2),
    }
