from fastapi import APIRouter, Depends, Query, status

from src.application.domain.entities.enums import Role
from src.application.domain.entities.user import UserEntity
from src.application.usecases.users.user_usecases import UserUseCases
from src.frameworks.deps import get_current_user, get_user_usecases, require_roles
from src.shared.dtos import (
    CreateUserRequest,
    PaginatedResponse,
    UpdateUserRequest,
    UserResponse,
)

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/directory", response_model=list[UserResponse])
def list_user_directory(
    current_user: UserEntity = Depends(get_current_user),
    usecases: UserUseCases = Depends(get_user_usecases),
) -> list[UserResponse]:
    return usecases.list_directory(current_user)


@router.get("", response_model=PaginatedResponse[UserResponse])
def list_users(
    search: str | None = Query(default=None),
    role: Role | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    pageSize: int = Query(default=20, ge=1, le=100),
    current_user: UserEntity = Depends(require_roles(Role.ADMIN)),
    usecases: UserUseCases = Depends(get_user_usecases),
) -> PaginatedResponse[UserResponse]:
    return usecases.list_users(
        current_user=current_user,
        search=search,
        role=role,
        page=page,
        page_size=pageSize,
    )


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: CreateUserRequest,
    current_user: UserEntity = Depends(require_roles(Role.ADMIN)),
    usecases: UserUseCases = Depends(get_user_usecases),
) -> UserResponse:
    return usecases.create_user(current_user, payload)


@router.patch("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: str,
    payload: UpdateUserRequest,
    current_user: UserEntity = Depends(require_roles(Role.ADMIN)),
    usecases: UserUseCases = Depends(get_user_usecases),
) -> UserResponse:
    return usecases.update_user(current_user, user_id, payload)


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(
    user_id: str,
    current_user: UserEntity = Depends(require_roles(Role.ADMIN)),
    usecases: UserUseCases = Depends(get_user_usecases),
) -> None:
    usecases.delete_user(current_user, user_id)
