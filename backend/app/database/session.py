"""Database engine, session factory and declarative base.

MySQL is the primary database (per project requirements). When the configured
MySQL server is unreachable *and* we are running in development, the app falls
back to a local SQLite file so the project stays runnable out of the box. The
fallback is always logged explicitly and never used when ENVIRONMENT != development.
"""
import logging
from typing import Generator

from sqlalchemy import create_engine, text
from sqlalchemy.exc import OperationalError, SQLAlchemyError
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings

logger = logging.getLogger("smartveg.database")


def _build_engine():
    url = settings.DATABASE_URL
    connect_args = {"check_same_thread": False} if url.startswith("sqlite") else {}
    try:
        engine = create_engine(url, pool_pre_ping=True, echo=False, connect_args=connect_args)
        if not url.startswith("sqlite"):
            with engine.connect() as conn:
                conn.execute(text("SELECT 1"))
        return engine, url
    except (OperationalError, SQLAlchemyError) as exc:
        if settings.ENVIRONMENT == "development" and not url.startswith("sqlite"):
            fallback = "sqlite:///./smartveg_dev.db"
            logger.warning(
                "MySQL unreachable (%s). Falling back to development SQLite database: %s",
                exc.__class__.__name__,
                fallback,
            )
            engine = create_engine(
                fallback, pool_pre_ping=True, echo=False, connect_args={"check_same_thread": False}
            )
            return engine, fallback
        raise


engine, ACTIVE_DATABASE_URL = _build_engine()
SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
