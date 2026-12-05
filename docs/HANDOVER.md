# KALEZIAH AI Service — Backend Handover

This standalone FastAPI service returns advisory text-analysis results for preliminary Incident Card fields. It does not authenticate end users, store reports, vote, approve incidents, block accounts, or make protection decisions. Keep the mobile application connected to the application backend; only the backend should call this service.

## 1. Setup

Python 3.11+:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
uvicorn --env-file .env app.main:app --host 0.0.0.0 --port 8000
```

The example `.env` explicitly selects local development with service authentication disabled. Never use that setting outside a private local development environment. `.env` is Git-ignored.

## 2. Environment variables

| Variable | Purpose |
|---|---|
| `APP_ENV` | `development` or `production`; unauthenticated access is allowed only in development. |
| `SERVICE_AUTH_REQUIRED` | Defaults true. Set false only with `APP_ENV=development`. |
| `SERVICE_API_KEY` | Separate backend-to-AI-service credential; required when service auth is enabled. |
| `PORT` | Container port; defaults 8000. |
| `AI_PROVIDER` | `rules` (offline default) or `llm`. |
| `LLM_ENABLED` | Must be true before an LLM request can occur. |
| `LLM_API_KEY` | Provider credential; never give this to the application backend, mobile app, or frontend. |
| `LLM_MODEL` | Provider model name. Must support strict JSON Schema response format. |
| `LLM_BASE_URL` | OpenAI-compatible API base, e.g. `https://api.openai.com/v1`; the client appends `/chat/completions`. |
| `LLM_TIMEOUT_SECONDS` | Provider request timeout (default 12). |
| `LLM_MAX_RETRIES` | Bounded transient retries, 0–3 (default 1). |
| `MAX_TEXT_LENGTH` | Service request text limit (default 10,000). |

The provider credential and service credential are distinct. For an external provider call, the request must additionally set `external_processing_consent: true`. No live provider/model is currently configured in this checkout; model availability and structured-output compatibility require an authorized synthetic smoke test.

## 3. Authentication

In production set `APP_ENV=production`, `SERVICE_AUTH_REQUIRED=true`, and a strong `SERVICE_API_KEY` from the deployment secret manager. The analyze endpoint requires:

```http
X-AI-Service-Key: <server-side SERVICE_API_KEY>
```

The service compares credentials in constant time. A required but missing key prevents startup; a missing or incorrect request key returns 401. `GET /health` does not require a key and reveals no credentials. Do not log request bodies, response bodies, credentials, provider prompts, or provider responses. Production requires HTTPS, private/restricted network access, gateway rate limits, secret rotation, and an external provider retention/privacy review.

## 4. Endpoints

### `GET /health`

Returns service status and configured provider mode, without secrets:

```json
{"status":"ok","analysis_method":"rules"}
```

### `POST /api/v1/analyze`

Required `content_type`: `comment`, `direct_message`, `post`, or `other`. `text` is required and non-blank. Optional fields: `platform` (max 100 chars), `context` (max 3,000 chars), `language_hint`, and `external_processing_consent` (false by default). Unknown fields are rejected.

Language labels: `en`, `am`, `am-Latn`, `mixed`, `unknown`.

Abuse categories: `MISOGYNY`, `SEXUAL_HARASSMENT`, `THREAT`, `VICTIM_BLAMING`, `PERSONAL_ATTACK`, `DOXXING`, `UNWANTED_CONTACT`, `BLACKMAIL`, `OTHER_ABUSE`.

Severity: `none`, `low`, `medium`, `high`, `critical`, `unknown`. Status: `potentially_abusive`, `non_abusive`, `uncertain`.

Example request:

```json
{
  "text": "I will find you and hurt you.",
  "content_type": "direct_message",
  "context": "A reply to my public post",
  "language_hint": "en",
  "external_processing_consent": false
}
```

Example success response (illustrative):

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
  "analysis_method": "rule_based",
  "model_version": "rules-v1"
}
```

Example uncertain response:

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

Example provider-fallback response:

```json
{
  "analysis_id": "d6177fb8-7a38-41c7-a821-e8e559d9870f",
  "classification_status": "uncertain",
  "language": "en",
  "is_abusive": null,
  "categories": [],
  "severity": "unknown",
  "explanation": "No supported pattern was detected; this is a local fallback for human review.",
  "redacted_text": "A synthetic ambiguous message.",
  "incident_summary": "Comment submitted for human review.",
  "recommended_actions": ["Manual reporting remains available."],
  "requires_human_review": true,
  "manual_reporting_allowed": true,
  "analysis_method": "rule_based_fallback",
  "model_version": "rules-v1"
}
```

`analysis_method` identifies `rule_based`, `rule_based_fallback`, `llm`, `llm_refusal`, or `llm+rules_conflict`. Do not label fallback results as model predictions. Every result leaves manual reporting available.

## 5. API errors and caller behavior

- `401`: missing/incorrect `X-AI-Service-Key`; correct credentials and retry.
- `413`: text exceeds configured lower service maximum.
- `422`: invalid schema, blank text, invalid enum, text over schema max, or unknown fields. Error details omit submitted input.
- Provider timeout/rate-limit/network/auth/schema failure: the service generally returns an attributed local fallback or uncertain result with HTTP 200. Inspect `analysis_method`; preserve manual reporting.
- AI service/network unavailable: the backend should keep its manual-report path available and apply its own bounded retry/timeout policy. Do not log submitted text when recording errors.

## 6. PowerShell smoke request

Start the service using `.env` as described above. In local development auth is explicitly disabled by `.env.example`:

```powershell
$body = @{
  text = "I will find you and hurt you."
  content_type = "comment"
  external_processing_consent = $false
} | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:8000/api/v1/analyze" -ContentType "application/json" -Body $body
```

For a protected deployment, retrieve the service credential from the backend's secret store (do not paste it into frontend/mobile code or logs) and send it in `X-AI-Service-Key`. For example, if provisioned in the backend process environment:

```powershell
$headers = @{ "X-AI-Service-Key" = $env:SERVICE_API_KEY }
Invoke-RestMethod -Method Post -Uri "$env:AI_SERVICE_URL/api/v1/analyze" -Headers $headers -ContentType "application/json" -Body $body
```

## 7. Incident Card mapping

Use `analysis_id` for correlation. Map `redacted_text`, `incident_summary`, `explanation`, `classification_status`, `categories`, and `severity` to preliminary AI fields. Preserve `analysis_method`/`model_version` for provenance and show `requires_human_review`. Keep `manual_reporting_allowed` enabled even for `non_abusive` and `uncertain`. An AI result is not an approved report, voting outcome, fact finding, protection-list decision, or account action. This service does not persist original evidence; any secure original-evidence handling belongs to the application backend's separate retention design.

## 8. TypeScript backend example

```ts
type AnalyzeInput = {
  text: string;
  content_type: "comment" | "direct_message" | "post" | "other";
  context?: string;
  language_hint?: "en" | "am" | "am-Latn" | "mixed" | "unknown";
  external_processing_consent?: boolean;
};

export async function analyzeForIncident(input: AnalyzeInput) {
  const response = await fetch(`${process.env.AI_SERVICE_URL}/api/v1/analyze`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-AI-Service-Key": process.env.AI_SERVICE_KEY!,
    },
    body: JSON.stringify({
      ...input,
      external_processing_consent: input.external_processing_consent === true,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    // Do not include the submitted evidence in thrown errors or logs.
    throw new Error(`AI service returned HTTP ${response.status}`);
  }
  const analysis = await response.json();
  // Store/display advisory Incident Card fields only; retain manual reporting.
  return analysis;
}
```

`AI_SERVICE_KEY` is the service-to-service key. `LLM_API_KEY` stays only in the AI-service secret configuration. The mobile app calls the application backend and never receives either credential.

## 9. Demo and evaluation commands

```powershell
python -m scripts.demo --mode offline
python -m scripts.evaluate --mode rules
```

Live operations require credentials, explicit consent on each request, provider budget approval, and the explicit `llm` mode. Example small evaluation (budget must include retry attempts):

```powershell
python -m scripts.evaluate --mode llm --limit 4 --request-budget 8 --language en --concurrency 1 --interval-seconds 1
python -m scripts.demo --mode llm --request-budget 20
```

All cases are synthetic; evaluation labels are provisional pending fluent human annotation. Do not treat current rules or model outputs as validated performance.

## 10. Privacy and deployment requirements

Email/phone/handle regex redaction is incomplete, may miss sensitive content or redact innocent text, and is not anonymization. Do not include reporter identity, account IDs, or Fayda data. Review provider retention and processing terms before enabling external processing. Use HTTPS, restricted service networking, a gateway rate limit, secret rotation, and body-redaction in proxies/observability. Never log private messages, context, keys, prompts, or raw provider responses.
