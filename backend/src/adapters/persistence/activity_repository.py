from sqlalchemy import select
from sqlalchemy.orm import Session

from src.adapters.persistence.mappers import to_activity_entity
from src.adapters.persistence.models import ActivityLogModel
from src.application.domain.entities.activity_log import ActivityLogEntity


class SqlAlchemyActivityRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def list_by_task(self, task_id: str) -> list[ActivityLogEntity]:
        rows = self.session.scalars(
            select(ActivityLogModel)
            .where(ActivityLogModel.task_id == task_id)
            .order_by(ActivityLogModel.created_at.desc())
        ).all()
        return [to_activity_entity(r) for r in rows]

    def create(self, activity: ActivityLogEntity) -> ActivityLogEntity:
        row = ActivityLogModel(
            id=activity.id,
            task_id=activity.task_id,
            actor_id=activity.actor_id,
            action_type=activity.action_type.value,
            details=activity.details,
            created_at=activity.created_at,
        )
        self.session.add(row)
        self.session.commit()
        self.session.refresh(row)
        return to_activity_entity(row)
