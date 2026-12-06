"""AI classification schemas."""
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel

from app.schemas.common import ORMModel


class ClassificationResult(BaseModel):
    predicted_category: str
    predicted_condition: Optional[str] = None
    confidence: float
    is_demo: bool
    model_version: str
    image_reference: Optional[str] = None
    classified_at: datetime
    top_k: List[dict] = []
    notice: Optional[str] = None


class ClassificationCorrection(BaseModel):
    corrected_category: str


class AIStatus(BaseModel):
    demo_mode: bool
    model_version: str
    categories: List[str]
    torch_available: bool
