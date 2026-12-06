"""Shared enumerations used across models, schemas and services."""
import enum


class UserRole(str, enum.Enum):
    DISTRIBUTOR = "distributor"
    DRIVER = "driver"
    ADMIN = "admin"
    FACILITY_OPERATOR = "facility_operator"


# Roles that may self-register on the public signup page.
SELF_REGISTER_ROLES = {UserRole.DISTRIBUTOR, UserRole.DRIVER}


class WasteCondition(str, enum.Enum):
    FRESH = "fresh"
    SLIGHTLY_SPOILED = "slightly_spoiled"
    SPOILED = "spoiled"
    ROTTEN = "rotten"
    MIXED = "mixed"


class RequestStatus(str, enum.Enum):
    SUBMITTED = "submitted"
    VERIFIED = "verified"
    ASSIGNED = "assigned"
    COLLECTED = "collected"
    DELIVERED = "delivered"
    PROCESSING = "processing"
    PROCESSED = "processed"
    REJECTED = "rejected"
    EXCEPTION = "exception"
    FAILED_PICKUP = "failed_pickup"


# Ordered happy-path lifecycle, used to validate transitions.
REQUEST_LIFECYCLE = [
    RequestStatus.SUBMITTED,
    RequestStatus.VERIFIED,
    RequestStatus.ASSIGNED,
    RequestStatus.COLLECTED,
    RequestStatus.DELIVERED,
    RequestStatus.PROCESSING,
    RequestStatus.PROCESSED,
]

ALLOWED_TRANSITIONS = {
    RequestStatus.SUBMITTED: {RequestStatus.VERIFIED, RequestStatus.REJECTED},
    RequestStatus.VERIFIED: {RequestStatus.ASSIGNED, RequestStatus.REJECTED},
    RequestStatus.ASSIGNED: {
        RequestStatus.COLLECTED,
        RequestStatus.FAILED_PICKUP,
        RequestStatus.EXCEPTION,
    },
    RequestStatus.COLLECTED: {RequestStatus.DELIVERED, RequestStatus.EXCEPTION},
    RequestStatus.DELIVERED: {RequestStatus.PROCESSING, RequestStatus.EXCEPTION},
    RequestStatus.PROCESSING: {RequestStatus.PROCESSED, RequestStatus.EXCEPTION},
    RequestStatus.PROCESSED: set(),
    RequestStatus.REJECTED: set(),
    RequestStatus.EXCEPTION: {RequestStatus.ASSIGNED},
    RequestStatus.FAILED_PICKUP: {RequestStatus.ASSIGNED, RequestStatus.REJECTED},
}


class BatchStatus(str, enum.Enum):
    OPEN = "open"
    IN_TRANSIT = "in_transit"
    DELIVERED = "delivered"
    RECEIVED = "received"
    PROCESSING = "processing"
    PROCESSED = "processed"
    REJECTED = "rejected"


class CollectionStatus(str, enum.Enum):
    PENDING = "pending"
    PICKED_UP = "picked_up"
    DELIVERED = "delivered"
    FAILED = "failed"


class VehicleStatus(str, enum.Enum):
    AVAILABLE = "available"
    ASSIGNED = "assigned"
    IN_TRANSIT = "in_transit"
    MAINTENANCE = "maintenance"
    INACTIVE = "inactive"


class ProcessingMethod(str, enum.Enum):
    COMPOSTING = "composting"
    VERMICOMPOSTING = "vermicomposting"
    BIOMETHANATION = "biomethanation"
    OTHER = "other"


class FacilityType(str, enum.Enum):
    COMPOST = "compost"
    BIOGAS = "biogas"
    VERMICOMPOST = "vermicompost"
    INTEGRATED = "integrated"


class NotificationType(str, enum.Enum):
    INFO = "info"
    SUCCESS = "success"
    WARNING = "warning"
    ERROR = "error"
