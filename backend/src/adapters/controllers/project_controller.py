from fastapi import APIRouter, Depends, Query, status

from src.application.domain.entities.enums import ProjectStatus, Role
from src.application.domain.entities.user import UserEntity
from src.application.usecases.projects.project_usecases import ProjectUseCases
from src.frameworks.deps import get_current_user, get_project_usecases, require_roles
from src.shared.dtos import (
    PaginatedResponse,
    ProjectCreateRequest,
    ProjectResponse,
    ProjectUpdateRequest,
)

router = APIRouter(prefix="/projects", tags=["Projects"])


@router.get("", response_model=PaginatedResponse[ProjectResponse])
def list_projects(
    search: str | None = Query(default=None),
    status_filter: ProjectStatus | None = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    pageSize: int = Query(default=20, ge=1, le=100),
    current_user: UserEntity = Depends(get_current_user),
    usecases: ProjectUseCases = Depends(get_project_usecases),
) -> PaginatedResponse[ProjectResponse]:
    return usecases.list_projects(
        current_user=current_user,
        search=search,
        status=status_filter,
        page=page,
        page_size=pageSize,
    )


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(
    project_id: str,
    current_user: UserEntity = Depends(get_current_user),
    usecases: ProjectUseCases = Depends(get_project_usecases),
) -> ProjectResponse:
    return usecases.get_project(current_user, project_id)


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreateRequest,
    current_user: UserEntity = Depends(require_roles(Role.ADMIN)),
    usecases: ProjectUseCases = Depends(get_project_usecases),
) -> ProjectResponse:
    return usecases.create_project(current_user, payload)


@router.patch("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: str,
    payload: ProjectUpdateRequest,
    current_user: UserEntity = Depends(require_roles(Role.ADMIN)),
    usecases: ProjectUseCases = Depends(get_project_usecases),
) -> ProjectResponse:
    return usecases.update_project(current_user, project_id, payload)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: str,
    current_user: UserEntity = Depends(require_roles(Role.ADMIN)),
    usecases: ProjectUseCases = Depends(get_project_usecases),
) -> None:
    usecases.delete_project(current_user, project_id)
