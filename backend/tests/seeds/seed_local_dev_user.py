"""
Seed a local dev PM user without requiring Cognito.

Usage:
  docker compose run api python -m tests.seeds.seed_local_dev_user mason@local.test
  docker compose run api python -m tests.seeds.seed_local_dev_user mason@local.test --persona pm

Derives cognito_sub = "local_dev_<email>". Upserts a "Local Dev Tenant" and
the requested user. Uses INSERT ... ON CONFLICT DO NOTHING. Safe to re-run.
"""

import argparse

from sqlalchemy.dialects.postgresql import insert as pg_insert

from app.db.database import SessionLocal
from app.models.tenant import Tenant
from app.models.user import User

TENANT_NAME = "Local Dev Tenant"


def seed(email: str, persona: str) -> None:
    cognito_sub = f"local_dev_{email}"

    print(f"\nSeeding local dev user: {email}")
    print(f"  cognito_sub : {cognito_sub}")
    print(f"  persona     : {persona}")

    db = SessionLocal()
    try:
        # Upsert tenant — fall back to SELECT on conflict
        tenant_stmt = (
            pg_insert(Tenant)
            .values(
                name=TENANT_NAME,
                created_by="seed_local_dev_user",
                updated_by="seed_local_dev_user",
            )
            .on_conflict_do_nothing(constraint="uq_tenants_name")
            .returning(Tenant.id)
        )
        result = db.execute(tenant_stmt)
        row = result.fetchone()
        if row is None:
            tenant_id = db.query(Tenant.id).filter(Tenant.name == TENANT_NAME).scalar()
            tenant_status = "already exists"
        else:
            tenant_id = row[0]
            tenant_status = "created"

        print(f"  tenant      : {TENANT_NAME} — {tenant_status} (id={tenant_id})")

        # Upsert user — fall back to SELECT on conflict
        user_stmt = (
            pg_insert(User)
            .values(
                email=email,
                cognito_sub=cognito_sub,
                first_name="Local",
                last_name="Dev",
                full_name="Local Dev",
                persona=persona,
                tenant_id=tenant_id,
                is_active=True,
                created_by="seed_local_dev_user",
                updated_by="seed_local_dev_user",
            )
            .on_conflict_do_nothing(constraint="uq_users_cognito_sub")
            .returning(User.id)
        )
        result = db.execute(user_stmt)
        row = result.fetchone()
        if row is None:
            user_id = db.query(User.id).filter(User.cognito_sub == cognito_sub).scalar()
            user_status = "already exists"
        else:
            user_id = row[0]
            user_status = "created"

        print(f"  user        : {user_status} (id={user_id})")

        db.commit()
    finally:
        db.close()


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Seed a local dev user (no Cognito required)."
    )
    parser.add_argument("email", help="Email address for the local dev user")
    parser.add_argument(
        "--persona",
        default="pm",
        help="User persona (default: pm)",
    )
    args = parser.parse_args()
    seed(args.email, args.persona)


if __name__ == "__main__":
    main()
