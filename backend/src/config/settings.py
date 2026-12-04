from functools import lru_cache
from pathlib import Path
from urllib.parse import quote, unquote
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[2]


def normalize_postgres_url(url: str) -> str:
    """Normalize Supabase/PostgreSQL URLs to use psycopg v3 driver, encoded credentials, and SSL."""
    cleaned = url.strip()
    if cleaned.startswith("postgres://"):
        cleaned = "postgresql+psycopg://" + cleaned[len("postgres://") :]
    elif cleaned.startswith("postgresql://"):
        cleaned = "postgresql+psycopg://" + cleaned[len("postgresql://") :]

    if cleaned.startswith("postgresql+psycopg://"):
        rest = cleaned[len("postgresql+psycopg://") :]
        if "@" in rest:
            userinfo, host_and_path = rest.rsplit("@", 1)
            if ":" in userinfo:
                user, raw_password = userinfo.split(":", 1)
                encoded_password = quote(unquote(raw_password), safe="")
                cleaned = f"postgresql+psycopg://{user}:{encoded_password}@{host_and_path}"

    if (
        "supabase." in cleaned
        and "sslmode=" not in cleaned
        and cleaned.startswith("postgresql+psycopg://")
    ):
        separator = "&" if "?" in cleaned else "?"
        cleaned = f"{cleaned}{separator}sslmode=require"
    return cleaned


class Settings(BaseSettings):
    """Application settings loaded from environment variables and backend/.env."""

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Appzeon Task Management API"
    environment: str = "development"
    database_url: str = "sqlite:///./dev_appzeon.db"
    jwt_secret_key: str = "dev-secret-change-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 1440
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    auto_create_tables: bool = False

    @field_validator("database_url", mode="before")
    @classmethod
    def _normalize_db_url(cls, value: str) -> str:
        if isinstance(value, str):
            return normalize_postgres_url(value)
        return value

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
