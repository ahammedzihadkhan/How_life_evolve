import mongomock
import pytest
from fastapi.testclient import TestClient

from app.main import create_app


@pytest.fixture()
def client(tmp_path):
    mongo_client = mongomock.MongoClient()
    db = mongo_client["howlifeevolves_test"]
    uploads_dir = tmp_path / "uploads"
    app = create_app(
        db_override=db,
        db_engine_override="mongomock",
        uploads_dir_override=uploads_dir,
        seed_on_startup=True,
    )
    with TestClient(app) as tc:
        yield tc
    mongo_client.close()
