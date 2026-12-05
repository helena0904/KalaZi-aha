import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import time
from typing import Literal
from urllib.parse import urlencode

import jwt as pyjwt
import httpx
import requests as http_requests
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from jwt.algorithms import RSAAlgorithm
from pydantic import BaseModel, Field
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address
from supabase import Client, create_client

load_dotenv()

SUPABASE_URL = os.environ["SUPABASE_URL"]
SUPABASE_SECRET_KEY = os.environ["SUPABASE_SECRET_KEY"]
FAYDA_HASH_SALT = os.getenv("FAYDA_HASH_SALT", "")
REVIEWER_SECRET = os.getenv("REVIEWER_SECRET", "")

FAYDA_CLIENT_ID = os.getenv("FAYDA_CLIENT_ID", "")
FAYDA_REDIRECT_URI = os.getenv("FAYDA_REDIRECT_URI", "")
FAYDA_AUTHORIZATION_ENDPOINT = os.getenv("FAYDA_AUTHORIZATION_ENDPOINT", "")
FAYDA_TOKEN_ENDPOINT = os.getenv("FAYDA_TOKEN_ENDPOINT", "")
FAYDA_USERINFO_ENDPOINT = os.getenv("FAYDA_USERINFO_ENDPOINT", "")
FAYDA_PRIVATE_KEY_B64 = os.getenv("FAYDA_PRIVATE_KEY", "")
FAYDA_EXPIRATION_TIME = int(os.getenv("FAYDA_EXPIRATION_TIME", "15"))
AI_SERVICE_URL = os.getenv("AI_SERVICE_URL", "http://127.0.0.1:8000").rstrip("/")
AI_SERVICE_KEY = os.getenv("AI_SERVICE_KEY", "")
AI_SERVICE_TIMEOUT_SECONDS = float(os.getenv("AI_SERVICE_TIMEOUT_SECONDS", "20"))
FAYDA_ALGORITHM = os.getenv("FAYDA_ALGORITHM", "RS256")
FAYDA_CLIENT_ASSERTION_TYPE = os.getenv(
    "FAYDA_CLIENT_ASSERTION_TYPE",
    "urn:ietf:params:oauth:client-assertion-type:jwt-bearer",
)

supabase_admin: Client = create_client(SUPABASE_URL, SUPABASE_SECRET_KEY)

limiter = Limiter(key_func=get_remote_address)
app = FastAPI(title="KALAZI’AHA Backend API")
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

pkce_store: dict[str, dict] = {}


def normalize_and_hash(text: str) -> tuple[str, str]:
    cleaned = re.sub(r"\s+", " ", text.strip().lower())
    digest = hashlib.sha256(cleaned.encode("utf-8")).hexdigest()
    snippet = cleaned[:120]
    return digest, snippet


def derive_pseudonymous_fayda_hash(raw_subject: str) -> str:
    if not FAYDA_HASH_SALT:
        raise HTTPException(status_code=503, detail="FAYDA_HASH_SALT is not configured")
    return hmac.new(
        FAYDA_HASH_SALT.encode("utf-8"),
        raw_subject.strip().encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def build_fayda_client_assertion() -> str:
    """Decode the Base64 JWK private key and sign an RS256 client_assertion JWT."""
    if not FAYDA_PRIVATE_KEY_B64:
        raise HTTPException(status_code=500, detail="FAYDA_PRIVATE_KEY is not configured")

    try:
        cleaned_b64 = "".join(FAYDA_PRIVATE_KEY_B64.split())
        padded_b64 = cleaned_b64 + "=" * (-len(cleaned_b64) % 4)
        jwk_json = base64.b64decode(padded_b64).decode("utf-8")
        jwk_dict = json.loads(jwk_json)
        private_key = RSAAlgorithm.from_jwk(jwk_json)
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Invalid FAYDA_PRIVATE_KEY JWK in sandbox config: {exc}",
        ) from exc

    now = int(time.time())
    claims = {
        "iss": FAYDA_CLIENT_ID,
        "sub": FAYDA_CLIENT_ID,
        "aud": FAYDA_TOKEN_ENDPOINT,
        "iat": now,
        "exp": now + (FAYDA_EXPIRATION_TIME * 60),
        "jti": secrets.token_urlsafe(16),
    }
    headers = {"kid": jwk_dict["kid"]} if "kid" in jwk_dict else {}
    return pyjwt.encode(
        claims,
        private_key,
        algorithm=FAYDA_ALGORITHM,
        headers=headers,
    )
async def get_current_user(authorization: str | None = Header(default=None)) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing Bearer token")
    token = authorization.removeprefix("Bearer ").strip()
    try:
        user_resp = supabase_admin.auth.get_user(token)
        if not user_resp or not user_resp.user:
            raise HTTPException(status_code=401, detail="Invalid or expired session")
        return str(user_resp.user.id)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Authentication failed") from exc


class ProtectionModeUpdate(BaseModel):
    protection_mode: Literal["auto_shield", "manual_review", "off"]


class SignalSubmitRequest(BaseModel):
    comment_text: str = Field(min_length=2, max_length=2000)
    category: Literal[
        "misogyny",
        "victim_blaming",
        "sexual_harassment",
        "stereotype",
        "threat",
        "disguised_insult",
        "other",
    ] = "other"
    severity: Literal["low", "medium", "high"] = "medium"
    ai_confidence: float = Field(default=0.5, ge=0.0, le=1.0)


class SignalReviewRequest(BaseModel):
    status: Literal["validated", "rejected", "expired"]


class IncidentCardCreate(BaseModel):
    platform: str = Field(default="tiktok", max_length=50)
    content_url: str | None = Field(default=None, max_length=500)
    account_handle: str | None = Field(default=None, max_length=120)
    comment_text: str = Field(min_length=1, max_length=3000)
    ai_summary: str | None = Field(default=None, max_length=2000)
    category: str | None = Field(default=None, max_length=50)
    external_processing_consent: bool = False


class FaydaCallbackRequest(BaseModel):
    code: str
    state: str


# for the sake of checking if it works
@app.get("/health")
async def health():
    return {"status": "ok", "service": "KALAZI’AHA"}


# User Profile & Protection Mode
@app.get("/me")
async def get_my_profile(user_id: str = Depends(get_current_user)):
    res = (
        supabase_admin.table("user_profiles")
        .select("id, protection_mode, is_fayda_verified, trust_score, created_at")
        .eq("id", user_id)
        .single()
        .execute()
    )
    return res.data


@app.patch("/me/mode")
@limiter.limit("30/minute")
async def update_protection_mode(
    request: Request,
    payload: ProtectionModeUpdate,
    user_id: str = Depends(get_current_user),
):
    res = (
        supabase_admin.table("user_profiles")
        .update({"protection_mode": payload.protection_mode})
        .eq("id", user_id)
        .execute()
    )
    return res.data[0]


# VeriFayda 2.0 / eSignet OIDC Endpoints
@app.get("/auth/fayda/login-url")
@limiter.limit("10/minute")
async def get_fayda_login_url(
    request: Request,
    user_id: str = Depends(get_current_user),
):
    if not (FAYDA_AUTHORIZATION_ENDPOINT and FAYDA_CLIENT_ID and FAYDA_REDIRECT_URI):
        raise HTTPException(status_code=500, detail="VeriFayda config missing in .env")

    state = secrets.token_urlsafe(24)
    code_verifier = secrets.token_urlsafe(48)
    digest = hashlib.sha256(code_verifier.encode("ascii")).digest()
    code_challenge = base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")

    pkce_store[state] = {
        "code_verifier": code_verifier,
        "user_id": user_id,
        "expires_at": time.time() + 600,
    }

    params = {
        "response_type": "code",
        "client_id": FAYDA_CLIENT_ID,
        "redirect_uri": FAYDA_REDIRECT_URI,
        "scope": "openid",
        "state": state,
        "code_challenge": code_challenge,
        "code_challenge_method": "S256",
        "acr_values": "mosip:idp:acr:generated-code",
    }
    return {
        "authorization_url": f"{FAYDA_AUTHORIZATION_ENDPOINT}?{urlencode(params)}",
        "state": state,
    }


@app.post("/auth/fayda/callback")
@limiter.limit("10/minute")
async def complete_fayda_callback(
    request: Request,
    payload: FaydaCallbackRequest,
    user_id: str = Depends(get_current_user),
):
    entry = pkce_store.pop(payload.state, None)
    if not entry or entry["expires_at"] < time.time():
        raise HTTPException(status_code=400, detail="Invalid or expired OIDC state")
    if entry["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="OIDC state belongs to another session")

    client_assertion = build_fayda_client_assertion()

    token_res = http_requests.post(
        FAYDA_TOKEN_ENDPOINT,
        data={
            "grant_type": "authorization_code",
            "code": payload.code,
            "redirect_uri": FAYDA_REDIRECT_URI,
            "client_id": FAYDA_CLIENT_ID,
            "code_verifier": entry["code_verifier"],
            "client_assertion_type": FAYDA_CLIENT_ASSERTION_TYPE,
            "client_assertion": client_assertion,
        },
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        timeout=15,
    )
    if token_res.status_code != 200:
        raise HTTPException(
            status_code=401,
            detail=f"VeriFayda token exchange failed: {token_res.text}",
        )

    access_token = token_res.json().get("access_token")
    if not access_token:
        raise HTTPException(status_code=401, detail="No access_token returned by VeriFayda")

    userinfo_res = http_requests.get(
        FAYDA_USERINFO_ENDPOINT,
        headers={"Authorization": f"Bearer {access_token}"},
        timeout=15,
    )
    if userinfo_res.status_code != 200:
        raise HTTPException(status_code=401, detail="Failed to fetch VeriFayda userinfo")

    raw_sub = None
    content_type = userinfo_res.headers.get("content-type", "")
    if "application/json" in content_type:
        raw_sub = userinfo_res.json().get("sub")
    else:
        claims = pyjwt.decode(userinfo_res.text, options={"verify_signature": False})
        raw_sub = claims.get("sub")

    if not raw_sub:
        raise HTTPException(status_code=400, detail="Missing subject (sub) claim")

    pseudo_hash = derive_pseudonymous_fayda_hash(raw_sub)

    existing = (
        supabase_admin.table("user_profiles")
        .select("id")
        .eq("fayda_pseudo_hash", pseudo_hash)
        .neq("id", user_id)
        .execute()
    )
    if existing.data:
        raise HTTPException(
            status_code=409,
            detail="This Fayda ID is already linked to another contributor session",
        )

    updated = (
        supabase_admin.table("user_profiles")
        .update(
            {
                "is_fayda_verified": True,
                "fayda_pseudo_hash": pseudo_hash,
                "trust_score": 2.00,
            }
        )
        .eq("id", user_id)
        .execute()
    )

    return {
        "user_id": user_id,
        "is_fayda_verified": True,
        "trust_score": updated.data[0]["trust_score"],
        "message": "KALAZI’AHA contributor verified via VeriFayda OIDC (zero PII stored).",
    }


# Collective Threat Memory Signals
@app.post("/signals/submit")
@limiter.limit("10/minute")
async def submit_signal(
    request: Request,
    payload: SignalSubmitRequest,
    user_id: str = Depends(get_current_user),
):
    profile = (
        supabase_admin.table("user_profiles")
        .select("trust_score")
        .eq("id", user_id)
        .single()
        .execute()
    )
    trust_score = float(profile.data.get("trust_score", 1.0))
    if trust_score < 0.3:
        raise HTTPException(
            status_code=403,
            detail="Contributor trust score too low due to rejected reports",
        )

    content_hash, snippet = normalize_and_hash(payload.comment_text)

    existing = (
        supabase_admin.table("threat_signals")
        .select("id, status, confirmations_count")
        .eq("content_hash", content_hash)
        .execute()
    )

    if existing.data:
        signal = existing.data[0]
        signal_id = signal["id"]

        try:
            supabase_admin.table("signal_votes").insert(
                {
                    "signal_id": signal_id,
                    "contributor_id": user_id,
                    "verdict": "confirm",
                }
            ).execute()
        except Exception:
            return {
                "signal_id": signal_id,
                "status": signal["status"],
                "message": "Duplicate confirmation ignored",
            }

        new_count = signal["confirmations_count"] + 1
        updated = (
            supabase_admin.table("threat_signals")
            .update({"confirmations_count": new_count})
            .eq("id", signal_id)
            .execute()
        )
        return {
            "signal_id": signal_id,
            "status": updated.data[0]["status"],
            "confirmations_count": new_count,
        }

    inserted = (
        supabase_admin.table("threat_signals")
        .insert(
            {
                "content_hash": content_hash,
                "normalized_snippet": snippet,
                "category": payload.category,
                "severity": payload.severity,
                "ai_confidence": payload.ai_confidence,
                "status": "pending",
                "confirmations_count": 1,
                "submitted_by": user_id,
            }
        )
        .execute()
    )

    signal_id = inserted.data[0]["id"]
    supabase_admin.table("signal_votes").insert(
        {
            "signal_id": signal_id,
            "contributor_id": user_id,
            "verdict": "confirm",
        }
    ).execute()

    return {
        "signal_id": signal_id,
        "status": "pending",
        "confirmations_count": 1,
    }


@app.post("/signals/{signal_id}/review")
@limiter.limit("30/minute")
async def review_signal(
    request: Request,
    signal_id: str,
    payload: SignalReviewRequest,
    x_reviewer_secret: str | None = Header(default=None),
):
    if not REVIEWER_SECRET or not x_reviewer_secret or not hmac.compare_digest(x_reviewer_secret, REVIEWER_SECRET):
        raise HTTPException(status_code=403, detail="Reviewer authorization required")

    updated = (
        supabase_admin.table("threat_signals")
        .update({"status": payload.status})
        .eq("id", signal_id)
        .execute()
    )
    if not updated.data:
        raise HTTPException(status_code=404, detail="Signal not found")

    submitter_id = updated.data[0].get("submitted_by")
    if payload.status == "rejected" and submitter_id:
        sub_profile = (
            supabase_admin.table("user_profiles")
            .select("trust_score")
            .eq("id", submitter_id)
            .single()
            .execute()
        )
        new_score = max(0.0, float(sub_profile.data["trust_score"]) - 0.4)
        supabase_admin.table("user_profiles").update({"trust_score": new_score}).eq(
            "id", submitter_id
        ).execute()

    return updated.data[0]


# Private Incident Cards (Evidence Vault Sync)
@app.post("/incidents")
@limiter.limit("20/minute")
async def create_incident_card(
    request: Request,
    payload: IncidentCardCreate,
    user_id: str = Depends(get_current_user),
):
    # Send only the submitted comment and its explicit consent. The AI service
    # redacts supported sensitive patterns before any external model call.
    ai_summary = payload.ai_summary
    category = payload.category
    try:
        headers = {"X-AI-Service-Key": AI_SERVICE_KEY} if AI_SERVICE_KEY else {}
        async with httpx.AsyncClient(timeout=AI_SERVICE_TIMEOUT_SECONDS) as ai_client:
            ai_response = await ai_client.post(
                f"{AI_SERVICE_URL}/api/v1/analyze",
                headers=headers,
                json={
                    "text": payload.comment_text,
                    "content_type": "comment",
                    "external_processing_consent": payload.external_processing_consent,
                },
            )
        ai_response.raise_for_status()
        ai_result = ai_response.json()
        summary = ai_result.get("incident_summary")
        if isinstance(summary, str) and summary:
            ai_summary = summary[:2000]

        # Incident Cards have a single category field. Keep the first supported
        # AI label and never use the classification to reject or approve a report.
        category_map = {
            "MISOGYNY": "misogyny",
            "SEXUAL_HARASSMENT": "sexual_harassment",
            "THREAT": "threat",
            "VICTIM_BLAMING": "victim_blaming",
            "PERSONAL_ATTACK": "disguised_insult",
            "DOXXING": "other",
            "UNWANTED_CONTACT": "other",
            "BLACKMAIL": "threat",
            "OTHER_ABUSE": "other",
        }
        categories = ai_result.get("categories", [])
        if isinstance(categories, list):
            mapped = next((category_map.get(item) for item in categories if item in category_map), None)
            if mapped:
                category = mapped
    except (httpx.HTTPError, ValueError, TypeError):
        # AI is advisory; failures must not block a manually submitted report.
        pass

    inserted = (
        supabase_admin.table("incident_cards")
        .insert(
            {
                "user_id": user_id,
                "platform": payload.platform,
                "content_url": payload.content_url,
                "account_handle": payload.account_handle,
                "comment_text": payload.comment_text,
                "ai_summary": ai_summary,
                "category": category,
            }
        )
        .execute()
    )
    return inserted.data[0]


@app.get("/incidents")
async def list_incident_cards(user_id: str = Depends(get_current_user)):
    res = (
        supabase_admin.table("incident_cards")
        .select("*")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .execute()
    )
    return res.data
