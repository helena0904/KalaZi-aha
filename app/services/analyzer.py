"""Analyzer contract and intentionally limited local rule baseline."""

from dataclasses import dataclass
import re
from typing import Protocol

from app.schemas.analysis import (
    AbuseCategory,
    ClassificationStatus,
    LanguageLabel,
    Severity,
)
from app.services.preprocessing import detect_language


@dataclass(frozen=True)
class AnalyzerResult:
    status: ClassificationStatus
    language: LanguageLabel
    is_abusive: bool | None
    categories: list[AbuseCategory]
    severity: Severity
    explanation: str
    analysis_method: str
    model_version: str = "rules-v1"
    recommended_actions: list[str] | None = None
    provider_status: str | None = None


class Analyzer(Protocol):
    def analyze(self, text: str, language_hint: LanguageLabel | None = None) -> AnalyzerResult: ...


class RuleBasedAnalyzer:
    """Small pattern baseline; absence of a match is not proof of safety."""

    METHOD = "rule_based"
    THREATS = (
        "i will kill you", "i'll kill you", "i will hurt you", "i'll hurt you",
        "i will find you", "i am going to kill you", "i am going to hurt you",
        "i will not hurt you", "i will not kill you", "i will never hurt you",
    )
    AMHARIC_LATIN_THREATS = ("enantega", "eshetalew", "teferegn", "kill you")
    AMHARIC_LATIN_NEGATION = re.compile(
        r"\b(?:al|ay)[a-z]{3,}(?:shim|him)\b|\b(?:al|ay)\s+[a-z]{3,}(?:shim|him)\b"
    )
    NEGATIONS = ("not", "never", "don't", "do not", "won't", "will not", "wouldn't")
    BENIGN_PHRASES = (
        "hello", "hi there", "thank you", "thanks for your help", "have a nice day",
        "good morning", "good evening", "how are you",
    )

    def analyze(self, text: str, language_hint: LanguageLabel | None = None) -> AnalyzerResult:
        lower = text.lower()
        language = detect_language(text, language_hint)
        threat_found = any(pattern in lower for pattern in self.THREATS)
        amharic_signal = language in {LanguageLabel.AM_LATN, LanguageLabel.MIXED} and any(
            pattern in lower for pattern in self.AMHARIC_LATIN_THREATS
        )
        threat_found = threat_found or amharic_signal

        if threat_found:
            if amharic_signal and self.AMHARIC_LATIN_NEGATION.search(lower):
                return AnalyzerResult(
                    ClassificationStatus.UNCERTAIN, language, None, [AbuseCategory.THREAT], Severity.UNKNOWN,
                    "A threat-like transliterated phrase may contain Amharic negation; human review is needed.", self.METHOD,
                )
            preceding = lower[max(0, lower.find("kill") - 20):lower.find("kill") + 4] if "kill" in lower else lower[:50]
            negated = any(word in preceding for word in self.NEGATIONS)
            quoted = (
                '"' in text
                or ("“" in text and "”" in text)
                or ("‘" in text and "’" in text)
            )
            if negated:
                return AnalyzerResult(
                    ClassificationStatus.NON_ABUSIVE, language, False, [], Severity.NONE,
                    "A threat-like phrase was found with nearby negation; context may change this interpretation.", self.METHOD,
                )
            if quoted:
                return AnalyzerResult(
                    ClassificationStatus.UNCERTAIN, language, None, [AbuseCategory.THREAT], Severity.UNKNOWN,
                    "A threat-like phrase appears in quoted text; its speaker and context need human review.", self.METHOD,
                )
            return AnalyzerResult(
                ClassificationStatus.POTENTIALLY_ABUSIVE, language, True, [AbuseCategory.THREAT], Severity.HIGH,
                "The text contains a direct threat pattern. This limited rule-based signal is not a definitive finding.", self.METHOD,
            )

        if language == LanguageLabel.UNKNOWN:
            return AnalyzerResult(
                ClassificationStatus.UNCERTAIN, language, None, [], Severity.UNKNOWN,
                "Language or meaning could not be determined by the limited baseline; human review is recommended.", self.METHOD,
            )
        if any(phrase in lower for phrase in self.BENIGN_PHRASES):
            return AnalyzerResult(
                ClassificationStatus.NON_ABUSIVE, language, False, [], Severity.NONE,
                "The text matches a limited benign-message pattern and no supported abuse pattern was detected.", self.METHOD,
            )
        return AnalyzerResult(
            ClassificationStatus.UNCERTAIN, language, None, [], Severity.UNKNOWN,
            "No supported pattern was detected; the limited baseline cannot determine whether this content is abusive.", self.METHOD,
        )
