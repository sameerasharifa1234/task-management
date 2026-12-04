from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from src.adapters.persistence.mappers import to_user_entity
from src.adapters.persistence.models import UserModel
from src.application.domain.entities.enums import Role
from src.application.domain.entities.user import UserEntity


class SqlAlchemyUserRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def get_by_id(self, user_id: str) -> UserEntity | None:
        row = self.session.get(UserModel, user_id)
        return to_user_entity(row) if row else None

    def get_by_email(self, email: str) -> UserEntity | None:
        stmt = select(UserModel).where(UserModel.email == email.lower())
        row = self.session.scalar(stmt)
        return to_user_entity(row) if row else None

    def list_all(
        self,
        *,
        search: str | None = None,
        role: Role | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[UserEntity], int]:
        stmt = select(UserModel)
        count_stmt = select(func.count()).select_from(UserModel)

        filters = []
        if role:
            filters.append(UserModel.role == role.value)
        if search and search.strip():
            pattern = f"%{search.strip()}%"
            filters.append(
                or_(
                    UserModel.name.ilike(pattern),
                    UserModel.email.ilike(pattern),
                    UserModel.title.ilike(pattern),
                )
            )

        if filters:
            stmt = stmt.where(*filters)
            count_stmt = count_stmt.where(*filters)

        total = int(self.session.scalar(count_stmt) or 0)
        rows = self.session.scalars(
            stmt.order_by(UserModel.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
        return [to_user_entity(r) for r in rows], total

    def list_by_ids(self, user_ids: list[str]) -> list[UserEntity]:
        if not user_ids:
            return []
        rows = self.session.scalars(
            select(UserModel).where(UserModel.id.in_(user_ids))
        ).all()
        return [to_user_entity(r) for r in rows]

    def list_by_role(self, role: Role) -> list[UserEntity]:
        rows = self.session.scalars(
            select(UserModel).where(UserModel.role == role.value)
        ).all()
        return [to_user_entity(r) for r in rows]

    def create(self, user: UserEntity) -> UserEntity:
        row = UserModel(
            id=user.id,
            name=user.name,
            email=user.email,
            password_hash=user.password_hash,
            role=user.role.value,
            title=user.title,
            is_active=user.is_active,
            created_at=user.created_at,
        )
        self.session.add(row)
        self.session.commit()
        self.session.refresh(row)
        return to_user_entity(row)

    def update(self, user: UserEntity) -> UserEntity:
        row = self.session.get(UserModel, user.id)
        if row is None:
            raise ValueError("User record missing during update.")
        row.name = user.name
        row.email = user.email
        row.password_hash = user.password_hash
        row.role = user.role.value
        row.title = user.title
        row.is_active = user.is_active
        self.session.commit()
        self.session.refresh(row)
        return to_user_entity(row)

    def delete(self, user_id: str) -> None:
        row = self.session.get(UserModel, user_id)
        if row:
            self.session.delete(row)
            self.session.commit()
