"""Vegetable image classification service.

Runs a PyTorch model when one is available. Otherwise it runs in clearly
labelled demonstration mode: results are produced by a transparent heuristic,
NOT by a trained neural network, and are marked ``is_demo = True``.
"""
import hashlib
from datetime import datetime
from typing import List

from app.ai import model_loader, preprocessing
from app.ai.schemas import CONDITION_LABELS, VEGETABLE_CATEGORIES, Prediction

DEMO_NOTICE = (
    "Demonstration mode: this prediction was produced by a rule-based "
    "heuristic, not by a trained model. It must be verified by a human."
)


def supported_categories() -> List[str]:
    return list(VEGETABLE_CATEGORIES)


def is_demo_mode() -> bool:
    model, _ = model_loader.load_model()
    return model is None


def _demo_predict(raw: bytes) -> Prediction:
    """Deterministic heuristic prediction used only for demonstration."""
    length, mean_r, mean_g = preprocessing.image_signature(raw)
    digest = hashlib.sha256(raw).hexdigest()
    seed = int(digest[:8], 16)

    category = VEGETABLE_CATEGORIES[seed % len(VEGETABLE_CATEGORIES)]
    # greener / fresher looking images map to lower condition index
    ratio = mean_g / (mean_r + 1e-6)
    condition_index = 0 if ratio > 1.05 else (1 if ratio > 0.95 else 2)
    condition = CONDITION_LABELS[condition_index]

    confidence = 0.55 + (seed % 30) / 100.0  # 0.55 - 0.84, deterministic
    top_k = []
    for i, cat in enumerate(VEGETABLE_CATEGORIES[:3]):
        top_k.append(
            {
                "category": cat,
                "probability": round(max(0.02, confidence - i * 0.18), 4),
            }
        )
    return Prediction(
        predicted_category=category,
        predicted_condition=condition,
        confidence=round(confidence, 4),
        is_demo=True,
        model_version="demo-heuristic",
        top_k=top_k,
        notice=DEMO_NOTICE,
    )


def _model_predict(raw: bytes) -> Prediction:  # pragma: no cover - needs torch + weights
    import torch

    model, labels = model_loader.load_model()
    labels = labels or VEGETABLE_CATEGORIES
    image = preprocessing.load_image(raw)
    tensor = preprocessing.to_tensor(image)
    with torch.no_grad():
        logits = model(tensor)
        probs = torch.softmax(logits, dim=1)[0]
    top_probs, top_idx = torch.topk(probs, k=min(3, len(labels)))
    results = [
        {"category": labels[i], "probability": float(p)}
        for p, i in zip(top_probs.tolist(), top_idx.tolist())
    ]
    best = results[0]
    return Prediction(
        predicted_category=best["category"],
        predicted_condition=None,
        confidence=round(best["probability"], 4),
        is_demo=False,
        model_version=model_loader.MODEL_VERSION,
        top_k=results,
        notice="Prediction produced by the trained SmartVeg classifier.",
    )


def classify_image(raw: bytes, image_reference: str | None = None) -> tuple[Prediction, datetime]:
    model, _ = model_loader.load_model()
    if model is None:
        prediction = _demo_predict(raw)
    else:
        prediction = _model_predict(raw)
    return prediction, datetime.utcnow()
