from dataclasses import dataclass
from datetime import datetime
from .enums import ActivityActionType


@dataclass
class ActivityLogEntity:
    id: str
    task_id: str
    actor_id: str
    action_type: ActivityActionType
    details: str
    created_at: datetime
