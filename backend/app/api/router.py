"""Aggregate all API routers."""
from fastapi import APIRouter

from app.api.routes import (
    ai,
    analytics,
    audit,
    auth,
    collections,
    distributors,
    drivers,
    facilities,
    markets,
    notifications,
    processing,
    reports,
    routes,
    uploads,
    users,
    vehicles,
    waste_requests,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(markets.router)
api_router.include_router(distributors.router)
api_router.include_router(waste_requests.router)
api_router.include_router(collections.router)
api_router.include_router(vehicles.router)
api_router.include_router(drivers.router)
api_router.include_router(routes.router)
api_router.include_router(facilities.router)
api_router.include_router(processing.router)
api_router.include_router(ai.router)
api_router.include_router(uploads.router)
api_router.include_router(analytics.router)
api_router.include_router(notifications.router)
api_router.include_router(audit.router)
api_router.include_router(reports.router)
