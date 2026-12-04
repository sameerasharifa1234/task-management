from datetime import datetime, timezone
import uuid

from src.application.domain.entities.activity_log import ActivityLogEntity
from src.application.domain.entities.comment import CommentEntity
from src.application.domain.entities.enums import ActivityActionType
from src.application.domain.entities.user import UserEntity
from src.application.interfaces.repositories import (
    ActivityRepositoryPort,
    CommentRepositoryPort,
    ProjectRepositoryPort,
    TaskRepositoryPort,
)
from src.application.usecases.tasks.task_usecases import can_view_task
from src.shared.dtos import (
    ActivityLogResponse,
    CommentCreateRequest,
    CommentResponse,
)
from src.shared.errors import ForbiddenError, NotFoundError


class CommentUseCases:
    def __init__(
        self,
        comment_repo: CommentRepositoryPort,
        activity_repo: ActivityRepositoryPort,
        task_repo: TaskRepositoryPort,
        project_repo: ProjectRepositoryPort,
    ) -> None:
        self.comment_repo = comment_repo
        self.activity_repo = activity_repo
        self.task_repo = task_repo
        self.project_repo = project_repo

    def _assert_task_access(self, current_user: UserEntity, task_id: str) -> None:
        task = self.task_repo.get_by_id(task_id)
        if not task:
            raise NotFoundError("Task not found.")
        project = self.project_repo.get_by_id(task.project_id)
        if not can_view_task(current_user, task, project):
            raise ForbiddenError("Unauthorized access to task discussion.")

    def list_comments(
        self, current_user: UserEntity, task_id: str
    ) -> list[CommentResponse]:
        self._assert_task_access(current_user, task_id)
        items = self.comment_repo.list_by_task(task_id)
        return [
            CommentResponse(
                id=c.id,
                taskId=c.task_id,
                authorId=c.author_id,
                content=c.content,
                createdAt=c.created_at,
            )
            for c in items
        ]

    def add_comment(
        self, current_user: UserEntity, task_id: str, payload: CommentCreateRequest
    ) -> CommentResponse:
        self._assert_task_access(current_user, task_id)
        now = datetime.now(timezone.utc)
        comment = CommentEntity(
            id=f"CMT-{uuid.uuid4().hex[:10]}",
            task_id=task_id,
            author_id=current_user.id,
            content=payload.content.strip(),
            created_at=now,
        )
        created = self.comment_repo.create(comment)
        self.activity_repo.create(
            ActivityLogEntity(
                id=f"ACT-{uuid.uuid4().hex[:10]}",
                task_id=task_id,
                actor_id=current_user.id,
                action_type=ActivityActionType.COMMENT_ADDED,
                details="Posted a comment on the task.",
                created_at=now,
            )
        )
        return CommentResponse(
            id=created.id,
            taskId=created.task_id,
            authorId=created.author_id,
            content=created.content,
            createdAt=created.created_at,
        )

    def list_activity_logs(
        self, current_user: UserEntity, task_id: str
    ) -> list[ActivityLogResponse]:
        self._assert_task_access(current_user, task_id)
        items = self.activity_repo.list_by_task(task_id)
        return [
            ActivityLogResponse(
                id=a.id,
                taskId=a.task_id,
                actorId=a.actor_id,
                actionType=a.action_type,
                details=a.details,
                createdAt=a.created_at,
            )
            for a in items
        ]
