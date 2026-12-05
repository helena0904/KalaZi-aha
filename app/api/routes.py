"""Versioned analysis endpoints."""

from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException

from app.api.auth import require_service_key
from app.core.config import get_settings
from app.schemas.analysis import AnalysisRequest, AnalysisResponse, ClassificationStatus, Severity
from app.services.hybrid_analyzer import HybridAnalyzer
from app.services.privacy import redact_sensitive

router = APIRouter()


@router.post("/analyze", response_model=AnalysisResponse, dependencies=[Depends(require_service_key)])
async def analyze(request: AnalysisRequest) -> AnalysisResponse:
    settings = get_settings()
    if len(request.text) > settings.max_text_length:
        raise HTTPException(status_code=413, detail="Submitted text exceeds the configured maximum length")

    result, redacted_text = await HybridAnalyzer(settings).analyze(request)
    summary = (
        f"Submitted {request.content_type.value} contains a potential {', '.join(category.value.lower().replace('_', ' ') for category in result.categories)} signal."
        if result.status == ClassificationStatus.POTENTIALLY_ABUSIVE
        else f"{request.content_type.value.capitalize()} submitted for human review."
        if result.status == ClassificationStatus.UNCERTAIN
        else f"No supported abuse pattern identified in submitted {request.content_type.value}."
    )
    actions = result.recommended_actions or ["Manual reporting remains available."]
    if result.status != ClassificationStatus.NON_ABUSIVE and not result.recommended_actions:
        actions = [
            "Preserve the original evidence securely.",
            "Consider seeking support from a trusted person or relevant local service.",
            "Manual reporting remains available.",
        ]
    if result.severity in {Severity.HIGH, Severity.CRITICAL} and not result.recommended_actions:
        actions.insert(1, "Consider contacting trusted local emergency or support services if you believe there may be immediate danger.")

    return AnalysisResponse(
        analysis_id=str(uuid4()),
        classification_status=result.status,
        language=result.language,
        is_abusive=result.is_abusive,
        categories=result.categories,
        severity=result.severity,
        explanation=redact_sensitive(result.explanation),
        redacted_text=redact_sensitive(redacted_text),
        incident_summary=redact_sensitive(summary),
        recommended_actions=[redact_sensitive(action) for action in actions],
        requires_human_review=True,
        manual_reporting_allowed=True,
        analysis_method=result.analysis_method,
        model_version=result.model_version or settings.model_version,
    )
