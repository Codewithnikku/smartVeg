"""Authentication and access-control tests."""

from app.seed import DEMO_PASSWORD, seed


def test_register_distributor_success(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "New Distributor",
            "email": "newdist@test.dev",
            "phone": "9111111111",
            "password": "Secret123!",
            "confirm_password": "Secret123!",
            "role": "distributor",
            "stall_number": "S-99",
        },
    )
    assert response.status_code == 201, response.text
    assert response.json()["role"] == "distributor"


def test_register_distributor_with_market(client):
    markets_response = client.get("/api/markets")
    assert markets_response.status_code == 200, markets_response.text
    market_id = markets_response.json()[0]["id"]

    response = client.post(
        "/api/auth/register",
        json={
            "name": "Market Distributor",
            "email": "marketdist@test.dev",
            "phone": "9111111112",
            "password": "Secret123!",
            "confirm_password": "Secret123!",
            "role": "distributor",
            "stall_number": "S-100",
            "market_id": market_id,
        },
    )
    assert response.status_code == 201, response.text
    assert response.json()["role"] == "distributor"


def test_register_distributor_rejects_unknown_market(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Unknown Market Distributor",
            "email": "unknownmarket@test.dev",
            "phone": "9111111113",
            "password": "Secret123!",
            "confirm_password": "Secret123!",
            "role": "distributor",
            "stall_number": "S-101",
            "market_id": 999999,
        },
    )

    assert response.status_code == 422
    assert response.json()["detail"] == "Selected market does not exist"


def test_list_markets_is_public(client):
    response = client.get("/api/markets")

    assert response.status_code == 200
    assert "Test Market" in {market["name"] for market in response.json()}


def test_register_admin_role_forbidden(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Sneaky Admin",
            "email": "sneaky@test.dev",
            "phone": "9222222222",
            "password": "Secret123!",
            "confirm_password": "Secret123!",
            "role": "admin",
        },
    )
    assert response.status_code == 403


def test_register_password_mismatch(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Mismatch",
            "email": "mismatch@test.dev",
            "phone": "9333333333",
            "password": "Secret123!",
            "confirm_password": "Different123!",
            "role": "distributor",
            "stall_number": "S-1",
        },
    )
    assert response.status_code == 422


def test_login_invalid_password(client):
    response = client.post(
        "/api/auth/login", json={"email": "admin@test.dev", "password": "wrong"}
    )
    assert response.status_code == 401


def test_registered_driver_can_sign_in(client):
    registration = client.post(
        "/api/auth/register",
        json={
            "name": "New Driver",
            "email": "newdriver@test.dev",
            "phone": "9444444444",
            "password": "Secret123!",
            "confirm_password": "Secret123!",
            "role": "driver",
        },
    )
    assert registration.status_code == 201, registration.text

    verification = client.post(
        "/api/auth/verify-email/request",
        json={"email": "newdriver@test.dev"},
    )
    assert verification.status_code == 200
    confirmation = client.post(
        "/api/auth/verify-email/confirm",
        json={
            "email": "newdriver@test.dev",
            "code": verification.json()["debug_code"],
        },
    )
    assert confirmation.status_code == 200

    login = client.post(
        "/api/auth/login",
        json={"email": "newdriver@test.dev", "password": "Secret123!"},
    )
    assert login.status_code == 200, login.text
    assert login.json()["access_token"]


def test_demo_accounts_can_sign_in_when_database_has_users(client):
    seed()

    for email in (
        "admin@smartveg.dev",
        "distributor1@smartveg.dev",
        "driver1@smartveg.dev",
        "operator1@smartveg.dev",
    ):
        response = client.post(
            "/api/auth/login",
            json={"email": email, "password": DEMO_PASSWORD},
        )
        assert response.status_code == 200, f"{email}: {response.text}"
        assert response.json()["access_token"]


def test_me_requires_token(client):
    assert client.get("/api/auth/me").status_code == 401


def test_cors_allows_localhost_and_loopback_frontend(client):
    for origin in ("http://localhost:3000", "http://127.0.0.1:3000"):
        response = client.options(
            "/api/auth/login",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            },
        )
        assert response.status_code == 200
        assert response.headers["access-control-allow-origin"] == origin


def test_me_returns_current_user(client, admin_headers):
    response = client.get("/api/auth/me", headers=admin_headers)
    assert response.status_code == 200
    assert response.json()["role"] == "admin"


def test_refresh_token(client):
    login = client.post(
        "/api/auth/login", json={"email": "admin@test.dev", "password": "TestPass123!"}
    )
    refresh_token = login.json()["refresh_token"]
    response = client.post("/api/auth/refresh", json={"refresh_token": refresh_token})
    assert response.status_code == 200
    assert "access_token" in response.json()
