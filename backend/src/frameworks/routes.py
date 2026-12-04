from fastapi import APIRouter

from src.adapters.controllers import (
    analytics_controller,
    auth_controller,
    comment_controller,
    health_controller,
    project_controller,
    task_controller,
    user_controller,
)

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health_controller.router)
api_router.include_router(auth_controller.router)
api_router.include_router(user_controller.router)
api_router.include_router(project_controller.router)
api_router.include_router(task_controller.router)
api_router.include_router(comment_controller.router)
api_router.include_router(analytics_controller.router)
