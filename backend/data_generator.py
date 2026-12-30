"""
Synthetic Indian-style financial transaction, mule-network, KYC, and scam-report generator.
Strictly fictional, pseudonymised identifiers — ZERO real personal, bank, UPI, Aadhaar, or PAN data.
"""
from __future__ import annotations

import hashlib
import random
from datetime import datetime, timedelta
from typing import Dict, List, Tuple


SEED = 20270130  # Deterministic seed aligned with demo reproducibility

CITIES = [
    "Pune", "Mumbai", "Bengaluru", "Hyderabad", "Delhi NCR",
    "Chennai", "Ahmedabad", "Jaipur", "Kolkata", "Indore",
    "Lucknow", "Surat", "Nagpur", "Kochi",
]

ACCOUNT_TYPES = ["Savings", "Student", "Gig-Worker", "MSME", "Salary", "Current"]
CHANNELS = ["UPI", "IMPS", "NEFT", "RTGS", "Wallet"]
TX_TYPES = ["P2P_TRANSFER", "MERCHANT_PAY", "BILL_PAY", "TRANSFER", "CASH_OUT", "COMMISSION_PAYOUT"]

MULE_CLUSTERS = [
    {
        "cluster_id": "NET-MULE-01",
        "name": "Fake-Job Onboarding Funnel",
        "typology": "Recruitment Mule Ring",
        "city": "Pune",
        "scam_ref": "SCM-2026-1042",
        "description": (
            "Multiple newly opened student/gig-style accounts receive split deposits linked to a synthetic "
            "work-from-home task offer, then rapidly forward 88–96% of funds onward to two aggregator hubs."
        ),
        "feeder_count": 4,
        "mule_count": 4,
        "hub_count": 2,
        "cashout_count": 1,
        "base_amount": 24500,
    },
    {
        "cluster_id": "NET-MULE-02",
        "name": "Rapid Layering Carousel",
        "typology": "Circular Transfer Ring",
        "city": "Mumbai",
        "scam_ref": "SCM-2026-1089",
        "description": (
            "Coordinated cycle of 6 intermediary accounts moving near-identical amounts in under 25 minutes "
            "with high pass-through velocity and shared device-cluster context flags."
        ),
        "feeder_count": 2,
        "mule_count": 6,
        "hub_count": 1,
        "cashout_count": 1,
        "base_amount": 48000,
    },
    {
        "cluster_id": "NET-MULE-03",
        "name": "Commission Smurfing Syndicate",
        "typology": "Structuring / Split Deposits",
        "city": "Bengaluru",
        "scam_ref": "SCM-2026-1117",
        "description": (
            "High-frequency sub-₹50,000 transfers flowing from impersonation-scam intake accounts into "
            "5 dormant-reactivated accounts before consolidating into an exit wallet."
        ),
        "feeder_count": 3,
        "mule_count": 5,
        "hub_count": 1,
        "cashout_count": 1,
        "base_amount": 44500,
    },
    {
        "cluster_id": "NET-MULE-04",
        "name": "Festival Investment Phishing Pool",
        "typology": "Fan-In / Fan-Out Hub",
        "city": "Hyderabad",
        "scam_ref": "SCM-2026-1154",
        "description": (
            "Phishing-link victims (synthetic) route deposits into a central collector hub that disperses "
            "funds across 4 layered accounts within minutes across IMPS and UPI channels."
        ),
        "feeder_count": 3,
        "mule_count": 4,
        "hub_count": 1,
        "cashout_count": 1,
        "base_amount": 36000,
    },
]

SYNTHETIC_SCAM_EXAMPLES = [
    {
        "id": "SCM-2026-1042",
        "category": "Fake Job Scam",
        "channel": "WhatsApp/Telegram (Synthetic)",
        "date": "2026-12-22",
        "source_reliability": "Medium (User Report)",
        "consent_basis": "Consented Synthetic Demo Report",
        "linked_cluster": "NET-MULE-01",
        "text": (
            "Urgent Part-Time Job! Earn Rs. 5,000–8,000 daily from home by rating hotels and completing "
            "simple prepaid tasks. Just share your bank account or UPI to receive client payouts and "
            "keep 10% commission. Contact HR on Telegram @demo_hr_task."
        ),
    },
    {
        "id": "SCM-2026-1089",
        "category": "Commission-for-Transfer",
        "channel": "SMS (Synthetic)",
        "date": "2026-12-24",
        "source_reliability": "High (Partner Sandbox)",
        "consent_basis": "Consented Synthetic Demo Report",
        "linked_cluster": "NET-MULE-02",
        "text": (
            "Looking for trusted payment partners. Receive business funds in your savings account and "
            "immediately forward 95% via IMPS to our vendor ID. Keep 5% instant profit per transfer. No KYC hassle."
        ),
    },
    {
        "id": "SCM-2026-1117",
        "category": "Impersonation Scam",
        "channel": "Voice Call Transcript (Synthetic)",
        "date": "2026-12-26",
        "source_reliability": "High (Simulated Helpline)",
        "consent_basis": "Consented Synthetic Demo Report",
        "linked_cluster": "NET-MULE-03",
        "text": (
            "This is Officer Verma calling from the Cyber Compliance Desk. A suspicious parcel was linked to "
            "your name. Stay on video call for digital arrest verification and transfer a refundable security "
            "deposit of Rs. 45,000 to our official clearance account immediately."
        ),
    },
    {
        "id": "SCM-2026-1154",
        "category": "Phishing Message",
        "channel": "SMS (Synthetic)",
        "date": "2026-12-27",
        "source_reliability": "High (Phishing Feed Sim)",
        "consent_basis": "Consented Synthetic Demo Report",
        "linked_cluster": "NET-MULE-04",
        "text": (
            "DEAR CUSTOMER, your bank KYC will expire in 2 hours and account will be blocked. "
            "Click http://secure-kyc-update-demo.invalid to verify OTP and PAN details immediately."
        ),
    },
    {
        "id": "SCM-2026-1188",
        "category": "Suspicious Payment Request",
        "channel": "UPI Collect Sim (Synthetic)",
        "date": "2026-12-28",
        "source_reliability": "Medium (User Report)",
        "consent_basis": "Consented Synthetic Demo Report",
        "linked_cluster": None,
        "text": (
            "OLX buyer sent Rs. 12,000 QR code collect request claiming you must enter your UPI PIN to "
            "RECEIVE army-courier advance payment. Approve within 5 minutes."
        ),
    },
]


def mask_account_id(raw_id: str) -> str:
    """Create a deterministic, masked Indian-style pseudonymous account label."""
    digest = hashlib.sha256(raw_id.encode()).hexdigest()[:4].upper()
    suffix = raw_id.split("-")[-1][-4:]
    return f"MT-XXXX-{digest}-{suffix}"


def generate_synthetic_dataset() -> Tuple[List[Dict], List[Dict], List[Dict], List[Dict], List[Dict]]:
    """
    Generate:
      1. accounts: list of synthetic masked account profiles
      2. transactions: ~720 time-ordered synthetic transactions across 30 days
      3. clusters: metadata for coordinated mule clusters
      4. kyc_records: mock KYC review profiles (strictly non-PII)
      5. scam_reports: synthetic scam reports linked as contextual evidence
    """
    rng = random.Random(SEED)
    base_time = datetime(2026, 12, 30, 14, 30, 0)

    accounts: List[Dict] = []
    acc_by_id: Dict[str, Dict] = {}

    def make_account(
        acc_id: str,
        role: str = "normal",
        cluster_id: str | None = None,
        city: str | None = None,
        acc_type: str | None = None,
        dormant_reactivated: bool = False,
        age_days: int | None = None,
        kyc_status: str = "Verified",
    ) -> Dict:
        chosen_city = city or rng.choice(CITIES)
        chosen_type = acc_type or rng.choice(ACCOUNT_TYPES)
        a_days = age_days if age_days is not None else (
            rng.randint(12, 75) if role in ("mule", "hub", "cashout") else rng.randint(180, 1850)
        )
        baseline_avg = round(rng.uniform(1800, 14500), 2) if chosen_type != "MSME" else round(rng.uniform(9000, 32000), 2)
        baseline_bal = round(rng.uniform(12000, 145000), 2)
        acc = {
            "account_id": acc_id,
            "masked_id": mask_account_id(acc_id),
            "account_type": chosen_type,
            "city": chosen_city,
            "bank_code": rng.choice(["SBNK-SIM", "HDFC-SIM", "ICIC-SIM", "AXIS-SIM", "KTK-SIM", "BOB-SIM"]),
            "role_ground_truth": role,  # ONLY used internally for held-out ML evaluation & never exposed as "guilt"
            "cluster_id": cluster_id,
            "account_age_days": a_days,
            "baseline_avg_amount": baseline_avg,
            "current_balance": baseline_bal,
            "dormant_reactivated": dormant_reactivated,
            "declared_purpose": (
                "Student allowance & pocket expenses" if chosen_type == "Student" else
                "Gig delivery payouts" if chosen_type == "Gig-Worker" else
                "Retail small-business receipts" if chosen_type == "MSME" else
                "Salary & household bills"
            ),
            "kyc_status": kyc_status,
            "device_cluster_tag": (
                f"DEV-GRP-{cluster_id[-2:]}" if (cluster_id and role in ("mule", "hub")) else f"DEV-{rng.randint(1000, 9999)}"
            ),
            "created_at": (base_time - timedelta(days=a_days)).strftime("%Y-%m-%d"),
            "is_synthetic": True,
        }
        accounts.append(acc)
        acc_by_id[acc_id] = acc
        return acc

    # 1. Create 55 normal background accounts (including legitimate students, MSMEs, gig workers)
    normal_ids = []
    for i in range(1, 56):
        acc_id = f"ACC-N{i:03d}"
        kyc_st = "Verified" if rng.random() > 0.08 else "Pending Review"
        make_account(acc_id, role="normal", kyc_status=kyc_st)
        normal_ids.append(acc_id)

    # 2. Add 3 legitimate high-activity false-positive stress-test accounts (MSME / Gig-Worker)
    fp_ids = []
    for i, atype in enumerate(["MSME", "Gig-Worker", "Student"], start=1):
        acc_id = f"ACC-L{i:02d}"
        make_account(acc_id, role="normal", acc_type=atype, age_days=rng.randint(240, 900), kyc_status="Verified")
        fp_ids.append(acc_id)

    transactions: List[Dict] = []
    tx_counter = 10001

    def add_tx(
        src: str,
        dst: str,
        amount: float,
        ts: datetime,
        tx_type: str,
        channel: str,
        is_suspicious_gt: int,
        cluster_id: str | None = None,
        note: str = "",
        src_bal_before: float | None = None,
        dst_bal_before: float | None = None,
    ) -> None:
        nonlocal tx_counter
        s_acc = acc_by_id[src]
        d_acc = acc_by_id[dst]
        s_before = round(src_bal_before if src_bal_before is not None else max(amount + rng.uniform(2500, 45000), s_acc["current_balance"]), 2)
        d_before = round(dst_bal_before if dst_bal_before is not None else rng.uniform(4000, 65000), 2)
        s_after = round(max(0.0, s_before - amount), 2)
        d_after = round(d_before + amount, 2)
        tx_id = f"TXN-{tx_counter}"
        tx_counter += 1
        transactions.append({
            "tx_id": tx_id,
            "timestamp": ts.strftime("%Y-%m-%dT%H:%M:%S"),
            "date": ts.strftime("%Y-%m-%d"),
            "source_id": src,
            "source_masked": s_acc["masked_id"],
            "dest_id": dst,
            "dest_masked": d_acc["masked_id"],
            "amount": round(float(amount), 2),
            "tx_type": tx_type,
            "channel": channel,
            "source_balance_before": s_before,
            "source_balance_after": s_after,
            "dest_balance_before": d_before,
            "dest_balance_after": d_after,
            "cluster_id": cluster_id,
            "is_suspicious_gt": is_suspicious_gt,
            "context_note": note,
            "status": "Completed",
        })

    # 3. Generate ~560 normal organic background transactions across last 30 days
    all_normal = normal_ids + fp_ids
    for _ in range(540):
        src, dst = rng.sample(all_normal, 2)
        days_ago = rng.uniform(0.2, 29.5)
        hour = rng.choices(
            population=list(range(24)),
            weights=[1, 1, 1, 1, 1, 2, 3, 5, 7, 9, 10, 10, 9, 8, 8, 9, 10, 10, 9, 8, 6, 4, 2, 1],
        )[0]
        ts = (base_time - timedelta(days=days_ago)).replace(
            hour=hour, minute=rng.randint(0, 59), second=rng.randint(0, 59)
        )
        base = acc_by_id[src]["baseline_avg_amount"]
        amount = round(max(150.0, rng.lognormvariate(0, 0.55) * base * 0.65), 2)
        amount = min(amount, 42000.0)
        tx_type = rng.choices(["P2P_TRANSFER", "MERCHANT_PAY", "BILL_PAY", "TRANSFER"], weights=[40, 30, 18, 12])[0]
        channel = rng.choices(CHANNELS, weights=[58, 18, 12, 4, 8])[0]
        add_tx(src, dst, amount, ts, tx_type, channel, 0, None, "Routine synthetic activity")

    # Add realistic bursts for MSME/Gig accounts (normal, not fraud — tests false-positive resilience)
    for fp_id in fp_ids:
        for d in range(1, 14, 2):
            src = rng.choice(normal_ids)
            ts = base_time - timedelta(days=d, hours=rng.randint(2, 8))
            add_tx(src, fp_id, round(rng.uniform(2200, 9800), 2), ts, "MERCHANT_PAY", "UPI", 0, None, "Legitimate merchant/gig inflow")

    # 4. Generate coordinated mule-account networks with realistic multi-hop timing!
    clusters_out: List[Dict] = []
    mule_account_ids_set = set()

    for c_idx, cfg in enumerate(MULE_CLUSTERS):
        cid = cfg["cluster_id"]
        city = cfg["city"]
        cluster_start = base_time - timedelta(days=20 - c_idx * 4.2, hours=rng.randint(1, 6))

        feeders = [
            make_account(f"ACC-{cid[-2:]}F{i}", role="feeder", cluster_id=cid, city=rng.choice(CITIES), age_days=rng.randint(210, 1100), kyc_status="Verified")["account_id"]
            for i in range(1, cfg["feeder_count"] + 1)
        ]
        mules = [
            make_account(
                f"ACC-{cid[-2:]}M{i}",
                role="mule",
                cluster_id=cid,
                city=city if i % 2 == 0 else rng.choice(CITIES),
                acc_type=rng.choice(["Student", "Gig-Worker", "Savings"]),
                dormant_reactivated=(i % 2 == 1),
                age_days=rng.randint(10, 62),
                kyc_status="Mismatch Flag" if i == 1 else ("Pending Review" if i == 2 else "Verified"),
            )["account_id"]
            for i in range(1, cfg["mule_count"] + 1)
        ]
        hubs = [
            make_account(
                f"ACC-{cid[-2:]}H{i}",
                role="hub",
                cluster_id=cid,
                city=city,
                acc_type="Current" if i == 1 else "Savings",
                dormant_reactivated=True,
                age_days=rng.randint(14, 48),
                kyc_status="Mismatch Flag",
            )["account_id"]
            for i in range(1, cfg["hub_count"] + 1)
        ]
        cashouts = [
            make_account(
                f"ACC-{cid[-2:]}X{i}",
                role="cashout",
                cluster_id=cid,
                city=city,
                acc_type="Current",
                age_days=rng.randint(20, 90),
                kyc_status="Escalated Review",
            )["account_id"]
            for i in range(1, cfg["cashout_count"] + 1)
        ]
        mule_account_ids_set.update(mules + hubs + cashouts)

        # Create multi-wave coordinated money trail so timeline & graph look super rich
        wave_count = 3 if c_idx < 2 else 2
        total_cluster_volume = 0.0
        cluster_tx_count = 0

        for wave in range(wave_count):
            wave_ts = cluster_start + timedelta(days=wave * 2.1, minutes=rng.randint(0, 90))
            # Make wave amounts realistic and slightly varied
            wave_factor = rng.uniform(0.88, 1.18)

            # Layer 1: Feeders -> Mules
            for f_idx, f_id in enumerate(feeders):
                target_mule = mules[f_idx % len(mules)]
                amt = round(cfg["base_amount"] * wave_factor * rng.uniform(0.75, 1.15), 2)
                tx_ts = wave_ts + timedelta(minutes=f_idx * 4 + rng.randint(1, 3))
                add_tx(
                    f_id, target_mule, amt, tx_ts, "TRANSFER", rng.choice(["UPI", "IMPS"]),
                    is_suspicious_gt=1, cluster_id=cid,
                    note=f"Wave {wave + 1} inbound deposit linked to {cfg['scam_ref']}",
                )
                total_cluster_volume += amt
                cluster_tx_count += 1

                # Layer 2: Rapid onward pass-through (mule -> next mule or hub) within 6–18 mins
                pass_amt = round(amt * rng.uniform(0.88, 0.96), 2)
                if cfg["typology"] == "Circular Transfer Ring":
                    next_m = mules[(f_idx + 1) % len(mules)]
                    add_tx(
                        target_mule, next_m, pass_amt, tx_ts + timedelta(minutes=rng.randint(4, 9)),
                        "COMMISSION_PAYOUT", "IMPS", 1, cid,
                        f"Rapid circular hop ({round(pass_amt/amt*100,1)}% retained flow)",
                    )
                    total_cluster_volume += pass_amt
                    cluster_tx_count += 1

                    next_m2 = mules[(f_idx + 2) % len(mules)]
                    pass_amt2 = round(pass_amt * rng.uniform(0.91, 0.97), 2)
                    add_tx(
                        next_m, next_m2, pass_amt2, tx_ts + timedelta(minutes=rng.randint(11, 18)),
                        "TRANSFER", "UPI", 1, cid, "Secondary layering hop",
                    )
                    total_cluster_volume += pass_amt2
                    cluster_tx_count += 1

                    hub_id = hubs[0]
                    add_tx(
                        next_m2, hub_id, round(pass_amt2 * 0.95, 2), tx_ts + timedelta(minutes=rng.randint(20, 29)),
                        "TRANSFER", "IMPS", 1, cid, "Aggregation into collector hub",
                    )
                    total_cluster_volume += pass_amt2 * 0.95
                    cluster_tx_count += 1
                else:
                    # Mule -> cross-mule split -> hub
                    if f_idx % 2 == 0 and len(mules) > 2:
                        hop_m = mules[(f_idx + 1) % len(mules)]
                        split_amt = round(pass_amt * 0.55, 2)
                        rem_amt = round(pass_amt * 0.45, 2)
                        add_tx(
                            target_mule, hop_m, split_amt, tx_ts + timedelta(minutes=rng.randint(5, 11)),
                            "COMMISSION_PAYOUT", "UPI", 1, cid, "Rapid split pass-through",
                        )
                        hub_id = hubs[f_idx % len(hubs)]
                        add_tx(
                            hop_m, hub_id, round(split_amt * 0.94, 2), tx_ts + timedelta(minutes=rng.randint(14, 22)),
                            "TRANSFER", "IMPS", 1, cid, "Consolidation to hub",
                        )
                        add_tx(
                            target_mule, hubs[(f_idx + 1) % len(hubs)], rem_amt, tx_ts + timedelta(minutes=rng.randint(10, 19)),
                            "TRANSFER", "NEFT" if rem_amt > 25000 else "UPI", 1, cid, "Direct hub sweep",
                        )
                        total_cluster_volume += split_amt + split_amt * 0.94 + rem_amt
                        cluster_tx_count += 3
                    else:
                        hub_id = hubs[f_idx % len(hubs)]
                        add_tx(
                            target_mule, hub_id, pass_amt, tx_ts + timedelta(minutes=rng.randint(5, 14)),
                            "TRANSFER", "IMPS", 1, cid,
                            f"Rapid onward movement ({round(pass_amt/amt*100,1)}% pass-through)",
                        )
                        total_cluster_volume += pass_amt
                        cluster_tx_count += 1

            # Layer 3: Hub -> Cash-out / Exit Wallet
            for h_idx, h_id in enumerate(hubs):
                exit_amt = round(cfg["base_amount"] * wave_factor * (len(feeders) / len(hubs)) * rng.uniform(0.72, 0.85), 2)
                add_tx(
                    h_id, cashouts[0], exit_amt, wave_ts + timedelta(minutes=34 + h_idx * 8),
                    "CASH_OUT", "RTGS" if exit_amt > 90000 else "IMPS", 1, cid,
                    "Coordinated exit transfer from collector hub",
                )
                total_cluster_volume += exit_amt
                cluster_tx_count += 1

        # Add a couple of late-night smurfing transfers inside the cluster for realism
        for s_i in range(2):
            late_ts = (cluster_start + timedelta(days=wave_count * 2.1)).replace(hour=rng.choice([1, 2, 3]), minute=rng.randint(10, 50))
            m_src = mules[s_i % len(mules)]
            h_dst = hubs[0]
            amt = round(rng.uniform(47200, 49600), 2)  # Just under ₹50k reporting threshold
            add_tx(m_src, h_dst, amt, late_ts, "TRANSFER", "IMPS", 1, cid, "Late-night threshold-adjacent transfer")
            total_cluster_volume += amt
            cluster_tx_count += 1

        # Connect one mule account to a normal account occasionally (shows why graph + context matters)
        add_tx(
            mules[0], rng.choice(normal_ids), round(rng.uniform(1200, 4800), 2),
            cluster_start + timedelta(hours=12), "P2P_TRANSFER", "UPI", 0, None,
            "Benign personal transfer (shared graph edge)",
        )

        clusters_out.append({
            "cluster_id": cid,
            "name": cfg["name"],
            "typology": cfg["typology"],
            "city": cfg["city"],
            "scam_ref": cfg["scam_ref"],
            "description": cfg["description"],
            "account_ids": feeders + mules + hubs + cashouts,
            "feeders": feeders,
            "mules": mules,
            "hubs": hubs,
            "cashouts": cashouts,
            "tx_count": cluster_tx_count,
            "total_volume": round(total_cluster_volume, 2),
            "start_time": cluster_start.strftime("%Y-%m-%dT%H:%M:%S"),
        })

    # Add 12 standalone anomalous transfers (sharp activity spike on previously quiet accounts)
    spike_targets = normal_ids[:3]
    for s_idx, sp_acc in enumerate(spike_targets):
        for k in range(3):
            ts = (base_time - timedelta(days=1.2 + s_idx * 1.1, hours=k * 0.4)).replace(hour=rng.choice([0, 2, 23]))
            amt = round(rng.uniform(44000, 88000), 2)
            src = rng.choice(normal_ids[10:25])
            add_tx(src, sp_acc, amt, ts, "TRANSFER", "IMPS", 1, None, "Sharp deviation vs account baseline")

    # Sort chronologically ascending so time-aware feature engineering has zero leakage
    transactions.sort(key=lambda x: x["timestamp"])

    # 5. Build Mock KYC Review Records (Strictly synthetic & masked — ZERO real Aadhaar/PAN/PII)
    kyc_records: List[Dict] = []
    suspicious_sample = [a for a in accounts if a["account_id"] in mule_account_ids_set]
    normal_sample = [a for a in accounts if a["role_ground_truth"] == "normal"][:12]
    for idx, acc in enumerate(suspicious_sample[:14] + normal_sample):
        is_flagged = acc["account_id"] in mule_account_ids_set
        has_mismatch = is_flagged and (idx % 2 == 0 or acc["role_ground_truth"] in ("hub", "cashout"))
        dup_cluster = (
            f"DUP-SYN-{acc['cluster_id'][-2:]}" if (is_flagged and idx % 3 == 0 and acc["cluster_id"]) else None
        )
        doc_status = (
            "Mismatch Flagged" if has_mismatch else
            "Manual Review Pending" if (is_flagged and idx % 3 == 1) else
            "Verified (Synthetic)"
        )
        addr_match = not has_mismatch
        declared_vs_observed = (
            "High Variance" if is_flagged and acc["account_type"] in ("Student", "Gig-Worker") else
            "Moderate Variance" if is_flagged else
            "Consistent"
        )
        kyc_risk = (
            rng.randint(72, 95) if has_mismatch else
            rng.randint(48, 70) if (is_flagged or dup_cluster) else
            rng.randint(8, 28)
        )
        indicators = []
        if has_mismatch:
            indicators.append("Synthetic document metadata mismatch requires analyst check")
        if dup_cluster:
            indicators.append(f"Shares synthetic address/onboarding fingerprint ({dup_cluster})")
        if declared_vs_observed == "High Variance":
            indicators.append(f"Observed velocity exceeds declared {acc['account_type']} profile")
        if acc["dormant_reactivated"]:
            indicators.append("Account reactivated after simulated dormancy window")
        if not indicators:
            indicators.append("No synthetic KYC discrepancy detected")

        kyc_records.append({
            "kyc_id": f"KYC-SYN-{3001 + idx}",
            "account_id": acc["account_id"],
            "masked_id": acc["masked_id"],
            "account_type": acc["account_type"],
            "city": acc["city"],
            "doc_token": f"DOC-HASH-{hashlib.md5(acc['account_id'].encode()).hexdigest()[:6].upper()}",
            "kyc_verification_status": "Review Required" if (has_mismatch or dup_cluster) else "Verified",
            "document_status": doc_status,
            "address_match": addr_match,
            "duplicate_profile_group": dup_cluster,
            "profile_consistency": declared_vs_observed,
            "kyc_risk_score": kyc_risk,
            "indicators": indicators,
            "last_checked": (base_time - timedelta(days=rng.randint(0, 6), hours=rng.randint(1, 12))).strftime("%Y-%m-%d %H:%M"),
            "provenance": "Mock KYC Verification Sandbox (No real Aadhaar/PAN stored)",
            "history": [
                {"date": acc["created_at"], "event": "Synthetic onboarding completed (mock doc token)"},
                {
                    "date": (base_time - timedelta(days=rng.randint(1, 5))).strftime("%Y-%m-%d"),
                    "event": "Automated consistency check: " + ("Mismatch indicator raised" if has_mismatch else "Passed"),
                },
            ],
        })

    return accounts, transactions, clusters_out, kyc_records, SYNTHETIC_SCAM_EXAMPLES
