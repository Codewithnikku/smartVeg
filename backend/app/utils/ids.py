"""Human-readable identifier generators."""
import random
import string
from datetime import datetime


def _suffix(length: int = 4) -> str:
    return "".join(random.choices(string.ascii_uppercase + string.digits, k=length))


def generate_request_number() -> str:
    return f"WR-{datetime.utcnow():%Y%m%d}-{_suffix()}"


def generate_batch_number() -> str:
    return f"BT-{datetime.utcnow():%Y%m%d}-{_suffix()}"
