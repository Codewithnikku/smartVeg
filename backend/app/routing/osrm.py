"""OSRM client with graceful fallback to straight-line (haversine) estimates."""
from typing import List, Optional, Tuple

import httpx

from app.core.config import settings
from app.utils.geo import haversine_m

# Average urban collection-vehicle speed used to convert distance -> duration
# when a real routing engine is unavailable.
AVG_SPEED_MPS = 7.0  # ~25 km/h


def _coords_to_str(points: List[Tuple[float, float]]) -> str:
    return ";".join(f"{lon},{lat}" for lat, lon in points)


def route_geometry(points: List[Tuple[float, float]]) -> Optional[dict]:
    """Return {distance_m, duration_s, geometry} from OSRM, or None on failure."""
    if len(points) < 2:
        return None
    url = f"{settings.OSRM_BASE_URL}/route/v1/driving/{_coords_to_str(points)}"
    try:
        response = httpx.get(
            url,
            params={"overview": "full", "geometries": "geojson"},
            timeout=6.0,
        )
        response.raise_for_status()
        data = response.json()
        route = data["routes"][0]
        return {
            "distance_m": float(route["distance"]),
            "duration_s": float(route["duration"]),
            "geometry": route["geometry"]["coordinates"],
        }
    except Exception:
        return None


def simulated_route(points: List[Tuple[float, float]]) -> dict:
    """Straight-line fallback. Clearly flagged as simulated by the caller."""
    distance = 0.0
    geometry = []
    for i in range(1, len(points)):
        distance += haversine_m(points[i - 1][0], points[i - 1][1], points[i][0], points[i][1])
    for lat, lon in points:
        geometry.append([lon, lat])
    return {
        "distance_m": distance,
        "duration_s": distance / AVG_SPEED_MPS if distance else 0.0,
        "geometry": geometry,
    }
