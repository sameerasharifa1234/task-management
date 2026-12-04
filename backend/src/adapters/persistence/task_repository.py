from datetime import date
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from src.adapters.persistence.mappers import to_task_entity
from src.adapters.persistence.models import ProjectModel, TaskModel
from src.application.domain.entities.enums import Role, TaskPriority, TaskStatus
from src.application.domain.entities.task import TaskEntity
from src.application.domain.entities.user import UserEntity


class SqlAlchemyTaskRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def get_by_id(self, task_id: str) -> TaskEntity | None:
        row = self.session.get(TaskModel, task_id)
        return to_task_entity(row) if row else None

    def next_sequence(self) -> int:
        ids = self.session.scalars(select(TaskModel.id)).all()
        max_seq = 100
        for tid in ids:
            if tid.startswith("TSK-"):
                try:
                    max_seq = max(max_seq, int(tid.replace("TSK-", "")))
                except ValueError:
                    continue
        return max_seq + 1

    def _scope_filters(self, user: UserEntity):
        if user.role == Role.ADMIN:
            return []
        if user.role == Role.DEVELOPER:
            return [TaskModel.assignee_id == user.id]
        pm_projects = select(ProjectModel.id).where(
            ProjectModel.project_manager_id == user.id
        )
        return [TaskModel.project_id.in_(pm_projects)]

    def list_for_user(
        self,
        *,
        user: UserEntity,
        search: str | None = None,
        status: TaskStatus | None = None,
        priority: TaskPriority | None = None,
        overdue_only: bool = False,
        sort_order: str = "asc",
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[TaskEntity], int]:
        filters = self._scope_filters(user)
        if status:
            filters.append(TaskModel.status == status.value)
        if priority:
            filters.append(TaskModel.priority == priority.value)
        if overdue_only:
            filters.append(TaskModel.status != TaskStatus.COMPLETED.value)
            filters.append(TaskModel.due_date < date.today())
        if search and search.strip():
            pattern = f"%{search.strip()}%"
            filters.append(
                or_(
                    TaskModel.title.ilike(pattern),
                    TaskModel.id.ilike(pattern),
                )
            )

        stmt = select(TaskModel)
        count_stmt = select(func.count()).select_from(TaskModel)
        if filters:
            stmt = stmt.where(*filters)
            count_stmt = count_stmt.where(*filters)

        order_clause = (
            TaskModel.due_date.desc() if sort_order == "desc" else TaskModel.due_date.asc()
        )
        total = int(self.session.scalar(count_stmt) or 0)
        rows = self.session.scalars(
            stmt.order_by(order_clause)
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
        return [to_task_entity(r) for r in rows], total

    def list_all_for_user(self, user: UserEntity) -> list[TaskEntity]:
        filters = self._scope_filters(user)
        stmt = select(TaskModel)
        if filters:
            stmt = stmt.where(*filters)
        rows = self.session.scalars(stmt.order_by(TaskModel.due_date.asc())).all()
        return [to_task_entity(r) for r in rows]

    def list_by_project(self, project_id: str) -> list[TaskEntity]:
        rows = self.session.scalars(
            select(TaskModel).where(TaskModel.project_id == project_id)
        ).all()
        return [to_task_entity(r) for r in rows]

    def create(self, task: TaskEntity) -> TaskEntity:
        row = TaskModel(
            id=task.id,
            title=task.title,
            description=task.description,
            project_id=task.project_id,
            assignee_id=task.assignee_id,
            created_by_id=task.created_by_id,
            priority=task.priority.value,
            status=task.status.value,
            start_date=task.start_date,
            due_date=task.due_date,
            created_at=task.created_at,
            updated_at=task.updated_at,
        )
        self.session.add(row)
        self.session.commit()
        self.session.refresh(row)
        return to_task_entity(row)

    def update(self, task: TaskEntity) -> TaskEntity:
        row = self.session.get(TaskModel, task.id)
        if row is None:
            raise ValueError("Task record missing during update.")
        row.title = task.title
        row.description = task.description
        row.project_id = task.project_id
        row.assignee_id = task.assignee_id
        row.priority = task.priority.value
        row.status = task.status.value
        row.start_date = task.start_date
        row.due_date = task.due_date
        row.updated_at = task.updated_at
        self.session.commit()
        self.session.refresh(row)
        return to_task_entity(row)

    def delete(self, task_id: str) -> None:
        row = self.session.get(TaskModel, task_id)
        if row:
            self.session.delete(row)
            self.session.commit()
