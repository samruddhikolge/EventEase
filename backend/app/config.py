
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Secret used to sign JWT tokens
    SECRET_KEY: str

    # JWT signing algorithm
    ALGORITHM: str = "HS256"

    # Token validity in minutes
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()
