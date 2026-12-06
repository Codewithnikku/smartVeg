"""File storage abstraction: local disk or Cloudinary."""
import os
import uuid
from typing import Optional

from fastapi import UploadFile

from app.core.config import settings

ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp", "image/jpg"}
MAX_FILE_BYTES = 8 * 1024 * 1024  # 8 MB


def _ext(filename: str) -> str:
    ext = os.path.splitext(filename or "")[1].lower()
    return ext if ext else ".jpg"


def save_upload(file: UploadFile, folder: str = "general") -> str:
    """Persist an uploaded file and return its public URL.

    Uses Cloudinary when configured, otherwise writes to local disk.
    """
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise ValueError("Unsupported file type. Upload a JPEG, PNG or WEBP image.")

    use_cloudinary = (
        settings.STORAGE_BACKEND == "cloudinary"
        and settings.CLOUDINARY_CLOUD_NAME
        and settings.CLOUDINARY_API_KEY
    )
    if use_cloudinary:
        return _save_cloudinary(file, folder)
    return _save_local(file, folder)


def _save_local(file: UploadFile, folder: str) -> str:
    target_dir = os.path.join(settings.LOCAL_STORAGE_DIR, folder)
    os.makedirs(target_dir, exist_ok=True)
    name = f"{uuid.uuid4().hex}{_ext(file.filename)}"
    path = os.path.join(target_dir, name)
    file.file.seek(0)
    data = file.file.read()
    if len(data) > MAX_FILE_BYTES:
        raise ValueError("File too large. Maximum size is 8 MB.")
    with open(path, "wb") as handle:
        handle.write(data)
    base = settings.PUBLIC_STORAGE_BASE_URL.rstrip("/")
    return f"{base}/{folder}/{name}"


def _save_cloudinary(file: UploadFile, folder: str) -> str:  # pragma: no cover - network
    import cloudinary
    import cloudinary.uploader

    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME,
        api_key=settings.CLOUDINARY_API_KEY,
        api_secret=settings.CLOUDINARY_API_SECRET,
    )
    file.file.seek(0)
    result = cloudinary.uploader.upload(file.file, folder=f"smartveg/{folder}")
    return result.get("secure_url")


def is_cloudinary_enabled() -> bool:
    return bool(
        settings.STORAGE_BACKEND == "cloudinary"
        and settings.CLOUDINARY_CLOUD_NAME
        and settings.CLOUDINARY_API_KEY
    )
