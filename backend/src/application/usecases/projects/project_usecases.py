from datetime import datetime, timezone
import math

from src.application.domain.entities.enums import ProjectStatus, Role
from src.application.domain.entities.project import ProjectEntity
from src.application.domain.entities.user import UserEntity
from src.application.interfaces.repositories import ProjectRepositoryPort, UserRepositoryPort
from src.shared.dtos import (
    PaginatedResponse,
    ProjectCreateRequest,
    ProjectResponse,
    ProjectUpdateRequest,
)
from src.shared.errors import ConflictError, ForbiddenError, NotFoundError, ValidationError


def to_project_response(project: ProjectEntity) -> ProjectResponse:
    return ProjectResponse(
        id=project.id,
        code=project.code,
        name=project.name,
        description=project.description,
        status=project.status,
        projectManagerId=project.project_manager_id,
        developerIds=project.developer_ids,
        startDate=project.start_date,
        endDate=project.end_date,
        createdAt=project.created_at,
        updatedAt=project.updated_at,
    )


def can_user_view_project(user: UserEntity, project: ProjectEntity) -> bool:
    if user.role == Role.ADMIN:
        return True
    if user.role == Role.PROJECT_MANAGER:
        return project.project_manager_id == user.id
    return user.id in project.developer_ids


class ProjectUseCases:
    def __init__(
        self, project_repo: ProjectRepositoryPort, user_repo: UserRepositoryPort
    ) -> None:
        self.project_repo = project_repo
        self.user_repo = user_repo

    def list_projects(
        self,
        *,
        current_user: UserEntity,
        search: str | None = None,
        status: ProjectStatus | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> PaginatedResponse[ProjectResponse]:
        items, total = self.project_repo.list_for_user(
            user=current_user,
            search=search,
            status=status,
            page=page,
            page_size=page_size,
        )
        total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
        return PaginatedResponse(
            items=[to_project_response(p) for p in items],
            total=total,
            page=page,
            pageSize=page_size,
            totalPages=total_pages,
        )

    def get_project(
        self, current_user: UserEntity, project_id: str
    ) -> ProjectResponse:
        project = self.project_repo.get_by_id(project_id)
        if not project:
            raise NotFoundError("Project not found.")
        if not can_user_view_project(current_user, project):
            raise ForbiddenError("You are not assigned to this project.")
        return to_project_response(project)

    def create_project(
        self, current_user: UserEntity, payload: ProjectCreateRequest
    ) -> ProjectResponse:
        if current_user.role != Role.ADMIN:
            raise ForbiddenError("Only administrators can create projects.")

        code = payload.code.strip().upper()
        if self.project_repo.get_by_code(code):
            raise ConflictError(f"Project code '{code}' already exists.")

        pm = self.user_repo.get_by_id(payload.projectManagerId)
        if not pm or pm.role != Role.PROJECT_MANAGER:
            raise ValidationError("Assigned Project Manager is invalid.")

        if payload.developerIds:
            devs = self.user_repo.list_by_ids(payload.developerIds)
            valid_dev_ids = {u.id for u in devs if u.role == Role.DEVELOPER}
            if len(valid_dev_ids) != len(set(payload.developerIds)):
                raise ValidationError("One or more assigned developers are invalid.")

        now = datetime.now(timezone.utc)
        seq = self.project_repo.next_code_sequence()
        project = ProjectEntity(
            id=f"PRJ-{seq}",
            code=code,
            name=payload.name.strip(),
            description=payload.description.strip(),
            status=payload.status,
            project_manager_id=payload.projectManagerId,
            developer_ids=list(dict.fromkeys(payload.developerIds)),
            start_date=payload.startDate,
            end_date=payload.endDate,
            created_at=now,
            updated_at=now,
        )
        created = self.project_repo.create(project)
        return to_project_response(created)

    def update_project(
        self,
        current_user: UserEntity,
        project_id: str,
        payload: ProjectUpdateRequest,
    ) -> ProjectResponse:
        if current_user.role != Role.ADMIN:
            raise ForbiddenError("Only administrators can update projects.")

        project = self.project_repo.get_by_id(project_id)
        if not project:
            raise NotFoundError("Project not found.")

        if payload.code is not None:
            normalized_code = payload.code.strip().upper()
            existing = self.project_repo.get_by_code(normalized_code)
            if existing and existing.id != project_id:
                raise ConflictError(f"Project code '{normalized_code}' already exists.")
            project.code = normalized_code

        if payload.name is not None:
            project.name = payload.name.strip()
        if payload.description is not None:
            project.description = payload.description.strip()
        if payload.status is not None:
            project.status = payload.status
        if payload.projectManagerId is not None:
            pm = self.user_repo.get_by_id(payload.projectManagerId)
            if not pm or pm.role != Role.PROJECT_MANAGER:
                raise ValidationError("Assigned Project Manager is invalid.")
            project.project_manager_id = payload.projectManagerId
        if payload.developerIds is not None:
            devs = self.user_repo.list_by_ids(payload.developerIds)
            valid_dev_ids = {u.id for u in devs if u.role == Role.DEVELOPER}
            if len(valid_dev_ids) != len(set(payload.developerIds)):
                raise ValidationError("One or more assigned developers are invalid.")
            project.developer_ids = list(dict.fromkeys(payload.developerIds))

        new_start = payload.startDate or project.start_date
        new_end = payload.endDate or project.end_date
        if new_end < new_start:
            raise ValidationError("End date cannot be earlier than start date.")
        project.start_date = new_start
        project.end_date = new_end
        project.updated_at = datetime.now(timezone.utc)

        updated = self.project_repo.update(project)
        return to_project_response(updated)

    def delete_project(self, current_user: UserEntity, project_id: str) -> None:
        if current_user.role != Role.ADMIN:
            raise ForbiddenError("Only administrators can delete projects.")
        project = self.project_repo.get_by_id(project_id)
        if not project:
            raise NotFoundError("Project not found.")
        self.project_repo.delete(project_id)
