"""
SQLite persistence layer for alerts, analyst notes, status transitions,
audit logs, demo users, and contact messages.
"""
from __future__ import annotations

import hashlib
import json
import sqlite3
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional


DB_PATH = Path(__file__).resolve().parent / "muletrace_demo.db"


def _hash_pw(pw: str) -> str:
    return hashlib.sha256(f"muletrace-demo-salt::{pw}".encode()).hexdigest()


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = get_conn()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS users (
            email TEXT PRIMARY KEY,
            full_name TEXT NOT NULL,
            role TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            department TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS alerts (
            alert_id TEXT PRIMARY KEY,
            account_id TEXT NOT NULL,
            masked_id TEXT NOT NULL,
            cluster_id TEXT,
            category TEXT NOT NULL,
            risk_level TEXT NOT NULL,
            risk_score REAL NOT NULL,
            detection_date TEXT NOT NULL,
            status TEXT NOT NULL,
            summary TEXT NOT NULL,
            evidence_json TEXT NOT NULL,
            provenance TEXT NOT NULL,
            assigned_to TEXT,
            updated_at TEXT NOT NULL
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS alert_notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            alert_id TEXT NOT NULL,
            author TEXT NOT NULL,
            role TEXT NOT NULL,
            note TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_type TEXT NOT NULL,
            actor TEXT NOT NULL,
            target_id TEXT,
            details TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS contact_submissions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            organization TEXT,
            message TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
    """)

    # Seed mock Admin & Analyst demo accounts
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    demo_users = [
        ("admin@muletrace.demo", "Aarav Deshmukh", "Admin", _hash_pw("Admin@2027"), "Financial Crime Governance", now),
        ("analyst@muletrace.demo", "Priya Nair", "Analyst", _hash_pw("Analyst@2027"), "Network Investigations Unit", now),
    ]
    for u in demo_users:
        cur.execute(
            "INSERT OR IGNORE INTO users (email, full_name, role, password_hash, department, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            u,
        )

    conn.commit()
    conn.close()


def seed_alerts_if_empty(alerts: List[Dict]) -> None:
    conn = get_conn()
    cur = conn.cursor()
    count = cur.execute("SELECT COUNT(*) FROM alerts").fetchone()[0]
    if count == 0:
        for a in alerts:
            cur.execute("""
                INSERT INTO alerts (
                    alert_id, account_id, masked_id, cluster_id, category,
                    risk_level, risk_score, detection_date, status, summary,
                    evidence_json, provenance, assigned_to, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                a["alert_id"], a["account_id"], a["masked_id"], a.get("cluster_id"),
                a["category"], a["risk_level"], a["risk_score"], a["detection_date"],
                a["status"], a["summary"], json.dumps(a["evidence"]),
                a["provenance"], a.get("assigned_to", "Priya Nair"), a["detection_date"],
            ))
        cur.execute("""
            INSERT INTO alert_notes (alert_id, author, role, note, created_at)
            VALUES (?, ?, ?, ?, ?)
        """, (
            alerts[0]["alert_id"],
            "Priya Nair",
            "Analyst",
            "Initial review: rapid pass-through matches synthetic fake-job complaint SCM-2026-1042. Recommended keeping account under human review before any escalation.",
            alerts[0]["detection_date"],
        ))
        cur.execute("""
            INSERT INTO audit_logs (event_type, actor, target_id, details, created_at)
            VALUES (?, ?, ?, ?, ?)
        """, (
            "SYSTEM_SEED",
            "MuleTrace Engine",
            "SYNTHETIC-BATCH-01",
            f"Generated {len(alerts)} explainable alerts from synthetic Indian-style dataset (ML + NetworkX).",
            alerts[0]["detection_date"],
        ))
        conn.commit()
    conn.close()


def verify_user(email: str, password: str) -> Optional[Dict]:
    conn = get_conn()
    row = conn.execute("SELECT * FROM users WHERE lower(email) = lower(?)", (email.strip(),)).fetchone()
    conn.close()
    if not row:
        return None
    if row["password_hash"] != _hash_pw(password):
        return None
    return {
        "email": row["email"],
        "full_name": row["full_name"],
        "role": row["role"],
        "department": row["department"],
    }


def register_user(email: str, full_name: str, password: str, role: str = "Analyst") -> Dict:
    conn = get_conn()
    cur = conn.cursor()
    existing = cur.execute("SELECT email FROM users WHERE lower(email) = lower(?)", (email.strip(),)).fetchone()
    if existing:
        conn.close()
        raise ValueError("An account with this email already exists.")
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    safe_role = role if role in ("Admin", "Analyst") else "Analyst"
    dept = "Financial Crime Governance" if safe_role == "Admin" else "Network Investigations Unit"
    cur.execute(
        "INSERT INTO users (email, full_name, role, password_hash, department, created_at) VALUES (?, ?, ?, ?, ?, ?)",
        (email.strip().lower(), full_name.strip(), safe_role, _hash_pw(password), dept, now),
    )
    conn.commit()
    conn.close()
    log_audit("USER_REGISTERED", email.strip().lower(), safe_role, f"Mock demo user registered as {safe_role}.")
    return {"email": email.strip().lower(), "full_name": full_name.strip(), "role": safe_role, "department": dept}


def list_alerts(status: Optional[str] = None, risk_level: Optional[str] = None, search: Optional[str] = None) -> List[Dict]:
    conn = get_conn()
    query = "SELECT * FROM alerts WHERE 1=1"
    params: list = []
    if status and status != "All":
        query += " AND status = ?"
        params.append(status)
    if risk_level and risk_level != "All":
        query += " AND risk_level = ?"
        params.append(risk_level)
    if search:
        like = f"%{search.strip()}%"
        query += " AND (alert_id LIKE ? OR masked_id LIKE ? OR category LIKE ? OR summary LIKE ? OR COALESCE(cluster_id,'') LIKE ?)"
        params.extend([like, like, like, like, like])
    query += " ORDER BY risk_score DESC, detection_date DESC"
    rows = conn.execute(query, params).fetchall()

    result = []
    for r in rows:
        notes = conn.execute(
            "SELECT id, author, role, note, created_at FROM alert_notes WHERE alert_id = ? ORDER BY id DESC",
            (r["alert_id"],),
        ).fetchall()
        result.append({
            "alert_id": r["alert_id"],
            "account_id": r["account_id"],
            "masked_id": r["masked_id"],
            "cluster_id": r["cluster_id"],
            "category": r["category"],
            "risk_level": r["risk_level"],
            "risk_score": r["risk_score"],
            "detection_date": r["detection_date"],
            "status": r["status"],
            "summary": r["summary"],
            "evidence": json.loads(r["evidence_json"]),
            "provenance": r["provenance"],
            "assigned_to": r["assigned_to"],
            "updated_at": r["updated_at"],
            "notes": [dict(n) for n in notes],
        })
    conn.close()
    return result


def update_alert_status(alert_id: str, new_status: str, actor: str, role: str) -> Optional[Dict]:
    allowed = {"New", "Under Investigation", "Reviewed", "Escalated", "Cleared"}
    if new_status not in allowed:
        raise ValueError(f"Invalid status. Allowed: {sorted(allowed)}")
    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute("SELECT status FROM alerts WHERE alert_id = ?", (alert_id,)).fetchone()
    if not row:
        conn.close()
        return None
    old_status = row["status"]
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    cur.execute(
        "UPDATE alerts SET status = ?, updated_at = ? WHERE alert_id = ?",
        (new_status, now, alert_id),
    )
    conn.commit()
    conn.close()
    log_audit("ALERT_STATUS_CHANGED", f"{actor} ({role})", alert_id, f"Status updated: {old_status} → {new_status}")
    items = [a for a in list_alerts() if a["alert_id"] == alert_id]
    return items[0] if items else None


def add_alert_note(alert_id: str, author: str, role: str, note: str) -> Optional[Dict]:
    if not note.strip():
        raise ValueError("Note cannot be empty.")
    conn = get_conn()
    cur = conn.cursor()
    row = cur.execute("SELECT alert_id FROM alerts WHERE alert_id = ?", (alert_id,)).fetchone()
    if not row:
        conn.close()
        return None
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    cur.execute(
        "INSERT INTO alert_notes (alert_id, author, role, note, created_at) VALUES (?, ?, ?, ?, ?)",
        (alert_id, author, role, note.strip(), now),
    )
    cur.execute("UPDATE alerts SET updated_at = ? WHERE alert_id = ?", (now, alert_id))
    conn.commit()
    conn.close()
    log_audit("ANALYST_NOTE_ADDED", f"{author} ({role})", alert_id, note.strip()[:120])
    items = [a for a in list_alerts() if a["alert_id"] == alert_id]
    return items[0] if items else None


def log_audit(event_type: str, actor: str, target_id: str | None, details: str) -> None:
    conn = get_conn()
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    conn.execute(
        "INSERT INTO audit_logs (event_type, actor, target_id, details, created_at) VALUES (?, ?, ?, ?, ?)",
        (event_type, actor, target_id or "-", details, now),
    )
    conn.commit()
    conn.close()


def list_audit_logs(limit: int = 40) -> List[Dict]:
    conn = get_conn()
    rows = conn.execute("SELECT * FROM audit_logs ORDER BY id DESC LIMIT ?", (limit,)).fetchall()
    conn.close()
    return [dict(r) for r in rows]


def save_contact_submission(name: str, email: str, organization: str, message: str) -> Dict:
    conn = get_conn()
    now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO contact_submissions (name, email, organization, message, created_at) VALUES (?, ?, ?, ?, ?)",
        (name.strip(), email.strip(), organization.strip(), message.strip(), now),
    )
    conn.commit()
    sub_id = cur.lastrowid
    conn.close()
    return {"id": sub_id, "created_at": now, "status": "received"}
