"""Report export endpoints (CSV and PDF)."""
import csv
import io
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session, joinedload

from app.core.deps import require_roles
from app.database.session import get_db
from app.models.collection import Collection
from app.models.enums import UserRole
from app.models.processing import ProcessingRecord
from app.models.user import User
from app.models.vehicle import Vehicle
from app.models.waste_request import WasteRequest
from app.services import analytics_service

router = APIRouter(prefix="/reports", tags=["Reports"])

REPORT_TYPES = {"collections", "waste", "vehicles", "processing", "environment"}


def _collections_rows(db: Session):
    rows = db.query(Collection).options(joinedload(Collection.request)).all()
    data = [["collection_id", "request_number", "vehicle_id", "actual_weight_kg", "status", "pickup_time", "delivery_time"]]
    for c in rows:
        data.append([
            c.id,
            c.request.request_number if c.request else "",
            c.vehicle_id or "",
            c.actual_weight or "",
            c.status.value,
            c.pickup_time.isoformat() if c.pickup_time else "",
            c.delivery_time.isoformat() if c.delivery_time else "",
        ])
    return data


def _waste_rows(db: Session):
    rows = db.query(WasteRequest).all()
    data = [["request_number", "vegetable_type", "estimated_weight_kg", "condition", "status", "created_at"]]
    for r in rows:
        data.append([
            r.request_number,
            r.vegetable_type,
            r.estimated_weight,
            r.condition.value,
            r.status.value,
            r.created_at.isoformat() if r.created_at else "",
        ])
    return data


def _vehicle_rows(db: Session):
    rows = db.query(Vehicle).all()
    data = [["vehicle_id", "registration_number", "capacity_kg", "current_load_kg", "availability"]]
    for v in rows:
        data.append([
            v.id,
            v.registration_number,
            v.capacity_kg,
            v.current_load_kg,
            v.availability_status.value,
        ])
    return data


def _processing_rows(db: Session):
    rows = db.query(ProcessingRecord).all()
    data = [["record_id", "batch_id", "facility_id", "received_kg", "accepted_kg", "rejected_kg", "method", "input_kg", "output_kg", "status"]]
    for r in rows:
        data.append([
            r.id,
            r.batch_id,
            r.facility_id,
            r.received_weight or "",
            r.accepted_weight or "",
            r.rejected_weight or "",
            r.processing_method.value if r.processing_method else "",
            r.input_quantity or "",
            r.output_quantity or "",
            r.status,
        ])
    return data


def _environment_rows(db: Session):
    impact = analytics_service.environmental_impact(db)
    data = [["metric", "value"]]
    for key, value in impact.items():
        data.append([key, value])
    return data


def _build_rows(db: Session, report_type: str):
    return {
        "collections": _collections_rows,
        "waste": _waste_rows,
        "vehicles": _vehicle_rows,
        "processing": _processing_rows,
        "environment": _environment_rows,
    }[report_type](db)


@router.get("/{report_type}")
def export_report(
    report_type: str,
    format: str = Query("csv", pattern="^(csv|pdf)$"),
    db: Session = Depends(get_db),
    _: User = Depends(require_roles(UserRole.ADMIN)),
):
    if report_type not in REPORT_TYPES:
        raise HTTPException(status_code=404, detail="Unknown report type")

    rows = _build_rows(db, report_type)
    stamp = datetime.utcnow().strftime("%Y%m%d%H%M")

    if format == "csv":
        buffer = io.StringIO()
        writer = csv.writer(buffer)
        writer.writerows(rows)
        buffer.seek(0)
        return StreamingResponse(
            iter([buffer.getvalue()]),
            media_type="text/csv",
            headers={
                "Content-Disposition": f"attachment; filename=smartveg_{report_type}_{stamp}.csv"
            },
        )

    # PDF
    try:
        from reportlab.lib import colors
        from reportlab.lib.pagesizes import A4, landscape
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle
    except Exception:
        raise HTTPException(status_code=500, detail="PDF export unavailable (reportlab missing)")

    pdf_buffer = io.BytesIO()
    doc = SimpleDocTemplate(pdf_buffer, pagesize=landscape(A4))
    table = Table(rows)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#15803D")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.grey),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
            ]
        )
    )
    doc.build([table])
    pdf_buffer.seek(0)
    return StreamingResponse(
        iter([pdf_buffer.getvalue()]),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=smartveg_{report_type}_{stamp}.pdf"
        },
    )
