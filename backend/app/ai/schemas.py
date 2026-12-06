"""Internal AI module schemas (kept separate from API schemas)."""
from dataclasses import dataclass, field
from typing import List, Optional


# Configurable list of supported vegetable categories.
VEGETABLE_CATEGORIES: List[str] = [
    "tomato",
    "potato",
    "onion",
    "cabbage",
    "carrot",
    "cauliflower",
    "brinjal",
    "leafy_greens",
]

# Visible condition labels returned by the classifier.
CONDITION_LABELS: List[str] = [
    "fresh",
    "slightly_spoiled",
    "spoiled",
    "rotten",
]


@dataclass
class Prediction:
    predicted_category: str
    predicted_condition: Optional[str]
    confidence: float
    is_demo: bool
    model_version: str
    top_k: List[dict] = field(default_factory=list)
    notice: Optional[str] = None
