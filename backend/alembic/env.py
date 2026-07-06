import os
from logging.config import fileConfig

import boto3
import psycopg2
from sqlalchemy import create_engine, pool

from alembic import context
from app.db import base  # noqa: F401 — registers all models on Base.metadata

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = base.Base.metadata

_db_iam_auth = os.environ.get("DB_IAM_AUTH", "").lower() == "true"


def _make_iam_connection():
    region = os.environ["AWS_REGION"]
    token = boto3.client("rds", region_name=region).generate_db_auth_token(
        DBHostname=os.environ["DB_HOST"],
        Port=int(os.environ.get("DB_PORT", 5432)),
        DBUsername=os.environ["DB_USER"],
        Region=region,
    )
    return psycopg2.connect(
        host=os.environ["DB_HOST"],
        port=int(os.environ.get("DB_PORT", 5432)),
        dbname=os.environ["DB_NAME"],
        user=os.environ["DB_USER"],
        password=token,
        sslmode="require",
    )


def run_migrations_offline() -> None:
    # Read URL from env so we never route it through configparser (which chokes on
    # percent-encoded characters in passwords via its %-interpolation syntax).
    url = os.environ.get("MIGRATE_DATABASE_URL") or os.environ.get("DATABASE_URL", "")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    if _db_iam_auth:
        # Production path: ECS Fargate migration task with RDS IAM auth token.
        connectable = create_engine(
            "postgresql+psycopg2://",
            creator=_make_iam_connection,
            poolclass=pool.NullPool,
        )
    else:
        # Password auth: prefer MIGRATE_DATABASE_URL, fall back to DATABASE_URL.
        url = os.environ.get("MIGRATE_DATABASE_URL") or os.environ["DATABASE_URL"]
        connectable = create_engine(url, poolclass=pool.NullPool)

    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
