"""Role-based permission tests - the core access-control guarantees."""

from datetime import date

from app.database.session import SessionLocal
from app.models.driver import Driver
from app.models.route_assignment import RouteAssignment
from app.models.user import User


def test_driver_cannot_assign_vehicles(client, driver_headers):
    response = client.post(
        "/api/collections/assign",
        json={"vehicle_id": 1, "request_ids": [1]},
        headers=driver_headers,
    )
    assert response.status_code == 403


def test_distributor_cannot_change_status(client, distributor_headers):
    response = client.patch(
        "/api/waste-requests/1/status",
        json={"status": "processed"},
        headers=distributor_headers,
    )
    assert response.status_code == 403


def test_distributor_cannot_list_users(client, distributor_headers):
    response = client.get("/api/users", headers=distributor_headers)
    assert response.status_code == 403


def test_operator_cannot_create_vehicle(client, operator_headers):
    response = client.post(
        "/api/vehicles",
        json={"registration_number": "HACK-01", "capacity_kg": 100},
        headers=operator_headers,
    )
    assert response.status_code == 403


def test_anonymous_cannot_read_requests(client):
    assert client.get("/api/waste-requests").status_code == 401


def test_driver_cannot_verify_requests(client, driver_headers):
    response = client.post("/api/waste-requests/1/verify", headers=driver_headers)
    assert response.status_code == 403


def test_driver_only_sees_their_own_routes(client, driver_headers):
    db = SessionLocal()
    try:
        driver = (
            db.query(Driver)
            .join(User)
            .filter(User.email == "driver@test.dev")
            .first()
        )
        own_route = RouteAssignment(
            vehicle_id=driver.vehicle_id,
            driver_id=driver.id,
            assigned_date=date.today(),
            route_sequence=[],
        )
        other_route = RouteAssignment(
            vehicle_id=driver.vehicle_id,
            driver_id=None,
            assigned_date=date.today(),
            route_sequence=[],
        )
        db.add_all([own_route, other_route])
        db.commit()
        own_route_id = own_route.id
        other_route_id = other_route.id
    finally:
        db.close()

    routes = client.get("/api/routes", headers=driver_headers)
    assert routes.status_code == 200
    route_ids = {route["id"] for route in routes.json()}
    assert route_ids == {own_route_id}

    hidden_route = client.get(f"/api/routes/{other_route_id}", headers=driver_headers)
    assert hidden_route.status_code == 404
