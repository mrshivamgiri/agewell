"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Typed application settings for AGEWELL backend."""

    app_name: str = "AGEWELL API"
    app_version: str = "0.1.0"
    agewell_env: str = "development"
    agewell_api_host: str = "127.0.0.1"
    agewell_api_port: int = 8000
    agewell_cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    agewell_database_url: str = "sqlite:///./agewell.db"

    # AI provider settings remain strictly server-side (Phase 5).
    agewell_ai_provider: str = "gemini"
    gemini_api_key: str = ""
    groq_api_key: str = ""

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse comma-separated CORS origins cleanly."""
        return [
            origin.strip()
            for origin in self.agewell_cors_origins.split(",")
            if origin.strip()
        ]


@lru_cache
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
