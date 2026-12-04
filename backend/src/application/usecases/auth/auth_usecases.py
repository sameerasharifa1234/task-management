from datetime import datetime, timezone
import uuid

from src.application.domain.entities.enums import Role
from src.application.domain.entities.user import UserEntity
from src.application.interfaces.repositories import UserRepositoryPort
from src.application.interfaces.security import PasswordHasherPort, TokenProviderPort
from src.shared.dtos import (
    AuthSessionResponse,
    LoginRequest,
    RegisterRequest,
    UpdateProfileRequest,
    UserResponse,
)
from src.shared.errors import ConflictError, NotFoundError, UnauthorizedError, ValidationError


def to_user_response(user: UserEntity) -> UserResponse:
    return UserResponse(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        title=user.title,
        isActive=user.is_active,
        createdAt=user.created_at,
    )


class AuthUseCases:
    def __init__(
        self,
        user_repo: UserRepositoryPort,
        hasher: PasswordHasherPort,
        tokens: TokenProviderPort,
    ) -> None:
        self.user_repo = user_repo
        self.hasher = hasher
        self.tokens = tokens

    def register(self, payload: RegisterRequest) -> AuthSessionResponse:
        normalized_email = payload.email.strip().lower()
        if self.user_repo.get_by_email(normalized_email):
            raise ConflictError("An account with this email already exists.")

        default_title = {
            Role.ADMIN: "Administrator",
            Role.PROJECT_MANAGER: "Project Manager",
            Role.DEVELOPER: "Software Developer",
        }[payload.role]

        now = datetime.now(timezone.utc)
        user = UserEntity(
            id=f"usr-{uuid.uuid4().hex[:10]}",
            name=payload.name.strip(),
            email=normalized_email,
            password_hash=self.hasher.hash(payload.password),
            role=payload.role,
            title=(payload.title or "").strip() or default_title,
            is_active=True,
            created_at=now,
        )
        created = self.user_repo.create(user)
        token = self.tokens.create_access_token(created.id, created.role.value)
        return AuthSessionResponse(
            token=token,
            userId=created.id,
            role=created.role,
            issuedAt=now,
            user=to_user_response(created),
        )

    def login(self, payload: LoginRequest) -> AuthSessionResponse:
        normalized_email = payload.email.strip().lower()
        user = self.user_repo.get_by_email(normalized_email)
        if not user or not self.hasher.verify(payload.password, user.password_hash):
            raise UnauthorizedError("Invalid email or password.")
        if not user.is_active:
            raise UnauthorizedError("Your account is deactivated. Contact an administrator.")

        now = datetime.now(timezone.utc)
        token = self.tokens.create_access_token(user.id, user.role.value)
        return AuthSessionResponse(
            token=token,
            userId=user.id,
            role=user.role,
            issuedAt=now,
            user=to_user_response(user),
        )

    def get_me(self, current_user: UserEntity) -> UserResponse:
        return to_user_response(current_user)

    def update_profile(
        self, current_user: UserEntity, payload: UpdateProfileRequest
    ) -> UserResponse:
        user = self.user_repo.get_by_id(current_user.id)
        if not user:
            raise NotFoundError("User account not found.")

        if payload.newPassword:
            if not payload.currentPassword or not self.hasher.verify(
                payload.currentPassword, user.password_hash
            ):
                raise ValidationError("Current password is incorrect.")
            user.password_hash = self.hasher.hash(payload.newPassword)

        user.name = payload.name.strip()
        user.title = payload.title.strip()
        updated = self.user_repo.update(user)
        return to_user_response(updated)
