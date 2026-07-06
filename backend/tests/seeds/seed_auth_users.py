"""
Seed one tenant and one user per persona for a given developer.

Creates Cognito users and DB records in one step.
Run with: DEVELOPER_NAME=eric DEV_SEED_PASSWORD=secret docker compose run api python -m tests.seeds.seed_auth_users

Also seeds shared Playwright e2e accounts (e2e-*@dev.test) when DEV_SEED_PASSWORD is set.

Uses INSERT ... ON CONFLICT DO NOTHING. Safe to re-run.
"""

import json
import os
from pathlib import Path

import boto3
from sqlalchemy.dialects.postgresql import insert as pg_insert

from app.core.config import get_settings
from app.db.database import SessionLocal
from app.models.tenant import Tenant
from app.models.user import User

PERSONAS = ["pm", "resident", "owner", "vendor", "internal"]
E2E_ACCOUNTS_FILE = Path(__file__).parent / "e2e_accounts.json"


def seed_dev_cognito_users(
    cognito, pool_id: str, developer_name: str, password: str
) -> None:
    for persona in PERSONAS:
        email = f"{developer_name}-{persona}@dev.test"
        try:
            cognito.admin_create_user(
                UserPoolId=pool_id,
                Username=email,
                MessageAction="SUPPRESS",
                UserAttributes=[
                    {"Name": "email", "Value": email},
                    {"Name": "email_verified", "Value": "true"},
                    {"Name": "custom:persona", "Value": persona},
                    {"Name": "custom:first_name", "Value": developer_name.capitalize()},
                    {"Name": "custom:last_name", "Value": persona.capitalize()},
                ],
            )
            print(f"  Created Cognito user: {email}")
        except cognito.exceptions.UsernameExistsException:
            print(f"  Cognito user exists: {email}")
        cognito.admin_set_user_password(
            UserPoolId=pool_id, Username=email, Password=password, Permanent=True
        )
        cognito.admin_add_user_to_group(
            UserPoolId=pool_id, Username=email, GroupName=persona
        )


def get_cognito_sub(client, pool_id: str, email: str) -> str | None:
    try:
        resp = client.admin_get_user(UserPoolId=pool_id, Username=email)
        for attr in resp.get("UserAttributes", []):
            if attr["Name"] == "sub":
                return attr["Value"]
    except client.exceptions.UserNotFoundException:
        # Expected during seeding when a persona user has not been created in Cognito yet.
        pass
    return None


def seed_dev_accounts(cognito, db, pool_id: str, developer_name: str) -> None:
    for persona in PERSONAS:
        email = f"{developer_name}-{persona}@dev.test"
        company = f"{developer_name.capitalize()} Property Group"

        sub = get_cognito_sub(cognito, pool_id, email)
        if not sub:
            print(
                f"  SKIP {email} — not found in Cognito (run seed-dev-users.sh first)"
            )
            continue

        tenant_stmt = (
            pg_insert(Tenant)
            .values(
                name=company,
                created_by="seed_auth_users",
                updated_by="seed_auth_users",
            )
            .on_conflict_do_nothing(constraint="uq_tenants_name")
            .returning(Tenant.id)
        )
        result = db.execute(tenant_stmt)
        row = result.fetchone()
        if row is None:
            tenant_id = db.query(Tenant.id).filter(Tenant.name == company).scalar()
        else:
            tenant_id = row[0]

        user_stmt = (
            pg_insert(User)
            .values(
                email=email,
                cognito_sub=sub,
                first_name=developer_name.capitalize(),
                last_name=persona.capitalize(),
                full_name=f"{developer_name.capitalize()} {persona.capitalize()}",
                persona=persona,
                tenant_id=tenant_id,
                is_active=True,
                created_by="seed_auth_users",
                updated_by="seed_auth_users",
            )
            .on_conflict_do_nothing(constraint="uq_users_cognito_sub")
        )
        db.execute(user_stmt)
        print(f"  Seeded {email}  sub={sub}  persona={persona}")


def seed_e2e_accounts(cognito, db, pool_id: str, password: str) -> None:
    with open(E2E_ACCOUNTS_FILE) as f:
        accounts = json.load(f)

    for account in accounts:
        email = account["email"]
        persona = account["persona"]
        first_name = account["firstName"]
        last_name = account["lastName"]
        company = account["company"]

        # Create confirmed Cognito user (bypasses email verification)
        try:
            resp = cognito.admin_create_user(
                UserPoolId=pool_id,
                Username=email,
                MessageAction="SUPPRESS",
                UserAttributes=[
                    {"Name": "email", "Value": email},
                    {"Name": "email_verified", "Value": "true"},
                    {"Name": "custom:persona", "Value": persona},
                    {"Name": "custom:first_name", "Value": first_name},
                    {"Name": "custom:last_name", "Value": last_name},
                ],
            )
            sub = next(
                a["Value"] for a in resp["User"]["Attributes"] if a["Name"] == "sub"
            )
            cognito.admin_set_user_password(
                UserPoolId=pool_id,
                Username=email,
                Password=password,
                Permanent=True,
            )
            print(f"  Created e2e Cognito user: {email}  sub={sub}")
        except cognito.exceptions.UsernameExistsException:
            resp = cognito.admin_get_user(UserPoolId=pool_id, Username=email)
            sub = next(a["Value"] for a in resp["UserAttributes"] if a["Name"] == "sub")
            print(f"  e2e Cognito user exists: {email}  sub={sub}")

        tenant_stmt = (
            pg_insert(Tenant)
            .values(
                name=company,
                created_by="seed_e2e_accounts",
                updated_by="seed_e2e_accounts",
            )
            .on_conflict_do_nothing(constraint="uq_tenants_name")
            .returning(Tenant.id)
        )
        result = db.execute(tenant_stmt)
        row = result.fetchone()
        if row is None:
            tenant_id = db.query(Tenant.id).filter(Tenant.name == company).scalar()
        else:
            tenant_id = row[0]

        user_stmt = (
            pg_insert(User)
            .values(
                email=email,
                cognito_sub=sub,
                first_name=first_name,
                last_name=last_name,
                full_name=f"{first_name} {last_name}",
                persona=persona,
                tenant_id=tenant_id,
                is_active=True,
                created_by="seed_e2e_accounts",
                updated_by="seed_e2e_accounts",
            )
            .on_conflict_do_nothing(constraint="uq_users_cognito_sub")
        )
        db.execute(user_stmt)
        print(f"  Seeded e2e DB user: {email}  persona={persona}")


def seed() -> None:
    developer_name = os.environ.get("DEVELOPER_NAME", "").strip().lower()
    if not developer_name:
        raise RuntimeError(
            "DEVELOPER_NAME is not set. "
            "Run: DEVELOPER_NAME=yourname docker compose run api python -m tests.seeds.seed_auth_users"
        )

    password = os.environ.get("DEV_SEED_PASSWORD", "").strip()
    if not password:
        raise RuntimeError(
            "DEV_SEED_PASSWORD is not set. "
            "Run: DEVELOPER_NAME=yourname DEV_SEED_PASSWORD=secret docker compose run api python -m tests.seeds.seed_auth_users"
        )

    settings = get_settings()
    pool_id = settings.cognito_user_pool_id
    region = settings.aws_region

    if not pool_id:
        raise RuntimeError(
            "COGNITO_USER_POOL_ID is not set — run `pulumi up` first, "
            "then set the env var."
        )

    cognito = boto3.client("cognito-idp", region_name=region)
    db = SessionLocal()

    try:
        print(f"\nCreating Cognito users for: {developer_name}")
        seed_dev_cognito_users(cognito, pool_id, developer_name, password)

        print(f"\nSeeding dev accounts for: {developer_name}")
        seed_dev_accounts(cognito, db, pool_id, developer_name)

        print("\nSeeding shared e2e accounts (e2e_accounts.json)...")
        seed_e2e_accounts(cognito, db, pool_id, password)

        db.commit()
        print("\nSeeding complete.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
