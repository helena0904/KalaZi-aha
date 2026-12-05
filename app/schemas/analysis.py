"""Validated API data contracts."""

from enum import Enum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class AbuseCategory(str, Enum):
    MISOGYNY = "MISOGYNY"
    SEXUAL_HARASSMENT = "SEXUAL_HARASSMENT"
    THREAT = "THREAT"
    VICTIM_BLAMING = "VICTIM_BLAMING"
    PERSONAL_ATTACK = "PERSONAL_ATTACK"
    DOXXING = "DOXXING"
    UNWANTED_CONTACT = "UNWANTED_CONTACT"
    BLACKMAIL = "BLACKMAIL"
    OTHER_ABUSE = "OTHER_ABUSE"


class LanguageLabel(str, Enum):
    EN = "en"
    AM = "am"
    AM_LATN = "am-Latn"
    MIXED = "mixed"
    UNKNOWN = "unknown"


class ClassificationStatus(str, Enum):
    POTENTIALLY_ABUSIVE = "potentially_abusive"
    NON_ABUSIVE = "non_abusive"
    UNCERTAIN = "uncertain"


class Severity(str, Enum):
    NONE = "none"
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"
    UNKNOWN = "unknown"


class ContentType(str, Enum):
    COMMENT = "comment"
    DIRECT_MESSAGE = "direct_message"
    POST = "post"
    OTHER = "other"


class AnalysisRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    text: Annotated[str, Field(min_length=1, max_length=10000)]
    platform: Annotated[str | None, Field(max_length=100)] = None
    content_type: ContentType
    context: Annotated[str | None, Field(max_length=3000)] = None
    language_hint: LanguageLabel | None = None
    external_processing_consent: bool = False

    @field_validator("text")
    @classmethod
    def text_must_not_be_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("text must contain non-whitespace characters")
        return value


class AnalysisResponse(BaseModel):
    analysis_id: str
    classification_status: ClassificationStatus
    language: LanguageLabel
    is_abusive: bool | None
    categories: list[AbuseCategory]
    severity: Severity
    explanation: str
    redacted_text: str
    incident_summary: str
    recommended_actions: list[str]
    requires_human_review: bool
    manual_reporting_allowed: bool
    analysis_method: str
    model_version: str


class LLMClassification(BaseModel):
    """Strict structured output contract returned by an LLM provider."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    classification_status: ClassificationStatus
    language: LanguageLabel
    is_abusive: bool | None
    categories: list[AbuseCategory] = Field(max_length=len(AbuseCategory))
    severity: Severity
    explanation: str = Field(min_length=1, max_length=500)
    recommended_actions: list[str] = Field(max_length=5)

    @model_validator(mode="after")
    def status_must_match_labels(self):
        if self.classification_status == ClassificationStatus.POTENTIALLY_ABUSIVE:
            if self.is_abusive is not True or not self.categories or self.severity in {Severity.NONE, Severity.UNKNOWN}:
                raise ValueError("potential abuse requires abusive=true, categories, and known severity")
        elif self.classification_status == ClassificationStatus.NON_ABUSIVE:
            if self.is_abusive is not False or self.categories or self.severity != Severity.NONE:
                raise ValueError("non-abusive output requires abusive=false, no categories, and severity none")
        elif self.is_abusive is not None or self.severity not in {Severity.UNKNOWN, Severity.NONE}:
            raise ValueError("uncertain output requires abusive=null and unknown or none severity")
        return self
