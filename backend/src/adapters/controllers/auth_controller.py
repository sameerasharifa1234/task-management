from fastapi import APIRouter, Depends, status

from src.application.domain.entities.user import UserEntity
from src.application.usecases.auth.auth_usecases import AuthUseCases
from src.frameworks.deps import get_auth_usecases, get_current_user
from src.shared.dtos import (
    AuthSessionResponse,
    LoginRequest,
    RegisterRequest,
    UpdateProfileRequest,
    UserResponse,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=AuthSessionResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    usecases: AuthUseCases = Depends(get_auth_usecases),
) -> AuthSessionResponse:
    return usecases.register(payload)


@router.post("/login", response_model=AuthSessionResponse)
def login(
    payload: LoginRequest,
    usecases: AuthUseCases = Depends(get_auth_usecases),
) -> AuthSessionResponse:
    return usecases.login(payload)


@router.get("/me", response_model=UserResponse)
def get_me(
    current_user: UserEntity = Depends(get_current_user),
    usecases: AuthUseCases = Depends(get_auth_usecases),
) -> UserResponse:
    return usecases.get_me(current_user)


@router.patch("/profile", response_model=UserResponse)
def update_profile(
    payload: UpdateProfileRequest,
    current_user: UserEntity = Depends(get_current_user),
    usecases: AuthUseCases = Depends(get_auth_usecases),
) -> UserResponse:
    return usecases.update_profile(current_user, payload)
