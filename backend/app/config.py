from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    mongodb_uri: str = "mongodb://localhost:27017"
    mongodb_db_name: str = "howlifeevolves"
    use_mock_db: bool = False

    jwt_secret: str = "dev-local-secret-change-in-production-32chars"
    app_env: str = "development"
    allow_demo_switch: bool = True
    cors_origins: str = "*"

    port: int = 4000
    uploads_dir: str = str(BACKEND_DIR / "uploads")
    serve_static_dist: bool = False
    static_dist_dir: str = str(BACKEND_DIR.parent / "dist")
    seed_snapshot_path: str = str(BACKEND_DIR / "seed_data" / "snapshot.json")

    @property
    def cors_origin_list(self) -> list[str]:
        raw = self.cors_origins.strip()
        if raw == "*" or not raw:
            return ["*"]
        return [item.strip() for item in raw.split(",") if item.strip()]


settings = Settings()
