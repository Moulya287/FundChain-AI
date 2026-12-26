
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import joblib
import hashlib
import os
from pathlib import Path
from dotenv import load_dotenv
from eth_account import Account
from eth_account.messages import encode_defunct
from web3 import Web3

# ==========================================
# 1. TRAIN THE TWO AI MODELS
# ==========================================
print("Training AI Models...")

# Model 1: Success Prediction (Existing logic)
np.random.seed(42)
data_success = []
labels_success = []
for _ in range(2000):
    progress = np.random.uniform(0, 100)
    days_left = np.random.randint(0, 30)
    backers = np.random.randint(1, 50)
    goal = np.random.uniform(0.5, 10.0)
    label = 1 if (progress > 50 and backers > 5) else 0
    data_success.append([progress, days_left, backers, goal])
    labels_success.append(label)

X_success = pd.DataFrame(data_success, columns=['progress', 'days_left', 'backers', 'goal'])
y_success = pd.Series(labels_success)
model_success = RandomForestClassifier(n_estimators=50, max_depth=8, random_state=42)
model_success.fit(X_success, y_success)
joblib.dump(model_success, 'success_model.joblib')

# Model 2: Oracle Trust Model (New logic)
data_oracle = []
labels_oracle = []
for _ in range(2000):
    milestone_num = np.random.randint(1, 5)
    days_taken = np.random.randint(1, 30)
    prev_trust = np.random.uniform(0, 100)
    score = 100 - (days_taken * 2) + (prev_trust * 0.5)
    label = 1 if score > 50 else 0
    data_oracle.append([milestone_num, days_taken, prev_trust])
    labels_oracle.append(label)

X_oracle = pd.DataFrame(data_oracle, columns=['milestone_num', 'days_taken', 'prev_trust'])
y_oracle = pd.Series(labels_oracle)
model_oracle = RandomForestClassifier(n_estimators=50, max_depth=6, random_state=42)
model_oracle.fit(X_oracle, y_oracle)
joblib.dump(model_oracle, 'oracle_model.joblib')

print("Both models trained and saved!")

# ==========================================
# 2. SET UP FASTAPI & ORACLE KEYS
# ==========================================
app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["https://fund-chain-ai.vercel.app"], allow_methods=["*"], allow_headers=["*"])

# Load Oracle credentials securely from .env
load_dotenv(Path(__file__).resolve().parent / ".env")

ORACLE_PRIVATE_KEY = os.getenv("ORACLE_PRIVATE_KEY")

if not ORACLE_PRIVATE_KEY:
    raise ValueError("ORACLE_PRIVATE_KEY not found in environment")

oracle_account = Account.from_key(ORACLE_PRIVATE_KEY)
ORACLE_ADDRESS = oracle_account.address

class CampaignData(BaseModel):
    progress: float
    days_left: int
    backers: int
    goal: float

class OracleRequest(BaseModel):
    campaign_id: int
    milestone_id: int
    evidence_url: str
    prev_trust_score: float = 50.0

# ==========================================
# 3. API ENDPOINTS
# ==========================================

@app.post("/predict_success")
def predict_success(data: CampaignData):
    model = joblib.load('success_model.joblib')
    features = [[data.progress, data.days_left, data.backers, data.goal]]
    prob = model.predict_proba(features)[0][1] * 100
    return {"probability": round(prob, 2)}

@app.post("/oracle_decision")
def oracle_decision(data: OracleRequest):
    model = joblib.load('oracle_model.joblib')

    proof = data.evidence_url.lower()

    # ── DETERMINISTIC PRE-CHECKS ──
    if len(proof) < 15:
        return {
            "decision": "REJECT",
            "trust_score": 0,
            "signature": "",
            "evidence_hash": "0x" + "0" * 64,
            "reason": "Proof is too short. Please provide at least 15 characters."
        }

    valid_keywords = ["install", "test", "water", "quality", "passed", "completed", "finished", "school", "unit", "filter", "safety", "check", "build", "purchase"]
    matches = sum(1 for word in valid_keywords if word in proof)
    if matches < 2:
        return {
            "decision": "REJECT",
            "trust_score": 15,
            "signature": "",
            "evidence_hash": "0x" + "0" * 64,
            "reason": "Proof text does not match milestone requirements."
        }

    # ── DYNAMIC TRUST SCORE (Random Forest) ──
    features = [[data.milestone_id, 5, data.prev_trust_score]]
    decision = model.predict(features)[0]
    trust_score = model.predict_proba(features)[0][1] * 100

    # ── FINAL DECISION & SIGNING ──
    if decision == 1 and trust_score > 40:
        evidence_hash_hex = hashlib.sha256(data.evidence_url.encode()).hexdigest()
        evidence_hash_bytes32 = "0x" + evidence_hash_hex
        message_text = f"APPROVE:{data.campaign_id}:{data.milestone_id}:{evidence_hash_hex}"
        signed_message = Account.sign_message(encode_defunct(text=message_text), private_key=ORACLE_PRIVATE_KEY)

        return {
            "decision": "APPROVE",
            "trust_score": round(trust_score, 2),
            "signature": "0x" + signed_message.signature.hex(),
            "evidence_hash": evidence_hash_bytes32,
            "reason": "AI verified proof. Signing Escrow Release."
        }
    else:
        return {
            "decision": "REJECT",
            "trust_score": round(max(0, trust_score - 20), 2),
            "signature": "",
            "evidence_hash": "0x" + "0" * 64,
            "reason": "AI Trust score too low based on campaign history."
        }
