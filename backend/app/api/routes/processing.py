"""Processing facility endpoints: reception, inspection and processing."""
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_roles
from app.database.session import get_db
from app.models.batch import Batch
from app.models.enums import BatchStatus, RequestStatus, UserRole
from app.models.processing import ProcessingRecord
from app.models.user import User
from app.schemas.common import Page
from app.schemas.facility import (
    InspectionRequest,
    ProcessingComplete,
    ProcessingCreate,
    ProcessingRecordOut,
)
from app.services import audit_service, notification_service, waste_request_service
from app.services.serializers import serialize_processing

router = APIRouter(prefix="/processing", tags=["Processing"])


def _load_batch(db: Session, batch_id: int) -> Batch:
    batch = db.get(Batch, batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return batch


@router.get("", response_model=Page[ProcessingRecordOut])
def list_processing(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(ProcessingRecord)
    total = query.count()
    rows = (
        query.order_by(ProcessingRecord.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    pages = (total + page_size - 1) // page_size
    return Page(
        items=[serialize_processing(r) for r in rows],
        total=total,
        page=page,
        page_size=page_size,
        pages=pages,
    )


@router.post("", response_model=ProcessingRecordOut, status_code=status.HTTP_201_CREATED)
def receive_batch(
    payload: InspectionRequest,
    batch_id: int = Query(...),
    db: Session = Depends(get_db),
    operator: User = Depends(require_roles(UserRole.FACILITY_OPERATOR, UserRole.ADMIN)),
):
    batch = _load_batch(db, batch_id)
    if batch.status not in {BatchStatus.DELIVERED, BatchStatus.IN_TRANSIT, BatchStatus.OPEN}:
        raise HTTPException(status_code=409, detail="Batch is not awaiting reception")
    if payload.rejected_weight > payload.received_weight:
        raise HTTPException(status_code=422, detail="Rejected weight cannot exceed received weight")

    facility_id = batch.facility_id
    if facility_id is None:
        raise HTTPException(status_code=422, detail="Batch has no destination facility")

    accepted = payload.received_weight - payload.rejected_weight
    record = ProcessingRecord(
        batch_id=batch.id,
        facility_id=facility_id,
        received_weight=payload.received_weight,
        accepted_weight=accepted,
        rejected_weight=payload.rejected_weight,
        contamination_notes=payload.contamination_notes,
        inspection_notes=payload.inspection_notes,
        status="received",
        received_at=datetime.utcnow(),
    )
    db.add(record)

    batch.status = BatchStatus.RECEIVED
    for collection in batch.collections:
        if collection.request and collection.request.status == RequestStatus.DELIVERED:
            waste_request_service.change_status(
                db,
                collection.request,
                RequestStatus.PROCESSING,
                operator.id,
                "Received at facility",
            )
        if collection.request and collection.request.distributor:
            notification_service.notify(
                db,
                collection.request.distributor.user_id,
                f"Request {collection.request.request_number} received at facility",
            )
    audit_service.record(db, operator.id, "processing", None, "receive", f"batch={batch_id}")
    db.commit()
    db.refresh(record)
    return serialize_processing(record)


@router.get("/{record_id}", response_model=ProcessingRecordOut)
def get_processing(
    record_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    record = db.get(ProcessingRecord, record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Processing record not found")
    return serialize_processing(record)


@router.post("/{record_id}/start", response_model=ProcessingRecordOut)
def start_processing(
    record_id: int,
    payload: ProcessingCreate,
    db: Session = Depends(get_db),
    operator: User = Depends(require_roles(UserRole.FACILITY_OPERATOR, UserRole.ADMIN)),
):
    record = db.get(ProcessingRecord, record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Processing record not found")
    if record.status not in {"received", "processing"}:
        raise HTTPException(status_code=409, detail="Record is not awaiting processing")

    record.processing_method = payload.processing_method
    record.input_quantity = payload.input_quantity
    if payload.output_quantity is not None:
        record.output_quantity = payload.output_quantity
    record.status = "processing"

    batch = record.batch
    if batch:
        batch.status = BatchStatus.PROCESSING
    audit_service.record(db, operator.id, "processing", record.id, "start", payload.processing_method.value)
    db.commit()
    db.refresh(record)
    return serialize_processing(record)


@router.post("/{record_id}/complete", response_model=ProcessingRecordOut)
def complete_processing(
    record_id: int,
    payload: ProcessingComplete,
    db: Session = Depends(get_db),
    operator: User = Depends(require_roles(UserRole.FACILITY_OPERATOR, UserRole.ADMIN)),
):
    record = db.get(ProcessingRecord, record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Processing record not found")
    if record.processing_method is None or record.input_quantity is None:
        raise HTTPException(
            status_code=409,
            detail="Record processing details (method and input quantity) before completing",
        )
    if record.status == "completed":
        raise HTTPException(status_code=409, detail="Record already completed")

    record.output_quantity = payload.output_quantity
    record.status = "completed"
    record.completed_at = datetime.utcnow()

    batch = record.batch
    if batch:
        batch.status = BatchStatus.PROCESSED
        for collection in batch.collections:
            if collection.request and collection.request.status == RequestStatus.PROCESSING:
                waste_request_service.change_status(
                    db,
                    collection.request,
                    RequestStatus.PROCESSED,
                    operator.id,
                    "Processing completed",
                )
    audit_service.record(db, operator.id, "processing", record.id, "complete", f"output={payload.output_quantity}")
    db.commit()
    db.refresh(record)
    return serialize_processing(record)
