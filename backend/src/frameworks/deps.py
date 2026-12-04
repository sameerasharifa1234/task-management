from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from src.adapters.persistence.activity_repository import SqlAlchemyActivityRepository
from src.adapters.persistence.comment_repository import SqlAlchemyCommentRepository
from src.adapters.persistence.project_repository import SqlAlchemyProjectRepository
from src.adapters.persistence.task_repository import SqlAlchemyTaskRepository
from src.adapters.persistence.user_repository import SqlAlchemyUserRepository
from src.application.domain.entities.enums import Role
from src.application.domain.entities.user import UserEntity
from src.application.usecases.analytics.analytics_usecases import AnalyticsUseCases
from src.application.usecases.auth.auth_usecases import AuthUseCases
from src.application.usecases.comments.comment_usecases import CommentUseCases
from src.application.usecases.projects.project_usecases import ProjectUseCases
from src.application.usecases.tasks.task_usecases import TaskUseCases
from src.application.usecases.users.user_usecases import UserUseCases
from src.config.settings import get_settings
from src.infrastructure.db.session import get_db_session
from src.infrastructure.security.jwt_provider import JwtTokenProvider
from src.infrastructure.security.password_hasher import BcryptPasswordHasher
from src.shared.errors import ForbiddenError, UnauthorizedError

bearer_scheme = HTTPBearer(auto_error=False)


def get_password_hasher() -> BcryptPasswordHasher:
    return BcryptPasswordHasher()


def get_token_provider() -> JwtTokenProvider:
    settings = get_settings()
    return JwtTokenProvider(
        secret_key=settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
        expire_minutes=settings.access_token_expire_minutes,
    )


def get_auth_usecases(
    session: Session = Depends(get_db_session),
    hasher: BcryptPasswordHasher = Depends(get_password_hasher),
    tokens: JwtTokenProvider = Depends(get_token_provider),
) -> AuthUseCases:
    return AuthUseCases(SqlAlchemyUserRepository(session), hasher, tokens)


def get_user_usecases(
    session: Session = Depends(get_db_session),
    hasher: BcryptPasswordHasher = Depends(get_password_hasher),
) -> UserUseCases:
    return UserUseCases(SqlAlchemyUserRepository(session), hasher)


def get_project_usecases(
    session: Session = Depends(get_db_session),
) -> ProjectUseCases:
    return ProjectUseCases(
        SqlAlchemyProjectRepository(session),
        SqlAlchemyUserRepository(session),
    )


def get_task_usecases(
    session: Session = Depends(get_db_session),
) -> TaskUseCases:
    return TaskUseCases(
        SqlAlchemyTaskRepository(session),
        SqlAlchemyProjectRepository(session),
        SqlAlchemyUserRepository(session),
        SqlAlchemyActivityRepository(session),
    )


def get_comment_usecases(
    session: Session = Depends(get_db_session),
) -> CommentUseCases:
    return CommentUseCases(
        SqlAlchemyCommentRepository(session),
        SqlAlchemyActivityRepository(session),
        SqlAlchemyTaskRepository(session),
        SqlAlchemyProjectRepository(session),
    )


def get_analytics_usecases(
    session: Session = Depends(get_db_session),
) -> AnalyticsUseCases:
    return AnalyticsUseCases(
        SqlAlchemyProjectRepository(session),
        SqlAlchemyTaskRepository(session),
        SqlAlchemyUserRepository(session),
    )


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    session: Session = Depends(get_db_session),
    tokens: JwtTokenProvider = Depends(get_token_provider),
) -> UserEntity:
    if not credentials or not credentials.credentials:
        raise UnauthorizedError("Missing bearer authentication token.")

    payload = tokens.decode_token(credentials.credentials)
    user_id = payload.get("sub")
    if not user_id:
        raise UnauthorizedError("Invalid token subject.")

    user = SqlAlchemyUserRepository(session).get_by_id(str(user_id))
    if not user:
        raise UnauthorizedError("User account no longer exists.")
    if not user.is_active:
        raise ForbiddenError("Your account is deactivated.")
    return user


def require_roles(*allowed_roles: Role):
    def _dependency(current_user: UserEntity = Depends(get_current_user)) -> UserEntity:
        if current_user.role not in allowed_roles:
            raise ForbiddenError("Insufficient role permissions.")
        return current_user

    return _dependency
