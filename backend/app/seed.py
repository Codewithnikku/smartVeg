"""Seed the database with clearly-labelled simulated demonstration data.

Run with:  python -m app.seed

Creates sample accounts for every role plus markets, vehicles, drivers,
facilities, waste requests, batches and processing records so the dashboards
have realistic content. All data is fictional and generated deterministically.
"""
import random
from datetime import datetime, timedelta

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
from app.database import base  # noqa: F401
from app.database.session import Base, SessionLocal, engine
from app.models.batch import Batch
from app.models.collection import Collection
from app.models.distributor import Distributor
from app.models.driver import Driver
from app.models.enums import (
    BatchStatus,
    CollectionStatus,
    FacilityType,
    NotificationType,
    ProcessingMethod,
    RequestStatus,
    UserRole,
    VehicleStatus,
    WasteCondition,
)
from app.models.facility import Facility
from app.models.market import Market
from app.models.notification import Notification
from app.models.processing import ProcessingRecord
from app.models.status_history import RequestStatusHistory
from app.models.user import User
from app.models.vehicle import Vehicle
from app.models.waste_request import WasteRequest
from app.utils.ids import generate_batch_number, generate_request_number

random.seed(42)

DEMO_PASSWORD = "Password123!"
BASE_LAT, BASE_LON = 12.9716, 77.5946  # simulated market district

VEGETABLES = ["tomato", "potato", "onion", "cabbage", "carrot", "cauliflower", "brinjal", "leafy_greens"]
CONDITIONS = list(WasteCondition)

DISTRIBUTOR_NAMES = [
    "Ravi Kumar", "Sunita Sharma", "Arjun Patel", "Meena Iyer", "Vikram Singh",
    "Priya Nair", "Rahul Verma", "Anita Desai", "Suresh Rao", "Kavita Joshi",
    "Manoj Gupta", "Deepa Menon", "Ajay Reddy", "Neha Kapoor", "Rohit Malhotra",
    "Pooja Bhatt", "Sanjay Das", "Ritu Agarwal", "Naveen Kumar", "Shalini Pillai",
    "Amit Chaudhary", "Lakshmi Narayan", "Farhan Khan", "Gita Rao", "Tarun Mehta",
]
DRIVER_NAMES = ["Mohan Yadav", "Imran Sheikh", "Prakash Jha", "Dinesh Kumar", "Azhar Ali"]


def create_users(db: Session) -> dict:
    accounts = {}

    def make_user(name, email, role, phone):
        user = db.query(User).filter(User.email == email).first()
        if user is None:
            user = User(
                name=name,
                email=email,
                phone=phone,
                password_hash=hash_password(DEMO_PASSWORD),
                role=role,
            )
            db.add(user)
            db.flush()
        elif user.role != role:
            raise ValueError(f"Cannot seed {email}: an account with a different role exists")
        return user

    accounts["admin"] = make_user("System Administrator", "admin@smartveg.dev", UserRole.ADMIN, "9000000001")
    accounts["operator1"] = make_user("Facility Operator A", "operator1@smartveg.dev", UserRole.FACILITY_OPERATOR, "9000000002")
    accounts["operator2"] = make_user("Facility Operator B", "operator2@smartveg.dev", UserRole.FACILITY_OPERATOR, "9000000003")
    return accounts


def create_markets(db: Session):
    market_data = [
        ("Central Vegetable Market", "Market Road, Sector 1", BASE_LAT, BASE_LON),
        ("East Wholesale Market", "East Avenue, Sector 4", BASE_LAT + 0.03, BASE_LON + 0.04),
        ("South Fresh Market", "South Lane, Sector 7", BASE_LAT - 0.035, BASE_LON - 0.02),
    ]
    markets = []
    for name, address, latitude, longitude in market_data:
        market = db.query(Market).filter(Market.name == name).first()
        if market is None:
            market = Market(name=name, address=address, latitude=latitude, longitude=longitude)
            db.add(market)
        markets.append(market)
    db.flush()
    return markets


def create_facilities(db: Session):
    facilities = [
        Facility(name="GreenLoop Compost Plant", facility_type=FacilityType.COMPOST, capacity=50000, address="Industrial Area Phase 1", latitude=BASE_LAT + 0.08, longitude=BASE_LON + 0.09),
        Facility(name="BioEnergy Biogas Facility", facility_type=FacilityType.BIOGAS, capacity=80000, address="Industrial Area Phase 2", latitude=BASE_LAT - 0.09, longitude=BASE_LON + 0.07),
    ]
    db.add_all(facilities)
    db.flush()
    return facilities


def create_vehicles(db: Session):
    vehicle_specs = [
        ("SV-TRUCK-01", 1500),
        ("SV-TRUCK-02", 2000),
        ("SV-TRUCK-03", 1200),
    ]
    vehicles = []
    for registration_number, capacity_kg in vehicle_specs:
        vehicle = (
            db.query(Vehicle)
            .filter(Vehicle.registration_number == registration_number)
            .first()
        )
        if vehicle is None:
            vehicle = Vehicle(
                registration_number=registration_number,
                capacity_kg=capacity_kg,
                availability_status=VehicleStatus.AVAILABLE,
            )
            db.add(vehicle)
        vehicles.append(vehicle)
    db.flush()
    return vehicles


def create_drivers(db: Session, vehicles):
    drivers = []
    for index, name in enumerate(DRIVER_NAMES):
        email = f"driver{index + 1}@smartveg.dev"
        user = db.query(User).filter(User.email == email).first()
        if user is None:
            user = User(
                name=name,
                email=email,
                phone=f"90000010{index}",
                password_hash=hash_password(DEMO_PASSWORD),
                role=UserRole.DRIVER,
            )
            db.add(user)
            db.flush()
        elif user.role != UserRole.DRIVER:
            raise ValueError(f"Cannot seed {email}: an account with a different role exists")

        vehicle = vehicles[index] if index < len(vehicles) else None
        driver = db.query(Driver).filter(Driver.user_id == user.id).first()
        if driver is None:
            driver = Driver(user_id=user.id, vehicle_id=vehicle.id if vehicle else None)
            db.add(driver)
        elif vehicle is None and driver.vehicle_id in {item.id for item in vehicles}:
            driver.vehicle_id = None
        drivers.append(driver)
    db.flush()
    return drivers


def create_distributors(db: Session, markets):
    distributors = []
    for index, name in enumerate(DISTRIBUTOR_NAMES):
        email = f"distributor{index + 1}@smartveg.dev"
        user = db.query(User).filter(User.email == email).first()
        if user is None:
            user = User(
                name=name,
                email=email,
                phone=f"90000{index:05d}",
                password_hash=hash_password(DEMO_PASSWORD),
                role=UserRole.DISTRIBUTOR,
            )
            db.add(user)
            db.flush()
        elif user.role != UserRole.DISTRIBUTOR:
            raise ValueError(f"Cannot seed {email}: an account with a different role exists")

        market = markets[index % len(markets)]
        distributor = db.query(Distributor).filter(Distributor.user_id == user.id).first()
        if distributor is None:
            distributor = Distributor(
                user_id=user.id,
                market_id=market.id,
                stall_number=f"S-{100 + index}",
                latitude=market.latitude + random.uniform(-0.01, 0.01),
                longitude=market.longitude + random.uniform(-0.01, 0.01),
            )
            db.add(distributor)
        distributors.append(distributor)
    db.flush()
    return distributors


def ensure_demo_accounts(db: Session) -> None:
    """Create missing demo sign-in accounts without replacing existing credentials."""
    markets = create_markets(db)
    create_users(db)
    create_distributors(db, markets)
    create_drivers(db, create_vehicles(db))


def _history(db, request, status, actor_id, note):
    db.add(
        RequestStatusHistory(
            request_id=request.id,
            previous_status=None,
            new_status=status,
            changed_by_user_id=actor_id,
            notes=note,
        )
    )


def create_requests_and_flow(db: Session, distributors, vehicles, drivers, facilities, admin_id, operator_ids):
    """Create waste requests spread across the whole lifecycle."""
    statuses_pool = (
        [RequestStatus.SUBMITTED] * 12
        + [RequestStatus.VERIFIED] * 10
        + [RequestStatus.ASSIGNED] * 8
        + [RequestStatus.COLLECTED] * 6
        + [RequestStatus.DELIVERED] * 6
        + [RequestStatus.PROCESSED] * 14
        + [RequestStatus.REJECTED] * 3
    )

    vehicle_index = 0
    for i, target_status in enumerate(statuses_pool):
        distributor = random.choice(distributors)
        days_ago = random.randint(0, 20)
        created = datetime.utcnow() - timedelta(days=days_ago, hours=random.randint(0, 23))
        weight = round(random.uniform(20, 300), 2)
        request = WasteRequest(
            request_number=generate_request_number(),
            distributor_id=distributor.id,
            vegetable_type=random.choice(VEGETABLES),
            estimated_weight=weight,
            condition=random.choice(CONDITIONS),
            image_url=None,
            ai_classification=random.choice(VEGETABLES),
            ai_condition=random.choice(["fresh", "slightly_spoiled", "spoiled"]),
            ai_confidence=round(random.uniform(0.55, 0.92), 4),
            ai_is_demo=True,
            notes="Simulated demonstration record",
            latitude=distributor.latitude,
            longitude=distributor.longitude,
            status=RequestStatus.SUBMITTED,
            created_at=created,
        )
        db.add(request)
        db.flush()
        _history(db, request, RequestStatus.SUBMITTED, distributor.user_id, "Request submitted")

        if target_status == RequestStatus.SUBMITTED:
            continue

        if target_status == RequestStatus.REJECTED:
            request.status = RequestStatus.REJECTED
            _history(db, request, RequestStatus.REJECTED, admin_id, "Rejected during verification")
            continue

        # verified
        request.status = RequestStatus.VERIFIED
        _history(db, request, RequestStatus.VERIFIED, admin_id, "AI classification verified")

        if target_status == RequestStatus.VERIFIED:
            continue

        # assigned + batch + collection
        vehicle = vehicles[vehicle_index % len(vehicles)]
        vehicle_index += 1
        driver = next((d for d in drivers if d.vehicle_id == vehicle.id), drivers[0])
        batch = Batch(
            batch_number=generate_batch_number(),
            vehicle_id=vehicle.id,
            facility_id=random.choice(facilities).id,
            total_estimated_weight=weight,
            status=BatchStatus.OPEN,
            created_at=created,
        )
        db.add(batch)
        db.flush()
        collection = Collection(
            request_id=request.id,
            batch_id=batch.id,
            vehicle_id=vehicle.id,
            driver_id=driver.id,
            status=CollectionStatus.PENDING,
        )
        db.add(collection)
        request.status = RequestStatus.ASSIGNED
        _history(db, request, RequestStatus.ASSIGNED, admin_id, f"Assigned to {vehicle.registration_number}")

        if target_status == RequestStatus.ASSIGNED:
            continue

        # collected
        actual = round(weight * random.uniform(0.85, 1.1), 2)
        collection.actual_weight = actual
        collection.status = CollectionStatus.PICKED_UP
        collection.pickup_time = created + timedelta(hours=random.randint(2, 8))
        batch.status = BatchStatus.IN_TRANSIT
        request.status = RequestStatus.COLLECTED
        _history(db, request, RequestStatus.COLLECTED, driver.user_id, "Pickup confirmed")

        if target_status == RequestStatus.COLLECTED:
            continue

        # delivered
        collection.status = CollectionStatus.DELIVERED
        collection.delivery_time = collection.pickup_time + timedelta(hours=random.randint(1, 4))
        batch.actual_weight = actual
        batch.status = BatchStatus.DELIVERED
        request.status = RequestStatus.DELIVERED
        _history(db, request, RequestStatus.DELIVERED, driver.user_id, "Delivered to facility")

        if target_status == RequestStatus.DELIVERED:
            continue

        # processing received + processed
        facility_id = batch.facility_id
        operator_id = operator_ids[0] if facility_id == facilities[0].id else operator_ids[1]
        rejected = round(actual * random.uniform(0.0, 0.08), 2)
        accepted = round(actual - rejected, 2)
        record = ProcessingRecord(
            batch_id=batch.id,
            facility_id=facility_id,
            received_weight=actual,
            accepted_weight=accepted,
            rejected_weight=rejected,
            contamination_notes="Minor contamination (simulated)" if rejected > 0 else None,
            inspection_notes="Visual inspection completed (simulated)",
            processing_method=random.choice(
                [ProcessingMethod.COMPOSTING, ProcessingMethod.VERMICOMPOSTING, ProcessingMethod.BIOMETHANATION]
            ),
            input_quantity=accepted,
            output_quantity=round(accepted * random.uniform(0.25, 0.45), 2),
            status="completed",
            received_at=collection.delivery_time,
            completed_at=collection.delivery_time + timedelta(hours=random.randint(6, 48)),
        )
        db.add(record)
        batch.status = BatchStatus.PROCESSED
        request.status = RequestStatus.PROCESSED
        _history(db, request, RequestStatus.PROCESSING, operator_id, "Received at facility")
        _history(db, request, RequestStatus.PROCESSED, operator_id, "Processing completed")

    db.flush()


def create_notifications(db: Session, admin_user, distributors):
    for distributor in distributors[:10]:
        db.add(
            Notification(
                user_id=distributor.user_id,
                message="Welcome to SmartVeg. Your stall is registered.",
                notification_type=NotificationType.INFO,
            )
        )
    db.add(
        Notification(
            user_id=admin_user.id,
            message="Demonstration data seeded successfully.",
            notification_type=NotificationType.SUCCESS,
        )
    )


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        markets = create_markets(db)
        if db.query(User).count() > 0:
            if settings.ENVIRONMENT == "development":
                ensure_demo_accounts(db)
            db.commit()
            print("Database already contains data - skipped demo fixture data.")
            if settings.ENVIRONMENT == "development":
                print("Missing demo sign-in accounts were added.")
            return

        print("Seeding SmartVeg demonstration data...")
        accounts = create_users(db)
        facilities = create_facilities(db)
        vehicles = create_vehicles(db)
        drivers = create_drivers(db, vehicles)
        distributors = create_distributors(db, markets)
        create_requests_and_flow(
            db,
            distributors,
            vehicles,
            drivers,
            facilities,
            accounts["admin"].id,
            [accounts["operator1"].id, accounts["operator2"].id],
        )
        create_notifications(db, accounts["admin"], distributors)
        db.commit()
        print("Seed complete.")
        print(f"  Users:        {db.query(User).count()}")
        print(f"  Distributors: {db.query(Distributor).count()}")
        print(f"  Vehicles:     {db.query(Vehicle).count()}")
        print(f"  Drivers:      {db.query(Driver).count()}")
        print(f"  Facilities:   {db.query(Facility).count()}")
        print(f"  Requests:     {db.query(WasteRequest).count()}")
        print(f"  Batches:      {db.query(Batch).count()}")
        print(f"  Processing:   {db.query(ProcessingRecord).count()}")
        print(f"\nDemo password for all seeded accounts: {DEMO_PASSWORD}")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
