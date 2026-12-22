from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List


class Settings(BaseSettings):
    app_env: str = "development"
    port: int = 8000
    cors_origins: str = "http://localhost:5173,http://localhost:8081,http://127.0.0.1:5173"
    firebase_service_account_path: str = "./firebase-service-account.json"
    firebase_project_id: str = ""
    openweather_api_key: str = ""
    model_confidence_threshold: float = 0.55

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
