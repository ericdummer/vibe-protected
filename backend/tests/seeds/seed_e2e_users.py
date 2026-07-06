"""
Seed E2E users with stable fake cognito_sub values for the Playwright bypass path.
Does NOT call Cognito — intended for local Docker Compose and CI E2E environments only.

Run with:
    docker compose run api python -m tests.seeds.seed_e2e_users

Safe to re-run (INSERT ... ON CONFLICT DO NOTHING).
"""

import json
import logging
from pathlib import Path

from sqlalchemy.dialects.postgresql import insert as pg_insert

from app.db.database import SessionLocal
from app.models.tenant import Tenant
from app.models.user import User

logger = logging.getLogger(__name__)

E2E_ACCOUNTS_FILE = Path(__file__).parent / "e2e_accounts.json"

E2E_SUBS: dict[str, str] = {
    "pm": "test-sub-pm",
    "resident": "test-sub-resident",
    "owner": "test-sub-owner",
    "vendor": "test-sub-vendor",
    "internal": "test-sub-internal",
}


def seed() -> None:
    with open(E2E_ACCOUNTS_FILE) as f:
        accounts = json.load(f)

    db = SessionLocal()
    try:
        for account in accounts:
            persona = account["persona"]
            email = account["email"]
            first = account["firstName"]
            last = account["lastName"]
            company = account["company"]
            sub = E2E_SUBS.get(persona)
            if sub is None:
                raise ValueError(
                    f"Unknown persona '{persona}' in e2e_accounts.json — add it to E2E_SUBS"
                )

            tenant_stmt = (
                pg_insert(Tenant)
                .values(
                    name=company,
                    created_by="seed_e2e_users",
                    updated_by="seed_e2e_users",
                )
                .on_conflict_do_nothing(constraint="uq_tenants_name")
                .returning(Tenant.id)
            )
            result = db.execute(tenant_stmt)
            row = result.fetchone()
            tenant_id = (
                row[0]
                if row
                else db.query(Tenant.id).filter(Tenant.name == company).scalar()
            )

            # ON CONFLICT DO NOTHING with no target skips on any unique violation
            # (uq_users_cognito_sub or the unnamed email constraint users_email_key).
            user_stmt = (
                pg_insert(User)
                .values(
                    email=email,
                    cognito_sub=sub,
                    first_name=first,
                    last_name=last,
                    full_name=f"{first} {last}",
                    persona=persona,
                    tenant_id=tenant_id,
                    is_active=True,
                    created_by="seed_e2e_users",
                    updated_by="seed_e2e_users",
                )
                .on_conflict_do_nothing()
            )
            db.execute(user_stmt)
            logger.info("Seeded e2e user: %s  sub=%s  persona=%s", email, sub, persona)
            print(f"  Seeded {email}  sub={sub}  persona={persona}")

        db.commit()
        print("E2E user seeding complete.")
    except Exception:
        logger.error("seed_e2e_users failed, rolling back", exc_info=True)
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
