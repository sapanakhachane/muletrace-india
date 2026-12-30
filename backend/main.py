"""
MuleTrace India — FastAPI Backend Server
Combines synthetic Indian-style transaction generation, Scikit-learn ML (Isolation Forest + Random Forest),
NetworkX graph analytics, contextual scam message analysis, KYC risk review, and SQLite audit persistence.
"""
from __future__ import annotations

from collections import defaultdict
from datetime import datetime
from typing import Dict, List, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

import db
from data_generator import generate_synthetic_dataset
from graph_engine import build_flow_layout, compute_graph_analytics
from ml_engine import MuleTraceMLEngine
from scam_analyzer import analyze_scam_message
from chatbot import SUPPORTED_LANGUAGES, generate_chat_reply


app = FastAPI(
    title="MuleTrace India API",
    description="AI-powered financial crime intelligence prototype using synthetic data.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# In-memory analytical state initialized deterministically at startup
# ---------------------------------------------------------------------------
STATE: Dict = {}


def _build_initial_alerts(
    accounts: List[Dict],
    node_metrics: Dict[str, Dict],
    clusters: List[Dict],
    combined_scores: Dict[str, float],
    tx_by_account: Dict[str, List[Dict]],
) -> List[Dict]:
    acc_map = {a["account_id"]: a for a in accounts}
    alerts: List[Dict] = []
    statuses = ["New", "Under Investigation", "New", "Escalated", "Reviewed", "Under Investigation", "New", "Cleared"]

    idx = 1
    # Cluster-linked high-priority alerts (hubs, cashouts, and lead mules)
    for c_i, c in enumerate(clusters):
        priority_ids = c["hubs"][:1] + c["cashouts"][:1] + c["mules"][:2]
        for p_i, aid in enumerate(priority_ids):
            if aid not in node_metrics:
                continue
            m = node_metrics[aid]
            acc = acc_map[aid]
            score = combined_scores.get(aid, m["graph_risk_score"])
            risk_lvl = "High" if score >= 70 else ("Medium" if score >= 40 else "Low")
            role_label = {
                "hub": "Collector Hub Activity",
                "cashout": "Exit Transfer Anomaly",
                "mule": "Rapid Pass-Through Mule Pattern",
            }.get(m["role_tag"], "Suspicious Network Link")
            evidence = [
                f"Rapid pass-through hops (< 35 min): {m['rapid_hops']}",
                f"Inbound / Outbound ratio: ₹{m['in_volume']:,.0f} → ₹{m['out_volume']:,.0f} (pass-through {m['pass_through_ratio']:.2f}×)",
                f"Connected to {m['connected_count']} accounts inside {c['cluster_id']}",
                f"Linked synthetic complaint context: {c['scam_ref']}",
            ]
            if acc["kyc_status"] in ("Mismatch Flag", "Escalated Review"):
                evidence.append(f"Mock KYC status: {acc['kyc_status']} (requires human check)")
            if m["in_cycle"]:
                evidence.append("Participates in directed circular transfer pattern")

            last_tx = max((t["timestamp"] for t in tx_by_account.get(aid, [])), default=c["start_time"])
            alerts.append({
                "alert_id": f"ALT-{2700 + idx}",
                "account_id": aid,
                "masked_id": acc["masked_id"],
                "cluster_id": c["cluster_id"],
                "category": role_label,
                "risk_level": risk_lvl,
                "risk_score": score,
                "detection_date": last_tx.replace("T", " "),
                "status": statuses[(idx - 1) % len(statuses)],
                "summary": (
                    f"Review recommended for {acc['masked_id']} ({acc['account_type']}, {acc['city']}): "
                    f"part of '{c['name']}' cluster showing {m['rapid_hops']} rapid onward hops. "
                    "Investigation lead only — not a guilt verdict."
                ),
                "evidence": evidence,
                "provenance": f"MuleTrace ML + NetworkX Graph Engine • Linked Demo Case {c['scam_ref']}",
                "assigned_to": "Priya Nair" if idx % 2 == 1 else "Aarav Deshmukh",
            })
            idx += 1

    # Add 4 standalone anomalous spike alerts (unclustered)
    normal_high = sorted(
        [m for m in node_metrics.values() if not m["cluster_id"]],
        key=lambda x: combined_scores.get(x["account_id"], 0),
        reverse=True,
    )[:4]
    for m in normal_high:
        aid = m["account_id"]
        score = round(max(combined_scores.get(aid, 52.0), 48.0), 1)
        alerts.append({
            "alert_id": f"ALT-{2700 + idx}",
            "account_id": aid,
            "masked_id": m["masked_id"],
            "cluster_id": None,
            "category": "Activity Baseline Deviation",
            "risk_level": "High" if score >= 70 else "Medium",
            "risk_score": score,
            "detection_date": "2026-12-29 11:20:00",
            "status": "Under Investigation" if idx % 2 == 0 else "New",
            "summary": (
                f"Account {m['masked_id']} showed sudden deviation from historical baseline without "
                "confirmed cluster membership. Queue for routine human verification."
            ),
            "evidence": [
                f"Observed inbound/outbound volume: ₹{m['in_volume']:,.0f} / ₹{m['out_volume']:,.0f}",
                f"Graph degree: {m['in_degree']} in / {m['out_degree']} out",
                "Isolation Forest anomaly indicator elevated vs trailing baseline",
            ],
            "provenance": "MuleTrace Isolation Forest Anomaly Detector (Synthetic Demo)",
            "assigned_to": "Priya Nair",
        })
        idx += 1

    return alerts


def bootstrap() -> None:
    db.init_db()
    accounts, transactions, clusters, kyc_records, scam_examples = generate_synthetic_dataset()
    graph_out = compute_graph_analytics(accounts, transactions, clusters)
    ml_engine = MuleTraceMLEngine()
    enriched_txs, combined_scores, ml_meta = ml_engine.fit_and_score(
        transactions, accounts, graph_out["node_metrics"]
    )

    # Re-index enriched txs by account
    tx_by_account: Dict[str, List[Dict]] = defaultdict(list)
    for tx in enriched_txs:
        tx_by_account[tx["source_id"]].append(tx)
        tx_by_account[tx["dest_id"]].append(tx)

    # Seed alerts in SQLite if empty
    initial_alerts = _build_initial_alerts(
        accounts, graph_out["node_metrics"], graph_out["clusters"], combined_scores, tx_by_account
    )
    db.seed_alerts_if_empty(initial_alerts)

    STATE.update({
        "accounts": accounts,
        "account_map": {a["account_id"]: a for a in accounts},
        "transactions": enriched_txs,
        "tx_by_account": tx_by_account,
        "graph": graph_out,
        "ml_engine": ml_engine,
        "ml_meta": ml_meta,
        "combined_scores": combined_scores,
        "kyc_records": kyc_records,
        "scam_examples": scam_examples,
    })


bootstrap()


# ---------------------------------------------------------------------------
# Request models
# ---------------------------------------------------------------------------
class LoginRequest(BaseModel):
    email: str
    password: str


class RegisterRequest(BaseModel):
    full_name: str
    email: str
    password: str
    role: str = "Analyst"


class ForgotPasswordRequest(BaseModel):
    email: str


class CustomScoreRequest(BaseModel):
    amount: float = 47800
    baseline_amount: float = 6500
    hour_of_day: int = 2
    tx_count_last_24h: int = 8
    rapid_after_in_min: float = 9
    out_to_in_ratio: float = 0.94
    is_new_counterparty: bool = True
    account_age_days: int = 26
    is_dormant_reactivated: bool = True
    channel: str = "IMPS"
    tx_type: str = "COMMISSION_PAYOUT"
    graph_degree: int = 7
    linked_suspicious_cluster: bool = True


class ScamAnalyzeRequest(BaseModel):
    message: str


class AlertStatusRequest(BaseModel):
    status: str
    actor: str = "Priya Nair"
    role: str = "Analyst"


class AlertNoteRequest(BaseModel):
    note: str
    author: str = "Priya Nair"
    role: str = "Analyst"


class ContactRequest(BaseModel):
    name: str
    email: str
    organization: str = ""
    message: str


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------
@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "MuleTrace India API",
        "synthetic_transactions": len(STATE["transactions"]),
        "synthetic_accounts": len(STATE["accounts"]),
        "clusters_detected": len(STATE["graph"]["clusters"]),
        "mode": "SYNTHETIC_DEMO",
    }


@app.post("/api/auth/login")
def login(req: LoginRequest):
    user = db.verify_user(req.email, req.password)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    db.log_audit("USER_LOGIN", f"{user['full_name']} ({user['role']})", user["email"], "Mock session started.")
    token = f"mt-demo-{abs(hash(user['email'] + datetime.now().isoformat()))}"
    return {"token": token, "user": user, "notice": "Mock authentication session for demonstration."}


@app.post("/api/auth/register")
def register(req: RegisterRequest):
    if len(req.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")
    try:
        user = db.register_user(req.email, req.full_name, req.password, req.role)
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc))
    token = f"mt-demo-{abs(hash(user['email'] + datetime.now().isoformat()))}"
    return {"token": token, "user": user}


@app.post("/api/auth/forgot-password")
def forgot_password(req: ForgotPasswordRequest):
    return {
        "status": "sent",
        "message": f"Demo reset simulation: if {req.email} exists in this sandbox, a mock reset link was recorded. No real email was sent.",
    }


@app.get("/api/stats/public")
def public_stats():
    txs = STATE["transactions"]
    suspicious_cnt = sum(1 for t in txs if t["risk_level"] == "High")
    alerts = db.list_alerts()
    return {
        "transactions_analysed": len(txs),
        "suspicious_activities_detected": suspicious_cnt,
        "networks_identified": len(STATE["graph"]["clusters"]),
        "alerts_generated": len(alerts),
        "synthetic_accounts": len(STATE["accounts"]),
        "label": "DEMO / SYNTHETIC BENCHMARK DATA",
    }


@app.get("/api/dashboard/overview")
def dashboard_overview():
    txs = STATE["transactions"]
    combined = STATE["combined_scores"]
    alerts = db.list_alerts()
    clusters = STATE["graph"]["clusters"]

    suspicious_txs = [t for t in txs if t["risk_score"] >= 70]
    high_risk_accounts = [aid for aid, s in combined.items() if s >= 70]

    # Daily trend aggregation (last 21 active days)
    daily_map: Dict[str, Dict] = defaultdict(lambda: {"date": "", "total": 0, "high_risk": 0, "medium_risk": 0, "low_risk": 0, "volume": 0.0})
    for t in txs:
        d = t["date"]
        daily_map[d]["date"] = d
        daily_map[d]["total"] += 1
        daily_map[d]["volume"] += t["amount"]
        if t["risk_level"] == "High":
            daily_map[d]["high_risk"] += 1
        elif t["risk_level"] == "Medium":
            daily_map[d]["medium_risk"] += 1
        else:
            daily_map[d]["low_risk"] += 1

    daily_trend = []
    for d in sorted(daily_map.keys())[-21:]:
        row = daily_map[d]
        daily_trend.append({
            "date": d[5:],  # MM-DD
            "full_date": d,
            "total": row["total"],
            "high_risk": row["high_risk"],
            "medium_risk": row["medium_risk"],
            "low_risk": row["low_risk"],
            "volume_lakhs": round(row["volume"] / 100000.0, 2),
        })

    # Risk distribution pie
    low_cnt = sum(1 for t in txs if t["risk_level"] == "Low")
    med_cnt = sum(1 for t in txs if t["risk_level"] == "Medium")
    high_cnt = sum(1 for t in txs if t["risk_level"] == "High")
    risk_distribution = [
        {"name": "Low Risk (0–39)", "value": low_cnt, "color": "#10B981"},
        {"name": "Medium Risk (40–69)", "value": med_cnt, "color": "#F59E0B"},
        {"name": "High Risk (70–100)", "value": high_cnt, "color": "#F43F5E"},
    ]

    # Channel breakdown
    ch_map: Dict[str, Dict] = defaultdict(lambda: {"channel": "", "count": 0, "flagged": 0})
    for t in txs:
        ch = t["channel"]
        ch_map[ch]["channel"] = ch
        ch_map[ch]["count"] += 1
        if t["risk_level"] == "High":
            ch_map[ch]["flagged"] += 1

    return {
        "kpis": {
            "total_transactions": len(txs),
            "suspicious_transactions": len(suspicious_txs),
            "high_risk_accounts": len(high_risk_accounts),
            "connected_mule_networks": len(clusters),
            "total_alerts": len(alerts),
            "open_alerts": sum(1 for a in alerts if a["status"] in ("New", "Under Investigation", "Escalated")),
            "total_volume": round(sum(t["amount"] for t in txs), 2),
        },
        "daily_trend": daily_trend,
        "risk_distribution": risk_distribution,
        "channel_breakdown": sorted(ch_map.values(), key=lambda x: x["count"], reverse=True),
        "recent_alerts": alerts[:7],
        "model_metrics": STATE["ml_meta"]["evaluation"],
        "clusters": clusters,
        "data_notice": "All figures reflect synthetic Indian-style demonstration data generated for MuleTrace India.",
    }


@app.get("/api/transactions")
def list_transactions(
    search: Optional[str] = None,
    risk_level: Optional[str] = "All",
    tx_type: Optional[str] = "All",
    channel: Optional[str] = "All",
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    sort_by: str = "timestamp",
    sort_dir: str = "desc",
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=5, le=100),
):
    items = STATE["transactions"]
    if search:
        q = search.strip().lower()
        items = [
            t for t in items
            if q in t["tx_id"].lower()
            or q in t["source_masked"].lower()
            or q in t["dest_masked"].lower()
            or q in (t.get("cluster_id") or "").lower()
            or q in t["channel"].lower()
            or q in t["tx_type"].lower()
        ]
    if risk_level and risk_level != "All":
        items = [t for t in items if t["risk_level"] == risk_level]
    if tx_type and tx_type != "All":
        items = [t for t in items if t["tx_type"] == tx_type]
    if channel and channel != "All":
        items = [t for t in items if t["channel"] == channel]
    if date_from:
        items = [t for t in items if t["date"] >= date_from]
    if date_to:
        items = [t for t in items if t["date"] <= date_to]

    sort_key_map = {
        "timestamp": lambda x: x["timestamp"],
        "amount": lambda x: x["amount"],
        "risk_score": lambda x: x["risk_score"],
        "tx_id": lambda x: x["tx_id"],
    }
    key_fn = sort_key_map.get(sort_by, sort_key_map["timestamp"])
    items = sorted(items, key=key_fn, reverse=(sort_dir.lower() != "asc"))

    total = len(items)
    start = (page - 1) * page_size
    end = start + page_size
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, (total + page_size - 1) // page_size),
        "items": items[start:end],
    }


@app.get("/api/ml/metrics")
def ml_metrics():
    return {
        **STATE["ml_meta"],
        "high_risk_samples": [t for t in STATE["transactions"] if t["risk_level"] == "High"][:8],
    }


@app.post("/api/ml/score")
def score_custom_tx(req: CustomScoreRequest):
    return STATE["ml_engine"].score_custom_transaction(req.model_dump())


@app.get("/api/network/graph")
def network_graph(cluster_id: str = "NET-MULE-01"):
    g = STATE["graph"]
    layout = build_flow_layout(
        cluster_id,
        g["node_metrics"],
        g["edges"],
        g["clusters"],
        STATE["combined_scores"],
    )
    return {
        "graph_stats": g["graph_stats"],
        "clusters": g["clusters"],
        "selected_cluster_id": cluster_id,
        **layout,
    }


@app.get("/api/network/account/{account_id}")
def account_details(account_id: str):
    m = STATE["graph"]["node_metrics"].get(account_id)
    if not m:
        raise HTTPException(status_code=404, detail="Synthetic account not found.")
    txs = sorted(STATE["tx_by_account"].get(account_id, []), key=lambda x: x["timestamp"], reverse=True)
    combined = STATE["combined_scores"].get(account_id, m["graph_risk_score"])
    risk_indicators = []
    if m["rapid_hops"] > 0:
        risk_indicators.append(f"{m['rapid_hops']} rapid pass-through transfer(s) (< 35 min after inbound)")
    if 0.78 <= m["pass_through_ratio"] <= 1.08 and m["in_tx_count"] >= 2:
        risk_indicators.append(f"High pass-through flow ratio ({m['pass_through_ratio']:.2f}×)")
    if m["in_cycle"]:
        risk_indicators.append("Member of directed circular transfer loop in NetworkX graph")
    if m["dormant_reactivated"]:
        risk_indicators.append("Simulated dormant account suddenly reactivated")
    if m["account_age_days"] < 60:
        risk_indicators.append(f"Newly opened account ({m['account_age_days']} days old)")
    if m["kyc_status"] in ("Mismatch Flag", "Escalated Review"):
        risk_indicators.append(f"Mock KYC indicator: {m['kyc_status']}")
    if not risk_indicators:
        risk_indicators.append("Routine behaviour aligned with account baseline")

    connected_masked = [
        {
            "account_id": cid,
            "masked_id": STATE["account_map"][cid]["masked_id"],
            "role_tag": STATE["graph"]["node_metrics"][cid]["role_tag"],
            "risk_score": STATE["combined_scores"].get(cid, 10.0),
        }
        for cid in m["connected_accounts"]
        if cid in STATE["account_map"]
    ]

    return {
        **m,
        "risk_score": combined,
        "risk_level": "High" if combined >= 70 else ("Medium" if combined >= 40 else "Low"),
        "risk_indicators": risk_indicators,
        "connected_peers": connected_masked,
        "transactions": txs[:25],
    }


@app.get("/api/trails")
def list_trails():
    return {"cases": STATE["graph"]["clusters"]}


@app.get("/api/trails/{cluster_id}")
def get_trail(cluster_id: str):
    cluster = next((c for c in STATE["graph"]["clusters"] if c["cluster_id"] == cluster_id), None)
    if not cluster:
        raise HTTPException(status_code=404, detail="Synthetic case not found.")
    txs = [t for t in STATE["transactions"] if t.get("cluster_id") == cluster_id]
    txs.sort(key=lambda x: x["timestamp"])

    # Compute hop stages & delta minutes from previous event
    acc_map = STATE["account_map"]
    timeline = []
    prev_dt = None
    for idx, tx in enumerate(txs):
        dt = datetime.strptime(tx["timestamp"], "%Y-%m-%dT%H:%M:%S")
        gap_min = round((dt - prev_dt).total_seconds() / 60.0, 1) if prev_dt else 0.0
        prev_dt = dt
        src_role = acc_map[tx["source_id"]]["role_ground_truth"]
        dst_role = acc_map[tx["dest_id"]]["role_ground_truth"]
        stage = (
            "Intake (Feeder → Mule)" if src_role == "feeder" else
            "Layering (Mule → Mule)" if (src_role == "mule" and dst_role == "mule") else
            "Aggregation (Mule → Hub)" if dst_role == "hub" else
            "Exit / Cash-Out (Hub → Exit)" if dst_role == "cashout" else
            "Intermediary Transfer"
        )
        timeline.append({
            "step": idx + 1,
            "tx_id": tx["tx_id"],
            "timestamp": tx["timestamp"].replace("T", " "),
            "source_id": tx["source_id"],
            "source_masked": tx["source_masked"],
            "dest_id": tx["dest_id"],
            "dest_masked": tx["dest_masked"],
            "amount": tx["amount"],
            "channel": tx["channel"],
            "tx_type": tx["tx_type"],
            "risk_score": tx["risk_score"],
            "risk_level": tx["risk_level"],
            "stage": stage,
            "delta_min": gap_min,
            "context_note": tx["context_note"],
            "indicators": tx["indicators"],
        })

    scam_ctx = next((s for s in STATE["scam_examples"] if s.get("linked_cluster") == cluster_id), None)
    return {
        "case": cluster,
        "scam_context": scam_ctx,
        "timeline": timeline,
        "total_hops": len(timeline),
        "total_amount_moved": round(sum(t["amount"] for t in timeline), 2),
    }


@app.get("/api/scam/examples")
def scam_examples():
    return {"examples": STATE["scam_examples"]}


@app.post("/api/scam/analyze")
def scam_analyze(req: ScamAnalyzeRequest):
    return analyze_scam_message(req.message)


@app.get("/api/kyc/records")
def kyc_records(status: Optional[str] = "All"):
    items = STATE["kyc_records"]
    if status and status != "All":
        items = [r for r in items if r["kyc_verification_status"] == status]
    return {
        "total": len(STATE["kyc_records"]),
        "review_required": sum(1 for r in STATE["kyc_records"] if r["kyc_verification_status"] == "Review Required"),
        "duplicate_groups": len({r["duplicate_profile_group"] for r in STATE["kyc_records"] if r["duplicate_profile_group"]}),
        "mismatch_flags": sum(1 for r in STATE["kyc_records"] if r["document_status"] == "Mismatch Flagged"),
        "items": items,
        "privacy_notice": "Mock KYC Sandbox — ZERO real Aadhaar, PAN, bank account, or personal identity data is collected or displayed.",
    }


@app.get("/api/alerts")
def get_alerts(status: Optional[str] = "All", risk_level: Optional[str] = "All", search: Optional[str] = None):
    items = db.list_alerts(status=status, risk_level=risk_level, search=search)
    counts = defaultdict(int)
    for a in db.list_alerts():
        counts[a["status"]] += 1
    return {
        "items": items,
        "status_counts": dict(counts),
        "total": sum(counts.values()),
    }


@app.patch("/api/alerts/{alert_id}/status")
def patch_alert_status(alert_id: str, req: AlertStatusRequest):
    try:
        updated = db.update_alert_status(alert_id, req.status, req.actor, req.role)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    if not updated:
        raise HTTPException(status_code=404, detail="Alert not found.")
    return updated


@app.post("/api/alerts/{alert_id}/notes")
def post_alert_note(alert_id: str, req: AlertNoteRequest):
    try:
        updated = db.add_alert_note(alert_id, req.author, req.role, req.note)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    if not updated:
        raise HTTPException(status_code=404, detail="Alert not found.")
    return updated


@app.get("/api/audit-logs")
def get_audit_logs():
    return {"items": db.list_audit_logs(50)}


@app.get("/api/reports/{report_type}")
def get_report(report_type: str):
    txs = STATE["transactions"]
    combined = STATE["combined_scores"]
    node_metrics = STATE["graph"]["node_metrics"]
    clusters = STATE["graph"]["clusters"]

    if report_type == "daily":
        by_day: Dict[str, Dict] = defaultdict(lambda: {"date": "", "tx_count": 0, "flagged_high": 0, "flagged_medium": 0, "volume": 0.0})
        for t in txs:
            d = t["date"]
            by_day[d]["date"] = d
            by_day[d]["tx_count"] += 1
            by_day[d]["volume"] += t["amount"]
            if t["risk_level"] == "High":
                by_day[d]["flagged_high"] += 1
            elif t["risk_level"] == "Medium":
                by_day[d]["flagged_medium"] += 1
        rows = sorted(by_day.values(), key=lambda x: x["date"], reverse=True)
        for r in rows:
            r["volume"] = round(r["volume"], 2)
            r["flag_rate_pct"] = round((r["flagged_high"] / max(r["tx_count"], 1)) * 100, 1)
        return {"title": "Daily Fraud Detection Report (Synthetic)", "columns": ["Date", "Total TX", "High Risk", "Medium Risk", "Volume (INR)", "Flag Rate %"], "rows": rows}

    if report_type == "weekly":
        weeks: Dict[str, Dict] = defaultdict(lambda: {"week": "", "tx_count": 0, "high_risk": 0, "volume": 0.0, "avg_risk": 0.0, "_sum_r": 0.0})
        for t in txs:
            dt = datetime.strptime(t["date"], "%Y-%m-%d")
            wk = f"{dt.isocalendar()[0]}-W{dt.isocalendar()[1]:02d}"
            weeks[wk]["week"] = wk
            weeks[wk]["tx_count"] += 1
            weeks[wk]["volume"] += t["amount"]
            weeks[wk]["_sum_r"] += t["risk_score"]
            if t["risk_level"] == "High":
                weeks[wk]["high_risk"] += 1
        rows = []
        for wk in sorted(weeks.keys(), reverse=True):
            r = weeks[wk]
            rows.append({
                "week": wk,
                "tx_count": r["tx_count"],
                "high_risk": r["high_risk"],
                "volume": round(r["volume"], 2),
                "avg_risk": round(r["_sum_r"] / max(r["tx_count"], 1), 1),
            })
        return {"title": "Weekly Transaction Risk Report (Synthetic)", "columns": ["Week", "Total TX", "High Risk TX", "Volume (INR)", "Avg Risk Score"], "rows": rows}

    if report_type == "suspicious-accounts":
        rows = []
        for aid, m in node_metrics.items():
            score = combined.get(aid, m["graph_risk_score"])
            if score >= 45:
                rows.append({
                    "masked_id": m["masked_id"],
                    "account_type": m["account_type"],
                    "city": m["city"],
                    "cluster_id": m["cluster_id"] or "Unclustered",
                    "in_out_tx": f"{m['in_tx_count']} / {m['out_tx_count']}",
                    "rapid_hops": m["rapid_hops"],
                    "kyc_status": m["kyc_status"],
                    "risk_score": score,
                })
        rows.sort(key=lambda x: x["risk_score"], reverse=True)
        return {"title": "Suspicious Accounts Review Report (Synthetic)", "columns": ["Masked ID", "Type", "City", "Cluster", "In/Out TX", "Rapid Hops", "KYC", "Risk Score"], "rows": rows[:40]}

    if report_type == "network":
        rows = [
            {
                "cluster_id": c["cluster_id"],
                "name": c["name"],
                "typology": c["typology"],
                "members": c["member_count"],
                "tx_count": c["tx_count"],
                "volume": c["total_volume"],
                "rapid_hops": c["rapid_hop_count"],
                "risk_score": c["network_risk_score"],
            }
            for c in clusters
        ]
        return {"title": "Mule Network Cluster Report (Synthetic)", "columns": ["Cluster ID", "Name", "Typology", "Members", "TX Count", "Volume (INR)", "Rapid Hops", "Network Risk"], "rows": rows}

    if report_type == "risk-distribution":
        total = len(txs)
        bands = [
            ("Critical (85–100)", sum(1 for t in txs if t["risk_score"] >= 85)),
            ("High (70–84)", sum(1 for t in txs if 70 <= t["risk_score"] < 85)),
            ("Medium (40–69)", sum(1 for t in txs if 40 <= t["risk_score"] < 70)),
            ("Low (0–39)", sum(1 for t in txs if t["risk_score"] < 40)),
        ]
        rows = [
            {"band": label, "tx_count": cnt, "share_pct": round(cnt / max(total, 1) * 100, 1)}
            for label, cnt in bands
        ]
        return {"title": "Risk Score Distribution Report (Synthetic)", "columns": ["Risk Band", "Transactions", "Share %"], "rows": rows}

    raise HTTPException(status_code=404, detail="Unknown report type.")


@app.post("/api/contact")
def contact(req: ContactRequest):
    return db.save_contact_submission(req.name, req.email, req.organization, req.message)


class ChatRequest(BaseModel):
    message: str
    language: str = "en"


@app.get("/api/chat/languages")
def chat_languages():
    return {"languages": SUPPORTED_LANGUAGES}


@app.post("/api/chat")
def chat(req: ChatRequest):
    all_alerts = db.list_alerts()
    counts = defaultdict(int)
    for a in all_alerts:
        counts[a["status"]] += 1
    alerts_summary = {
        "total": len(all_alerts),
        "open": sum(1 for a in all_alerts if a["status"] in ("New", "Under Investigation", "Escalated")),
        "counts": dict(counts),
    }
    return generate_chat_reply(req.message, req.language, STATE, alerts_summary)

