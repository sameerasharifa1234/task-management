from dataclasses import dataclass
from datetime import datetime


@dataclass
class CommentEntity:
    id: str
    task_id: str
    author_id: str
    content: str
    created_at: datetime
