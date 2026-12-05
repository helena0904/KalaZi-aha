"""Async OpenAI-compatible chat-completions provider with structured output."""

import asyncio
import json
from pathlib import Path
from typing import Protocol

import httpx
from pydantic import ValidationError

from app.core.config import Settings
from app.schemas.analysis import LLMClassification, LanguageLabel

PROMPT_PATH = Path(__file__).resolve().parents[1] / "prompts" / "multilingual_classifier.txt"


class ProviderError(Exception):
    """Base provider failure safe to handle without logging private data."""


class ProviderUnavailable(ProviderError):
    def __init__(
        self,
        message: str,
        kind: str = "provider_error",
        status_code: int | None = None,
        provider_code: str | int | None = None,
    ):
        super().__init__(message)
        self.kind = kind
        self.status_code = status_code
        self.provider_code = provider_code


class ProviderRefusal(ProviderError):
    pass


class ProviderMalformedResponse(ProviderError):
    pass


class ClassifierProvider(Protocol):
    model: str

    async def classify(self, text: str, context: str | None, language_hint: LanguageLabel) -> LLMClassification: ...


class OpenAICompatibleProvider:
    def __init__(self, settings: Settings, client: httpx.AsyncClient | None = None):
        if not (settings.llm_api_key and settings.llm_model and settings.llm_base_url):
            raise ProviderUnavailable("LLM provider configuration is incomplete", "missing_configuration")
        self.api_key = settings.llm_api_key
        self.model = settings.llm_model
        base_url = settings.llm_base_url.rstrip("/")
        self.endpoint = base_url if base_url.endswith("/chat/completions") else base_url + "/chat/completions"
        self.timeout = settings.llm_timeout_seconds
        self.max_retries = settings.llm_max_retries
        self.client = client
        self.system_prompt = PROMPT_PATH.read_text(encoding="utf-8")

    async def classify(self, text: str, context: str | None, language_hint: LanguageLabel) -> LLMClassification:
        user_data = json.dumps(
            {"submitted_text": text, "context": context, "language_hint": language_hint.value},
            ensure_ascii=False,
        )
        payload = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": self.system_prompt},
                {"role": "user", "content": user_data},
            ],
            "response_format": {
                "type": "json_schema",
                "json_schema": {
                    "name": "kaleziah_classification",
                    "strict": True,
                    "schema": LLMClassification.model_json_schema(),
                },
            },
            "temperature": 0,
        }

        for attempt in range(self.max_retries + 1):
            try:
                if self.client:
                    response = await self.client.post(
                        self.endpoint,
                        headers={"Authorization": f"Bearer {self.api_key}"},
                        json=payload,
                        timeout=self.timeout,
                    )
                else:
                    async with httpx.AsyncClient(timeout=self.timeout) as client:
                        response = await client.post(
                            self.endpoint,
                            headers={"Authorization": f"Bearer {self.api_key}"},
                            json=payload,
                        )
                if response.status_code == 408:
                    if attempt < self.max_retries:
                        await asyncio.sleep(min(0.15 * (attempt + 1), 0.5))
                        continue
                    provider_code, _ = self._provider_error_details(response)
                    raise ProviderUnavailable("LLM request timed out", "timeout", 408, provider_code) from None
                if response.status_code == 429 or response.status_code >= 500:
                    provider_code, _ = self._provider_error_details(response)
                    if attempt < self.max_retries:
                        await asyncio.sleep(min(0.15 * (attempt + 1), 0.5))
                        continue
                    kind = "rate_limited" if response.status_code == 429 else "provider_error"
                    raise ProviderUnavailable("LLM temporarily unavailable", kind, response.status_code, provider_code)
                if response.status_code >= 400:
                    provider_code, error_message = self._provider_error_details(response)
                    if response.status_code == 401:
                        kind = "authentication_error"
                    elif response.status_code == 403:
                        kind = "permission_error"
                    elif response.status_code == 400 and any(
                        token in f"{provider_code} {error_message}".lower()
                        for token in ("json_schema", "response_format", "structured output", "schema")
                    ):
                        kind = "unsupported_schema"
                    else:
                        kind = "invalid_request"
                    message = "LLM authentication failed" if kind == "authentication_error" else "LLM rejected the request"
                    raise ProviderUnavailable(message, kind, response.status_code, provider_code)
                response.raise_for_status()
                return self._parse_response(response.json())
            except ProviderError:
                raise
            except httpx.TimeoutException:
                if attempt < self.max_retries:
                    await asyncio.sleep(min(0.15 * (attempt + 1), 0.5))
                    continue
                raise ProviderUnavailable("LLM request timed out", "timeout") from None
            except httpx.NetworkError:
                if attempt < self.max_retries:
                    await asyncio.sleep(min(0.15 * (attempt + 1), 0.5))
                    continue
                raise ProviderUnavailable("LLM network request failed", "network_error") from None
            except httpx.HTTPStatusError:
                raise ProviderUnavailable("LLM rejected the request", "http_error") from None
            except (ValueError, KeyError, TypeError, ValidationError):
                raise ProviderMalformedResponse("LLM response was malformed") from None
        raise ProviderUnavailable("LLM unavailable")

    @staticmethod
    def _provider_error_details(response: httpx.Response) -> tuple[str | int | None, str]:
        """Extract only small fields needed for classification; never propagate raw bodies."""
        try:
            body = response.json()
        except ValueError:
            return None, ""
        error = body.get("error") if isinstance(body, dict) else None
        if isinstance(error, list):
            error = error[0] if error else None
        if isinstance(error, dict):
            return error.get("status", error.get("code")), str(error.get("message", ""))[:500]
        if isinstance(body, dict):
            return body.get("code"), str(body.get("message", ""))[:500]
        return None, ""

    @staticmethod
    def _parse_response(body: object) -> LLMClassification:
        try:
            choice = body["choices"][0]  # type: ignore[index]
            message = choice["message"]
            if message.get("refusal"):
                raise ProviderRefusal("LLM refused classification")
            content = message.get("content")
            if not isinstance(content, str) or not content.strip():
                raise ProviderMalformedResponse("LLM returned no structured content")
            return LLMClassification.model_validate_json(content)
        except ProviderError:
            raise
        except (ValueError, KeyError, IndexError, TypeError, ValidationError):
            raise ProviderMalformedResponse("LLM response failed schema validation") from None
