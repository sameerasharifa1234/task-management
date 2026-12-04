from datetime import date

from src.application.domain.entities.enums import (
    ProjectStatus,
    Role,
    TaskPriority,
    TaskStatus,
)
from src.application.domain.entities.user import UserEntity
from src.application.interfaces.repositories import (
    ProjectRepositoryPort,
    TaskRepositoryPort,
    UserRepositoryPort,
)
from src.shared.dtos import (
    ChartDatumResponse,
    DashboardStatsResponse,
    ProjectProgressResponse,
    TeamWorkloadResponse,
)

STATUS_COLORS: dict[TaskStatus, str] = {
    TaskStatus.PENDING: "#94a3b8",
    TaskStatus.IN_PROGRESS: "#3b82f6",
    TaskStatus.IN_REVIEW: "#f59e0b",
    TaskStatus.COMPLETED: "#10b981",
}

PRIORITY_COLORS: dict[TaskPriority, str] = {
    TaskPriority.LOW: "#64748b",
    TaskPriority.MEDIUM: "#0ea5e9",
    TaskPriority.HIGH: "#f97316",
    TaskPriority.CRITICAL: "#ef4444",
}


class AnalyticsUseCases:
    def __init__(
        self,
        project_repo: ProjectRepositoryPort,
        task_repo: TaskRepositoryPort,
        user_repo: UserRepositoryPort,
    ) -> None:
        self.project_repo = project_repo
        self.task_repo = task_repo
        self.user_repo = user_repo

    def get_dashboard_stats(
        self, current_user: UserEntity
    ) -> DashboardStatsResponse:
        today = date.today()
        projects = self.project_repo.list_all_for_user(current_user)
        tasks = self.task_repo.list_all_for_user(current_user)
        developers = self.user_repo.list_by_role(Role.DEVELOPER)

        pending = sum(1 for t in tasks if t.status == TaskStatus.PENDING)
        in_progress = sum(1 for t in tasks if t.status == TaskStatus.IN_PROGRESS)
        in_review = sum(1 for t in tasks if t.status == TaskStatus.IN_REVIEW)
        completed = sum(1 for t in tasks if t.status == TaskStatus.COMPLETED)
        overdue = sum(1 for t in tasks if t.is_overdue(today))
        total_tasks = len(tasks)
        completion_pct = round((completed / total_tasks) * 100) if total_tasks else 0

        status_dist = [
            ChartDatumResponse(
                key=st.value,
                label=st.value,
                value=sum(1 for t in tasks if t.status == st),
                color=STATUS_COLORS[st],
            )
            for st in (
                TaskStatus.PENDING,
                TaskStatus.IN_PROGRESS,
                TaskStatus.IN_REVIEW,
                TaskStatus.COMPLETED,
            )
        ]

        priority_dist = [
            ChartDatumResponse(
                key=pr.value,
                label=pr.value,
                value=sum(1 for t in tasks if t.priority == pr),
                color=PRIORITY_COLORS[pr],
            )
            for pr in (
                TaskPriority.LOW,
                TaskPriority.MEDIUM,
                TaskPriority.HIGH,
                TaskPriority.CRITICAL,
            )
        ]

        project_progress = []
        for proj in projects:
            proj_tasks = [t for t in tasks if t.project_id == proj.id]
            done = sum(1 for t in proj_tasks if t.status == TaskStatus.COMPLETED)
            proj_overdue = sum(1 for t in proj_tasks if t.is_overdue(today))
            total_p = len(proj_tasks)
            project_progress.append(
                ProjectProgressResponse(
                    projectId=proj.id,
                    code=proj.code,
                    name=proj.name,
                    total=total_p,
                    completed=done,
                    overdue=proj_overdue,
                    percentage=round((done / total_p) * 100) if total_p else 0,
                )
            )

        team_workload = []
        for dev in developers:
            dev_tasks = [t for t in tasks if t.assignee_id == dev.id]
            if not dev_tasks:
                continue
            team_workload.append(
                TeamWorkloadResponse(
                    userId=dev.id,
                    name=dev.name,
                    title=dev.title,
                    total=len(dev_tasks),
                    completed=sum(
                        1 for t in dev_tasks if t.status == TaskStatus.COMPLETED
                    ),
                    inProgress=sum(
                        1
                        for t in dev_tasks
                        if t.status in (TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW)
                    ),
                    overdue=sum(1 for t in dev_tasks if t.is_overdue(today)),
                )
            )

        return DashboardStatsResponse(
            totalProjects=len(projects),
            activeProjects=sum(1 for p in projects if p.status == ProjectStatus.ACTIVE),
            totalTasks=total_tasks,
            pendingTasks=pending,
            inProgressTasks=in_progress,
            inReviewTasks=in_review,
            completedTasks=completed,
            overdueTasks=overdue,
            completionPercentage=completion_pct,
            statusDistribution=status_dist,
            priorityDistribution=priority_dist,
            projectProgress=project_progress,
            teamWorkload=team_workload,
        )
