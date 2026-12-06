"""Image preprocessing utilities.

Uses Pillow only, so the backend runs even when the heavy torch stack is
not installed. Torch-specific transforms are applied in the model loader.
"""
import io
from typing import Tuple

try:  # optional dependency
    from PIL import Image as PilImage
except Exception:  # pragma: no cover
    PilImage = None


IMAGE_SIZE: int = 224
_MEAN = (0.485, 0.456, 0.406)
_STD = (0.229, 0.224, 0.225)


def load_image(raw: bytes) -> "PilImage.Image":
    if PilImage is None:  # pragma: no cover
        raise RuntimeError("Pillow is not installed; cannot process images")
    image = PilImage.open(io.BytesIO(raw)).convert("RGB")
    return image


def resize_center_crop(image, size: int = IMAGE_SIZE):
    width, height = image.size
    short = min(width, height)
    left = (width - short) // 2
    top = (height - short) // 2
    image = image.crop((left, top, left + short, top + short))
    return image.resize((size, size))


def to_tensor(image, size: int = IMAGE_SIZE):  # pragma: no cover - needs torch
    import numpy as np
    import torch

    image = resize_center_crop(image, size)
    array = np.asarray(image, dtype="float32") / 255.0
    array = (array - _MEAN) / _STD
    array = np.transpose(array, (2, 0, 1))
    return torch.from_numpy(array).unsqueeze(0)


def image_signature(raw: bytes) -> Tuple[int, float, float]:
    """Cheap content signature used by demo mode for stable pseudo-predictions."""
    if PilImage is None:  # pragma: no cover
        return (len(raw), 0.0, 0.0)
    image = load_image(raw)
    small = image.resize((32, 32))
    pixels = list(small.getdata())
    r = sum(p[0] for p in pixels) / len(pixels)
    g = sum(p[1] for p in pixels) / len(pixels)
    return (len(raw), r, g)
