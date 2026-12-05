"""Explicit local test configuration; never uses external provider credentials."""

import os

os.environ["APP_ENV"] = "development"
os.environ["SERVICE_AUTH_REQUIRED"] = "false"
os.environ["AI_PROVIDER"] = "rules"
os.environ["LLM_ENABLED"] = "false"
