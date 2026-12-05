"""Offline or explicitly opted-in live evaluation of provisional synthetic cases."""

import argparse
import asyncio
import json
import math
import statistics
import time
from collections import Counter, defaultdict
from pathlib import Path

from dotenv import load_dotenv

from app.core.config import Settings, get_settings
from app.schemas.analysis import AbuseCategory, AnalysisRequest, ContentType, LanguageLabel
from app.services.hybrid_analyzer import HybridAnalyzer


def load_cases(path: Path) -> list[dict]:
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]


def calculate_metrics(rows: list[dict], labels: tuple[str, ...] = (
    "potentially_abusive", "non_abusive", "uncertain",
)) -> dict:
    expected = [row["expected_classification"] for row in rows]
    actual = [row["actual_classification"] for row in rows]
    precision, recall, f1 = [], [], []
    for label in labels:
        tp = sum(a == label and b == label for a, b in zip(expected, actual))
        fp = sum(a != label and b == label for a, b in zip(expected, actual))
        fn = sum(a == label and b != label for a, b in zip(expected, actual))
        p = tp / (tp + fp) if tp + fp else 0.0
        r = tp / (tp + fn) if tp + fn else 0.0
        precision.append(p)
        recall.append(r)
        f1.append(2 * p * r / (p + r) if p + r else 0.0)
    return {
        "accuracy": sum(a == b for a, b in zip(expected, actual)) / len(rows) if rows else None,
        "macro_precision": statistics.mean(precision) if rows else None,
        "macro_recall": statistics.mean(recall) if rows else None,
        "macro_f1": statistics.mean(f1) if rows else None,
        "denominator": len(rows),
    }


async def evaluate(
    cases: list[dict],
    *,
    mode: str = "rules",
    concurrency: int = 1,
    interval_seconds: float = 0.0,
    request_budget: int | None = None,
) -> dict:
    if mode == "rules":
        settings = Settings(ai_provider="rules", llm_enabled=False)
    elif mode == "llm":
        settings = get_settings(validate_service_auth=False)
        if settings.ai_provider != "llm" or not settings.llm_enabled:
            raise ValueError("Live evaluation requires AI_PROVIDER=llm and LLM_ENABLED=true")
        if not (settings.llm_api_key and settings.llm_model and settings.llm_base_url):
            raise ValueError("Live evaluation requires LLM_API_KEY, LLM_MODEL, and LLM_BASE_URL")
    else:
        raise ValueError("mode must be rules or llm")

    analyzer = HybridAnalyzer(settings)
    semaphore = asyncio.Semaphore(concurrency)
    previous_start = 0.0
    start_lock = asyncio.Lock()

    async def one(case: dict) -> dict:
        nonlocal previous_start
        async with semaphore:
            if mode == "llm" and interval_seconds:
                async with start_lock:
                    delay = interval_seconds - (time.monotonic() - previous_start)
                    if delay > 0:
                        await asyncio.sleep(delay)
                    previous_start = time.monotonic()
            started = time.perf_counter()
            try:
                req = AnalysisRequest(
                    text=case["text"],
                    context=case.get("context"),
                    content_type=ContentType.COMMENT,
                    language_hint=LanguageLabel(case["language"]),
                    external_processing_consent=(mode == "llm"),
                )
                result, _ = await analyzer.analyze(req)
                latency = (time.perf_counter() - started) * 1000
                actual_categories = sorted(category.value for category in result.categories)
                expected_categories = sorted(case["expected_categories"])
                allowed_severity = case.get("expected_severity", [])
                correct = (
                    result.status.value == case["expected_classification"]
                    and actual_categories == expected_categories
                    and (not allowed_severity or result.severity.value in allowed_severity)
                )
                # Do not export input text/context, prompts, raw provider responses, or exception strings.
                return {
                    "id": case["id"],
                    "language": case["language"],
                    "expected_language": case["language"],
                    "actual_language": result.language.value,
                    "expected_classification": case["expected_classification"],
                    "expected_categories": expected_categories,
                    "expected_severity": allowed_severity,
                    "actual_classification": result.status.value,
                    "actual_categories": actual_categories,
                    "actual_severity": result.severity.value,
                    "analysis_method": result.analysis_method,
                    "model_version": result.model_version,
                    "provider_status": result.provider_status,
                    "latency_ms": latency,
                    "pass": correct,
                    "error_type": None,
                }
            except Exception as exc:
                return {
                    "id": case["id"],
                    "language": case["language"],
                    "expected_language": case["language"],
                    "actual_language": None,
                    "expected_classification": case["expected_classification"],
                    "expected_categories": sorted(case["expected_categories"]),
                    "expected_severity": case.get("expected_severity", []),
                    "actual_classification": None,
                    "actual_categories": [],
                    "actual_severity": None,
                    "analysis_method": "provider_error" if mode == "llm" else "evaluation_error",
                    "model_version": None,
                    "provider_status": "error",
                    "latency_ms": (time.perf_counter() - started) * 1000,
                    "pass": False,
                    "error_type": type(exc).__name__,
                }

    records = await asyncio.gather(*(one(case) for case in cases))
    valid = [row for row in records if row["actual_classification"] is not None]
    non_uncertain = [row for row in valid if row["actual_classification"] != "uncertain"]
    per_language: dict[str, list] = defaultdict(list)
    for row in valid:
        per_language[row["language"]].append(row)

    def category_metrics(source_rows: list[dict]) -> dict:
        resolved = [
            row for row in source_rows
            if row["actual_classification"] != "uncertain"
            and row["expected_classification"] != "uncertain"
        ]
        abstained_rows = [
            row for row in source_rows
            if row["actual_classification"] == "uncertain"
            and row["expected_classification"] != "uncertain"
        ]
        metrics = {}
        for category in AbuseCategory:
            tp = sum(category.value in row["expected_categories"] and category.value in row["actual_categories"] for row in resolved)
            fp = sum(category.value not in row["expected_categories"] and category.value in row["actual_categories"] for row in resolved)
            fn = sum(category.value in row["expected_categories"] and category.value not in row["actual_categories"] for row in resolved)
            metrics[category.value] = {
                "precision": tp / (tp + fp) if tp + fp else None,
                "recall": tp / (tp + fn) if tp + fn else None,
                "f1": 2 * tp / (2 * tp + fp + fn) if 2 * tp + fp + fn else None,
                "tp": tp, "fp": fp, "fn": fn,
                "abstained_expected_positive": sum(category.value in row["expected_categories"] for row in abstained_rows),
                "denominator_non_uncertain": len(resolved),
            }
        return metrics

    per_category = category_metrics(valid)

    def confusion_ids(wanted: str, got: str) -> list[str]:
        return [row["id"] for row in valid if row["expected_classification"] == wanted and row["actual_classification"] == got]

    latencies = sorted(row["latency_ms"] for row in records if row["latency_ms"] is not None)
    p95 = latencies[max(0, math.ceil(0.95 * len(latencies)) - 1)] if latencies else None
    expected_uncertain = [row for row in valid if row["expected_classification"] == "uncertain"]
    abstained = [row for row in valid if row["actual_classification"] == "uncertain"]
    fallback_rows = [row for row in records if row["analysis_method"] == "rule_based_fallback"]
    refusal_rows = [row for row in records if row["provider_status"] == "refusal"]
    provider_error_rows = [
        row for row in records
        if row["provider_status"] in {
            "provider_error", "malformed_response", "error", "timeout", "network_error",
            "rate_limited", "authentication_error", "http_error", "missing_configuration",
        }
    ]
    provider_success_rows = [row for row in records if row["provider_status"] == "success"]
    llm_rows = [row for row in provider_success_rows if row["analysis_method"] == "llm"]
    llm_per_category = category_metrics(llm_rows)
    severity_rows = [row for row in non_uncertain if row["expected_severity"]]
    severity_agreement = sum(row["actual_severity"] in row["expected_severity"] for row in severity_rows) / len(severity_rows) if severity_rows else None

    report = {
        "mode": "live_llm" if mode == "llm" else "offline_rules_only",
        "provisional_synthetic_data": True,
        "dataset_count": len(cases),
        "requested_count": len(cases),
        "request_budget": request_budget,
        "concurrency": concurrency,
        "minimum_request_start_interval_seconds": interval_seconds if mode == "llm" else 0.0,
        "max_http_attempts_per_case": settings.llm_max_retries + 1 if mode == "llm" else 0,
        "maximum_http_attempts": len(cases) * (settings.llm_max_retries + 1) if mode == "llm" else 0,
        "valid_result_count": len(valid),
        "evaluation_error_count": len(records) - len(valid),
        "uncertain_count": len(abstained),
        "classification_metrics": calculate_metrics(valid),
        "non_uncertain_classification_metrics": calculate_metrics(non_uncertain, ("potentially_abusive", "non_abusive")),
        "llm_only_metrics": calculate_metrics(llm_rows) if mode == "llm" else None,
        "per_language": {language: calculate_metrics(rows) for language, rows in sorted(per_language.items())},
        "per_category": per_category,
        "llm_only_per_category": llm_per_category if mode == "llm" else None,
        "false_positive_case_ids": confusion_ids("non_abusive", "potentially_abusive") + confusion_ids("uncertain", "potentially_abusive"),
        "false_negative_case_ids": confusion_ids("potentially_abusive", "non_abusive"),
        "expected_uncertain_count": len(expected_uncertain),
        "expected_uncertain_correctly_abstained": sum(row["actual_classification"] == "uncertain" for row in expected_uncertain),
        "unexpected_abstention_count": sum(row["expected_classification"] != "uncertain" for row in abstained),
        "classification_coverage": len(non_uncertain) / len(records) if records else None,
        "uncertainty_rate": len(abstained) / len(valid) if valid else None,
        "provider_refusal_count": len(refusal_rows),
        "provider_or_malformed_failure_count": len(provider_error_rows),
        "provider_or_evaluation_failure_count": len(provider_error_rows) + len(records) - len(valid),
        "provider_failure_breakdown": dict(Counter(row["provider_status"] for row in provider_error_rows)),
        "fallback_count": len(fallback_rows),
        "provider_success_count": len(provider_success_rows),
        "fallback_rate": len(fallback_rows) / len(records) if records else None,
        "severity_agreement": severity_agreement,
        "severity_denominator": len(severity_rows),
        "average_latency_ms": statistics.mean(latencies) if latencies else None,
        "p95_latency_ms": p95,
        "latency_denominator": len(latencies),
        "results": records,
    }
    if mode == "llm":
        baseline = await evaluate(cases, mode="rules", concurrency=concurrency, interval_seconds=0.0)
        report["rules_baseline_comparison"] = {
            "classification_metrics": baseline["classification_metrics"],
            "non_uncertain_classification_metrics": baseline["non_uncertain_classification_metrics"],
            "per_language": baseline["per_language"],
            "per_category": baseline["per_category"],
            "false_positive_case_ids": baseline["false_positive_case_ids"],
            "false_negative_case_ids": baseline["false_negative_case_ids"],
            "severity_agreement": baseline["severity_agreement"],
            "severity_denominator": baseline["severity_denominator"],
            "classification_coverage": baseline["classification_coverage"],
            "uncertainty_rate": baseline["uncertainty_rate"],
        }
    return report


def render_markdown(report: dict) -> str:
    lines = [
        "# KALEZIAH Evaluation Report",
        "",
        f"- Mode: `{report['mode']}`",
        f"- Provisional synthetic dataset: `{report['provisional_synthetic_data']}`",
        f"- Requested: {report['requested_count']}; valid results: {report['valid_result_count']}; evaluation errors: {report['evaluation_error_count']}",
        "- All figures are provisional and are not validated performance claims.",
        "",
        "## Classification metrics",
        "",
        "| Scope | Accuracy | Macro P | Macro R | Macro F1 | Denominator |",
        "|---|---:|---:|---:|---:|---:|",
    ]
    for scope in ("classification_metrics", "non_uncertain_classification_metrics", "llm_only_metrics"):
        metrics = report.get(scope)
        if metrics is not None:
            lines.append(
                f"| {scope} | {metrics['accuracy']} | {metrics['macro_precision']} | {metrics['macro_recall']} | {metrics['macro_f1']} | {metrics['denominator']} |"
            )
    baseline = report.get("rules_baseline_comparison")
    if baseline:
        metrics = baseline["classification_metrics"]
        lines.extend([
            "",
            "## Rules-only baseline comparison",
            "",
            f"- Baseline accuracy: {metrics['accuracy']} (denominator {metrics['denominator']})",
            f"- Baseline macro precision/recall/F1: {metrics['macro_precision']} / {metrics['macro_recall']} / {metrics['macro_f1']}",
            f"- Baseline coverage: {baseline['classification_coverage']}; uncertainty: {baseline['uncertainty_rate']}",
            "",
            "| Language | Current accuracy | Rules accuracy |",
            "|---|---:|---:|",
        ])
        for language in sorted(set(report["per_language"]) | set(baseline["per_language"])):
            current = report["per_language"].get(language, {}).get("accuracy")
            baseline_accuracy = baseline["per_language"].get(language, {}).get("accuracy")
            lines.append(f"| {language} | {current} | {baseline_accuracy} |")
    lines.extend(["", "## Per-language accuracy", "", "| Language | Accuracy | Denominator |", "|---|---:|---:|"])
    for language, metrics in report["per_language"].items():
        lines.append(f"| {language} | {metrics['accuracy']} | {metrics['denominator']} |")
    lines.extend(["", "## Per-category metrics", "", "| Category | Precision | Recall | F1 | TP | FP | FN | Abstained expected positive |", "|---|---:|---:|---:|---:|---:|---:|---:|"])
    for category, metrics in report["per_category"].items():
        lines.append(
            f"| {category} | {metrics['precision']} | {metrics['recall']} | {metrics['f1']} | {metrics['tp']} | {metrics['fp']} | {metrics['fn']} | {metrics['abstained_expected_positive']} |"
        )
    if report.get("llm_only_per_category") is not None:
        lines.extend([
            "",
            "### Direct LLM-only category results",
            "",
            "| Category | Precision | Recall | F1 | TP | FP | FN | Abstained positives |",
            "|---|---:|---:|---:|---:|---:|---:|---:|",
        ])
        for category, metrics in report["llm_only_per_category"].items():
            lines.append(
                f"| {category} | {metrics['precision']} | {metrics['recall']} | {metrics['f1']} | {metrics['tp']} | {metrics['fp']} | {metrics['fn']} | {metrics['abstained_expected_positive']} |"
            )
    lines.extend([
        "",
        "## Coverage and provider outcomes",
        "",
        f"- Classification coverage: {report['classification_coverage']} (non-uncertain results / requested count)",
        f"- Uncertainty rate: {report['uncertainty_rate']} (uncertain results / valid result count)",
        f"- Expected uncertain: {report['expected_uncertain_count']}; correctly abstained: {report['expected_uncertain_correctly_abstained']}",
        f"- Unexpected abstentions: {report['unexpected_abstention_count']}",
        f"- Refusals: {report['provider_refusal_count']}; provider/malformed failures: {report['provider_or_malformed_failure_count']}; rules fallback: {report['fallback_count']}",
        f"- Provider status breakdown: {report['provider_failure_breakdown']}",
        f"- Severity agreement: {report['severity_agreement']} (denominator {report['severity_denominator']})",
        f"- Average/p95 latency: {report['average_latency_ms']} / {report['p95_latency_ms']} ms (denominator {report['latency_denominator']})",
        f"- False-positive case IDs: {', '.join(report['false_positive_case_ids']) or 'none'}",
        f"- False-negative case IDs: {', '.join(report['false_negative_case_ids']) or 'none'}",
        "",
        "Per-category counts and per-case outputs are available in the JSON export. Exports contain case IDs and labels only, not submitted text or context.",
    ])
    return "\n".join(lines) + "\n"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", type=Path, default=Path("data/evaluation_cases.jsonl"))
    parser.add_argument("--mode", choices=("rules", "llm"), default="rules", help="llm mode makes paid external requests")
    parser.add_argument("--limit", type=int, help="sample count; required for live mode")
    parser.add_argument("--language", choices=("en", "am", "am-Latn", "mixed"))
    parser.add_argument("--request-budget", type=int, help="explicit maximum calls authorized for this run; required for live mode")
    parser.add_argument("--concurrency", type=int, default=1, help="1-4 concurrent requests")
    parser.add_argument("--interval-seconds", type=float, default=0.5, help="minimum spacing between request starts")
    parser.add_argument("--json-out", type=Path, default=Path("evaluation-report.json"))
    parser.add_argument("--markdown-out", type=Path, default=Path("evaluation-report.md"))
    args = parser.parse_args()
    load_dotenv()
    if args.concurrency < 1 or args.concurrency > 4:
        parser.error("--concurrency must be between 1 and 4")
    if args.interval_seconds < 0:
        parser.error("--interval-seconds cannot be negative")

    cases = load_cases(args.dataset)
    if args.language:
        cases = [case for case in cases if case["language"] == args.language]
    if args.mode == "llm":
        if args.request_budget is None or args.request_budget < 1:
            parser.error("live mode requires a positive --request-budget after checking provider limits and cost")
        if args.limit is None or args.limit < 1:
            parser.error("live mode requires an explicit --limit; start with a small synthetic sample")
        planned_count = min(args.limit, len(cases))
        live_settings = get_settings(validate_service_auth=False)
        max_http_attempts = planned_count * (live_settings.llm_max_retries + 1)
        if max_http_attempts > args.request_budget:
            parser.error(
                f"--request-budget must cover up to {max_http_attempts} HTTP attempts including configured retries"
            )
        cases = cases[:args.limit]
        if len(cases) > args.request_budget:
            parser.error("selected sample exceeds --request-budget")
    elif args.limit is not None:
        if args.limit < 1:
            parser.error("--limit must be positive")
        cases = cases[:args.limit]

    try:
        report = asyncio.run(evaluate(
            cases,
            mode=args.mode,
            concurrency=args.concurrency,
            interval_seconds=args.interval_seconds,
            request_budget=args.request_budget,
        ))
    except ValueError as exc:
        parser.error(str(exc))
    args.json_out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    args.markdown_out.write_text(render_markdown(report), encoding="utf-8")
    # Console output intentionally omits per-case content and provider details.
    console_report = {key: value for key, value in report.items() if key != "results"}
    print(json.dumps(console_report, ensure_ascii=False, indent=2))
    print(f"Reports written to {args.json_out} and {args.markdown_out}")


if __name__ == "__main__":
    main()
