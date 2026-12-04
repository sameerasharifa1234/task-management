from sqlalchemy import select
from sqlalchemy.orm import Session

from src.adapters.persistence.mappers import to_comment_entity
from src.adapters.persistence.models import CommentModel
from src.application.domain.entities.comment import CommentEntity


class SqlAlchemyCommentRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def list_by_task(self, task_id: str) -> list[CommentEntity]:
        rows = self.session.scalars(
            select(CommentModel)
            .where(CommentModel.task_id == task_id)
            .order_by(CommentModel.created_at.asc())
        ).all()
        return [to_comment_entity(r) for r in rows]

    def create(self, comment: CommentEntity) -> CommentEntity:
        row = CommentModel(
            id=comment.id,
            task_id=comment.task_id,
            author_id=comment.author_id,
            content=comment.content,
            created_at=comment.created_at,
        )
        self.session.add(row)
        self.session.commit()
        self.session.refresh(row)
        return to_comment_entity(row)
