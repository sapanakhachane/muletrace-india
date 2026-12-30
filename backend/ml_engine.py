"""
AI/ML Fraud Detection Engine using Scikit-learn (Isolation Forest + Random Forest)
combined with rule baselines and NetworkX graph features.

Key design principles:
  - Strictly time-aware feature engineering (uses only history available at/before tx time).
  - Transparent component scores (Rule Score, ML Score, Anomaly Score, Graph Score).
  - Genuine held-out chronological split evaluation (Precision, Recall, F1, PR-AUC, FPR).
  - Experimental investigation leads ONLY — requires human analyst review.
"""
from __future__ import annotations

from collections import defaultdict
from datetime import datetime
from typing import Dict, List, Tuple

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.metrics import (
    average_precision_score,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.preprocessing import StandardScaler


FEATURE_COLS = [
    "amount",
    "amount_vs_baseline",
    "hour_of_day",
    "is_late_night",
    "near_threshold_50k",
    "tx_count_last_24h",
    "out_to_in_ratio_prev",
    "rapid_after_in_min",
    "is_new_counterparty",
    "src_age_days",
    "is_dormant_reactivated",
    "channel_risk",
    "graph_degree_prev",
    "is_commission_or_cashout",
]

CHANNEL_RISK_MAP = {"UPI": 0.4, "IMPS": 0.75, "NEFT": 0.35, "RTGS": 0.55, "Wallet": 0.65}


def _parse_ts(ts_str: str) -> datetime:
    return datetime.strptime(ts_str, "%Y-%m-%dT%H:%M:%S")


def build_time_aware_features(
    transactions: List[Dict],
    accounts: List[Dict],
) -> pd.DataFrame:
    """Build causal, time-ordered features so no future information leaks into training."""
    acc_map = {a["account_id"]: a for a in accounts}
    tx_sorted = sorted(transactions, key=lambda x: x["timestamp"])

    src_recent: Dict[str, List[datetime]] = defaultdict(list)
    last_in_time: Dict[str, datetime] = {}
    in_sum: Dict[str, float] = defaultdict(float)
    out_sum: Dict[str, float] = defaultdict(float)
    seen_pairs: Dict[str, set] = defaultdict(set)
    neighbors_seen: Dict[str, set] = defaultdict(set)

    rows = []
    for tx in tx_sorted:
        dt = _parse_ts(tx["timestamp"])
        s_id = tx["source_id"]
        d_id = tx["dest_id"]
        amt = float(tx["amount"])
        s_acc = acc_map.get(s_id, {})

        # Prune to trailing 24h window
        recent = [t for t in src_recent[s_id] if (dt - t).total_seconds() <= 86400]
        src_recent[s_id] = recent

        # Time since source account last received funds (pass-through indicator)
        prev_in = last_in_time.get(s_id)
        if prev_in is not None:
            gap_min = min((dt - prev_in).total_seconds() / 60.0, 1440.0)
        else:
            gap_min = 1440.0

        baseline = max(float(s_acc.get("baseline_avg_amount", 6000.0)), 500.0)
        amt_ratio = amt / baseline

        prev_in_val = in_sum[s_id]
        prev_out_val = out_sum[s_id]
        out_in_ratio = (prev_out_val + amt) / (prev_in_val + 100.0) if prev_in_val > 0 else 0.5

        is_new_cp = 1.0 if d_id not in seen_pairs[s_id] else 0.0
        hour = dt.hour
        is_late_night = 1.0 if hour in (0, 1, 2, 3, 4, 23) else 0.0
        near_50k = 1.0 if 43000.0 <= amt <= 49999.0 else 0.0

        rows.append({
            "tx_id": tx["tx_id"],
            "timestamp": tx["timestamp"],
            "amount": amt,
            "amount_vs_baseline": round(min(amt_ratio, 25.0), 3),
            "hour_of_day": hour,
            "is_late_night": is_late_night,
            "near_threshold_50k": near_50k,
            "tx_count_last_24h": len(recent),
            "out_to_in_ratio_prev": round(min(out_in_ratio, 10.0), 3),
            "rapid_after_in_min": round(gap_min, 2),
            "is_new_counterparty": is_new_cp,
            "src_age_days": float(s_acc.get("account_age_days", 180)),
            "is_dormant_reactivated": 1.0 if s_acc.get("dormant_reactivated") else 0.0,
            "channel_risk": CHANNEL_RISK_MAP.get(tx["channel"], 0.4),
            "graph_degree_prev": float(len(neighbors_seen[s_id]) + len(neighbors_seen[d_id])),
            "is_commission_or_cashout": 1.0 if tx["tx_type"] in ("COMMISSION_PAYOUT", "CASH_OUT") else 0.0,
            "label": int(tx.get("is_suspicious_gt", 0)),
        })

        # Update causal state AFTER recording features
        src_recent[s_id].append(dt)
        last_in_time[d_id] = dt
        in_sum[d_id] += amt
        out_sum[s_id] += amt
        seen_pairs[s_id].add(d_id)
        neighbors_seen[s_id].add(d_id)
        neighbors_seen[d_id].add(s_id)

    return pd.DataFrame(rows)


def _rule_score_row(r: pd.Series) -> float:
    """Transparent interpretable rule baseline (0–100)."""
    score = 0.0
    if r["rapid_after_in_min"] <= 30.0:
        score += 34.0
    elif r["rapid_after_in_min"] <= 90.0:
        score += 18.0
    if r["amount_vs_baseline"] >= 3.0:
        score += 22.0
    elif r["amount_vs_baseline"] >= 1.8:
        score += 11.0
    if r["is_late_night"] > 0.5:
        score += 14.0
    if r["near_threshold_50k"] > 0.5:
        score += 16.0
    if r["is_dormant_reactivated"] > 0.5:
        score += 14.0
    if r["src_age_days"] < 60:
        score += 12.0
    if r["is_commission_or_cashout"] > 0.5:
        score += 16.0
    return float(min(max(score, 2.0), 99.0))


def _explain_tx(r: pd.Series, graph_s: float, if_s: float) -> List[str]:
    reasons = []
    if r["rapid_after_in_min"] <= 35.0:
        reasons.append(f"Rapid onward pass-through ({r['rapid_after_in_min']:.0f} min after inbound funds)")
    if r["near_threshold_50k"] > 0.5:
        reasons.append("Amount structured just below ₹50,000 reporting threshold")
    if r["amount_vs_baseline"] >= 2.5:
        reasons.append(f"Amount is {r['amount_vs_baseline']:.1f}× above account baseline")
    if r["is_late_night"] > 0.5:
        reasons.append("Unusual late-night transaction timing")
    if r["is_commission_or_cashout"] > 0.5:
        reasons.append("Commission payout or coordinated cash-out pattern")
    if r["is_dormant_reactivated"] > 0.5:
        reasons.append("Originating account reactivated after dormancy")
    if r["src_age_days"] < 60:
        reasons.append(f"Recently opened account ({int(r['src_age_days'])} days old)")
    if graph_s >= 60:
        reasons.append("Connected to high-risk multi-account transfer cluster")
    if if_s >= 68 and len(reasons) < 3:
        reasons.append("Isolation Forest flagged multivariate behavioural deviation")
    if not reasons:
        reasons.append("Transaction aligns closely with historical baseline behaviour")
    return reasons[:5]


def _risk_band(score: float) -> str:
    if score >= 70.0:
        return "High"
    if score >= 40.0:
        return "Medium"
    return "Low"


def _calc_metrics(y_true: np.ndarray, scores_0_100: np.ndarray, threshold: float = 50.0) -> Dict:
    preds = (scores_0_100 >= threshold).astype(int)
    probs = np.clip(scores_0_100 / 100.0, 0.0, 1.0)
    tn = int(((y_true == 0) & (preds == 0)).sum())
    fp = int(((y_true == 0) & (preds == 1)).sum())
    fpr = fp / (fp + tn) if (fp + tn) > 0 else 0.0
    try:
        pr_auc = float(average_precision_score(y_true, probs))
    except Exception:
        pr_auc = 0.0
    try:
        roc_auc = float(roc_auc_score(y_true, probs))
    except Exception:
        roc_auc = 0.0
    return {
        "precision": round(float(precision_score(y_true, preds, zero_division=0)) * 100, 1),
        "recall": round(float(recall_score(y_true, preds, zero_division=0)) * 100, 1),
        "f1_score": round(float(f1_score(y_true, preds, zero_division=0)) * 100, 1),
        "pr_auc": round(pr_auc * 100, 1),
        "roc_auc": round(roc_auc * 100, 1),
        "false_positive_rate": round(fpr * 100, 2),
        "threshold": threshold,
    }


class MuleTraceMLEngine:
    def __init__(self) -> None:
        self.scaler = StandardScaler()
        self.iso_forest = IsolationForest(
            n_estimators=160,
            contamination=0.22,
            random_state=42,
        )
        self.rf_model = RandomForestClassifier(
            n_estimators=180,
            max_depth=8,
            class_weight="balanced",
            random_state=42,
        )
        self.evaluation: Dict = {}
        self.feature_importances: List[Dict] = []

    def fit_and_score(
        self,
        transactions: List[Dict],
        accounts: List[Dict],
        node_metrics: Dict[str, Dict],
    ) -> Tuple[List[Dict], Dict[str, float], Dict]:
        """
        Train Isolation Forest + Random Forest on chronological 65% split,
        evaluate genuinely on held-out 35% split, then score all synthetic transactions.
        """
        df = build_time_aware_features(transactions, accounts)
        X = df[FEATURE_COLS].values
        y = df["label"].values

        split_idx = int(len(df) * 0.65)
        X_train, X_test = X[:split_idx], X[split_idx:]
        y_train, y_test = y[:split_idx], y[split_idx:]

        X_train_scaled = self.scaler.fit_transform(X_train)
        X_test_scaled = self.scaler.transform(X_test)
        X_all_scaled = self.scaler.transform(X)

        self.iso_forest.fit(X_train_scaled)
        self.rf_model.fit(X_train, y_train)

        # Normalise Isolation Forest decision scores to 0–100 anomaly score (higher = more anomalous)
        raw_if = -self.iso_forest.decision_function(X_all_scaled)
        if_min, if_max = float(raw_if.min()), float(raw_if.max())
        if_scores = ((raw_if - if_min) / (if_max - if_min + 1e-6)) * 100.0

        rf_probs = self.rf_model.predict_proba(X)[:, 1] * 100.0
        rule_scores = np.array([_rule_score_row(df.iloc[i]) for i in range(len(df))])

        tx_map = {t["tx_id"]: t for t in transactions}
        graph_scores = np.array([
            0.55 * node_metrics[tx_map[df.iloc[i]["tx_id"]]["dest_id"]]["graph_risk_score"] +
            0.45 * node_metrics[tx_map[df.iloc[i]["tx_id"]]["source_id"]]["graph_risk_score"]
            for i in range(len(df))
        ])

        # Weighted combined score (transparent ensemble)
        combined_scores = np.clip(
            0.42 * rf_probs + 0.20 * if_scores + 0.28 * graph_scores + 0.10 * rule_scores,
            2.0,
            99.0,
        )

        # Compute genuine held-out chronological evaluation comparing all approaches
        self.evaluation = {
            "split_info": {
                "method": "Chronological 65% Train / 35% Held-Out Test",
                "train_samples": int(len(y_train)),
                "test_samples": int(len(y_test)),
                "test_positive_rate": round(float(y_test.mean()) * 100, 1),
                "note": "Evaluated on synthetic Indian-style benchmark. Not a claim of real-world bank accuracy.",
            },
            "models": [
                {"name": "Rule Baseline", **_calc_metrics(y_test, rule_scores[split_idx:], 45.0)},
                {"name": "Isolation Forest", **_calc_metrics(y_test, if_scores[split_idx:], 52.0)},
                {"name": "Random Forest (Tabular ML)", **_calc_metrics(y_test, rf_probs[split_idx:], 50.0)},
                {"name": "Combined Graph + ML (MuleTrace)", **_calc_metrics(y_test, combined_scores[split_idx:], 50.0)},
            ],
        }

        # Feature importances for explainability
        imp_pairs = sorted(
            zip(FEATURE_COLS, self.rf_model.feature_importances_),
            key=lambda p: p[1],
            reverse=True,
        )
        friendly_labels = {
            "rapid_after_in_min": "Pass-Through Time Gap",
            "amount_vs_baseline": "Amount vs Baseline",
            "src_age_days": "Account Age",
            "out_to_in_ratio_prev": "Out/In Flow Ratio",
            "graph_degree_prev": "Prior Graph Degree",
            "is_commission_or_cashout": "Commission / Cash-Out Type",
            "amount": "Transaction Amount",
            "tx_count_last_24h": "24h Velocity",
            "channel_risk": "Payment Channel",
            "hour_of_day": "Hour of Day",
            "is_dormant_reactivated": "Dormant Reactivation",
            "is_late_night": "Late-Night Flag",
            "near_threshold_50k": "Sub-₹50k Structuring",
            "is_new_counterparty": "New Counterparty",
        }
        self.feature_importances = [
            {"feature": k, "label": friendly_labels.get(k, k), "importance": round(float(v) * 100, 1)}
            for k, v in imp_pairs[:8]
        ]

        # Enrich transactions with transparent component scores
        enriched: List[Dict] = []
        account_tx_scores: Dict[str, List[float]] = defaultdict(list)

        for i in range(len(df)):
            row = df.iloc[i]
            tx = dict(tx_map[row["tx_id"]])
            rs = round(float(rule_scores[i]), 1)
            ifs = round(float(if_scores[i]), 1)
            rfs = round(float(rf_probs[i]), 1)
            gs = round(float(graph_scores[i]), 1)
            cs = round(float(combined_scores[i]), 1)

            tx["rule_score"] = rs
            tx["anomaly_score"] = ifs
            tx["rf_score"] = rfs
            tx["graph_score"] = gs
            tx["risk_score"] = cs
            tx["risk_level"] = _risk_band(cs)
            tx["indicators"] = _explain_tx(row, gs, ifs)
            tx["rapid_after_in_min"] = round(float(row["rapid_after_in_min"]), 1)
            tx["amount_vs_baseline"] = round(float(row["amount_vs_baseline"]), 2)
            tx["status"] = (
                "Flagged for Review" if cs >= 70 else
                "Monitor" if cs >= 45 else
                "Cleared (Auto)"
            )
            enriched.append(tx)
            account_tx_scores[tx["source_id"]].append(cs)
            account_tx_scores[tx["dest_id"]].append(cs)

        # Compute account-level combined risk score (top-3 average blends peak & consistency)
        combined_account_scores: Dict[str, float] = {}
        for acc in accounts:
            aid = acc["account_id"]
            g_risk = node_metrics.get(aid, {}).get("graph_risk_score", 10.0)
            txs_s = sorted(account_tx_scores.get(aid, [10.0]), reverse=True)[:4]
            tx_avg = sum(txs_s) / len(txs_s)
            combined_account_scores[aid] = round(min(max(0.55 * tx_avg + 0.45 * g_risk, 4.0), 99.0), 1)

        enriched.sort(key=lambda x: x["timestamp"], reverse=True)
        return enriched, combined_account_scores, {
            "evaluation": self.evaluation,
            "feature_importances": self.feature_importances,
        }

    def score_custom_transaction(self, payload: Dict) -> Dict:
        """Score a hypothetical/custom synthetic transaction interactively in the AI Fraud Lab."""
        amount = float(payload.get("amount", 25000))
        baseline = max(float(payload.get("baseline_amount", 6000)), 500.0)
        hour = int(payload.get("hour_of_day", 2))
        tx_count_24h = int(payload.get("tx_count_last_24h", 6))
        rapid_min = float(payload.get("rapid_after_in_min", 12))
        out_in_ratio = float(payload.get("out_to_in_ratio", 0.94))
        is_new_cp = 1.0 if payload.get("is_new_counterparty", True) else 0.0
        src_age = float(payload.get("account_age_days", 28))
        dormant = 1.0 if payload.get("is_dormant_reactivated", False) else 0.0
        channel = str(payload.get("channel", "IMPS"))
        tx_type = str(payload.get("tx_type", "COMMISSION_PAYOUT"))
        graph_degree = float(payload.get("graph_degree", 7))
        linked_cluster = bool(payload.get("linked_suspicious_cluster", True))

        row = pd.Series({
            "amount": amount,
            "amount_vs_baseline": min(amount / baseline, 25.0),
            "hour_of_day": hour,
            "is_late_night": 1.0 if hour in (0, 1, 2, 3, 4, 23) else 0.0,
            "near_threshold_50k": 1.0 if 43000.0 <= amount <= 49999.0 else 0.0,
            "tx_count_last_24h": tx_count_24h,
            "out_to_in_ratio_prev": min(out_in_ratio, 10.0),
            "rapid_after_in_min": rapid_min,
            "is_new_counterparty": is_new_cp,
            "src_age_days": src_age,
            "is_dormant_reactivated": dormant,
            "channel_risk": CHANNEL_RISK_MAP.get(channel, 0.5),
            "graph_degree_prev": graph_degree,
            "is_commission_or_cashout": 1.0 if tx_type in ("COMMISSION_PAYOUT", "CASH_OUT") else 0.0,
        })

        X_in = np.array([[float(row[c]) for c in FEATURE_COLS]])
        X_scaled = self.scaler.transform(X_in)

        raw_if = float(-self.iso_forest.decision_function(X_scaled)[0])
        if_score = round(float(np.clip((raw_if + 0.18) * 190.0, 4.0, 98.0)), 1)
        rf_score = round(float(self.rf_model.predict_proba(X_in)[0, 1] * 100.0), 1)
        rule_score = round(_rule_score_row(row), 1)
        graph_score = round(min(96.0, (52.0 if linked_cluster else 12.0) + graph_degree * 3.8 + (16.0 if rapid_min <= 30 else 0.0)), 1)

        combined = round(float(np.clip(
            0.42 * rf_score + 0.20 * if_score + 0.28 * graph_score + 0.10 * rule_score,
            2.0,
            99.0,
        )), 1)

        indicators = _explain_tx(row, graph_score, if_score)
        return {
            "risk_score": combined,
            "risk_level": _risk_band(combined),
            "components": {
                "random_forest_score": rf_score,
                "isolation_forest_score": if_score,
                "graph_context_score": graph_score,
                "rule_baseline_score": rule_score,
            },
            "indicators": indicators,
            "recommendation": (
                "Escalate for human analyst review — preserve timeline and verify KYC/scam context. Do not auto-freeze."
                if combined >= 70 else
                "Queue for enhanced monitoring and compare against customer's declared profile."
                if combined >= 40 else
                "Low experimental risk score — routine monitoring suffices."
            ),
            "disclaimer": "Experimental demonstration score from synthetic training data. Human review required.",
        }
