import os

import pytest
from fastapi.testclient import TestClient

from app.core.rate_limit import reset_rate_limiter
from app.main import create_app


@pytest.fixture(scope="session")
def live_pg_url() -> str:
    """These suites write rows, so they only run against a database named for testing."""
    url = os.getenv("TEST_DATABASE_URL")
    if not url:
        pytest.skip("TEST_DATABASE_URL is not set")
    return url


@pytest.fixture(autouse=True)
def fresh_rate_limits():
    reset_rate_limiter()
    yield
    reset_rate_limiter()


@pytest.fixture()
def client(tmp_path):
    app = create_app(seed_on_startup=False, uploads_dir_override=tmp_path / "uploads")
    with TestClient(app) as tc:
        yield tc
