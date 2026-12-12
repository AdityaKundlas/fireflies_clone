"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Central configuration for the FastAPI backend."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    DATABASE_URL: str = "sqlite:///./data/meetings.db"
    FRONTEND_URL: str = "http://localhost:3000"
    ENVIRONMENT: str = "development"
    API_V1_PREFIX: str = "/api/v1"
    MAX_IMPORT_BYTES: int = 2 * 1024 * 1024  # 2 MB

    @property
    def cors_origins(self) -> list[str]:
        origins = [self.FRONTEND_URL.rstrip("/")]
        if self.ENVIRONMENT == "development":
            for local_origin in ("http://localhost:3000", "http://127.0.0.1:3000"):
                if local_origin not in origins:
                    origins.append(local_origin)
        return origins


@lru_cache
def get_settings() -> Settings:
    return Settings()
