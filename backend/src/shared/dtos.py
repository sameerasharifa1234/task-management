from datetime import date, datetime
from typing import Generic, TypeVar
from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator

from src.application.domain.entities.enums import (
    ActivityActionType,
    ProjectStatus,
    Role,
    TaskPriority,
    TaskStatus,
)

T = TypeVar("T")


class CamelModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True, from_attributes=True)


class PaginatedResponse(CamelModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    pageSize: int
    totalPages: int


# --- Auth & Users ---
class RegisterRequest(CamelModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: Role = Role.DEVELOPER
    title: str | None = Field(default=None, max_length=120)


class LoginRequest(CamelModel):
    email: EmailStr
    password: str = Field(min_length=1)


class UserResponse(CamelModel):
    id: str
    name: str
    email: EmailStr
    role: Role
    title: str
    isActive: bool
    createdAt: datetime


class AuthSessionResponse(CamelModel):
    token: str
    userId: str
    role: Role
    issuedAt: datetime
    user: UserResponse


class UpdateProfileRequest(CamelModel):
    name: str = Field(min_length=2, max_length=120)
    title: str = Field(min_length=2, max_length=120)
    currentPassword: str | None = None
    newPassword: str | None = Field(default=None, min_length=8, max_length=128)


class CreateUserRequest(CamelModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: Role
    title: str = Field(min_length=2, max_length=120)
    isActive: bool = True


class UpdateUserRequest(CamelModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    email: EmailStr | None = None
    role: Role | None = None
    title: str | None = Field(default=None, min_length=2, max_length=120)
    password: str | None = Field(default=None, min_length=8, max_length=128)
    isActive: bool | None = None


# --- Projects ---
class ProjectCreateRequest(CamelModel):
    code: str = Field(min_length=2, max_length=32)
    name: str = Field(min_length=2, max_length=180)
    description: str = Field(min_length=2, max_length=2000)
    status: ProjectStatus = ProjectStatus.ACTIVE
    projectManagerId: str
    developerIds: list[str] = Field(default_factory=list)
    startDate: date
    endDate: date

    @model_validator(mode="after")
    def validate_dates(self) -> "ProjectCreateRequest":
        if self.endDate < self.startDate:
            raise ValueError("End date cannot be earlier than start date.")
        return self


class ProjectUpdateRequest(CamelModel):
    code: str | None = Field(default=None, min_length=2, max_length=32)
    name: str | None = Field(default=None, min_length=2, max_length=180)
    description: str | None = Field(default=None, min_length=2, max_length=2000)
    status: ProjectStatus | None = None
    projectManagerId: str | None = None
    developerIds: list[str] | None = None
    startDate: date | None = None
    endDate: date | None = None


class ProjectResponse(CamelModel):
    id: str
    code: str
    name: str
    description: str
    status: ProjectStatus
    projectManagerId: str
    developerIds: list[str]
    startDate: date
    endDate: date
    createdAt: datetime
    updatedAt: datetime


# --- Tasks ---
class TaskCreateRequest(CamelModel):
    title: str = Field(min_length=2, max_length=200)
    description: str = Field(min_length=2, max_length=3000)
    projectId: str
    assigneeId: str
    priority: TaskPriority = TaskPriority.MEDIUM
    status: TaskStatus = TaskStatus.PENDING
    startDate: date
    dueDate: date

    @model_validator(mode="after")
    def validate_dates(self) -> "TaskCreateRequest":
        if self.dueDate < self.startDate:
            raise ValueError("Due date cannot be earlier than start date.")
        return self


class TaskUpdateRequest(CamelModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, min_length=2, max_length=3000)
    projectId: str | None = None
    assigneeId: str | None = None
    priority: TaskPriority | None = None
    status: TaskStatus | None = None
    startDate: date | None = None
    dueDate: date | None = None


class TaskResponse(CamelModel):
    id: str
    title: str
    description: str
    projectId: str
    assigneeId: str
    createdById: str
    priority: TaskPriority
    status: TaskStatus
    startDate: date
    dueDate: date
    createdAt: datetime
    updatedAt: datetime


# --- Comments & Activity Logs ---
class CommentCreateRequest(CamelModel):
    content: str = Field(min_length=1, max_length=2000)


class CommentResponse(CamelModel):
    id: str
    taskId: str
    authorId: str
    content: str
    createdAt: datetime


class ActivityLogResponse(CamelModel):
    id: str
    taskId: str
    actorId: str
    actionType: ActivityActionType
    details: str
    createdAt: datetime


# --- Dashboard Analytics ---
class ChartDatumResponse(CamelModel):
    key: str
    label: str
    value: int
    color: str


class ProjectProgressResponse(CamelModel):
    projectId: str
    code: str
    name: str
    total: int
    completed: int
    overdue: int
    percentage: int


class TeamWorkloadResponse(CamelModel):
    userId: str
    name: str
    title: str
    total: int
    completed: int
    inProgress: int
    overdue: int


class DashboardStatsResponse(CamelModel):
    totalProjects: int
    activeProjects: int
    totalTasks: int
    pendingTasks: int
    inProgressTasks: int
    inReviewTasks: int
    completedTasks: int
    overdueTasks: int
    completionPercentage: int
    statusDistribution: list[ChartDatumResponse]
    priorityDistribution: list[ChartDatumResponse]
    projectProgress: list[ProjectProgressResponse]
    teamWorkload: list[TeamWorkloadResponse]
