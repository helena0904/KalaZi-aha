import os
import requests
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

URL = os.environ["SUPABASE_URL"]
PUB_KEY = os.environ["SUPABASE_PUBLISHABLE_KEY"]
API = "http://127.0.0.1:8000"


client_a = create_client(URL, PUB_KEY)
client_b = create_client(URL, PUB_KEY)

session_a = client_a.auth.sign_in_anonymously().session
session_b = client_b.auth.sign_in_anonymously().session

headers_a = {"Authorization": f"Bearer {session_a.access_token}"}
headers_b = {"Authorization": f"Bearer {session_b.access_token}"}

print("User A ID:", session_a.user.id)
print("User B ID:", session_b.user.id)

res1 = requests.post(
    f"{API}/signals/submit",
    json={"comment_text": "Women shouldn't speak on tech pages", "category": "misogyny", "ai_confidence": 0.92},
    headers=headers_a,
)
print("1. Initial submit:", res1.status_code, res1.json())
signal_id = res1.json()["signal_id"]

res2 = requests.post(
    f"{API}/signals/submit",
    json={"comment_text": "Women shouldn't speak on tech pages", "category": "misogyny", "ai_confidence": 0.92},
    headers=headers_a,
)
print("2. Duplicate check:", res2.status_code, res2.json())

res3 = requests.post(f"{API}/signals/{signal_id}/review", json={"status": "validated"}, headers=headers_b)
print("3. Validated:", res3.status_code, res3.json()["status"])

validated = client_b.table("threat_signals").select("id, content_hash, category, status").execute()
print("4. User B sees validated signals:", validated.data)

for i in range(11):
    r = requests.post(
        f"{API}/signals/submit",
        json={"comment_text": f"spam test comment {i}", "category": "other"},
        headers=headers_a,
    )
    if r.status_code == 429:
        print(f"5. Rate limiter triggered at request #{i + 1}: HTTP 429")
        break