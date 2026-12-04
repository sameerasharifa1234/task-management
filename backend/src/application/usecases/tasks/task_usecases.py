from datetime import datetime, timezone
import math
import uuid

from src.application.domain.entities.activity_log import ActivityLogEntity
from src.application.domain.entities.enums import (
    ActivityActionType,
    Role,
    TaskPriority,
    TaskStatus,
)
from src.application.domain.entities.project import ProjectEntity
from src.application.domain.entities.task import TaskEntity
from src.application.domain.entities.user import UserEntity
from src.application.interfaces.repositories import (
    ActivityRepositoryPort,
    ProjectRepositoryPort,
    TaskRepositoryPort,
    UserRepositoryPort,
)
from src.shared.dtos import (
    PaginatedResponse,
    TaskCreateRequest,
    TaskResponse,
    TaskUpdateRequest,
)
from src.shared.errors import ForbiddenError, NotFoundError, ValidationError


def to_task_response(task: TaskEntity) -> TaskResponse:
    return TaskResponse(
        id=task.id,
        title=task.title,
        description=task.description,
        projectId=task.project_id,
        assigneeId=task.assignee_id,
        createdById=task.created_by_id,
        priority=task.priority,
        status=task.status,
        startDate=task.start_date,
        dueDate=task.due_date,
        createdAt=task.created_at,
        updatedAt=task.updated_at,
    )


def can_view_task(
    user: UserEntity, task: TaskEntity, project: ProjectEntity | None
) -> bool:
    if user.role == Role.ADMIN:
        return True
    if user.role == Role.DEVELOPER:
        return task.assignee_id == user.id
    return project is not None and project.project_manager_id == user.id


def can_manage_project_tasks(user: UserEntity, project: ProjectEntity | None) -> bool:
    if not project:
        return False
    if user.role == Role.ADMIN:
        return True
    if user.role == Role.PROJECT_MANAGER:
        return project.project_manager_id == user.id
    return False


class TaskUseCases:
    def __init__(
        self,
        task_repo: TaskRepositoryPort,
        project_repo: ProjectRepositoryPort,
        user_repo: UserRepositoryPort,
        activity_repo: ActivityRepositoryPort,
    ) -> None:
        self.task_repo = task_repo
        self.project_repo = project_repo
        self.user_repo = user_repo
        self.activity_repo = activity_repo

    def _log(
        self,
        task_id: str,
        actor_id: str,
        action_type: ActivityActionType,
        details: str,
    ) -> None:
        self.activity_repo.create(
            ActivityLogEntity(
                id=f"ACT-{uuid.uuid4().hex[:10]}",
                task_id=task_id,
                actor_id=actor_id,
                action_type=action_type,
                details=details,
                created_at=datetime.now(timezone.utc),
            )
        )

    def list_tasks(
        self,
        *,
        current_user: UserEntity,
        search: str | None = None,
        status: TaskStatus | None = None,
        priority: TaskPriority | None = None,
        overdue_only: bool = False,
        sort_order: str = "asc",
        page: int = 1,
        page_size: int = 20,
    ) -> PaginatedResponse[TaskResponse]:
        items, total = self.task_repo.list_for_user(
            user=current_user,
            search=search,
            status=status,
            priority=priority,
            overdue_only=overdue_only,
            sort_order=sort_order,
            page=page,
            page_size=page_size,
        )
        total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
        return PaginatedResponse(
            items=[to_task_response(t) for t in items],
            total=total,
            page=page,
            pageSize=page_size,
            totalPages=total_pages,
        )

    def get_task(self, current_user: UserEntity, task_id: str) -> TaskResponse:
        task = self.task_repo.get_by_id(task_id)
        if not task:
            raise NotFoundError("Task not found.")
        project = self.project_repo.get_by_id(task.project_id)
        if not can_view_task(current_user, task, project):
            raise ForbiddenError("Unauthorized: you cannot access this task.")
        return to_task_response(task)

    def create_task(
        self, current_user: UserEntity, payload: TaskCreateRequest
    ) -> TaskResponse:
        project = self.project_repo.get_by_id(payload.projectId)
        if not project:
            raise NotFoundError("Assigned project not found.")
        if not can_manage_project_tasks(current_user, project):
            raise ForbiddenError(
                "You do not have permission to create tasks in this project."
            )

        assignee = self.user_repo.get_by_id(payload.assigneeId)
        if not assignee or assignee.role != Role.DEVELOPER:
            raise ValidationError("Task assignee must be an active developer.")

        now = datetime.now(timezone.utc)
        seq = self.task_repo.next_sequence()
        task = TaskEntity(
            id=f"TSK-{seq}",
            title=payload.title.strip(),
            description=payload.description.strip(),
            project_id=payload.projectId,
            assignee_id=payload.assigneeId,
            created_by_id=current_user.id,
            priority=payload.priority,
            status=payload.status,
            start_date=payload.startDate,
            due_date=payload.dueDate,
            created_at=now,
            updated_at=now,
        )
        created = self.task_repo.create(task)
        self._log(
            created.id,
            current_user.id,
            ActivityActionType.CREATED,
            f"Task created and assigned to {assignee.name} ({payload.priority.value} priority).",
        )
        return to_task_response(created)

    def update_task(
        self, current_user: UserEntity, task_id: str, payload: TaskUpdateRequest
    ) -> TaskResponse:
        task = self.task_repo.get_by_id(task_id)
        if not task:
            raise NotFoundError("Task not found.")
        project = self.project_repo.get_by_id(task.project_id)

        can_edit_full = can_manage_project_tasks(current_user, project)
        is_assigned_dev = (
            current_user.role == Role.DEVELOPER and task.assignee_id == current_user.id
        )

        if not can_edit_full and not is_assigned_dev:
            raise ForbiddenError("Unauthorized: you cannot modify this task.")

        if not can_edit_full:
            disallowed_fields = [
                field
                for field in (
                    payload.title,
                    payload.description,
                    payload.projectId,
                    payload.assigneeId,
                    payload.priority,
                    payload.startDate,
                    payload.dueDate,
                )
                if field is not None
            ]
            if disallowed_fields:
                raise ForbiddenError(
                    "Developers can only update task status on their assigned tasks."
                )
            if payload.status is not None:
                allowed = TaskEntity.allowed_statuses_for_role(
                    current_user.role, task.status
                )
                if payload.status not in allowed:
                    raise ForbiddenError(
                        f"Status transition to '{payload.status.value}' requires Project Manager review."
                    )

        old_status = task.status
        old_assignee_id = task.assignee_id
        detail_changed = False

        if payload.title is not None and payload.title.strip() != task.title:
            task.title = payload.title.strip()
            detail_changed = True
        if payload.description is not None and payload.description.strip() != task.description:
            task.description = payload.description.strip()
            detail_changed = True
        if payload.projectId is not None and payload.projectId != task.project_id:
            target_proj = self.project_repo.get_by_id(payload.projectId)
            if not target_proj or not can_manage_project_tasks(current_user, target_proj):
                raise ForbiddenError("Cannot move task to an unauthorized project.")
            task.project_id = payload.projectId
            detail_changed = True
        if payload.priority is not None and payload.priority != task.priority:
            task.priority = payload.priority
            detail_changed = True

        new_start = payload.startDate or task.start_date
        new_due = payload.dueDate or task.due_date
        if new_due < new_start:
            raise ValidationError("Due date cannot be earlier than start date.")
        if new_start != task.start_date or new_due != task.due_date:
            task.start_date = new_start
            task.due_date = new_due
            detail_changed = True

        if payload.assigneeId is not None and payload.assigneeId != old_assignee_id:
            new_assignee = self.user_repo.get_by_id(payload.assigneeId)
            if not new_assignee or new_assignee.role != Role.DEVELOPER:
                raise ValidationError("Task assignee must be a valid developer.")
            task.assignee_id = payload.assigneeId

        if payload.status is not None:
            task.status = payload.status

        task.updated_at = datetime.now(timezone.utc)
        updated = self.task_repo.update(task)

        if payload.status is not None and payload.status != old_status:
            self._log(
                task_id,
                current_user.id,
                ActivityActionType.STATUS_CHANGE,
                f"Status changed from {old_status.value} to {payload.status.value}.",
            )

        if payload.assigneeId is not None and payload.assigneeId != old_assignee_id:
            old_user = self.user_repo.get_by_id(old_assignee_id)
            new_user = self.user_repo.get_by_id(payload.assigneeId)
            old_name = old_user.name if old_user else "Unassigned"
            new_name = new_user.name if new_user else "Unassigned"
            self._log(
                task_id,
                current_user.id,
                ActivityActionType.ASSIGNMENT_CHANGE,
                f"Assignee changed from {old_name} to {new_name}.",
            )

        if detail_changed and payload.status is None and payload.assigneeId is None:
            self._log(
                task_id,
                current_user.id,
                ActivityActionType.UPDATED,
                "Updated task details or schedule.",
            )

        return to_task_response(updated)

    def delete_task(self, current_user: UserEntity, task_id: str) -> None:
        task = self.task_repo.get_by_id(task_id)
        if not task:
            raise NotFoundError("Task not found.")
        project = self.project_repo.get_by_id(task.project_id)
        if not can_manage_project_tasks(current_user, project):
            raise ForbiddenError("Unauthorized to delete this task.")
        self.task_repo.delete(task_id)
