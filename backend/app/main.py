"""FastAPI application entry point."""
import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.router import api_router
from app.core.config import settings
from app.database import base  # noqa: F401  (ensures all models are imported)
from app.database.session import ACTIVE_DATABASE_URL, Base, SessionLocal, engine

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("smartveg")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables for local/dev convenience. Production uses Alembic migrations.
    if settings.ENVIRONMENT == "development":
        Base.metadata.create_all(bind=engine)
        from app.seed import create_markets

        db = SessionLocal()
        try:
            create_markets(db)
            db.commit()
        finally:
            db.close()
        logger.info("Database ready at %s", ACTIVE_DATABASE_URL)
    os.makedirs(settings.LOCAL_STORAGE_DIR, exist_ok=True)
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="AI-driven smart vegetable waste collection and resource recovery system.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve locally stored uploads (used when STORAGE_BACKEND=local).
os.makedirs(settings.LOCAL_STORAGE_DIR, exist_ok=True)
app.mount("/storage", StaticFiles(directory=settings.LOCAL_STORAGE_DIR), name="storage")

app.include_router(api_router, prefix=settings.API_V1_PREFIX)


@app.get("/", tags=["Health"])
def root():
    return {
        "service": settings.APP_NAME,
        "status": "ok",
        "docs": "/docs",
        "api_prefix": settings.API_V1_PREFIX,
    }


@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy", "database": ACTIVE_DATABASE_URL.split("//")[0]}
