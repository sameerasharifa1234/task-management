from src.adapters.persistence.models import (
    ActivityLogModel,
    CommentModel,
    ProjectModel,
    TaskModel,
    UserModel,
)
from src.application.domain.entities.activity_log import ActivityLogEntity
from src.application.domain.entities.comment import CommentEntity
from src.application.domain.entities.enums import (
    ActivityActionType,
    ProjectStatus,
    Role,
    TaskPriority,
    TaskStatus,
)
from src.application.domain.entities.project import ProjectEntity
from src.application.domain.entities.task import TaskEntity
from src.application.domain.entities.user import UserEntity


def to_user_entity(model: UserModel) -> UserEntity:
    return UserEntity(
        id=model.id,
        name=model.name,
        email=model.email,
        password_hash=model.password_hash,
        role=Role(model.role),
        title=model.title,
        is_active=model.is_active,
        created_at=model.created_at,
    )


def to_project_entity(model: ProjectModel) -> ProjectEntity:
    return ProjectEntity(
        id=model.id,
        code=model.code,
        name=model.name,
        description=model.description,
        status=ProjectStatus(model.status),
        project_manager_id=model.project_manager_id,
        developer_ids=[link.developer_id for link in model.developer_links],
        start_date=model.start_date,
        end_date=model.end_date,
        created_at=model.created_at,
        updated_at=model.updated_at,
    )


def to_task_entity(model: TaskModel) -> TaskEntity:
    return TaskEntity(
        id=model.id,
        title=model.title,
        description=model.description,
        project_id=model.project_id,
        assignee_id=model.assignee_id,
        created_by_id=model.created_by_id,
        priority=TaskPriority(model.priority),
        status=TaskStatus(model.status),
        start_date=model.start_date,
        due_date=model.due_date,
        created_at=model.created_at,
        updated_at=model.updated_at,
    )


def to_comment_entity(model: CommentModel) -> CommentEntity:
    return CommentEntity(
        id=model.id,
        task_id=model.task_id,
        author_id=model.author_id,
        content=model.content,
        created_at=model.created_at,
    )


def to_activity_entity(model: ActivityLogModel) -> ActivityLogEntity:
    return ActivityLogEntity(
        id=model.id,
        task_id=model.task_id,
        actor_id=model.actor_id,
        action_type=ActivityActionType(model.action_type),
        details=model.details,
        created_at=model.created_at,
    )
