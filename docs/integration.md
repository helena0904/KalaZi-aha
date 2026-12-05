# Backend integration contract

The AI service is independently deployed. It does not own authentication for users, accounts, incidents, community voting, or protection decisions. In the intended architecture the mobile application talks to the application backend; only that backend calls this service. Never place either the service API key or LLM API key in a mobile bundle.

## Authentication and endpoints

- `GET /health` is unauthenticated and returns only service status and provider mode.
- `POST /api/v1/analyze` requires `X-AI-Service-Key` when `SERVICE_AUTH_REQUIRED=true` (the production default). Configure a separate `SERVICE_API_KEY`; it is not the LLM provider credential. Missing/incorrect credentials return 401. If authentication is required but no key is configured, startup fails closed.
- Unauthenticated operation is permitted only with explicit `APP_ENV=development` and `SERVICE_AUTH_REQUIRED=false`. The supplied `.env.example` uses this local-only setting. Production requires HTTPS, private/restricted network access, and rate limiting at the application gateway.

## Request schema

Unknown fields are rejected. `content_type` is required.

| Field | Type | Required | Constraints |
|---|---|---:|---|
| `text` | string | yes | non-blank; maximum 10,000 chars (configurable lower service maximum) |
| `content_type` | enum | yes | `comment`, `direct_message`, `post`, `other` |
| `platform` | string/null | no | maximum 100 chars; not transmitted to the LLM |
| `context` | string/null | no | maximum 3,000 chars; send only the necessary context |
| `language_hint` | enum/null | no | `en`, `am`, `am-Latn`, `mixed`, `unknown` |
| `external_processing_consent` | boolean | no | defaults false; true only after explicit user consent |

The nine possible categories are `MISOGYNY`, `SEXUAL_HARASSMENT`, `THREAT`, `VICTIM_BLAMING`, `PERSONAL_ATTACK`, `DOXXING`, `UNWANTED_CONTACT`, `BLACKMAIL`, and `OTHER_ABUSE`. Severity is `none`, `low`, `medium`, `high`, `critical`, or `unknown`. Classification status is `potentially_abusive`, `non_abusive`, or `uncertain`.

## Success response

All analysis responses include `analysis_id`, `classification_status`, `language`, nullable `is_abusive`, `categories`, `severity`, `explanation`, `redacted_text`, `incident_summary`, `recommended_actions`, `requires_human_review`, `manual_reporting_allowed`, `analysis_method`, and `model_version`.

```json
{
  "analysis_id": "d6177fb8-7a38-41c7-a821-e8e559d9870f",
  "classification_status": "potentially_abusive",
  "language": "en",
  "is_abusive": true,
  "categories": ["THREAT"],
  "severity": "high",
  "explanation": "The submitted text contains a direct threat pattern.",
  "redacted_text": "I will find you and hurt you.",
  "incident_summary": "Submitted direct_message contains a potential threat signal.",
  "recommended_actions": ["Preserve the original evidence securely.", "Manual reporting remains available."],
  "requires_human_review": true,
  "manual_reporting_allowed": true,
  "analysis_method": "llm",
  "model_version": "configured-model-name"
}
```

## Uncertain and fallback responses

An uncertain result is not report rejection and is not a non-abusive finding:

```json
{
  "analysis_id": "d6177fb8-7a38-41c7-a821-e8e559d9870f",
  "classification_status": "uncertain",
  "language": "unknown",
  "is_abusive": null,
  "categories": [],
  "severity": "unknown",
  "explanation": "Language or context could not be determined; human review is recommended.",
  "redacted_text": "A synthetic ambiguous message.",
  "incident_summary": "Comment submitted for human review.",
  "recommended_actions": ["Manual reporting remains available."],
  "requires_human_review": true,
  "manual_reporting_allowed": true,
  "analysis_method": "llm_refusal",
  "model_version": "configured-model-name"
}
```

When the provider times out, rate-limits, refuses, has invalid credentials, or returns invalid output, the service returns a local result where possible. Fallback is explicitly identified:

```json
{
  "analysis_id": "d6177fb8-7a38-41c7-a821-e8e559d9870f",
  "classification_status": "uncertain",
  "is_abusive": null,
  "language": "en",
  "categories": [],
  "severity": "unknown",
  "explanation": "No supported pattern was detected by the local baseline; human review is recommended.",
  "redacted_text": "A synthetic ambiguous message.",
  "incident_summary": "Comment submitted for human review.",
  "recommended_actions": ["Manual reporting remains available."],
  "requires_human_review": true,
  "manual_reporting_allowed": true,
  "analysis_method": "rule_based_fallback",
  "model_version": "rules-v1"
}
```

Provider refusal uses `analysis_method: "llm_refusal"`; conflicting threat signals use `llm+rules_conflict`. Method and model version are important provenance fields.

## Validation, authentication and network errors

- `422`: invalid JSON/schema, blank or oversized text, invalid enum, or unknown request field.
- `413`: text exceeds the configured service maximum.
- `401`: missing/incorrect `X-AI-Service-Key`.
- Startup configuration error: authentication required but `SERVICE_API_KEY` is missing, or unauthenticated operation is requested outside explicit development mode.
- Provider network/timeout/rate-limit errors do not expose provider response bodies or submitted evidence; they produce an attributed fallback/uncertain analysis. Apply a backend timeout larger than `LLM_TIMEOUT_SECONDS` plus bounded retries. On service/network failure, preserve manual reporting independently.

## Example TypeScript backend call

This code belongs on the application backend. Load `AI_SERVICE_URL` and `AI_SERVICE_KEY` from server-side secret configuration; never send these values to the mobile client.

```ts
type AnalyzeInput = {
  text: string;
  content_type: "comment" | "direct_message" | "post" | "other";
  context?: string;
  language_hint?: "en" | "am" | "am-Latn" | "mixed" | "unknown";
  external_processing_consent?: boolean;
};

async function analyzeForIncident(input: AnalyzeInput) {
  const response = await fetch(`${process.env.AI_SERVICE_URL}/api/v1/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-AI-Service-Key": process.env.AI_SERVICE_KEY!,
    },
    body: JSON.stringify({
      ...input,
      // Set true only after recording the user's explicit external-processing consent.
      external_processing_consent: input.external_processing_consent === true,
    }),
    signal: AbortSignal.timeout(20_000),
  });

  if (!response.ok) {
    // Do not include the request body in logs/errors. Keep the app's manual-report flow available.
    throw new Error(`AI analysis unavailable (HTTP ${response.status})`);
  }
  const analysis = await response.json();
  // Map analysis_id, redacted_text, status, categories, severity, summary, explanation,
  // actions, method/version and review flags to preliminary Incident Card fields.
  // Never treat these as report approval, a community vote, or an account action.
  return analysis;
}
```

Map `redacted_text`, `incident_summary`, `explanation`, `classification_status`, `categories`, `severity`, `analysis_method`, and `model_version` to clearly labeled preliminary Incident Card information. Always preserve `manual_reporting_allowed` and display uncertainty/human-review state. Keep the original evidence only under the application's separate secure retention rules; this service does not persist it.

## Privacy/deployment

Only send necessary text/context; do not send reporter identity, account IDs, or Fayda information. Regex redaction is incomplete and is not anonymization. Review the external provider's retention terms before enabling live processing. Production also requires HTTPS, network restriction, gateway rate limits, secret rotation, and proxy/observability configuration that never records request or response bodies.
