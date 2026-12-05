# KALEZIAH — Her Voice AI/NLP service

Standalone FastAPI microservice for multilingual text triage. It returns a structured signal for an Incident Card; it never approves reports, decides community outcomes, blocks accounts, or performs enforcement. Human review and manual reporting remain available for every outcome.

## Quick start (offline rules mode)

Python 3.11+:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
uvicorn --env-file .env app.main:app --reload
```

macOS/Linux activation: `source .venv/bin/activate`. API base URL is `http://127.0.0.1:8000`; docs at `/docs`. Run tests: `pytest`.

Default `AI_PROVIDER=rules` and `LLM_ENABLED=false` keep all analysis local, require no key, and make no network requests.

## Optional OpenAI-compatible LLM

To enable provider calls, set `AI_PROVIDER=llm`, `LLM_ENABLED=true`, `LLM_API_KEY`, `LLM_MODEL`, and `LLM_BASE_URL` in `.env`, then restart the service. `LLM_TIMEOUT_SECONDS` controls request timeout and `LLM_MAX_RETRIES` is bounded to 0–3 and retries only transient timeout/network/429/5xx failures. `LLM_BASE_URL` is the API base (for example `https://api.openai.com/v1`); `/chat/completions` is appended unless already present. The configured model/provider must support the requested strict JSON Schema response format. The service does not downgrade to unstructured output; unsupported structured output produces an attributed local fallback. This repository has no live model configuration, so model support still requires an authorized smoke test.

The request must also include `"external_processing_consent": true`. Without all three conditions—provider selected, enabled/configured, and per-request consent—the service does not call an external model and uses local analysis. Provider errors return a clearly attributed `rule_based_fallback` or uncertain refusal result. Never use real evidence until provider retention, processing location, and contractual privacy terms have been reviewed.

## API

`GET /health` reports service status/provider selection and is unauthenticated. `POST /api/v1/analyze` accepts `text`, required `content_type` (`comment`, `direct_message`, `post`, `other`), and optional `platform`, `context`, `language_hint`, `external_processing_consent` (defaults false). Unrecognized fields are rejected. Production requires the distinct `X-AI-Service-Key` credential; see [`docs/integration.md`](docs/integration.md). Unauthenticated operation is only accepted with explicit `APP_ENV=development` and `SERVICE_AUTH_REQUIRED=false`.

```json
{
  "text": "I will find you and hurt you.",
  "content_type": "direct_message",
  "context": "A reply to a public post",
  "language_hint": "en",
  "external_processing_consent": false
}
```

Example response (UUID and wording are illustrative):

```json
{
  "analysis_id": "c33a2b88-9e6e-4f43-9642-da51c30c7b5b",
  "classification_status": "potentially_abusive",
  "language": "en",
  "is_abusive": true,
  "categories": ["THREAT"],
  "severity": "high",
  "explanation": "The submitted text includes a direct threat pattern.",
  "redacted_text": "I will find you and hurt you.",
  "incident_summary": "Submitted direct_message contains a potential threat signal.",
  "recommended_actions": ["Preserve the original evidence securely.", "Manual reporting remains available."],
  "requires_human_review": true,
  "manual_reporting_allowed": true,
  "analysis_method": "rule_based",
  "model_version": "rules-v1"
}
```

`analysis_method` distinguishes `rule_based`, `rule_based_fallback`, `llm`, `llm_refusal`, and `llm+rules_conflict`. LLM classifications use `model_version` from `LLM_MODEL`; fallback is identified as rules. Categories support multi-label results across MISOGYNY, SEXUAL_HARASSMENT, THREAT, VICTIM_BLAMING, PERSONAL_ATTACK, DOXXING, UNWANTED_CONTACT, BLACKMAIL, and OTHER_ABUSE. Language labels are `en`, `am`, `am-Latn`, `mixed`, and `unknown`.

## Architecture and safety

- `app/api` and `app/schemas`: request validation and stable response contract.
- `app/services/analyzer.py`: offline limited rule baseline; `hybrid_analyzer.py`: normalization, local signals, consent gate, fallback and conflict handling; `llm_provider.py`: async OpenAI-compatible structured-output transport.
- `app/prompts/multilingual_classifier.txt`: version-controlled system prompt, separate from untrusted submitted data.
- `app/services/privacy.py`: best-effort redaction of common emails, phone numbers, and social handles from submitted text/context before provider transmission and from generated user-facing text.
- No raw evidence or prompts are logged or persisted by the service. The LLM client sends only redacted submitted text, redacted context, and a language hint; it does not send platform or identity/account metadata.
- Regex redaction is incomplete, may miss variants or redact innocent text, and is not anonymization. Fayda or other government ID patterns and every form of personal data are not guaranteed to be detected. Provider retention policies and deployment/network logs must be reviewed before real-world use.
- The provider prompt treats all submitted text as untrusted data and asks for concise explanations, not hidden reasoning. Model output is schema validated and sensitive patterns are redacted before response. Output remains a triage signal, not a verified allegation or safety determination.
- Strong local threat-pattern disagreement with the model yields an uncertain, human-review result. An isolated contact is not labeled repeated unwanted contact by local rules.

## Evaluation

`data/evaluation_cases.jsonl` contains 69 synthetic, provisional examples (18 English, 17 Amharic script, 17 transliterated Amharic, 17 mixed). Labels must be reviewed by fluent human annotators before being treated as a gold set. They are not collected user data.

Run the reproducible local-only evaluation (no provider calls, even if credentials are configured). JSON and Markdown reports contain case IDs/labels only, not input text or context:

```powershell
python -m scripts.evaluate
python -m scripts.evaluate --dataset data/holdout_cases.jsonl --mode rules --json-out holdout.json --markdown-out holdout.md
```

Live evaluation is never run by pytest and requires explicitly selected mode, sample limit, and request budget. Check provider cost/rate limits before authorizing calls. Start with a small sample:

```powershell
python -m scripts.evaluate --mode llm --limit 4 --request-budget 8 --language en --concurrency 1 --interval-seconds 1
```

The report includes accuracy/macro precision/recall/F1, per-language and per-category measures, false-positive/negative IDs, expected uncertain labels versus model abstentions, coverage, severity agreement, refusals, provider errors/fallbacks, and average/p95 latency. Every result includes its denominator; provider failures are excluded from classification metrics. Category measures exclude uncertain outputs and report expected-category abstentions separately. These synthetic labels are provisional, not a reviewed benchmark.

## Demo

Runs synthetic cases locally without provider credentials or network calls:

```powershell
python -m scripts.demo --mode offline
```

To authorize a live demo, first configure the LLM, check provider budget/limits, and explicitly set `--mode llm --request-budget 20` (covers 10 examples plus one configured retry per example by default). The demo prints each result's method; fallback results remain marked as fallback. It also runs a separate clearly labeled local-only fallback example.

## Container

```powershell
docker build -t kaleziah-ai .
docker run --rm -p 8000:8000 --env-file .env -e APP_ENV=production -e SERVICE_AUTH_REQUIRED=true kaleziah-ai
```

Set a strong `SERVICE_API_KEY` in the local, Git-ignored `.env` before running the production container. The image uses a slim Python base and runs as a non-root user. Do not bake `.env` or credentials into the image.

## Backend/mobile integration

See [`docs/integration.md`](docs/integration.md) for a backend-to-service request flow and Incident Card mapping. The mobile app should submit evidence to its authorized application backend; the backend calls this independent microservice and applies its own access controls. Consent for external processing must be informed and explicit before the backend sets the consent flag.

## Known limitations / remaining work

Rules mode is intentionally narrow and not broad multilingual detection. The configured LLM/model structured-output compatibility has not been live-verified when credentials/model config are absent. Synthetic Amharic/transliteration labels need fluent annotation. Production integration still needs backend authentication/network controls, consent UX and policy, provider-retention review, and human review workflows outside this service. No database, mobile frontend, community voting, model training, or blocking integration is included.
## Repository overview

A hackathon project focused on technology and community impact. The AI/NLP microservice is documented above; the mobile companion prototype is under `mobile/`, and the backend implementation is under `kale-ziha-backend/`.

## Mobile companion prototype

The mobile app demonstrates filtering over its local sample feed, with per-item reveal,
quick-flag, and prefilled report handoff. Feed metadata is read-only and minimized for
handoff. Protection entries are cached locally and remain usable offline.

This repository does not include a browser extension, authorized social-platform
integration, or Member 3 backend endpoint. The app therefore reports **Offline · Cached**
instead of claiming a live connection; remote polling and live page scanning require
those integrations.
