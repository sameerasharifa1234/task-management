from datetime import datetime, timezone
import math
import uuid

from src.application.domain.entities.enums import Role
from src.application.domain.entities.user import UserEntity
from src.application.interfaces.repositories import UserRepositoryPort
from src.application.interfaces.security import PasswordHasherPort
from src.application.usecases.auth.auth_usecases import to_user_response
from src.shared.dtos import (
    CreateUserRequest,
    PaginatedResponse,
    UpdateUserRequest,
    UserResponse,
)
from src.shared.errors import ConflictError, ForbiddenError, NotFoundError, ValidationError


class UserUseCases:
    def __init__(self, user_repo: UserRepositoryPort, hasher: PasswordHasherPort) -> None:
        self.user_repo = user_repo
        self.hasher = hasher

    def list_users(
        self,
        *,
        current_user: UserEntity,
        search: str | None = None,
        role: Role | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> PaginatedResponse[UserResponse]:
        if current_user.role != Role.ADMIN:
            raise ForbiddenError("Only administrators can manage users.")

        items, total = self.user_repo.list_all(
            search=search, role=role, page=page, page_size=page_size
        )
        total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
        return PaginatedResponse(
            items=[to_user_response(u) for u in items],
            total=total,
            page=page,
            pageSize=page_size,
            totalPages=total_pages,
        )

    def list_directory(self, current_user: UserEntity) -> list[UserResponse]:
        """Returns lightweight user directory for project/task assignment dropdowns."""
        items, _ = self.user_repo.list_all(page=1, page_size=500)
        return [to_user_response(u) for u in items]

    def create_user(
        self, current_user: UserEntity, payload: CreateUserRequest
    ) -> UserResponse:
        if current_user.role != Role.ADMIN:
            raise ForbiddenError("Only administrators can register users.")

        normalized_email = payload.email.strip().lower()
        if self.user_repo.get_by_email(normalized_email):
            raise ConflictError("A user with this email already exists.")

        user = UserEntity(
            id=f"usr-{uuid.uuid4().hex[:10]}",
            name=payload.name.strip(),
            email=normalized_email,
            password_hash=self.hasher.hash(payload.password),
            role=payload.role,
            title=payload.title.strip(),
            is_active=payload.isActive,
            created_at=datetime.now(timezone.utc),
        )
        created = self.user_repo.create(user)
        return to_user_response(created)

    def update_user(
        self, current_user: UserEntity, user_id: str, payload: UpdateUserRequest
    ) -> UserResponse:
        if current_user.role != Role.ADMIN:
            raise ForbiddenError("Only administrators can update users.")

        target = self.user_repo.get_by_id(user_id)
        if not target:
            raise NotFoundError("User not found.")

        if user_id == current_user.id and payload.isActive is False:
            raise ValidationError("You cannot deactivate your own active session.")

        if payload.email:
            normalized = payload.email.strip().lower()
            existing = self.user_repo.get_by_email(normalized)
            if existing and existing.id != user_id:
                raise ConflictError("Another user already uses that email.")
            target.email = normalized

        if payload.name is not None:
            target.name = payload.name.strip()
        if payload.role is not None:
            target.role = payload.role
        if payload.title is not None:
            target.title = payload.title.strip()
        if payload.isActive is not None:
            target.is_active = payload.isActive
        if payload.password is not None:
            target.password_hash = self.hasher.hash(payload.password)

        updated = self.user_repo.update(target)
        return to_user_response(updated)

    def delete_user(self, current_user: UserEntity, user_id: str) -> None:
        if current_user.role != Role.ADMIN:
            raise ForbiddenError("Only administrators can delete users.")
        if user_id == current_user.id:
            raise ValidationError("You cannot delete your own account.")

        target = self.user_repo.get_by_id(user_id)
        if not target:
            raise NotFoundError("User not found.")

        self.user_repo.delete(user_id)
