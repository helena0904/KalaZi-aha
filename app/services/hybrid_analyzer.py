"""Consent-gated orchestration around local signals and optional LLM classification."""

from dataclasses import replace

from app.core.config import Settings
from app.schemas.analysis import (
    AbuseCategory,
    AnalysisRequest,
    ClassificationStatus,
    LLMClassification,
    LanguageLabel,
    Severity,
)
from app.services.analyzer import AnalyzerResult, RuleBasedAnalyzer
from app.services.llm_provider import (
    ClassifierProvider,
    OpenAICompatibleProvider,
    ProviderMalformedResponse,
    ProviderRefusal,
    ProviderUnavailable,
)
from app.services.preprocessing import detect_language, normalize_text
from app.services.privacy import redact_sensitive


def uncertain_result(language: LanguageLabel, method: str, version: str, message: str) -> AnalyzerResult:
    return AnalyzerResult(
        ClassificationStatus.UNCERTAIN,
        language,
        None,
        [],
        Severity.UNKNOWN,
        message,
        method,
        version,
        ["Manual reporting remains available."],
    )


class HybridAnalyzer:
    def __init__(self, settings: Settings, provider: ClassifierProvider | None = None):
        self.settings = settings
        self.rules = RuleBasedAnalyzer()
        self.provider = provider
        if self.provider is None and settings.ai_provider == "llm" and settings.llm_enabled:
            try:
                self.provider = OpenAICompatibleProvider(settings)
            except ProviderUnavailable:
                self.provider = None

    async def analyze(self, request: AnalysisRequest) -> tuple[AnalyzerResult, str]:
        normalized_text = normalize_text(request.text)
        normalized_context = normalize_text(request.context) if request.context else None
        language = detect_language(normalized_text, request.language_hint)
        local = replace(
            self.rules.analyze(normalized_text, request.language_hint),
            model_version=self.settings.model_version,
        )

        allowed = (
            self.settings.ai_provider == "llm"
            and self.settings.llm_enabled
            and request.external_processing_consent
            and self.provider is not None
        )
        if not allowed:
            # A selected but unavailable/disabled provider is explicitly attributed as local fallback.
            if self.settings.ai_provider == "llm" and request.external_processing_consent:
                local = replace(local, analysis_method="rule_based_fallback")
            return local, redact_sensitive(normalized_text)

        safe_text = redact_sensitive(normalized_text)
        safe_context = redact_sensitive(normalized_context) if normalized_context else None
        try:
            output = await self.provider.classify(safe_text, safe_context, language)
        except ProviderRefusal:
            refused = uncertain_result(language, "llm_refusal", self.provider.model, "The provider declined this classification; human review is needed.")
            return replace(refused, provider_status="refusal"), safe_text
        except ProviderMalformedResponse:
            fallback = replace(
                local,
                analysis_method="rule_based_fallback",
                explanation=local.explanation + " The provider response was invalid; this is a local fallback.",
                model_version=self.settings.model_version,
                provider_status="malformed_response",
            )
            return fallback, safe_text
        except ProviderUnavailable as exc:
            fallback = replace(
                local,
                analysis_method="rule_based_fallback",
                explanation=local.explanation + " The configured provider was unavailable; this is a local fallback.",
                model_version=self.settings.model_version,
                provider_status=exc.kind,
            )
            return fallback, safe_text
        except TimeoutError:
            fallback = replace(
                local,
                analysis_method="rule_based_fallback",
                explanation=local.explanation + " The configured provider timed out; this is a local fallback.",
                model_version=self.settings.model_version,
                provider_status="timeout",
            )
            return fallback, safe_text
        except Exception:
            # Do not surface provider internals or raw response data.
            fallback = replace(
                local,
                analysis_method="rule_based_fallback",
                explanation=local.explanation + " The provider response could not be used; this is a local fallback.",
                model_version=self.settings.model_version,
                provider_status="provider_error",
            )
            return fallback, safe_text

        result = self._from_llm(output, self.provider.model)
        if AbuseCategory.THREAT in local.categories:
            llm_dismisses_threat = (
                result.status != ClassificationStatus.POTENTIALLY_ABUSIVE
                or AbuseCategory.THREAT not in result.categories
            )
            if llm_dismisses_threat:
                result = uncertain_result(
                    result.language,
                    "llm+rules_conflict",
                    self.provider.model,
                    "A local threat pattern conflicts with the provider classification; the text needs human review.",
                )
                result = replace(
                    result,
                    categories=list(dict.fromkeys([*result.categories, AbuseCategory.THREAT])),
                )
        return result, safe_text

    @staticmethod
    def _from_llm(output: LLMClassification, model: str) -> AnalyzerResult:
        prohibited_action_terms = (
            "block", "ban", "punish", "approve", "enforce", "blacklist",
            "suspend", "terminate", "delete account", "remove account",
        )
        actions = [
            action for action in output.recommended_actions
            if not any(term in action.lower() for term in prohibited_action_terms)
        ]
        if output.severity in {Severity.HIGH, Severity.CRITICAL}:
            actions = [
                "If you believe there may be immediate danger, consider contacting trusted local emergency or support services.",
                "Preserve the original evidence securely and seek human review.",
                *actions,
            ][:5]
        if "Manual reporting remains available." not in actions:
            actions.append("Manual reporting remains available.")
        return AnalyzerResult(
            output.classification_status,
            output.language,
            output.is_abusive,
            output.categories,
            output.severity,
            redact_sensitive(output.explanation),
            "llm",
            model,
            [redact_sensitive(action) for action in actions],
            "success",
        )
