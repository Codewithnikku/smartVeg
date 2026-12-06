"""Import all models so that SQLAlchemy metadata is fully populated."""
from app.database.session import Base  # noqa: F401
from app.models.audit_log import AuditLog  # noqa: F401
from app.models.batch import Batch  # noqa: F401
from app.models.collection import Collection  # noqa: F401
from app.models.distributor import Distributor  # noqa: F401
from app.models.driver import Driver  # noqa: F401
from app.models.email_verification import EmailVerification  # noqa: F401
from app.models.enums import (  # noqa: F401
    BatchStatus,
    CollectionStatus,
    ProcessingMethod,
    RequestStatus,
    UserRole,
    VehicleStatus,
    WasteCondition,
)
from app.models.facility import Facility  # noqa: F401
from app.models.market import Market  # noqa: F401
from app.models.notification import Notification  # noqa: F401
from app.models.processing import ProcessingRecord  # noqa: F401
from app.models.route_assignment import RouteAssignment  # noqa: F401
from app.models.status_history import RequestStatusHistory  # noqa: F401
from app.models.user import User  # noqa: F401
from app.models.vehicle import Vehicle  # noqa: F401
from app.models.waste_request import WasteRequest  # noqa: F401
