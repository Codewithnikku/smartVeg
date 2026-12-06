"""Standalone file upload endpoint."""
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.core.deps import get_current_user
from app.models.user import User
from app.utils import storage

router = APIRouter(prefix="/uploads", tags=["Uploads"])


@router.post("/image")
def upload_image(
    file: UploadFile = File(...),
    folder: str = "waste",
    _: User = Depends(get_current_user),
):
    try:
        url = storage.save_upload(file, folder=folder)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    return {"url": url}
