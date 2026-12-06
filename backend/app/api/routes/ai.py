"""AI classification endpoints."""
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.ai import image_classifier
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.ai import AIStatus, ClassificationResult
from app.utils import storage

router = APIRouter(prefix="/ai", tags=["AI"])


@router.get("/status", response_model=AIStatus)
def ai_status(_: User = Depends(get_current_user)):
    from app.ai import model_loader

    return AIStatus(
        demo_mode=image_classifier.is_demo_mode(),
        model_version=model_loader.MODEL_VERSION,
        categories=image_classifier.supported_categories(),
        torch_available=model_loader.torch_available(),
    )


@router.post("/classify-image", response_model=ClassificationResult)
async def classify_image(
    file: UploadFile = File(...),
    _: User = Depends(get_current_user),
):
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=422, detail="Empty file")

    try:
        image_url = storage.save_upload(_rewind(file, raw), folder="waste")
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    prediction, classified_at = image_classifier.classify_image(raw, image_url)
    return ClassificationResult(
        predicted_category=prediction.predicted_category,
        predicted_condition=prediction.predicted_condition,
        confidence=prediction.confidence,
        is_demo=prediction.is_demo,
        model_version=prediction.model_version,
        image_reference=image_url,
        classified_at=classified_at,
        top_k=prediction.top_k,
        notice=prediction.notice,
    )


def _rewind(file: UploadFile, raw: bytes) -> UploadFile:
    import io

    file.file = io.BytesIO(raw)
    return file
