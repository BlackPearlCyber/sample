from pydantic_settings import BaseSettings
from pydantic import field_validator
from typing import Optional

class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/milk_distribution"
    SECRET_KEY: str = "milk-distribution-secret-key-2024"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    SUPER_ADMIN_EMAIL: str = "admin@milkdistribution.com"
    SUPER_ADMIN_PASSWORD: str = "Admin@123"
    CLOUDINARY_CLOUD_NAME: Optional[str] = None
    CLOUDINARY_API_KEY: Optional[str] = None
    CLOUDINARY_API_SECRET: Optional[str] = None
    SMTP_HOST: Optional[str] = None
    SMTP_PORT: Optional[int] = None
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None

    @field_validator("SMTP_PORT", mode="before")
    @classmethod
    def empty_smtp_port_to_none(cls, value):
        return None if value == "" else value

    class Config:
        env_file = ".env"

settings = Settings()
