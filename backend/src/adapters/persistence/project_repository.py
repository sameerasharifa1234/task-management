from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from src.adapters.persistence.mappers import to_project_entity
from src.adapters.persistence.models import ProjectDeveloperModel, ProjectModel
from src.application.domain.entities.enums import ProjectStatus, Role
from src.application.domain.entities.project import ProjectEntity
from src.application.domain.entities.user import UserEntity


class SqlAlchemyProjectRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def get_by_id(self, project_id: str) -> ProjectEntity | None:
        row = self.session.get(ProjectModel, project_id)
        return to_project_entity(row) if row else None

    def get_by_code(self, code: str) -> ProjectEntity | None:
        row = self.session.scalar(
            select(ProjectModel).where(ProjectModel.code == code.upper())
        )
        return to_project_entity(row) if row else None

    def next_code_sequence(self) -> int:
        ids = self.session.scalars(select(ProjectModel.id)).all()
        max_seq = 100
        for pid in ids:
            if pid.startswith("PRJ-"):
                try:
                    max_seq = max(max_seq, int(pid.replace("PRJ-", "")))
                except ValueError:
                    continue
        return max_seq + 1

    def _scope_filters(self, user: UserEntity):
        if user.role == Role.ADMIN:
            return []
        if user.role == Role.PROJECT_MANAGER:
            return [ProjectModel.project_manager_id == user.id]
        subq = select(ProjectDeveloperModel.project_id).where(
            ProjectDeveloperModel.developer_id == user.id
        )
        return [ProjectModel.id.in_(subq)]

    def list_for_user(
        self,
        *,
        user: UserEntity,
        search: str | None = None,
        status: ProjectStatus | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[ProjectEntity], int]:
        filters = self._scope_filters(user)
        if status:
            filters.append(ProjectModel.status == status.value)
        if search and search.strip():
            pattern = f"%{search.strip()}%"
            filters.append(
                or_(
                    ProjectModel.name.ilike(pattern),
                    ProjectModel.code.ilike(pattern),
                    ProjectModel.description.ilike(pattern),
                )
            )

        stmt = select(ProjectModel)
        count_stmt = select(func.count()).select_from(ProjectModel)
        if filters:
            stmt = stmt.where(*filters)
            count_stmt = count_stmt.where(*filters)

        total = int(self.session.scalar(count_stmt) or 0)
        rows = self.session.scalars(
            stmt.order_by(ProjectModel.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
        return [to_project_entity(r) for r in rows], total

    def list_all_for_user(self, user: UserEntity) -> list[ProjectEntity]:
        filters = self._scope_filters(user)
        stmt = select(ProjectModel)
        if filters:
            stmt = stmt.where(*filters)
        rows = self.session.scalars(stmt.order_by(ProjectModel.created_at.desc())).all()
        return [to_project_entity(r) for r in rows]

    def create(self, project: ProjectEntity) -> ProjectEntity:
        row = ProjectModel(
            id=project.id,
            code=project.code,
            name=project.name,
            description=project.description,
            status=project.status.value,
            project_manager_id=project.project_manager_id,
            start_date=project.start_date,
            end_date=project.end_date,
            created_at=project.created_at,
            updated_at=project.updated_at,
            developer_links=[
                ProjectDeveloperModel(project_id=project.id, developer_id=dev_id)
                for dev_id in project.developer_ids
            ],
        )
        self.session.add(row)
        self.session.commit()
        self.session.refresh(row)
        return to_project_entity(row)

    def update(self, project: ProjectEntity) -> ProjectEntity:
        row = self.session.get(ProjectModel, project.id)
        if row is None:
            raise ValueError("Project record missing during update.")
        row.code = project.code
        row.name = project.name
        row.description = project.description
        row.status = project.status.value
        row.project_manager_id = project.project_manager_id
        row.start_date = project.start_date
        row.end_date = project.end_date
        row.updated_at = project.updated_at
        row.developer_links.clear()
        self.session.flush()
        for dev_id in project.developer_ids:
            row.developer_links.append(
                ProjectDeveloperModel(project_id=project.id, developer_id=dev_id)
            )
        self.session.commit()
        self.session.refresh(row)
        return to_project_entity(row)

    def delete(self, project_id: str) -> None:
        row = self.session.get(ProjectModel, project_id)
        if row:
            self.session.delete(row)
            self.session.commit()
