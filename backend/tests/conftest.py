"""Pytest fixtures. Uses an isolated SQLite database for fast, dependency-free tests."""
import os

os.environ.setdefault("DATABASE_URL", "sqlite:///./test_smartveg.db")
os.environ.setdefault("ENVIRONMENT", "development")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key")

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.core.security import hash_password  # noqa: E402
from app.database import base  # noqa: E402
from app.database.session import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models.distributor import Distributor  # noqa: E402
from app.models.driver import Driver  # noqa: E402
from app.models.enums import UserRole  # noqa: E402
from app.models.facility import Facility  # noqa: E402
from app.models.market import Market  # noqa: E402
from app.models.user import User  # noqa: E402
from app.models.vehicle import Vehicle  # noqa: E402

PASSWORD = "TestPass123!"


@pytest.fixture(scope="session", autouse=True)
def setup_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        market = Market(name="Test Market", address="Test Road", latitude=12.97, longitude=77.59)
        db.add(market)
        db.flush()

        def make(email, role, name):
            user = User(
                name=name,
                email=email,
                phone="9000000000",
                password_hash=hash_password(PASSWORD),
                role=role,
            )
            db.add(user)
            db.flush()
            return user

        make("admin@test.dev", UserRole.ADMIN, "Admin")
        make("operator@test.dev", UserRole.FACILITY_OPERATOR, "Operator")

        distributor_user = make("dist@test.dev", UserRole.DISTRIBUTOR, "Distributor One")
        db.add(Distributor(user_id=distributor_user.id, market_id=market.id, stall_number="S-1", latitude=12.97, longitude=77.59))

        driver_user = make("driver@test.dev", UserRole.DRIVER, "Driver One")
        vehicle = Vehicle(registration_number="TEST-01", capacity_kg=500)
        db.add(vehicle)
        db.flush()
        db.add(Driver(user_id=driver_user.id, vehicle_id=vehicle.id))

        db.add(Facility(name="Test Facility", facility_type="compost", capacity=10000, address="Test", latitude=13.0, longitude=77.6))
        db.commit()
    finally:
        db.close()
    yield


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client


def _token(client: TestClient, email: str) -> str:
    response = client.post("/api/auth/login", json={"email": email, "password": PASSWORD})
    assert response.status_code == 200, response.text
    return response.json()["access_token"]


def auth_header(client: TestClient, email: str) -> dict:
    return {"Authorization": f"Bearer {_token(client, email)}"}


@pytest.fixture
def admin_headers(client):
    return auth_header(client, "admin@test.dev")


@pytest.fixture
def distributor_headers(client):
    return auth_header(client, "dist@test.dev")


@pytest.fixture
def driver_headers(client):
    return auth_header(client, "driver@test.dev")


@pytest.fixture
def operator_headers(client):
    return auth_header(client, "operator@test.dev")
