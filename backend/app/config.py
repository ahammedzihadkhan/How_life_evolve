from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent
DEV_JWT_SECRET = "dev-local-secret-change-in-production-32chars"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Architecture v2 (PostgreSQL / Supabase / Redis / Compute / Media)
    database_url: str | None = None
    supabase_url: str | None = None
    supabase_jwks_url: str | None = None
    supabase_service_role_key: str | None = None
    supabase_jwt_secret: str | None = None
    redis_url: str | None = None
    media_base_url: str | None = None

    jwt_secret: str = DEV_JWT_SECRET
    app_env: str = "development"
    allow_demo_switch: bool = False
    cors_origins: str = "*"

    port: int = 4000
    uploads_dir: str = str(BACKEND_DIR / "uploads")
    serve_static_dist: bool = False
    static_dist_dir: str = str(BACKEND_DIR.parent / "dist")
    paper_auto_refresh_enabled: bool = True
    paper_auto_refresh_seconds: int = 1800

    @property
    def is_production(self) -> bool:
        return self.app_env.strip().lower() == "production"

    @property
    def cors_origin_list(self) -> list[str]:
        raw = self.cors_origins.strip()
        if raw == "*" or not raw:
            if self.is_production:
                raise ValueError("CORS_ORIGINS cannot be '*' or empty in production.")
            return ["*"]
        origins = [item.strip() for item in raw.split(",") if item.strip()]
        if self.is_production and "*" in origins:
            raise ValueError("CORS_ORIGINS cannot include '*' in production.")
        return origins

    def effective_supabase_jwks_url(self) -> str | None:
        if self.supabase_jwks_url and self.supabase_jwks_url.strip():
            return self.supabase_jwks_url.strip()
        if self.supabase_url and self.supabase_url.strip():
            return f"{self.supabase_url.strip().rstrip('/')}/auth/v1/.well-known/jwks.json"
        return None


settings = Settings()
