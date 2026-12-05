"""Minimal service-to-service API key authentication."""

import hmac

from fastapi import Header, HTTPException

from app.core.config import get_settings


def require_service_key(x_ai_service_key: str | None = Header(default=None, alias="X-AI-Service-Key")) -> None:
    settings = get_settings()
    if not settings.service_auth_required:
        # get_settings only permits this explicit bypass in development.
        return
    expected = settings.service_api_key
    if expected is None:
        # Configuration validation normally fails before requests are served.
        raise HTTPException(status_code=503, detail="Service authentication is unavailable")
    if x_ai_service_key is None or not hmac.compare_digest(
        expected.encode("utf-8"), x_ai_service_key.encode("utf-8")
    ):
        raise HTTPException(status_code=401, detail="Invalid or missing service credential")
