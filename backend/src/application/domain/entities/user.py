from dataclasses import dataclass
from datetime import datetime
from .enums import Role


@dataclass
class UserEntity:
    id: str
    name: str
    email: str
    password_hash: str
    role: Role
    title: str
    is_active: bool
    created_at: datetime
