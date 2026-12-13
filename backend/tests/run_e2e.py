"""Run Playwright E2E suite against an isolated test DB and clean child processes."""

import os
from pathlib import Path
import subprocess
import sys
import time
import urllib.request

from alembic import command
from alembic.config import Config


def _wait_for_url(url: str, timeout_s: float = 45.0) -> None:
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2.0) as resp:
                if resp.status < 500:
                    return
        except Exception:
            time.sleep(0.5)
    raise RuntimeError(f"Timed out waiting for {url}")


def _kill_tree(proc: subprocess.Popen) -> None:
    if proc.poll() is not None:
        return
    if os.name == "nt":
        subprocess.run(
            ["taskkill", "/PID", str(proc.pid), "/T", "/F"],
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            timeout=10,
        )
    else:
        proc.terminate()


def main() -> int:
    repo_root = Path(__file__).resolve().parents[2]
    backend_dir = repo_root / "backend"
    frontend_dir = repo_root / "frontend"
    if str(backend_dir) not in sys.path:
        sys.path.insert(0, str(backend_dir))

    e2e_db = backend_dir / "data" / "e2e_test.db"
    for suffix in ("", "-wal", "-shm"):
        p = Path(f"{e2e_db}{suffix}")
        if p.exists():
            p.unlink()

    db_url = f"sqlite:///{e2e_db.as_posix()}"
    os.environ["DATABASE_URL"] = db_url
    os.environ["FRONTEND_URL"] = "http://localhost:3010"
    os.environ["ENVIRONMENT"] = "development"
    os.environ["LLM_API_KEY"] = ""

    from app.core.config import get_settings

    get_settings.cache_clear()
    backend_env = dict(os.environ)

    alembic_cfg = Config(str(backend_dir / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(backend_dir / "alembic"))
    alembic_cfg.set_main_option("sqlalchemy.url", db_url)
    command.upgrade(alembic_cfg, "head")

    from app.database import create_app_engine
    from sqlalchemy.orm import sessionmaker
    from seeds.seed import seed_database

    engine = create_app_engine(db_url)
    Session = sessionmaker(autocommit=False, autoflush=False, bind=engine, expire_on_commit=False)
    with Session() as db:
        seed_database(db)
    engine.dispose()

    uvicorn_exe = backend_dir / ".venv" / "Scripts" / "uvicorn.exe"
    creation_flags = subprocess.CREATE_NEW_PROCESS_GROUP if os.name == "nt" else 0
    backend_proc = subprocess.Popen(
        [str(uvicorn_exe), "app.main:app", "--host", "127.0.0.1", "--port", "8010"],
        cwd=str(backend_dir),
        env=backend_env,
        stdin=subprocess.DEVNULL,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        creationflags=creation_flags,
    )

    frontend_env = {
        **os.environ,
        "NEXT_PUBLIC_API_URL": "http://127.0.0.1:8010/api/v1",
        "NEXT_DIST_DIR": ".next-e2e",
        "PLAYWRIGHT_HTML_OPEN": "never",
    }
    frontend_proc = subprocess.Popen(
        ["cmd.exe", "/c", "npx", "next", "dev", "--port", "3010"],
        cwd=str(frontend_dir),
        env=frontend_env,
        stdin=subprocess.DEVNULL,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        creationflags=creation_flags,
    )

    try:
        _wait_for_url("http://127.0.0.1:8010/health")
        _wait_for_url("http://localhost:3010/meetings")
        result = subprocess.run(
            ["cmd.exe", "/c", "npx", "playwright", "test"],
            cwd=str(frontend_dir),
            env=frontend_env,
        )
        return result.returncode
    finally:
        _kill_tree(frontend_proc)
        _kill_tree(backend_proc)


if __name__ == "__main__":
    sys.exit(main())
