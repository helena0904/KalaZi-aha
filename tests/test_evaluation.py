"""Checks the synthetic dataset shape and local metrics reporting."""

import asyncio
from collections import Counter
from pathlib import Path

import pytest

from scripts.demo import run_demo
from scripts.evaluate import evaluate, load_cases


def test_dataset_has_minimum_provisional_language_coverage():
    cases = load_cases(Path("data/evaluation_cases.jsonl"))
    counts = Counter(case["language"] for case in cases)
    assert len(cases) >= 60
    assert counts == {"en": 18, "am": 17, "am-Latn": 17, "mixed": 17}
    assert all(case["annotation_status"] == "provisional_synthetic_unreviewed" for case in cases)
    assert all({"id", "text", "context", "expected_classification", "expected_categories", "expected_severity", "rationale"} <= case.keys() for case in cases)


def test_evaluation_report_is_local_and_separates_uncertain_outcomes():
    cases = load_cases(Path("data/evaluation_cases.jsonl"))[:4]
    report = asyncio.run(evaluate(cases))
    assert report["mode"] == "offline_rules_only"
    assert report["dataset_count"] == 4
    assert report["provider_or_evaluation_failure_count"] == 0
    assert report["uncertain_count"] >= 0
    assert "macro_f1" in report["classification_metrics"]
    assert "average_latency_ms" in report
    assert "p95_latency_ms" in report


def test_holdout_set_is_separate_and_provisional():
    cases = load_cases(Path("data/holdout_cases.jsonl"))
    assert len(cases) == 12
    assert all(case["id"].startswith("hold-") for case in cases)
    assert all(case["annotation_status"] == "provisional_synthetic_unreviewed" for case in cases)


def test_live_evaluation_refuses_to_run_without_explicit_llm_configuration():
    with pytest.raises(ValueError, match="AI_PROVIDER=llm"):
        asyncio.run(evaluate(load_cases(Path("data/evaluation_cases.jsonl"))[:1], mode="llm"))


def test_offline_demo_covers_required_cases_without_external_calls():
    results = asyncio.run(run_demo("offline"))
    names = {row["demo_case"] for row in results}
    assert len(results) == 11
    assert "English misogyny" in names
    assert "Amharic-script misogyny" in names
    assert "Transliterated Amharic harassment" in names
    assert "Mixed-language abuse" in names
    assert "High-severity threat" in names
    assert "Benign gender-related statement" in names
    assert "Quoted abuse / counterspeech" in names
    assert "Ambiguous content" in names
    assert "Privacy redaction" in names
    assert "Prompt injection treated as untrusted content" in names
    assert results[-1]["analysis_method"] == "rule_based"
    assert all(row["manual_reporting_allowed"] for row in results)
    benign = next(row for row in results if row["demo_case"] == "Benign gender-related statement")
    assert benign["classification_status"] == "non_abusive"
    assert benign["manual_reporting_allowed"] is True
    redaction_case = next(row for row in results if row["demo_case"] == "Privacy redaction")
    assert "demo@example.org" not in redaction_case["redacted_text"]
