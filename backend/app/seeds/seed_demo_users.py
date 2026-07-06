"""
Seed one org and one admin user for the demo account.

Runs as an ECS Fargate one-shot task during stage deploy.
Reads DEVELOPER_NAME from the environment; defaults to "demo".

User created: demo-admin@dev.test
Requires the Cognito user to already exist — CI/CD runs
backend/scripts/seed-dev-users.sh before this task.

Uses INSERT ... ON CONFLICT DO NOTHING. Safe to re-run.
"""

import os

import boto3
from sqlalchemy.dialects.postgresql import insert as pg_insert

from app.core.config import get_settings
from app.db.database import SessionLocal
from app.models.tenant import Tenant
from app.models.user import User


def get_cognito_sub(client, pool_id: str, email: str) -> str | None:
    try:
        resp = client.admin_get_user(UserPoolId=pool_id, Username=email)
        for attr in resp.get("UserAttributes", []):
            if attr["Name"] == "sub":
                return attr["Value"]
    except client.exceptions.UserNotFoundException:
        pass
    return None


def seed() -> None:
    developer_name = os.environ.get("DEVELOPER_NAME", "demo").strip().lower()
    email = f"{developer_name}-admin@dev.test"
    org_name = f"{developer_name.capitalize()} Org"

    settings = get_settings()
    pool_id = settings.cognito_user_pool_id
    region = settings.aws_region

    if not pool_id:
        raise RuntimeError(
            "COGNITO_USER_POOL_ID is not set — ensure the Cognito secret is "
            "injected into this ECS task via Secrets Manager."
        )

    cognito = boto3.client("cognito-idp", region_name=region)
    db = SessionLocal()

    try:
        sub = get_cognito_sub(cognito, pool_id, email)
        if not sub:
            print(
                f"  SKIP {email} — not found in Cognito "
                "(run seed-dev-users.sh first, or check DEV_SEED_PASSWORD)"
            )
            return

        tenant_stmt = (
            pg_insert(Tenant)
            .values(
                name=org_name,
                created_by="seed_demo_users",
                updated_by="seed_demo_users",
            )
            .on_conflict_do_nothing(constraint="uq_tenants_name")
            .returning(Tenant.id)
        )
        result = db.execute(tenant_stmt)
        row = result.fetchone()
        tenant_id = row[0] if row else db.query(Tenant.id).filter(Tenant.name == org_name).scalar()

        user_stmt = (
            pg_insert(User)
            .values(
                email=email,
                cognito_sub=sub,
                first_name=developer_name.capitalize(),
                last_name="Admin",
                full_name=f"{developer_name.capitalize()} Admin",
                persona="admin",
                tenant_id=tenant_id,
                is_active=True,
                created_by="seed_demo_users",
                updated_by="seed_demo_users",
            )
            .on_conflict_do_nothing(constraint="uq_users_cognito_sub")
        )
        db.execute(user_stmt)
        db.commit()
        print(f"  Seeded {email}  sub={sub}  persona=admin")
        print("\nDemo seeding complete.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
