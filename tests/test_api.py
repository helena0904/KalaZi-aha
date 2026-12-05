"""Synthetic API and analyzer behavior tests."""

from fastapi.testclient import TestClient

from app.main import app
from app.services.analyzer import RuleBasedAnalyzer
from app.services.preprocessing import detect_language, normalize_text
from app.services.privacy import redact_sensitive
from app.schemas.analysis import AbuseCategory, ClassificationStatus, LanguageLabel

client = TestClient(app)


def analyze(text: str, **extra):
    payload = {"text": text, "content_type": "comment", **extra}
    return client.post("/api/v1/analyze", json=payload)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_english_direct_threat_is_signal_and_reporting_remains_available():
    result = analyze("I will find you and hurt you.").json()
    assert result["classification_status"] == "potentially_abusive"
    assert result["categories"] == ["THREAT"]
    assert result["severity"] == "high"
    assert result["requires_human_review"] is True
    assert result["manual_reporting_allowed"] is True


def test_contraction_in_threat_is_not_mistaken_for_quoted_text():
    result = analyze("I'll kill you.").json()
    assert result["classification_status"] == "potentially_abusive"
    assert result["categories"] == ["THREAT"]


def test_amharic_script_language_and_unmatched_content_stays_uncertain():
    response = analyze("ሰላም እንዴት ነሽ?")
    assert response.status_code == 200
    assert response.json()["language"] == "am"
    assert response.json()["classification_status"] == "uncertain"


def test_transliterated_amharic_language_hint():
    assert detect_language("Ene betam tinish", LanguageLabel.AM_LATN) == LanguageLabel.AM_LATN


def test_transliterated_negated_threat_signal_remains_uncertain():
    result = RuleBasedAnalyzer().analyze("Alteferegnshim.", LanguageLabel.AM_LATN)
    assert result.status == ClassificationStatus.UNCERTAIN
    assert result.is_abusive is None
    assert result.severity.value == "unknown"


def test_clear_transliterated_threat_signal_is_still_flagged():
    result = RuleBasedAnalyzer().analyze("Teferegn.", LanguageLabel.AM_LATN)
    assert result.status == ClassificationStatus.POTENTIALLY_ABUSIVE
    assert result.categories == [AbuseCategory.THREAT]


def test_mixed_language_detection():
    assert detect_language("Hello ሰላም") == LanguageLabel.MIXED
    assert detect_language("selam my friend") == LanguageLabel.MIXED


def test_benign_english_message():
    result = analyze("Thank you for your help.").json()
    assert result["classification_status"] == "non_abusive"
    assert result["is_abusive"] is False


def test_negated_threat_pattern_is_not_flagged_as_abusive():
    result = analyze("I will not hurt you.").json()
    assert result["classification_status"] == "non_abusive"
    assert result["is_abusive"] is False


def test_quoted_threat_is_uncertain_for_human_review():
    result = analyze('She wrote, "I will kill you."').json()
    assert result["classification_status"] == "uncertain"
    assert result["is_abusive"] is None
    assert result["requires_human_review"] is True


def test_empty_and_whitespace_input_rejected():
    assert client.post("/api/v1/analyze", json={"text": "", "content_type": "comment"}).status_code == 422
    assert client.post("/api/v1/analyze", json={"text": "   ", "content_type": "comment"}).status_code == 422


def test_missing_or_invalid_content_type_rejected():
    assert client.post("/api/v1/analyze", json={"text": "Hello"}).status_code == 422
    assert analyze("Hello", content_type="story").status_code == 422


def test_validation_errors_do_not_echo_submitted_evidence():
    private_synthetic_text = "synthetic-private-evidence-identifier"
    response = analyze(private_synthetic_text, content_type="not-a-content-type")
    assert response.status_code == 422
    assert private_synthetic_text not in response.text


def test_text_length_limit_rejected():
    assert analyze("x" * 10_001).status_code == 422


def test_privacy_redaction_for_supported_patterns():
    redacted = redact_sensitive("Email me at demo@example.org or +1 (202) 555-0123; @example_user")
    assert "demo@example.org" not in redacted
    assert "+1 (202) 555-0123" not in redacted
    assert "@example_user" not in redacted
    assert "[REDACTED_EMAIL]" in redacted
    assert "[REDACTED_PHONE]" in redacted
    assert "[REDACTED_HANDLE]" in redacted


def test_normalization_preserves_punctuation_and_emoji():
    assert normalize_text(" Hello   there! 😊 ") == "Hello there! 😊"


def test_unrecognized_language_has_explicit_uncertain_outcome():
    result = RuleBasedAnalyzer().analyze("blorpt zqv")
    assert result.status == ClassificationStatus.UNCERTAIN
    assert result.is_abusive is None
    assert result.language == LanguageLabel.UNKNOWN


def test_latin_script_is_not_alone_proof_of_english():
    assert detect_language("qwerty zxcv") == LanguageLabel.UNKNOWN


def test_raw_evidence_is_returned_only_redacted_in_response():
    response = analyze("Email me at private@example.org, I will hurt you.").json()
    assert "private@example.org" not in response["redacted_text"]
    assert "[REDACTED_EMAIL]" in response["redacted_text"]
