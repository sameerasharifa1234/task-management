from fastapi import APIRouter, Depends, status

from src.application.domain.entities.user import UserEntity
from src.application.usecases.comments.comment_usecases import CommentUseCases
from src.frameworks.deps import get_comment_usecases, get_current_user
from src.shared.dtos import (
    ActivityLogResponse,
    CommentCreateRequest,
    CommentResponse,
)

router = APIRouter(prefix="/tasks/{task_id}", tags=["Comments & Activity"])


@router.get("/comments", response_model=list[CommentResponse])
def list_comments(
    task_id: str,
    current_user: UserEntity = Depends(get_current_user),
    usecases: CommentUseCases = Depends(get_comment_usecases),
) -> list[CommentResponse]:
    return usecases.list_comments(current_user, task_id)


@router.post("/comments", response_model=CommentResponse, status_code=status.HTTP_201_CREATED)
def add_comment(
    task_id: str,
    payload: CommentCreateRequest,
    current_user: UserEntity = Depends(get_current_user),
    usecases: CommentUseCases = Depends(get_comment_usecases),
) -> CommentResponse:
    return usecases.add_comment(current_user, task_id, payload)


@router.get("/activity", response_model=list[ActivityLogResponse])
def list_activity_logs(
    task_id: str,
    current_user: UserEntity = Depends(get_current_user),
    usecases: CommentUseCases = Depends(get_comment_usecases),
) -> list[ActivityLogResponse]:
    return usecases.list_activity_logs(current_user, task_id)
