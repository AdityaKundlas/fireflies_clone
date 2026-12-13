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

    # AskFred LLM configuration (backend-only, never exposed to frontend)
    LLM_API_KEY: str = ""
    LLM_BASE_URL: str = "https://generativelanguage.googleapis.com/v1beta/openai"
    LLM_MODEL: str = "gemini-3.5-flash-lite"
    LLM_TIMEOUT_SECONDS: float = 20.0
    LLM_MAX_OUTPUT_TOKENS: int = 1024

    # AskFred public-deployment safeguards (single-instance in-memory limits)
    # Conservative defaults stay safely within typical free-tier ~15 RPM limits;
    # adjust in production to match the exact RPM shown in Google AI Studio.
    ASKFRED_RATE_LIMIT_PER_CLIENT_PER_MINUTE: int = 10
    ASKFRED_RATE_LIMIT_GLOBAL_PER_MINUTE: int = 12
    ASKFRED_MAX_CONCURRENT_REQUESTS: int = 4
    ASKFRED_MAX_CONTEXT_CHARS: int = 24000
    ASKFRED_MAX_REQUEST_BYTES: int = 16384
    TRUST_PROXY_HEADERS: bool = False

    @property
    def has_llm_api_key(self) -> bool:
        return bool(self.LLM_API_KEY and self.LLM_API_KEY.strip())

    @property
    def cors_origins(self) -> list[str]:
        origins = [
            origin.strip().rstrip("/")
            for origin in self.FRONTEND_URL.split(",")
            if origin.strip()
        ]
        if self.ENVIRONMENT == "development":
            for local_origin in ("http://localhost:3000", "http://127.0.0.1:3000"):
                if local_origin not in origins:
                    origins.append(local_origin)
        return origins


@lru_cache
def get_settings() -> Settings:
    return Settings()
