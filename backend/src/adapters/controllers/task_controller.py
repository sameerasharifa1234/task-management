from fastapi import APIRouter, Depends, Query, status

from src.application.domain.entities.enums import TaskPriority, TaskStatus
from src.application.domain.entities.user import UserEntity
from src.application.usecases.tasks.task_usecases import TaskUseCases
from src.frameworks.deps import get_current_user, get_task_usecases
from src.shared.dtos import (
    PaginatedResponse,
    TaskCreateRequest,
    TaskResponse,
    TaskUpdateRequest,
)

router = APIRouter(prefix="/tasks", tags=["Tasks"])


@router.get("", response_model=PaginatedResponse[TaskResponse])
def list_tasks(
    search: str | None = Query(default=None),
    status_filter: TaskStatus | None = Query(default=None, alias="status"),
    priority: TaskPriority | None = Query(default=None),
    overdueOnly: bool = Query(default=False),
    sortOrder: str = Query(default="asc", pattern="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    pageSize: int = Query(default=20, ge=1, le=100),
    current_user: UserEntity = Depends(get_current_user),
    usecases: TaskUseCases = Depends(get_task_usecases),
) -> PaginatedResponse[TaskResponse]:
    return usecases.list_tasks(
        current_user=current_user,
        search=search,
        status=status_filter,
        priority=priority,
        overdue_only=overdueOnly,
        sort_order=sortOrder,
        page=page,
        page_size=pageSize,
    )


@router.get("/{task_id}", response_model=TaskResponse)
def get_task(
    task_id: str,
    current_user: UserEntity = Depends(get_current_user),
    usecases: TaskUseCases = Depends(get_task_usecases),
) -> TaskResponse:
    return usecases.get_task(current_user, task_id)


@router.post("", response_model=TaskResponse, status_code=status.HTTP_201_CREATED)
def create_task(
    payload: TaskCreateRequest,
    current_user: UserEntity = Depends(get_current_user),
    usecases: TaskUseCases = Depends(get_task_usecases),
) -> TaskResponse:
    return usecases.create_task(current_user, payload)


@router.patch("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: str,
    payload: TaskUpdateRequest,
    current_user: UserEntity = Depends(get_current_user),
    usecases: TaskUseCases = Depends(get_task_usecases),
) -> TaskResponse:
    return usecases.update_task(current_user, task_id, payload)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: str,
    current_user: UserEntity = Depends(get_current_user),
    usecases: TaskUseCases = Depends(get_task_usecases),
) -> None:
    usecases.delete_task(current_user, task_id)
