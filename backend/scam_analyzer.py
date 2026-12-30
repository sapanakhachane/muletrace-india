"""
Explainable scam call/message classifier for contextual investigation support.
Operates strictly on synthetic/user-entered demo text — never scrapes or stores private messages/phones.
"""
from __future__ import annotations

import re
from typing import Dict, List


CATEGORY_RULES = {
    "Fake Job Scam": {
        "keywords": [
            ("part-time", 18), ("work from home", 16), ("rate hotels", 22), ("prepaid task", 24),
            ("daily income", 16), ("earn rs", 16), ("telegram", 14), ("hr", 10),
            ("simple task", 16), ("like videos", 20), ("youtube task", 20), ("job offer", 14),
            ("share your bank account", 26), ("receive client", 22), ("commission", 14),
        ],
        "action": (
            "Do not share bank/UPI details or perform prepaid tasks. Verify employers independently "
            "via official corporate websites. Preserve message screenshots if reporting to cybercrime.gov.in (1930)."
        ),
    },
    "Commission-for-Transfer": {
        "keywords": [
            ("forward", 20), ("keep", 12), ("commission", 22), ("payment partner", 26),
            ("receive funds", 24), ("vendor id", 20), ("instant profit", 22), ("no kyc", 20),
            ("savings account", 14), ("mule", 24), ("transfer to our", 20), ("percent", 10),
            ("%", 10), ("immediately forward", 26),
        ],
        "action": (
            "High money-mule recruitment indicator. RBI warns against letting anyone use your account to "
            "receive or forward money for a fee. Stop contact immediately and notify your bank's fraud desk."
        ),
    },
    "Phishing Message": {
        "keywords": [
            ("kyc will expire", 26), ("account will be blocked", 26), ("click", 16),
            ("http://", 22), ("https://", 10), ("verify otp", 28), ("pan", 18),
            ("aadhaar", 18), ("suspended", 20), ("link", 12), ("update now", 18),
            (".invalid", 18), ("bit.ly", 22), ("dear customer", 12), ("hours", 10),
        ],
        "action": (
            "Do not click embedded links or enter OTP/PIN/KYC details. Banks never threaten instant "
            "blocking via SMS links. Open your bank app directly or call the official number on your card."
        ),
    },
    "Impersonation Scam": {
        "keywords": [
            ("officer", 20), ("cyber", 18), ("police", 22), ("cbi", 24), ("ed", 14),
            ("customs", 22), ("digital arrest", 32), ("parcel", 22), ("security deposit", 26),
            ("clearance account", 26), ("video call", 18), ("arrest", 22), ("rbi", 18),
            ("compliance desk", 22), ("refundable", 18), ("immediately", 10),
        ],
        "action": (
            "Indian law-enforcement agencies do NOT conduct 'digital arrests' or demand clearance deposits "
            "over calls/video. Disconnect immediately and report the synthetic/real incident on 1930."
        ),
    },
    "Suspicious Payment Request": {
        "keywords": [
            ("qr code", 24), ("collect request", 26), ("upi pin", 26), ("receive", 12),
            ("olx", 18), ("army", 22), ("courier", 16), ("advance payment", 20),
            ("approve within", 22), ("scan to receive", 28), ("enter pin", 26), ("refund", 14),
        ],
        "action": (
            "Remember: you NEVER need to enter your UPI PIN or scan a QR code to RECEIVE money. "
            "Decline unknown collect requests and verify buyers before handing over goods."
        ),
    },
}


def analyze_scam_message(text: str) -> Dict:
    cleaned = text.strip()
    lower = cleaned.lower()

    if len(cleaned) < 6:
        return {
            "category": "Insufficient Input",
            "risk_level": "Low",
            "risk_score": 5.0,
            "confidence": 0.0,
            "matched_signals": [],
            "explanation": "Please enter a sample synthetic message (at least a short sentence) for analysis.",
            "recommended_action": "Try one of the synthetic preset examples to test MuleTrace's classifier.",
            "category_breakdown": [],
            "privacy_notice": "Demo analysis runs locally on entered text only; no private messages or phone numbers are stored.",
        }

    scores: Dict[str, int] = {}
    hits: Dict[str, List[str]] = {}
    for cat, cfg in CATEGORY_RULES.items():
        cat_score = 0
        cat_hits = []
        for kw, weight in cfg["keywords"]:
            if kw in lower:
                cat_score += weight
                cat_hits.append(kw)
        scores[cat] = cat_score
        hits[cat] = cat_hits

    # Structural urgency / URL / money-amount heuristics
    has_url = bool(re.search(r"https?://\S+|www\.\S+", lower))
    has_urgency = any(w in lower for w in ["urgent", "immediately", "within 5", "2 hours", "expire", "last chance"])
    has_currency = bool(re.search(r"(rs\.?|₹|inr)\s?\d", lower))
    if has_url:
        scores["Phishing Message"] = scores.get("Phishing Message", 0) + 14
    if has_urgency and has_currency:
        top_so_far = max(scores, key=scores.get)
        if scores[top_so_far] > 0:
            scores[top_so_far] += 10

    sorted_cats = sorted(scores.items(), key=lambda x: x[1], reverse=True)
    top_cat, top_score = sorted_cats[0]

    total_hits = sum(scores.values())
    if top_score < 16:
        return {
            "category": "Benign / Low-Risk Text",
            "risk_level": "Low",
            "risk_score": round(min(18.0 + top_score * 0.8, 28.0), 1),
            "confidence": 82.0 if top_score == 0 else 64.0,
            "matched_signals": [],
            "explanation": "No strong recruitment, phishing, impersonation, or UPI-collect manipulation phrases were detected in this sample text.",
            "recommended_action": "Always remain cautious with unsolicited payment requests even when automated flags are low.",
            "category_breakdown": [
                {"category": c, "score": min(s, 100)} for c, s in sorted_cats
            ],
            "privacy_notice": "Demo analysis runs locally on entered text only; no private messages or phone numbers are stored.",
        }

    risk_score = round(min(max(top_score * 1.15 + (10 if has_urgency else 0) + (8 if has_url else 0), 38.0), 97.0), 1)
    risk_level = "High" if risk_score >= 70 else "Medium"
    confidence = round(min(max((top_score / max(total_hits, 1)) * 100.0 * 0.85 + 28.0, 52.0), 96.0), 1)

    matched = hits[top_cat][:]
    if has_url and "embedded URL" not in matched:
        matched.append("embedded URL")
    if has_urgency:
        matched.append("high-urgency language")
    if has_currency:
        matched.append("monetary lure / demand")

    explanation = (
        f"Pattern analysis indicates '{top_cat}' characteristics ({len(matched)} risk signals matched: "
        f"{', '.join(matched[:6])}). This contextual record can be attached to an investigation case only "
        "when lawfully consented — never auto-linked to a phone number or bank account."
    )

    return {
        "category": top_cat,
        "risk_level": risk_level,
        "risk_score": risk_score,
        "confidence": confidence,
        "matched_signals": matched,
        "explanation": explanation,
        "recommended_action": CATEGORY_RULES[top_cat]["action"],
        "category_breakdown": [
            {"category": c, "score": min(round(s * 1.1, 1), 100)} for c, s in sorted_cats
        ],
        "privacy_notice": "Synthetic/demo analysis only. Do not paste real private messages, Aadhaar, PAN, or bank credentials.",
    }
