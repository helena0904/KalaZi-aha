"""Environment-based service settings."""

from dataclasses import dataclass
import os


@dataclass(frozen=True)
class Settings:
    app_name: str = "Kaleziah AI Service"
    app_env: str = "development"
    analysis_method: str = "rule_based"
    model_version: str = "rules-v1"
    max_text_length: int = 10_000
    provider_timeout_seconds: float = 8.0
    ai_provider: str = "rules"
    llm_api_key: str | None = None
    llm_model: str | None = None
    llm_base_url: str | None = None
    llm_timeout_seconds: float = 12.0
    llm_max_retries: int = 1
    llm_enabled: bool = False
    service_api_key: str | None = None
    service_auth_required: bool = True


def get_settings(*, validate_service_auth: bool = True) -> Settings:
    settings = Settings(
        app_name=os.getenv("APP_NAME", "Kaleziah AI Service"),
        app_env=os.getenv("APP_ENV", "production").strip().lower(),
        analysis_method=os.getenv("ANALYSIS_METHOD", "rule_based").lower(),
        model_version=os.getenv("MODEL_VERSION", "rules-v1"),
        max_text_length=int(os.getenv("MAX_TEXT_LENGTH", "10000")),
        provider_timeout_seconds=float(os.getenv("PROVIDER_TIMEOUT_SECONDS", "8")),
        ai_provider=os.getenv("AI_PROVIDER", "rules").strip().lower(),
        llm_api_key=os.getenv("LLM_API_KEY") or None,
        llm_model=os.getenv("LLM_MODEL") or None,
        llm_base_url=os.getenv("LLM_BASE_URL", "https://api.openai.com/v1") or None,
        llm_timeout_seconds=float(os.getenv("LLM_TIMEOUT_SECONDS", "12")),
        llm_max_retries=int(os.getenv("LLM_MAX_RETRIES", "1")),
        llm_enabled=os.getenv("LLM_ENABLED", "false").strip().lower() in {"1", "true", "yes"},
        service_api_key=os.getenv("SERVICE_API_KEY") or None,
        service_auth_required=os.getenv("SERVICE_AUTH_REQUIRED", "true").strip().lower() in {"1", "true", "yes"},
    )
    if settings.ai_provider not in {"rules", "llm"}:
        raise ValueError("AI_PROVIDER must be rules or llm")
    if settings.max_text_length < 1 or settings.provider_timeout_seconds <= 0 or settings.llm_timeout_seconds <= 0:
        raise ValueError("Text length and timeout settings must be positive")
    if settings.llm_max_retries < 0 or settings.llm_max_retries > 3:
        raise ValueError("LLM_MAX_RETRIES must be between 0 and 3")
    if validate_service_auth and settings.service_auth_required and not settings.service_api_key:
        raise ValueError("SERVICE_API_KEY is required when SERVICE_AUTH_REQUIRED=true")
    if not settings.service_auth_required and settings.app_env != "development":
        raise ValueError("Unauthenticated service access is only allowed in APP_ENV=development")
    return settings
