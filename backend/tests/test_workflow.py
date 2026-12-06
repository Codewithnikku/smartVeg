"""End-to-end workflow, capacity and validation tests."""

from datetime import date

from app.database.session import SessionLocal
from app.models.route_assignment import RouteAssignment
from app.models.vehicle import Vehicle


def _create_request(client, distributor_headers, weight=100.0):
    response = client.post(
        "/api/waste-requests",
        json={
            "vegetable_type": "tomato",
            "estimated_weight": weight,
            "condition": "slightly_spoiled",
            "latitude": 12.97,
            "longitude": 77.59,
        },
        headers=distributor_headers,
    )
    assert response.status_code == 201, response.text
    return response.json()


def _first_vehicle(client, admin_headers):
    return client.get("/api/vehicles", headers=admin_headers).json()["items"][0]


def _first_facility(client, admin_headers):
    return client.get("/api/facilities", headers=admin_headers).json()[0]


def test_full_lifecycle(client, admin_headers, distributor_headers, driver_headers, operator_headers):
    request = _create_request(client, distributor_headers, weight=80)
    request_id = request["id"]
    assert request["status"] == "submitted"

    # verify
    verified = client.post(f"/api/waste-requests/{request_id}/verify", headers=admin_headers)
    assert verified.status_code == 200
    assert verified.json()["status"] == "verified"

    vehicle = _first_vehicle(client, admin_headers)
    facility = _first_facility(client, admin_headers)

    # assign
    assign = client.post(
        "/api/collections/assign",
        json={"vehicle_id": vehicle["id"], "request_ids": [request_id], "facility_id": facility["id"]},
        headers=admin_headers,
    )
    assert assign.status_code == 201, assign.text
    batch = assign.json()
    assert batch["stops"][0]["request_id"] == request_id

    collection_id = batch["stops"][0]["collection_id"]
    # fetch the collection to confirm the id
    collections = client.get("/api/collections", headers=admin_headers).json()["items"]
    collection = next(c for c in collections if c["request_id"] == request_id)
    assert collection["id"] == collection_id

    # pickup
    pickup = client.post(
        f"/api/collections/{collection['id']}/pickup",
        json={"actual_weight": 78.5, "notes": "collected"},
        headers=driver_headers,
    )
    assert pickup.status_code == 200, pickup.text

    # delivery
    delivery = client.post(
        f"/api/collections/{collection['id']}/delivery",
        json={"facility_id": facility["id"]},
        headers=driver_headers,
    )
    assert delivery.status_code == 200, delivery.text

    # facility receives batch
    receive = client.post(
        f"/api/processing?batch_id={batch['id']}",
        json={"received_weight": 78.0, "rejected_weight": 3.0, "inspection_notes": "ok"},
        headers=operator_headers,
    )
    assert receive.status_code == 201, receive.text
    record = receive.json()
    assert record["accepted_weight"] == 75.0

    # cannot complete before recording processing details
    premature = client.post(
        f"/api/processing/{record['id']}/complete", json={"output_quantity": 20}, headers=operator_headers
    )
    assert premature.status_code == 409

    # start processing
    started = client.post(
        f"/api/processing/{record['id']}/start",
        json={"processing_method": "composting", "input_quantity": 75.0},
        headers=operator_headers,
    )
    assert started.status_code == 200, started.text

    # complete
    completed = client.post(
        f"/api/processing/{record['id']}/complete",
        json={"output_quantity": 28.0},
        headers=operator_headers,
    )
    assert completed.status_code == 200, completed.text
    assert completed.json()["status"] == "completed"

    # request should now be processed
    final = client.get(f"/api/waste-requests/{request_id}", headers=admin_headers).json()
    assert final["status"] == "processed"
    assert len(final["history"]) >= 5


def test_vehicle_capacity_cannot_be_exceeded(client, admin_headers, distributor_headers):
    vehicle = _first_vehicle(client, admin_headers)
    over = float(vehicle["capacity_kg"]) + 100
    request = _create_request(client, distributor_headers, weight=over)
    client.post(f"/api/waste-requests/{request['id']}/verify", headers=admin_headers)

    assign = client.post(
        "/api/collections/assign",
        json={"vehicle_id": vehicle["id"], "request_ids": [request["id"]]},
        headers=admin_headers,
    )
    assert assign.status_code == 409
    assert "capacity" in assign.json()["detail"].lower()


def test_cannot_skip_workflow_stage(client, admin_headers, distributor_headers):
    request = _create_request(client, distributor_headers, weight=50)
    # not verified yet - assignment must fail
    vehicle = _first_vehicle(client, admin_headers)
    assign = client.post(
        "/api/collections/assign",
        json={"vehicle_id": vehicle["id"], "request_ids": [request["id"]]},
        headers=admin_headers,
    )
    assert assign.status_code == 409


def test_estimated_and_actual_weight_are_separate(client, admin_headers, distributor_headers, driver_headers):
    request = _create_request(client, distributor_headers, weight=120)
    client.post(f"/api/waste-requests/{request['id']}/verify", headers=admin_headers)
    vehicle = _first_vehicle(client, admin_headers)
    client.post(
        "/api/collections/assign",
        json={"vehicle_id": vehicle["id"], "request_ids": [request["id"]]},
        headers=admin_headers,
    )
    collections = client.get("/api/collections", headers=admin_headers).json()["items"]
    collection = next(c for c in collections if c["request_id"] == request["id"])
    client.post(
        f"/api/collections/{collection['id']}/pickup",
        json={"actual_weight": 96.0},
        headers=driver_headers,
    )
    detail = client.get(f"/api/waste-requests/{request['id']}", headers=admin_headers).json()
    # the estimated weight must be unchanged after recording the actual weight
    assert float(detail["estimated_weight"]) == 120.0


def test_driver_only_sees_and_updates_assigned_collections(
    client, admin_headers, distributor_headers, driver_headers
):
    assigned_request = _create_request(client, distributor_headers, weight=30)
    client.post(
        f"/api/waste-requests/{assigned_request['id']}/verify",
        headers=admin_headers,
    )
    vehicle = _first_vehicle(client, admin_headers)
    assigned_batch = client.post(
        "/api/collections/assign",
        json={"vehicle_id": vehicle["id"], "request_ids": [assigned_request["id"]]},
        headers=admin_headers,
    )
    assert assigned_batch.status_code == 201, assigned_batch.text
    own_collection_id = assigned_batch.json()["stops"][0]["collection_id"]

    unassigned_request = _create_request(client, distributor_headers, weight=30)
    client.post(
        f"/api/waste-requests/{unassigned_request['id']}/verify",
        headers=admin_headers,
    )
    db = SessionLocal()
    try:
        unassigned_vehicle = Vehicle(
            registration_number="UNASSIGNED-TEST-01",
            capacity_kg=500,
        )
        db.add(unassigned_vehicle)
        db.commit()
        db.refresh(unassigned_vehicle)
        unassigned_vehicle_id = unassigned_vehicle.id
    finally:
        db.close()

    unassigned_batch = client.post(
        "/api/collections/assign",
        json={
            "vehicle_id": unassigned_vehicle_id,
            "request_ids": [unassigned_request["id"]],
        },
        headers=admin_headers,
    )
    assert unassigned_batch.status_code == 201, unassigned_batch.text
    other_collection_id = unassigned_batch.json()["stops"][0]["collection_id"]

    collections = client.get("/api/collections", headers=driver_headers)
    assert collections.status_code == 200
    collection_ids = {collection["id"] for collection in collections.json()["items"]}
    assert own_collection_id in collection_ids
    assert other_collection_id not in collection_ids

    requests = client.get("/api/waste-requests", headers=driver_headers)
    assert requests.status_code == 200
    request_ids = {request["id"] for request in requests.json()["items"]}
    assert assigned_request["id"] in request_ids
    assert unassigned_request["id"] not in request_ids

    pickup = client.post(
        f"/api/collections/{other_collection_id}/pickup",
        json={"actual_weight": 28},
        headers=driver_headers,
    )
    assert pickup.status_code == 404


def test_assigning_driver_vehicle_links_existing_work(
    client, admin_headers, distributor_headers
):
    registration = client.post(
        "/api/auth/register",
        json={
            "name": "New Collection Driver",
            "email": "new-collection-driver@test.dev",
            "phone": "9000000001",
            "password": "TestPass123!",
            "confirm_password": "TestPass123!",
            "role": "driver",
        },
    )
    assert registration.status_code == 201, registration.text
    verification = client.post(
        "/api/auth/verify-email/request",
        json={"email": "new-collection-driver@test.dev"},
    )
    assert verification.status_code == 200
    confirmation = client.post(
        "/api/auth/verify-email/confirm",
        json={
            "email": "new-collection-driver@test.dev",
            "code": verification.json()["debug_code"],
        },
    )
    assert confirmation.status_code == 200
    driver_user_id = registration.json()["id"]
    driver = next(
        item
        for item in client.get("/api/drivers", headers=admin_headers).json()["items"]
        if item["user_id"] == driver_user_id
    )

    vehicle_response = client.post(
        "/api/vehicles",
        json={"registration_number": "DRIVER-LINK-01", "capacity_kg": 500},
        headers=admin_headers,
    )
    assert vehicle_response.status_code == 201, vehicle_response.text
    vehicle_id = vehicle_response.json()["id"]

    request = _create_request(client, distributor_headers, weight=40)
    verified = client.post(
        f"/api/waste-requests/{request['id']}/verify", headers=admin_headers
    )
    assert verified.status_code == 200
    assigned = client.post(
        "/api/collections/assign",
        json={"vehicle_id": vehicle_id, "request_ids": [request["id"]]},
        headers=admin_headers,
    )
    assert assigned.status_code == 201, assigned.text

    db = SessionLocal()
    try:
        route = RouteAssignment(
            vehicle_id=vehicle_id,
            assigned_date=date.today(),
            route_sequence=[],
            route_status="planned",
        )
        db.add(route)
        db.commit()
        route_id = route.id
    finally:
        db.close()

    linked = client.patch(
        f"/api/drivers/{driver['id']}",
        json={"vehicle_id": vehicle_id},
        headers=admin_headers,
    )
    assert linked.status_code == 200, linked.text

    driver_login = client.post(
        "/api/auth/login",
        json={"email": "new-collection-driver@test.dev", "password": "TestPass123!"},
    )
    assert driver_login.status_code == 200, driver_login.text
    driver_headers = {"Authorization": f"Bearer {driver_login.json()['access_token']}"}
    collections = client.get("/api/collections", headers=driver_headers)
    assert collections.status_code == 200
    assert len(collections.json()["items"]) == 1
    assert collections.json()["items"][0]["request_id"] == request["id"]

    requests = client.get("/api/waste-requests", headers=driver_headers)
    assert requests.status_code == 200
    assert [item["id"] for item in requests.json()["items"]] == [request["id"]]

    routes = client.get("/api/routes", headers=driver_headers)
    assert routes.status_code == 200
    assert [item["id"] for item in routes.json()] == [route_id]

    unlinked = client.patch(
        f"/api/drivers/{driver['id']}",
        json={"vehicle_id": None},
        headers=admin_headers,
    )
    assert unlinked.status_code == 200, unlinked.text
    assert client.get("/api/collections", headers=driver_headers).json()["items"] == []
    assert client.get("/api/routes", headers=driver_headers).json() == []


def test_route_optimization_uses_market_location_when_request_coordinates_are_missing(
    client, admin_headers, distributor_headers, monkeypatch
):
    from importlib import import_module

    from app.models.waste_request import WasteRequest
    from app.routing.optimizer import RouteSolution

    request = _create_request(client, distributor_headers, weight=25)
    verified = client.post(
        f"/api/waste-requests/{request['id']}/verify", headers=admin_headers
    )
    assert verified.status_code == 200

    db = SessionLocal()
    try:
        record = db.get(WasteRequest, request["id"])
        assert record is not None and record.distributor.market is not None
        record.latitude = None
        record.longitude = None
        record.distributor.latitude = None
        record.distributor.longitude = None
        market_location = (
            record.distributor.market.latitude,
            record.distributor.market.longitude,
        )
        db.commit()
    finally:
        db.close()

    optimizer_module = import_module("app.api.routes.routes")
    optimizer_inputs = {}

    def fake_optimize(stops, depot, capacity_kg):
        optimizer_inputs["depot"] = depot
        return RouteSolution(
            ordered_stops=stops,
            total_distance_m=100,
            estimated_duration_s=60,
            total_estimated_weight=sum(stop.estimated_weight for stop in stops),
            is_simulated=True,
            solver="test",
        )

    monkeypatch.setattr(optimizer_module, "optimize_route", fake_optimize)
    response = client.post(
        "/api/routes/optimize",
        json={"vehicle_id": _first_vehicle(client, admin_headers)["id"], "request_ids": [request["id"]]},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    assert optimizer_inputs["depot"] == market_location
    stop = response.json()["stops"][0]
    assert (stop["latitude"], stop["longitude"]) == market_location
    assert stop["location_is_approximate"] is True
