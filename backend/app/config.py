"""
All settings come from environment variables (set in Railway's dashboard
for production, or a local .env file for development). Nothing here should
be hardcoded per-environment.
"""
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # App
    ENV: str = "development"
    FRONTEND_URL: str = "http://localhost:3000"

    # Database. Railway provides DATABASE_URL for its Postgres add-on.
    # Falls back to a local SQLite file for development.
    DATABASE_URL: str = "sqlite+aiosqlite:///./local_dev.db"

    # Auth
    JWT_SECRET: str = "dev-only-change-me"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 60 * 24 * 14  # 14 days

    # The one OpenAI key the whole app uses for every image and voice
    # generation. Set this in the backend's environment variables (Railway
    # Variables tab, or backend/.env locally). Required for real use.
    OPENAI_API_KEY: str | None = None

    # File storage (S3-compatible). If not set, files are kept on local disk
    # under ./storage -- fine for local dev, NOT durable on Railway.
    S3_ENDPOINT_URL: str | None = None
    S3_REGION: str = "auto"
    S3_BUCKET: str | None = None
    S3_ACCESS_KEY_ID: str | None = None
    S3_SECRET_ACCESS_KEY: str | None = None
    S3_PUBLIC_URL_BASE: str | None = None  # e.g. custom CDN domain, if any

    @property
    def uses_s3(self) -> bool:
        return bool(self.S3_BUCKET and self.S3_ACCESS_KEY_ID and self.S3_SECRET_ACCESS_KEY)


@lru_cache
def get_settings() -> Settings:
    return Settings()
