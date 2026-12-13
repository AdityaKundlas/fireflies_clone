"""Shared pytest fixtures using isolated temporary SQLite databases."""

from pathlib import Path

from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
import pytest
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings
from app.core.rate_limiter import ask_rate_limiter, provider_concurrency_limiter
from app.database import create_app_engine, get_db
from app.main import app


@pytest.fixture()
def db_and_client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    """Run real Alembic migrations on a temporary SQLite DB and yield (session_factory, TestClient)."""
    db_file = tmp_path / "test_api.db"
    db_url = f"sqlite:///{db_file}"
    monkeypatch.setenv("DATABASE_URL", db_url)
    # Never consume real external LLM quota in automated test runs
    monkeypatch.setenv("LLM_API_KEY", "")
    get_settings.cache_clear()
    ask_rate_limiter.reset()
    provider_concurrency_limiter.reset()

    backend_dir = Path(__file__).resolve().parents[1]
    alembic_cfg = Config(str(backend_dir / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(backend_dir / "alembic"))
    alembic_cfg.set_main_option("sqlalchemy.url", db_url)
    command.upgrade(alembic_cfg, "head")

    engine = create_app_engine(db_url)
    Session = sessionmaker(autocommit=False, autoflush=False, bind=engine, expire_on_commit=False)

    def _override_db():
        with Session() as session:
            yield session

    app.dependency_overrides[get_db] = _override_db
    try:
        with TestClient(app) as client:
            yield Session, client
    finally:
        app.dependency_overrides.clear()
        engine.dispose()
        get_settings.cache_clear()
