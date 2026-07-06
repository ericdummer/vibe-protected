import boto3
import psycopg2
from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import declarative_base, sessionmaker

from app.core.config import get_settings

settings = get_settings()


def _make_iam_connection():
    client = boto3.client("rds", region_name=settings.aws_region)
    token = client.generate_db_auth_token(
        DBHostname=settings.db_host,
        Port=settings.db_port,
        DBUsername=settings.db_user,
        Region=settings.aws_region,
    )
    return psycopg2.connect(
        host=settings.db_host,
        port=settings.db_port,
        dbname=settings.db_name,
        user=settings.db_user,
        password=token,
        sslmode="require",
    )


def _make_redshift_iam_connection():
    client = boto3.client("redshift-serverless", region_name=settings.aws_region)
    response = client.get_credentials(
        dbName=settings.redshift_db_name,
        durationSeconds=3600,
        workgroupName=settings.redshift_workgroup_name,
    )
    return psycopg2.connect(
        host=settings.redshift_host,
        port=settings.redshift_port or 5439,
        dbname=settings.redshift_db_name,
        user=response["dbUser"],
        password=response["dbPassword"],
        sslmode="require",
        connect_timeout=10,
    )


def _build_primary_engine() -> Engine:
    if settings.db_iam_auth and settings.db_host:
        return create_engine(
            "postgresql+psycopg2://",
            creator=_make_iam_connection,
            pool_recycle=600,
            pool_pre_ping=True,
        )

    return create_engine(
        settings.database_url,
        pool_pre_ping=True,
    )


def _build_redshift_engine() -> Engine | None:
    if not settings.redshift_configured:
        return None

    return create_engine(
        "redshift+psycopg2://",
        creator=_make_redshift_iam_connection,
        pool_recycle=3000,
        pool_pre_ping=True,
    )


engine = _build_primary_engine()
redshift_engine = _build_redshift_engine()

# Create session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
RedshiftSessionLocal = (
    sessionmaker(autocommit=False, autoflush=False, bind=redshift_engine)
    if redshift_engine is not None
    else None
)

# Base class for ORM models
Base = declarative_base()


def get_db():
    """
    Dependency function to get database session.
    Use this in FastAPI route dependencies.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_redshift_db():
    """
    Dependency function to get a Redshift session when reporting is configured.
    """
    if RedshiftSessionLocal is None:
        yield None
        return

    db = RedshiftSessionLocal()
    try:
        yield db
    finally:
        db.close()
