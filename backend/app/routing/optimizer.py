"""Capacitated Vehicle Routing Problem (CVRP) optimizer.

Primary solver: Google OR-Tools. If OR-Tools is not installed, a greedy
nearest-neighbour heuristic (respecting capacity) is used instead and the
result is flagged as a heuristic solution.
"""
from dataclasses import dataclass, field
from typing import List, Optional, Tuple

from app.routing import osrm
from app.utils.geo import haversine_m

ORTOOLS_AVAILABLE = True
try:  # optional dependency
    from ortools.constraint_solver import pywrapcp, routing_enums_pb2
except Exception:  # pragma: no cover
    ORTOOLS_AVAILABLE = False


@dataclass
class Stop:
    request_id: int
    request_number: str
    distributor_name: Optional[str]
    latitude: float
    longitude: float
    estimated_weight: float


@dataclass
class RouteSolution:
    ordered_stops: List[Stop]
    total_distance_m: float
    estimated_duration_s: float
    total_estimated_weight: float
    is_simulated: bool
    solver: str
    geometry: Optional[list] = field(default=None)


def _distance_matrix(points: List[Tuple[float, float]]) -> List[List[float]]:
    n = len(points)
    matrix = [[0.0] * n for _ in range(n)]
    for i in range(n):
        for j in range(n):
            if i != j:
                matrix[i][j] = haversine_m(
                    points[i][0], points[i][1], points[j][0], points[j][1]
                )
    return matrix


def _greedy_solution(
    stops: List[Stop],
    depot: Tuple[float, float],
    capacity_kg: float,
) -> List[Stop]:
    remaining = list(stops)
    ordered: List[Stop] = []
    current = depot
    load = 0.0
    while remaining:
        feasible = [s for s in remaining if load + s.estimated_weight <= capacity_kg]
        pool = feasible or remaining  # if none fit, take the lightest to make progress
        nearest = min(
            pool,
            key=lambda s: haversine_m(current[0], current[1], s.latitude, s.longitude),
        )
        ordered.append(nearest)
        remaining.remove(nearest)
        current = (nearest.latitude, nearest.longitude)
        load += nearest.estimated_weight
        if load >= capacity_kg:
            load = 0.0
    return ordered


def _ortools_solution(
    stops: List[Stop],
    depot: Tuple[float, float],
    capacity_kg: float,
) -> List[Stop]:  # pragma: no cover - requires ortools
    points = [depot] + [(s.latitude, s.longitude) for s in stops]
    demands = [0] + [int(s.estimated_weight) for s in stops]
    matrix = _distance_matrix(points)

    manager = pywrapcp.RoutingIndexManager(len(points), 1, 0)
    routing = pywrapcp.RoutingModel(manager)

    def distance_callback(from_index, to_index):
        return int(matrix[manager.IndexToNode(from_index)][manager.IndexToNode(to_index)])

    transit_callback_index = routing.RegisterTransitCallback(distance_callback)
    routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)

    def demand_callback(from_index):
        return demands[manager.IndexToNode(from_index)]

    demand_callback_index = routing.RegisterUnaryTransitCallback(demand_callback)
    routing.AddDimensionWithVehicleCapacity(
        demand_callback_index, 0, [int(capacity_kg)], True, "Capacity"
    )

    search_parameters = pywrapcp.DefaultRoutingSearchParameters()
    search_parameters.first_solution_strategy = (
        routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
    )
    search_parameters.local_search_metaheuristic = (
        routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
    )
    search_parameters.time_limit.FromSeconds(2)

    solution = routing.SolveWithParameters(search_parameters)
    if not solution:
        return _greedy_solution(stops, depot, capacity_kg)

    ordered: List[Stop] = []
    index = routing.Start(0)
    while not routing.IsEnd(index):
        node = manager.IndexToNode(index)
        if node > 0:
            ordered.append(stops[node - 1])
        index = solution.Value(routing.NextVar(index))
    return ordered


def optimize_route(
    stops: List[Stop],
    depot: Tuple[float, float],
    capacity_kg: float,
    use_osrm: bool = True,
) -> RouteSolution:
    if not stops:
        return RouteSolution([], 0.0, 0.0, 0.0, True, "empty")

    if ORTOOLS_AVAILABLE:
        ordered = _ortools_solution(stops, depot, capacity_kg)
        solver = "ortools-cvrp"
    else:
        ordered = _greedy_solution(stops, depot, capacity_kg)
        solver = "greedy-nearest-neighbour"

    points = [depot] + [(s.latitude, s.longitude) for s in ordered]
    route = osrm.route_geometry(points) if use_osrm else None
    is_simulated = route is None
    if route is None:
        route = osrm.simulated_route(points)

    total_weight = sum(s.estimated_weight for s in ordered)
    return RouteSolution(
        ordered_stops=ordered,
        total_distance_m=round(route["distance_m"], 2),
        estimated_duration_s=round(route["duration_s"], 2),
        total_estimated_weight=round(total_weight, 2),
        is_simulated=is_simulated,
        solver=solver,
        geometry=route.get("geometry"),
    )
