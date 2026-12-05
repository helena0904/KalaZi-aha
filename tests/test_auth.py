"""Service-to-service credential enforcement tests."""

import pytest
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.main import app

client = TestClient(app)


def test_dev_environment_allows_unauthenticated_local_request(monkeypatch):
    monkeypatch.setenv("APP_ENV", "development")
    monkeypatch.setenv("SERVICE_AUTH_REQUIRED", "false")
    monkeypatch.delenv("SERVICE_API_KEY", raising=False)
    response = client.post("/api/v1/analyze", json={"text": "Thank you for your help.", "content_type": "comment"})
    assert response.status_code == 200


def test_required_service_auth_rejects_missing_or_wrong_key(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("SERVICE_AUTH_REQUIRED", "true")
    monkeypatch.setenv("SERVICE_API_KEY", "synthetic-service-test-key")
    body = {"text": "Thank you for your help.", "content_type": "comment"}
    assert client.post("/api/v1/analyze", json=body).status_code == 401
    assert client.post("/api/v1/analyze", json=body, headers={"X-AI-Service-Key": "wrong-key"}).status_code == 401


def test_required_service_auth_accepts_correct_separate_service_key(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("SERVICE_AUTH_REQUIRED", "true")
    monkeypatch.setenv("SERVICE_API_KEY", "synthetic-service-test-key")
    response = client.post(
        "/api/v1/analyze",
        json={"text": "Thank you for your help.", "content_type": "comment"},
        headers={"X-AI-Service-Key": "synthetic-service-test-key"},
    )
    assert response.status_code == 200
    assert response.json()["manual_reporting_allowed"] is True


def test_production_cannot_disable_authentication(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("SERVICE_AUTH_REQUIRED", "false")
    monkeypatch.delenv("SERVICE_API_KEY", raising=False)
    with pytest.raises(ValueError, match="only allowed in APP_ENV=development"):
        get_settings()


def test_required_auth_fails_closed_without_service_credential(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("SERVICE_AUTH_REQUIRED", "true")
    monkeypatch.delenv("SERVICE_API_KEY", raising=False)
    with pytest.raises(ValueError, match="SERVICE_API_KEY is required"):
        get_settings()


def test_health_endpoint_does_not_require_or_expose_service_key(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("SERVICE_AUTH_REQUIRED", "true")
    monkeypatch.setenv("SERVICE_API_KEY", "synthetic-service-test-key")
    response = client.get("/health")
    assert response.status_code == 200
    assert "synthetic-service-test-key" not in response.text
