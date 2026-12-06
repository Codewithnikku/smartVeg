"""Model loader.

Attempts to load a PyTorch model with torchvision. If torch is missing or
no weights file exists, the classifier will fall back to demo mode.
"""
import os
from typing import Optional, Tuple

from app.core.config import settings

MODEL_VERSION = "smartveg-classifier-v1"

_cached_model = None
_cached_labels = None
_load_attempted = False


def torch_available() -> bool:
    try:
        import torch  # noqa: F401

        return True
    except Exception:
        return False


def load_model() -> Tuple[Optional[object], Optional[list]]:
    """Return (model, class_labels) or (None, None) when unavailable."""
    global _cached_model, _cached_labels, _load_attempted
    if _load_attempted:
        return _cached_model, _cached_labels
    _load_attempted = True

    if settings.AI_DEMO_MODE:
        return None, None

    if not torch_available():
        return None, None

    path = settings.AI_MODEL_PATH
    if not os.path.exists(path):
        return None, None

    try:  # pragma: no cover - requires a real trained checkpoint
        import torch

        checkpoint = torch.load(path, map_location="cpu")
        model = checkpoint.get("model") if isinstance(checkpoint, dict) else checkpoint
        labels = checkpoint.get("labels") if isinstance(checkpoint, dict) else None
        if model is None:
            return None, None
        model.eval()
        _cached_model = model
        _cached_labels = labels
        return _cached_model, _cached_labels
    except Exception:
        return None, None
