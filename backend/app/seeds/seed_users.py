"""
Seed 10 demo users into the users table.
Run with: docker compose run api python -m app.seeds.seed_users

Uses polyfactory for fake data. ON CONFLICT DO NOTHING makes re-runs safe.
Targets Postgres only — do not run against SQLite.
"""

import uuid6
from polyfactory.factories.pydantic_factory import ModelFactory
from pydantic import BaseModel
from sqlalchemy.dialects.postgresql import insert as pg_insert

from app.db.database import SessionLocal
from app.models.user import User


class UserSeed(BaseModel):
    email: str
    full_name: str
    is_active: bool = True


class UserSeedFactory(ModelFactory):
    __model__ = UserSeed
    is_active = True

    @classmethod
    def email(cls) -> str:
        return cls.__faker__.unique.email()

    @classmethod
    def full_name(cls) -> str:
        return cls.__faker__.name()


def seed_users(count: int = 10) -> None:
    db = SessionLocal()
    try:
        rows = [
            {
                "uuid": uuid6.uuid7(),
                "email": UserSeedFactory.build().email,
                "full_name": UserSeedFactory.build().full_name,
                "is_active": True,
                "created_by": "seed_script",
                "updated_by": "seed_script",
            }
            for _ in range(count)
        ]
        stmt = (
            pg_insert(User)
            .values(rows)
            .on_conflict_do_nothing(index_elements=["email"])
        )
        db.execute(stmt)
        db.commit()
        print(f"Seeded {count} users (duplicates skipped).")
    finally:
        db.close()


if __name__ == "__main__":
    seed_users()
