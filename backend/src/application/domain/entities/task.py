from dataclasses import dataclass
from datetime import date, datetime
from .enums import Role, TaskPriority, TaskStatus


@dataclass
class TaskEntity:
    id: str
    title: str
    description: str
    project_id: str
    assignee_id: str
    created_by_id: str
    priority: TaskPriority
    status: TaskStatus
    start_date: date
    due_date: date
    created_at: datetime
    updated_at: datetime

    def is_overdue(self, reference_date: date | None = None) -> bool:
        today = reference_date or date.today()
        return self.status != TaskStatus.COMPLETED and self.due_date < today

    @staticmethod
    def allowed_statuses_for_role(role: Role, current_status: TaskStatus) -> list[TaskStatus]:
        if role in (Role.ADMIN, Role.PROJECT_MANAGER):
            return [
                TaskStatus.PENDING,
                TaskStatus.IN_PROGRESS,
                TaskStatus.IN_REVIEW,
                TaskStatus.COMPLETED,
            ]
        if current_status == TaskStatus.COMPLETED:
            return [TaskStatus.COMPLETED]
        return [TaskStatus.PENDING, TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW]
