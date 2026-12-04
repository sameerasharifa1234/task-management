"""Seed initial Admin, Project Manager, and Developer accounts in the database."""

from datetime import datetime, timezone
from src.adapters.persistence.user_repository import SqlAlchemyUserRepository
from src.application.domain.entities.enums import Role
from src.application.domain.entities.user import UserEntity
from src.infrastructure.db.base import Base
from src.infrastructure.db.session import SessionLocal, engine
from src.infrastructure.security.password_hasher import BcryptPasswordHasher

INITIAL_USERS = [
    ("usr-admin-1", "Aarav Mehta", "admin@appzeon.dev", Role.ADMIN, "Platform Administrator"),
    ("usr-pm-1", "Priya Nair", "priya.pm@appzeon.dev", Role.PROJECT_MANAGER, "Senior Project Manager"),
    ("usr-dev-1", "Elena Rostova", "elena.dev@appzeon.dev", Role.DEVELOPER, "Full Stack Developer"),
]


def seed_initial_users() -> None:
    Base.metadata.create_all(bind=engine)
    hasher = BcryptPasswordHasher()
    session = SessionLocal()
    try:
        repo = SqlAlchemyUserRepository(session)
        for uid, name, email, role, title in INITIAL_USERS:
            if repo.get_by_email(email):
                print(f"[seed] Skipping existing user: {email}")
                continue
            repo.create(
                UserEntity(
                    id=uid,
                    name=name,
                    email=email,
                    password_hash=hasher.hash("Password123!"),
                    role=role,
                    title=title,
                    is_active=True,
                    created_at=datetime.now(timezone.utc),
                )
            )
            print(f"[seed] Created user: {email} ({role.value})")
    finally:
        session.close()


if __name__ == "__main__":
    seed_initial_users()
