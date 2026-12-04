from fastapi import APIRouter, Depends

from src.application.domain.entities.user import UserEntity
from src.application.usecases.analytics.analytics_usecases import AnalyticsUseCases
from src.frameworks.deps import get_analytics_usecases, get_current_user
from src.shared.dtos import DashboardStatsResponse

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/dashboard", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    current_user: UserEntity = Depends(get_current_user),
    usecases: AnalyticsUseCases = Depends(get_analytics_usecases),
) -> DashboardStatsResponse:
    return usecases.get_dashboard_stats(current_user)
