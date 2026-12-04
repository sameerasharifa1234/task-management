from dataclasses import dataclass, field
from datetime import date, datetime
from .enums import ProjectStatus


@dataclass
class ProjectEntity:
    id: str
    code: str
    name: str
    description: str
    status: ProjectStatus
    project_manager_id: str
    start_date: date
    end_date: date
    created_at: datetime
    updated_at: datetime
    developer_ids: list[str] = field(default_factory=list)
