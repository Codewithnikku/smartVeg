"""Route optimization endpoints (CVRP via OR-Tools)."""
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, require_roles
from app.database.session import get_db
from app.models.batch import Batch
from app.models.collection import Collection
from app.models.driver import Driver
from app.models.enums import RequestStatus, UserRole
from app.models.facility import Facility
from app.models.route_assignment import RouteAssignment
from app.models.user import User
from app.models.vehicle import Vehicle
from app.models.waste_request import WasteRequest
from app.routing.optimizer import Stop, optimize_route
from app.schemas.route import RouteOptimizeRequest, RouteResult, RouteStop
from app.services import audit_service, collection_service
from app.utils.geo import haversine_m

router = APIRouter(prefix="/routes", tags=["Routes"])


def _request_location(request: WasteRequest) -> tuple[float, float, bool] | None:
    if request.latitude is not None and request.longitude is not None:
        return request.latitude, request.longitude, False

    distributor = request.distributor
    if not distributor:
        return None
    if distributor.latitude is not None and distributor.longitude is not None:
        return distributor.latitude, distributor.longitude, False
    if distributor.market:
        return distributor.market.latitude, distributor.market.longitude, True
    return None


@router.get("", response_model=list[dict])
def list_routes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(RouteAssignment)
    if current_user.role == UserRole.DRIVER:
        driver = db.query(Driver).filter(Driver.user_id == current_user.id).first()
        query = query.filter(RouteAssignment.driver_id == (driver.id if driver else -1))
    rows = query.order_by(RouteAssignment.created_at.desc()).limit(100).all()
    return [
        {
            "id": r.id,
            "vehicle_id": r.vehicle_id,
            "driver_id": r.driver_id,
            "assigned_date": r.assigned_date,
            "route_sequence": r.route_sequence,
            "total_distance_m": r.total_distance_m,
            "estimated_duration_s": r.estimated_duration_s,
            "total_estimated_weight": r.total_estimated_weight,
            "is_simulated": r.is_simulated,
            "route_status": r.route_status,
        }
        for r in rows
    ]


@router.post("/optimize", response_model=RouteResult)
def optimize(
    payload: RouteOptimizeRequest,
    db: Session = Depends(get_db),
    admin: User = Depends(require_roles(UserRole.ADMIN)),
):
    vehicle = db.get(Vehicle, payload.vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")

    request_ids = payload.request_ids
    if not request_ids:
        query = db.query(WasteRequest).filter(WasteRequest.status == RequestStatus.VERIFIED)
        requests = query.all()
    else:
        requests = db.query(WasteRequest).filter(WasteRequest.id.in_(request_ids)).all()

    if not requests:
        raise HTTPException(status_code=400, detail="No verified requests available to optimize")

    locations: dict[int, tuple[float, float, bool]] = {}
    missing_locations = []
    for request in requests:
        location = _request_location(request)
        if location is None:
            missing_locations.append(request.request_number)
        else:
            locations[request.id] = location
    if missing_locations:
        request_list = ", ".join(missing_locations)
        raise HTTPException(
            status_code=400,
            detail=(
                f"Location missing for {request_list}. Add stall coordinates in the "
                "distributor profile or assign the distributor to a market with coordinates."
            ),
        )

    total_weight = sum(float(r.estimated_weight) for r in requests)
    if total_weight > float(vehicle.capacity_kg):
        raise HTTPException(
            status_code=409,
            detail=(
                f"Capacity exceeded: {total_weight:.1f}kg exceeds vehicle capacity "
                f"{float(vehicle.capacity_kg):.1f}kg"
            ),
        )

    # Depot: chosen facility, else the first request location.
    facility = db.get(Facility, payload.facility_id) if payload.facility_id else None
    if facility:
        depot = (facility.latitude, facility.longitude)
    elif payload.start_latitude is not None and payload.start_longitude is not None:
        depot = (payload.start_latitude, payload.start_longitude)
    else:
        first_location = locations[requests[0].id]
        depot = (first_location[0], first_location[1])

    stops = [
        Stop(
            request_id=r.id,
            request_number=r.request_number,
            distributor_name=(r.distributor.user.name if r.distributor and r.distributor.user else None),
            latitude=locations[r.id][0],
            longitude=locations[r.id][1],
            estimated_weight=float(r.estimated_weight),
        )
        for r in requests
    ]

    solution = optimize_route(stops, depot, float(vehicle.capacity_kg))

    # Assign the requests to the vehicle as a batch (validates capacity again).
    assigned_ids = [s.request_id for s in solution.ordered_stops]
    batch = collection_service.assign_requests(
        db, admin.id, vehicle.id, assigned_ids, payload.facility_id
    )

    # Build enriched stop list with distance/cumulative weight.
    route_stops = []
    cumulative = 0.0
    previous = depot
    for index, stop in enumerate(solution.ordered_stops, start=1):
        distance = haversine_m(previous[0], previous[1], stop.latitude, stop.longitude)
        cumulative += stop.estimated_weight
        route_stops.append(
            RouteStop(
                sequence=index,
                request_id=stop.request_id,
                request_number=stop.request_number,
                distributor_name=stop.distributor_name,
                latitude=stop.latitude,
                longitude=stop.longitude,
                location_is_approximate=locations[stop.request_id][2],
                estimated_weight=stop.estimated_weight,
                distance_from_previous_m=round(distance, 2),
                cumulative_weight=round(cumulative, 2),
            )
        )
        previous = (stop.latitude, stop.longitude)

    assignment = RouteAssignment(
        vehicle_id=vehicle.id,
        driver_id=(vehicle.driver.id if vehicle.driver else None),
        assigned_date=payload.assigned_date or date.today(),
        route_sequence=[s.model_dump() for s in route_stops],
        total_distance_m=solution.total_distance_m,
        estimated_duration_s=solution.estimated_duration_s,
        total_estimated_weight=solution.total_estimated_weight,
        is_simulated=solution.is_simulated,
        route_status="planned",
    )
    db.add(assignment)
    audit_service.record(
        db, admin.id, "route", None, "optimize", f"vehicle={vehicle.id} solver={solution.solver}"
    )
    db.commit()

    return RouteResult(
        vehicle_id=vehicle.id,
        vehicle_registration=vehicle.registration_number,
        is_simulated=solution.is_simulated,
        stops=route_stops,
        total_distance_m=solution.total_distance_m,
        estimated_duration_s=solution.estimated_duration_s,
        total_estimated_weight=solution.total_estimated_weight,
        facility_id=payload.facility_id,
        geometry=solution.geometry,
    )


@router.get("/{route_id}", response_model=dict)
def get_route(
    route_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    route = db.get(RouteAssignment, route_id)
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")
    if current_user.role == UserRole.DRIVER:
        driver = db.query(Driver).filter(Driver.user_id == current_user.id).first()
        if not driver or route.driver_id != driver.id:
            raise HTTPException(status_code=404, detail="Route not found")
    return {
        "id": route.id,
        "vehicle_id": route.vehicle_id,
        "driver_id": route.driver_id,
        "assigned_date": route.assigned_date,
        "route_sequence": route.route_sequence,
        "total_distance_m": route.total_distance_m,
        "estimated_duration_s": route.estimated_duration_s,
        "total_estimated_weight": route.total_estimated_weight,
        "is_simulated": route.is_simulated,
        "route_status": route.route_status,
    }
