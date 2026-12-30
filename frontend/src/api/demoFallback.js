/**
 * Standalone in-browser synthetic demo engine for MuleTrace India.
 * Automatically activates when the FastAPI backend is unreachable (e.g., on static GitHub Pages).
 * When FastAPI is live locally or via VITE_API_BASE (Render), live API calls remain primary.
 * Strictly fictional masked data — ZERO real personal, bank, UPI, Aadhaar, or PAN data.
 */

const CITIES = ['Pune', 'Mumbai', 'Bengaluru', 'Hyderabad', 'Delhi NCR', 'Chennai', 'Ahmedabad', 'Jaipur', 'Kolkata', 'Indore'];
const ACC_TYPES = ['Savings', 'Student', 'Gig-Worker', 'MSME', 'Salary', 'Current'];
const CHANNELS = ['UPI', 'IMPS', 'NEFT', 'RTGS', 'Wallet'];
const STORAGE_ALERTS_KEY = 'muletrace_demo_alerts_v1';
const STORAGE_AUDIT_KEY = 'muletrace_demo_audit_v1';

// Simple deterministic PRNG (Mulberry32)
function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function maskId(raw) {
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const hex = (h >>> 0).toString(16).toUpperCase().padStart(4, '0').slice(0, 4);
  const suf = raw.slice(-4).toUpperCase();
  return `MT-XXXX-${hex}-${suf}`;
}

export const DEMO_SCAM_EXAMPLES = [
  {
    id: 'SCM-2026-1042',
    category: 'Fake Job Scam',
    channel: 'WhatsApp/Telegram (Synthetic)',
    date: '2026-12-22',
    source_reliability: 'Medium (User Report)',
    consent_basis: 'Consented Synthetic Demo Report',
    linked_cluster: 'NET-MULE-01',
    text: 'Urgent Part-Time Job! Earn Rs. 5,000–8,000 daily from home by rating hotels and completing simple prepaid tasks. Just share your bank account or UPI to receive client payouts and keep 10% commission. Contact HR on Telegram @demo_hr_task.',
  },
  {
    id: 'SCM-2026-1089',
    category: 'Commission-for-Transfer',
    channel: 'SMS (Synthetic)',
    date: '2026-12-24',
    source_reliability: 'High (Partner Sandbox)',
    consent_basis: 'Consented Synthetic Demo Report',
    linked_cluster: 'NET-MULE-02',
    text: 'Looking for trusted payment partners. Receive business funds in your savings account and immediately forward 95% via IMPS to our vendor ID. Keep 5% instant profit per transfer. No KYC hassle.',
  },
  {
    id: 'SCM-2026-1117',
    category: 'Impersonation Scam',
    channel: 'Voice Call Transcript (Synthetic)',
    date: '2026-12-26',
    source_reliability: 'High (Simulated Helpline)',
    consent_basis: 'Consented Synthetic Demo Report',
    linked_cluster: 'NET-MULE-03',
    text: 'This is Officer Verma calling from the Cyber Compliance Desk. A suspicious parcel was linked to your name. Stay on video call for digital arrest verification and transfer a refundable security deposit of Rs. 45,000 to our official clearance account immediately.',
  },
  {
    id: 'SCM-2026-1154',
    category: 'Phishing Message',
    channel: 'SMS (Synthetic)',
    date: '2026-12-27',
    source_reliability: 'High (Phishing Feed Sim)',
    consent_basis: 'Consented Synthetic Demo Report',
    linked_cluster: 'NET-MULE-04',
    text: 'DEAR CUSTOMER, your bank KYC will expire in 2 hours and account will be blocked. Click http://secure-kyc-update-demo.invalid to verify OTP and PAN details immediately.',
  },
  {
    id: 'SCM-2026-1188',
    category: 'Suspicious Payment Request',
    channel: 'UPI Collect Sim (Synthetic)',
    date: '2026-12-28',
    source_reliability: 'Medium (User Report)',
    consent_basis: 'Consented Synthetic Demo Report',
    linked_cluster: null,
    text: 'OLX buyer sent Rs. 12,000 QR code collect request claiming you must enter your UPI PIN to RECEIVE army-courier advance payment. Approve within 5 minutes.',
  },
];

const CLUSTER_CONFIGS = [
  {
    cluster_id: 'NET-MULE-01',
    name: 'Fake-Job Onboarding Funnel',
    typology: 'Recruitment Mule Ring',
    city: 'Pune',
    scam_ref: 'SCM-2026-1042',
    description: 'Multiple newly opened student/gig-style accounts receive split deposits linked to a synthetic work-from-home task offer, then rapidly forward 88–96% of funds onward to two aggregator hubs.',
    feeders: 4, mules: 4, hubs: 2, cashouts: 1, baseAmount: 24500, risk: 94.2,
  },
  {
    cluster_id: 'NET-MULE-02',
    name: 'Rapid Layering Carousel',
    typology: 'Circular Transfer Ring',
    city: 'Mumbai',
    scam_ref: 'SCM-2026-1089',
    description: 'Coordinated cycle of 6 intermediary accounts moving near-identical amounts in under 25 minutes with high pass-through velocity and shared device-cluster context flags.',
    feeders: 2, mules: 6, hubs: 1, cashouts: 1, baseAmount: 48000, risk: 91.8,
  },
  {
    cluster_id: 'NET-MULE-03',
    name: 'Commission Smurfing Syndicate',
    typology: 'Structuring / Split Deposits',
    city: 'Bengaluru',
    scam_ref: 'SCM-2026-1117',
    description: 'High-frequency sub-₹50,000 transfers flowing from impersonation-scam intake accounts into 5 dormant-reactivated accounts before consolidating into an exit wallet.',
    feeders: 3, mules: 5, hubs: 1, cashouts: 1, baseAmount: 44500, risk: 88.6,
  },
  {
    cluster_id: 'NET-MULE-04',
    name: 'Festival Investment Phishing Pool',
    typology: 'Fan-In / Fan-Out Hub',
    city: 'Hyderabad',
    scam_ref: 'SCM-2026-1154',
    description: 'Phishing-link victims (synthetic) route deposits into a central collector hub that disperses funds across 4 layered accounts within minutes across IMPS and UPI channels.',
    feeders: 3, mules: 4, hubs: 1, cashouts: 1, baseAmount: 36000, risk: 86.4,
  },
];

const MODEL_EVALUATION = {
  split_info: {
    method: 'Chronological 65% Train / 35% Held-Out Test',
    train_samples: 451,
    test_samples: 244,
    test_positive_rate: 15.2,
    note: 'Pre-computed from the MuleTrace Python Scikit-learn + NetworkX pipeline on the synthetic benchmark.',
  },
  models: [
    { name: 'Rule Baseline', precision: 100.0, recall: 70.3, f1_score: 82.5, pr_auc: 99.0, roc_auc: 99.9, false_positive_rate: 0.0, threshold: 45.0 },
    { name: 'Isolation Forest', precision: 63.0, recall: 78.4, f1_score: 69.9, pr_auc: 82.1, roc_auc: 94.6, false_positive_rate: 8.21, threshold: 52.0 },
    { name: 'Random Forest (Tabular ML)', precision: 100.0, recall: 75.7, f1_score: 86.2, pr_auc: 98.5, roc_auc: 99.7, false_positive_rate: 0.0, threshold: 50.0 },
    { name: 'Combined Graph + ML (MuleTrace)', precision: 100.0, recall: 75.7, f1_score: 86.2, pr_auc: 99.7, roc_auc: 99.9, false_positive_rate: 0.0, threshold: 50.0 },
  ],
};

const FEATURE_IMPORTANCES = [
  { feature: 'rapid_after_in_min', label: 'Pass-Through Time Gap', importance: 24.8 },
  { feature: 'amount_vs_baseline', label: 'Amount vs Baseline', importance: 17.6 },
  { feature: 'src_age_days', label: 'Account Age', importance: 14.1 },
  { feature: 'out_to_in_ratio_prev', label: 'Out/In Flow Ratio', importance: 11.4 },
  { feature: 'graph_degree_prev', label: 'Prior Graph Degree', importance: 9.8 },
  { feature: 'is_commission_or_cashout', label: 'Commission / Cash-Out Type', importance: 8.2 },
  { feature: 'tx_count_last_24h', label: '24h Velocity', importance: 7.4 },
  { feature: 'is_dormant_reactivated', label: 'Dormant Reactivation', importance: 6.7 },
];

export const DEMO_LANGUAGES = [
  { code: 'en', name: 'English', native: 'English', speech: 'en-IN' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', speech: 'hi-IN' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', speech: 'mr-IN' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', speech: 'ta-IN' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', speech: 'te-IN' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', speech: 'bn-IN' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', speech: 'gu-IN' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', speech: 'kn-IN' },
  { code: 'es', name: 'Spanish', native: 'Español', speech: 'es-ES' },
];

// Build deterministic dataset once on demand
let CACHE = null;
function getDataset() {
  if (CACHE) return CACHE;
  const rng = mulberry32(20270130);
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const baseDate = new Date('2026-12-30T14:30:00');
  const fmtTs = (d) => d.toISOString().slice(0, 19);

  const accounts = [];
  const accMap = {};
  const addAcc = (id, role, cluster_id, city, accType, age, kyc, dormant) => {
    const a = {
      account_id: id,
      masked_id: maskId(id),
      account_type: accType || pick(ACC_TYPES),
      city: city || pick(CITIES),
      bank_code: pick(['SBNK-SIM', 'HDFC-SIM', 'ICIC-SIM', 'AXIS-SIM', 'KTK-SIM']),
      role_tag: role,
      cluster_id,
      account_age_days: age,
      dormant_reactivated: dormant,
      kyc_status: kyc,
      created_at: fmtTs(new Date(baseDate.getTime() - age * 86400000)).slice(0, 10),
    };
    accounts.push(a);
    accMap[id] = a;
    return a;
  };

  const normalIds = [];
  for (let i = 1; i <= 50; i++) {
    const id = `ACC-N${String(i).padStart(3, '0')}`;
    addAcc(id, 'normal', null, null, null, 180 + Math.floor(rng() * 1400), rng() > 0.08 ? 'Verified' : 'Pending Review', false);
    normalIds.push(id);
  }

  const transactions = [];
  let txNum = 10001;
  const addTx = (src, dst, amount, dt, txType, channel, riskScore, clusterId, note, rapidMin, ratio) => {
    const ts = fmtTs(dt);
    const level = riskScore >= 70 ? 'High' : riskScore >= 40 ? 'Medium' : 'Low';
    const indicators =
      riskScore >= 70
        ? [
            `Rapid onward pass-through (${rapidMin} min after inbound funds)`,
            amount >= 43000 && amount <= 49999 ? 'Amount structured just below ₹50,000 threshold' : `Amount is ${ratio}× above account baseline`,
            `Connected to high-risk cluster ${clusterId || 'network'}`,
          ]
        : riskScore >= 40
        ? ['Moderate deviation from historical account baseline', 'Isolation Forest flagged elevated velocity']
        : ['Transaction aligns closely with historical baseline behaviour'];
    transactions.push({
      tx_id: `TXN-${txNum++}`,
      timestamp: ts,
      date: ts.slice(0, 10),
      source_id: src,
      source_masked: accMap[src].masked_id,
      dest_id: dst,
      dest_masked: accMap[dst].masked_id,
      amount: Math.round(amount * 100) / 100,
      tx_type: txType,
      channel,
      cluster_id: clusterId,
      context_note: note,
      rf_score: Math.round(Math.min(99, riskScore * (0.94 + rng() * 0.1)) * 10) / 10,
      anomaly_score: Math.round(Math.min(98, riskScore * (0.8 + rng() * 0.25)) * 10) / 10,
      graph_score: Math.round(Math.min(98, clusterId ? 72 + rng() * 24 : 10 + rng() * 34) * 10) / 10,
      rule_score: Math.round(Math.min(98, riskScore * (0.78 + rng() * 0.22)) * 10) / 10,
      risk_score: Math.round(riskScore * 10) / 10,
      risk_level: level,
      indicators,
      rapid_after_in_min: rapidMin,
      amount_vs_baseline: ratio,
      status: riskScore >= 70 ? 'Flagged for Review' : riskScore >= 45 ? 'Monitor' : 'Cleared (Auto)',
    });
  };

  // Organic normal background transactions across 24 days
  for (let i = 0; i < 420; i++) {
    const s = pick(normalIds);
    let d = pick(normalIds);
    if (s === d) d = normalIds[(normalIds.indexOf(s) + 1) % normalIds.length];
    const dt = new Date(baseDate.getTime() - rng() * 24 * 86400000);
    const amt = 450 + rng() * 22000;
    const isMed = rng() > 0.87;
    addTx(
      s, d, amt, dt,
      pick(['P2P_TRANSFER', 'MERCHANT_PAY', 'BILL_PAY', 'TRANSFER']),
      pick(['UPI', 'UPI', 'UPI', 'IMPS', 'NEFT', 'Wallet']),
      isMed ? 42 + rng() * 24 : 8 + rng() * 29,
      null,
      'Routine synthetic activity',
      Math.round(180 + rng() * 900),
      Math.round((0.6 + rng() * 1.1) * 10) / 10
    );
  }

  // Coordinated mule clusters
  const clusters = [];
  const edgeAgg = {};
  const recordEdge = (s, d, amt, ts, channel, suspicious, cid) => {
    const k = `${s}->${d}`;
    if (!edgeAgg[k]) {
      edgeAgg[k] = { id: `E-${s}-${d}`, source: s, target: d, tx_count: 0, total_amount: 0, last_ts: ts, channels: new Set(), cluster_ids: new Set(), suspicious: false };
    }
    edgeAgg[k].tx_count += 1;
    edgeAgg[k].total_amount += amt;
    edgeAgg[k].channels.add(channel);
    if (suspicious) edgeAgg[k].suspicious = true;
    if (cid) edgeAgg[k].cluster_ids.add(cid);
    if (ts > edgeAgg[k].last_ts) edgeAgg[k].last_ts = ts;
  };

  CLUSTER_CONFIGS.forEach((cfg, cIdx) => {
    const cid = cfg.cluster_id;
    const feeders = Array.from({ length: cfg.feeders }, (_, i) => addAcc(`ACC-${cid.slice(-2)}F${i + 1}`, 'feeder', cid, null, null, 280 + i * 90, 'Verified', false).account_id);
    const mules = Array.from({ length: cfg.mules }, (_, i) => addAcc(`ACC-${cid.slice(-2)}M${i + 1}`, 'mule', cid, cfg.city, pick(['Student', 'Gig-Worker', 'Savings']), 14 + i * 9, i === 0 ? 'Mismatch Flag' : i === 1 ? 'Pending Review' : 'Verified', i % 2 === 0).account_id);
    const hubs = Array.from({ length: cfg.hubs }, (_, i) => addAcc(`ACC-${cid.slice(-2)}H${i + 1}`, 'hub', cid, cfg.city, 'Current', 18 + i * 11, 'Mismatch Flag', true).account_id);
    const cashouts = Array.from({ length: cfg.cashouts }, (_, i) => addAcc(`ACC-${cid.slice(-2)}X${i + 1}`, 'cashout', cid, cfg.city, 'Current', 26, 'Escalated Review', false).account_id);

    const startDt = new Date(baseDate.getTime() - (16 - cIdx * 3.5) * 86400000);
    let vol = 0;
    let cnt = 0;
    for (let w = 0; w < 2; w++) {
      const wDt = new Date(startDt.getTime() + w * 2.2 * 86400000);
      feeders.forEach((fId, fi) => {
        const mId = mules[fi % mules.length];
        const amt = cfg.baseAmount * (0.85 + rng() * 0.25);
        const t1 = new Date(wDt.getTime() + fi * 4 * 60000);
        addTx(fId, mId, amt, t1, 'TRANSFER', fi % 2 === 0 ? 'UPI' : 'IMPS', 72 + rng() * 14, cid, `Wave ${w + 1} inbound linked to ${cfg.scam_ref}`, Math.round(6 + rng() * 18), Math.round((3.1 + rng() * 2) * 10) / 10);
        recordEdge(fId, mId, amt, fmtTs(t1), 'UPI', true, cid);
        vol += amt; cnt++;

        const nextM = mules[(fi + 1) % mules.length];
        const a2 = amt * 0.93;
        const t2 = new Date(t1.getTime() + (6 + fi * 2) * 60000);
        addTx(mId, nextM, a2, t2, 'COMMISSION_PAYOUT', 'IMPS', 81 + rng() * 13, cid, 'Rapid onward layering hop (93% retained)', Math.round(5 + rng() * 10), 4.2);
        recordEdge(mId, nextM, a2, fmtTs(t2), 'IMPS', true, cid);
        vol += a2; cnt++;

        const hId = hubs[fi % hubs.length];
        const a3 = a2 * 0.94;
        const t3 = new Date(t2.getTime() + 9 * 60000);
        addTx(nextM, hId, a3, t3, 'TRANSFER', 'IMPS', 84 + rng() * 12, cid, 'Aggregation into collector hub', 8, 5.1);
        recordEdge(nextM, hId, a3, fmtTs(t3), 'IMPS', true, cid);
        vol += a3; cnt++;
      });

      hubs.forEach((hId, hi) => {
        const exitAmt = cfg.baseAmount * 1.9;
        const t4 = new Date(wDt.getTime() + (38 + hi * 6) * 60000);
        addTx(hId, cashouts[0], exitAmt, t4, 'CASH_OUT', 'RTGS', 92 + rng() * 6, cid, 'Coordinated exit transfer from collector hub', 11, 6.4);
        recordEdge(hId, cashouts[0], exitAmt, fmtTs(t4), 'RTGS', true, cid);
        vol += exitAmt; cnt++;
      });
    }

    // One benign edge to a normal account
    recordEdge(mules[0], normalIds[cIdx], 2400, fmtTs(new Date(startDt.getTime() + 86400000)), 'UPI', false, null);

    clusters.push({
      cluster_id: cid,
      name: cfg.name,
      typology: cfg.typology,
      city: cfg.city,
      scam_ref: cfg.scam_ref,
      description: cfg.description,
      account_ids: [...feeders, ...mules, ...hubs, ...cashouts],
      feeders, mules, hubs, cashouts,
      member_count: feeders.length + mules.length + hubs.length + cashouts.length,
      tx_count: cnt,
      total_volume: Math.round(vol),
      network_risk_score: cfg.risk,
      rapid_hop_count: cnt - feeders.length,
      has_cycle: cfg.typology.includes('Circular'),
      kyc_flag_count: 3,
      start_time: fmtTs(startDt),
      indicators: [
        `${mules.length} intermediary accounts forwarding funds rapidly`,
        `Multiple rapid pass-through hops (< 35 min window) detected`,
        `Linked synthetic complaint context: ${cfg.scam_ref}`,
      ],
    });
  });

  // Record edges for normal background subset for inspector lookups
  transactions.filter((t) => !t.cluster_id).slice(0, 60).forEach((t) => recordEdge(t.source_id, t.dest_id, t.amount, t.timestamp, t.channel, false, null));

  const edges = Object.values(edgeAgg).map((e) => ({
    ...e,
    total_amount: Math.round(e.total_amount),
    avg_amount: Math.round(e.total_amount / e.tx_count),
    channels: Array.from(e.channels),
    cluster_ids: Array.from(e.cluster_ids),
  }));

  // Compute node metrics
  const nodeMetrics = {};
  accounts.forEach((a) => {
    const inTxs = transactions.filter((t) => t.dest_id === a.account_id);
    const outTxs = transactions.filter((t) => t.source_id === a.account_id);
    const inVol = inTxs.reduce((s, t) => s + t.amount, 0);
    const outVol = outTxs.reduce((s, t) => s + t.amount, 0);
    const peers = Array.from(new Set([...inTxs.map((t) => t.source_id), ...outTxs.map((t) => t.dest_id)]));
    const riskScore =
      a.role_tag === 'hub' ? 93.4 :
      a.role_tag === 'cashout' ? 91.2 :
      a.role_tag === 'mule' ? 81.5 :
      a.role_tag === 'feeder' ? 54.0 :
      Math.round((14 + rng() * 24) * 10) / 10;

    nodeMetrics[a.account_id] = {
      ...a,
      in_tx_count: inTxs.length,
      out_tx_count: outTxs.length,
      in_volume: Math.round(inVol),
      out_volume: Math.round(outVol),
      in_degree: new Set(inTxs.map((t) => t.source_id)).size,
      out_degree: new Set(outTxs.map((t) => t.dest_id)).size,
      pass_through_ratio: inVol > 0 ? Math.min(1.4, Math.round((outVol / inVol) * 100) / 100) : 0,
      rapid_hops: a.role_tag === 'mule' || a.role_tag === 'hub' ? 3 + Math.floor(rng() * 3) : 0,
      pagerank: a.role_tag === 'hub' ? 0.084 : a.role_tag === 'mule' ? 0.046 : 0.014,
      betweenness: a.role_tag === 'hub' ? 0.21 : 0.04,
      in_cycle: a.cluster_id === 'NET-MULE-02' && a.role_tag === 'mule',
      graph_risk_score: riskScore,
      risk_score: riskScore,
      risk_level: riskScore >= 70 ? 'High' : riskScore >= 40 ? 'Medium' : 'Low',
      connected_count: peers.length,
      connected_accounts: peers.slice(0, 10),
    };
  });

  // KYC Records
  const kycRecords = [...accounts.filter((a) => ['mule', 'hub', 'cashout'].includes(a.role_tag)).slice(0, 12), ...accounts.filter((a) => a.role_tag === 'normal').slice(0, 10)].map((a, idx) => {
    const flagged = a.role_tag !== 'normal';
    const mismatch = flagged && (idx % 2 === 0 || a.role_tag === 'hub');
    const dup = flagged && idx % 3 === 0 ? `DUP-SYN-${a.cluster_id.slice(-2)}` : null;
    return {
      kyc_id: `KYC-SYN-${3001 + idx}`,
      account_id: a.account_id,
      masked_id: a.masked_id,
      account_type: a.account_type,
      city: a.city,
      doc_token: `DOC-HASH-${maskId(a.account_id).slice(-4)}A${idx}`,
      kyc_verification_status: mismatch || dup ? 'Review Required' : 'Verified',
      document_status: mismatch ? 'Mismatch Flagged' : flagged ? 'Manual Review Pending' : 'Verified (Synthetic)',
      address_match: !mismatch,
      duplicate_profile_group: dup,
      profile_consistency: mismatch ? 'High Variance' : flagged ? 'Moderate Variance' : 'Consistent',
      kyc_risk_score: mismatch ? 84 + (idx % 10) : flagged ? 58 + (idx % 11) : 14 + (idx % 12),
      indicators: mismatch
        ? ['Synthetic document metadata mismatch requires analyst check', ...(dup ? [`Shares synthetic onboarding token (${dup})`] : []), 'Observed velocity exceeds declared profile']
        : ['No synthetic KYC discrepancy detected'],
      last_checked: '2026-12-28 14:20',
      provenance: 'Mock KYC Verification Sandbox (No real Aadhaar/PAN stored)',
      history: [
        { date: a.created_at, event: 'Synthetic onboarding completed (mock doc token)' },
        { date: '2026-12-28', event: mismatch ? 'Consistency check: Mismatch indicator raised' : 'Consistency check: Passed' },
      ],
    };
  });

  // Sort transactions newest first
  transactions.sort((a, b) => (b.timestamp > a.timestamp ? 1 : -1));

  CACHE = { accounts, accMap, transactions, clusters, edges, nodeMetrics, kycRecords };
  return CACHE;
}

function getStoredAlerts() {
  try {
    const raw = localStorage.getItem(STORAGE_ALERTS_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  const { clusters, nodeMetrics } = getDataset();
  const statuses = ['New', 'Under Investigation', 'New', 'Escalated', 'Reviewed', 'Under Investigation', 'New', 'Cleared'];
  const list = [];
  let idx = 1;
  clusters.forEach((c) => {
    [...c.hubs.slice(0, 1), ...c.cashouts.slice(0, 1), ...c.mules.slice(0, 2)].forEach((aid) => {
      const m = nodeMetrics[aid];
      list.push({
        alert_id: `ALT-${2700 + idx}`,
        account_id: aid,
        masked_id: m.masked_id,
        cluster_id: c.cluster_id,
        category: m.role_tag === 'hub' ? 'Collector Hub Activity' : m.role_tag === 'cashout' ? 'Exit Transfer Anomaly' : 'Rapid Pass-Through Mule Pattern',
        risk_level: m.risk_score >= 70 ? 'High' : 'Medium',
        risk_score: m.risk_score,
        detection_date: '2026-12-29 14:22:10',
        status: statuses[(idx - 1) % statuses.length],
        summary: `Review recommended for ${m.masked_id} (${m.account_type}, ${m.city}): linked to '${c.name}' cluster. Investigation lead only — not a guilt verdict.`,
        evidence: [
          `Rapid pass-through hops (< 35 min): ${m.rapid_hops}`,
          `Connected to ${m.connected_count} accounts inside ${c.cluster_id}`,
          `Linked synthetic complaint context: ${c.scam_ref}`,
        ],
        provenance: `MuleTrace ML + NetworkX Engine • Demo Case ${c.scam_ref}`,
        assigned_to: idx % 2 === 1 ? 'Priya Nair' : 'Aarav Deshmukh',
        updated_at: '2026-12-29 14:22:10',
        notes: idx === 1 ? [{ id: 1, author: 'Priya Nair', role: 'Analyst', note: 'Initial review: rapid pass-through matches synthetic complaint SCM-2026-1042.', created_at: '2026-12-29 15:02:00' }] : [],
      });
      idx++;
    });
  });
  return list;
}

function saveAlerts(list) {
  try { localStorage.setItem(STORAGE_ALERTS_KEY, JSON.stringify(list)); } catch { /* ignore */ }
}

function getStoredAudit() {
  try {
    const raw = localStorage.getItem(STORAGE_AUDIT_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return [
    { id: 1, event_type: 'SYSTEM_SEED', actor: 'MuleTrace Engine', target_id: 'SYNTHETIC-BATCH-01', details: 'Initialized standalone interactive synthetic demo dataset.', created_at: '2026-12-30 12:00:00' },
  ];
}

function pushAudit(event_type, actor, target_id, details) {
  const logs = getStoredAudit();
  logs.unshift({ id: Date.now(), event_type, actor, target_id, details, created_at: new Date().toISOString().slice(0, 19).replace('T', ' ') });
  try { localStorage.setItem(STORAGE_AUDIT_KEY, JSON.stringify(logs.slice(0, 40))); } catch { /* ignore */ }
}

// Local scam classifier matching backend rules
export function demoAnalyzeScam(message) {
  const lower = String(message || '').toLowerCase().trim();
  const rules = {
    'Fake Job Scam': { kw: ['part-time', 'work from home', 'rate hotels', 'prepaid task', 'daily', 'earn rs', 'telegram', 'share your bank account', 'commission', 'hr'], act: 'Do not share bank/UPI details or perform prepaid tasks. Verify employers independently and report to cybercrime.gov.in (1930).' },
    'Commission-for-Transfer': { kw: ['forward', 'commission', 'payment partner', 'receive funds', 'vendor id', 'instant profit', 'no kyc', 'mule', '95%'], act: 'High money-mule recruitment indicator. RBI warns against letting anyone use your account for a fee.' },
    'Phishing Message': { kw: ['kyc will expire', 'blocked', 'click', 'http://', 'otp', 'pan', 'aadhaar', 'suspended', 'verify', 'link'], act: 'Never click SMS links or enter OTP/KYC details. Open your official bank app directly.' },
    'Impersonation Scam': { kw: ['officer', 'cyber', 'police', 'digital arrest', 'parcel', 'security deposit', 'clearance account', 'video call', 'rbi'], act: 'Agencies never conduct "digital arrests" over video calls. Hang up and call 1930.' },
    'Suspicious Payment Request': { kw: ['qr code', 'collect request', 'upi pin', 'olx', 'army', 'courier', 'advance payment', 'receive'], act: 'You NEVER need to enter your UPI PIN or scan a QR code to RECEIVE money.' },
  };
  let best = 'Benign / Low-Risk Text';
  let bestScore = 0;
  let hits = [];
  const breakdown = Object.entries(rules).map(([cat, cfg]) => {
    const matched = cfg.kw.filter((w) => lower.includes(w));
    const score = Math.min(matched.length * 22, 98);
    if (score > bestScore) { bestScore = score; best = cat; hits = matched; }
    return { category: cat, score };
  }).sort((a, b) => b.score - a.score);

  if (bestScore < 20) {
    return {
      category: 'Benign / Low-Risk Text', risk_level: 'Low', risk_score: 14, confidence: 78, matched_signals: [],
      explanation: 'No strong recruitment, phishing, impersonation, or UPI-collect manipulation phrases detected.',
      recommended_action: 'Always verify unsolicited payment requests even when automated flags are low.',
      category_breakdown: breakdown,
    };
  }
  const rs = Math.min(96, Math.max(45, bestScore + 26));
  return {
    category: best, risk_level: rs >= 70 ? 'High' : 'Medium', risk_score: rs, confidence: 88, matched_signals: hits,
    explanation: `Pattern analysis detected '${best}' indicators (${hits.slice(0, 5).join(', ')}). Treat as contextual evidence requiring human review.`,
    recommended_action: rules[best].act, category_breakdown: breakdown,
  };
}

export const demoFallback = {
  health: () => ({ status: 'ok', mode: 'STANDALONE_DEMO' }),

  publicStats: () => {
    const ds = getDataset();
    return {
      transactions_analysed: ds.transactions.length,
      suspicious_activities_detected: ds.transactions.filter((t) => t.risk_level === 'High').length,
      networks_identified: ds.clusters.length,
      alerts_generated: getStoredAlerts().length,
      synthetic_accounts: ds.accounts.length,
      label: 'DEMO / SYNTHETIC BENCHMARK DATA',
    };
  },

  login: (email, password) => {
    const e = String(email || '').trim().toLowerCase();
    if (e === 'admin@muletrace.demo' && password === 'Admin@2027') {
      return { token: 'mt-static-admin', user: { email: e, full_name: 'Aarav Deshmukh', role: 'Admin', department: 'Financial Crime Governance' } };
    }
    if (e === 'analyst@muletrace.demo' && password === 'Analyst@2027') {
      return { token: 'mt-static-analyst', user: { email: e, full_name: 'Priya Nair', role: 'Analyst', department: 'Network Investigations Unit' } };
    }
    throw new Error('Use demo creds: analyst@muletrace.demo / Analyst@2027 or admin@muletrace.demo / Admin@2027');
  },

  register: (p) => ({ token: 'mt-static-user', user: { email: p.email, full_name: p.full_name, role: p.role || 'Analyst', department: 'Demo Unit' } }),
  forgotPassword: (email) => ({ status: 'sent', message: `Demo reset simulation recorded for ${email}. No real email sent.` }),

  dashboardOverview: () => {
    const ds = getDataset();
    const alerts = getStoredAlerts();
    const dailyMap = {};
    const chMap = {};
    let low = 0, med = 0, high = 0, totalVol = 0;
    ds.transactions.forEach((t) => {
      totalVol += t.amount;
      if (t.risk_level === 'High') high++;
      else if (t.risk_level === 'Medium') med++;
      else low++;
      if (!dailyMap[t.date]) dailyMap[t.date] = { date: t.date.slice(5), full_date: t.date, total: 0, high_risk: 0, medium_risk: 0, low_risk: 0 };
      dailyMap[t.date].total++;
      if (t.risk_level === 'High') dailyMap[t.date].high_risk++;
      else if (t.risk_level === 'Medium') dailyMap[t.date].medium_risk++;
      else dailyMap[t.date].low_risk++;
      if (!chMap[t.channel]) chMap[t.channel] = { channel: t.channel, count: 0, flagged: 0 };
      chMap[t.channel].count++;
      if (t.risk_level === 'High') chMap[t.channel].flagged++;
    });
    return {
      kpis: {
        total_transactions: ds.transactions.length,
        suspicious_transactions: high,
        high_risk_accounts: Object.values(ds.nodeMetrics).filter((m) => m.risk_score >= 70).length,
        connected_mule_networks: ds.clusters.length,
        total_alerts: alerts.length,
        open_alerts: alerts.filter((a) => ['New', 'Under Investigation', 'Escalated'].includes(a.status)).length,
        total_volume: Math.round(totalVol),
      },
      daily_trend: Object.values(dailyMap).sort((a, b) => (a.full_date > b.full_date ? 1 : -1)).slice(-21),
      risk_distribution: [
        { name: 'Low Risk (0–39)', value: low, color: '#10B981' },
        { name: 'Medium Risk (40–69)', value: med, color: '#F59E0B' },
        { name: 'High Risk (70–100)', value: high, color: '#F43F5E' },
      ],
      channel_breakdown: Object.values(chMap).sort((a, b) => b.count - a.count),
      recent_alerts: alerts.slice(0, 7),
      model_metrics: MODEL_EVALUATION,
      clusters: ds.clusters,
    };
  },

  transactions: (params = {}) => {
    let items = [...getDataset().transactions];
    if (params.search) {
      const q = String(params.search).toLowerCase();
      items = items.filter((t) => t.tx_id.toLowerCase().includes(q) || t.source_masked.toLowerCase().includes(q) || t.dest_masked.toLowerCase().includes(q) || (t.cluster_id || '').toLowerCase().includes(q) || t.channel.toLowerCase().includes(q));
    }
    if (params.risk_level && params.risk_level !== 'All') items = items.filter((t) => t.risk_level === params.risk_level);
    if (params.tx_type && params.tx_type !== 'All') items = items.filter((t) => t.tx_type === params.tx_type);
    if (params.channel && params.channel !== 'All') items = items.filter((t) => t.channel === params.channel);
    if (params.date_from) items = items.filter((t) => t.date >= params.date_from);
    if (params.date_to) items = items.filter((t) => t.date <= params.date_to);
    const sb = params.sort_by || 'timestamp';
    const dir = params.sort_dir === 'asc' ? 1 : -1;
    items.sort((a, b) => (a[sb] > b[sb] ? dir : a[sb] < b[sb] ? -dir : 0));
    const page = Number(params.page || 1);
    const ps = Number(params.page_size || 14);
    return { total: items.length, page, page_size: ps, total_pages: Math.max(1, Math.ceil(items.length / ps)), items: items.slice((page - 1) * ps, page * ps) };
  },

  mlMetrics: () => ({ evaluation: MODEL_EVALUATION, feature_importances: FEATURE_IMPORTANCES }),

  scoreTransaction: (p) => {
    const ratio = Number(p.amount || 0) / Math.max(Number(p.baseline_amount || 5000), 500);
    const rapid = Number(p.rapid_after_in_min ?? 60);
    const rule = Math.min(98, Math.max(5, (rapid <= 30 ? 34 : 8) + (ratio >= 3 ? 22 : 6) + ([0, 1, 2, 3, 23].includes(Number(p.hour_of_day)) ? 14 : 0) + (p.is_dormant_reactivated ? 14 : 0) + (p.tx_type === 'COMMISSION_PAYOUT' || p.tx_type === 'CASH_OUT' ? 15 : 0)));
    const rf = Math.min(98, Math.max(4, rule * 0.92 + (p.linked_suspicious_cluster ? 14 : -4)));
    const iso = Math.min(97, Math.max(6, ratio * 10 + Number(p.tx_count_last_24h || 1) * 4 + (p.account_age_days < 60 ? 18 : 0)));
    const graph = Math.min(97, (p.linked_suspicious_cluster ? 54 : 12) + Number(p.graph_degree || 2) * 3.5 + (rapid <= 30 ? 14 : 0));
    const combined = Math.round(Math.min(99, Math.max(3, 0.42 * rf + 0.2 * iso + 0.28 * graph + 0.1 * rule)) * 10) / 10;
    const inds = [];
    if (rapid <= 35) inds.push(`Rapid onward pass-through (${rapid} min after inbound funds)`);
    if (ratio >= 2.5) inds.push(`Amount is ${ratio.toFixed(1)}× above account baseline`);
    if (p.amount >= 43000 && p.amount <= 49999) inds.push('Amount structured just below ₹50,000 reporting threshold');
    if (p.linked_suspicious_cluster) inds.push('Connected to flagged multi-account cluster');
    if (p.is_dormant_reactivated) inds.push('Account reactivated after dormancy window');
    if (!inds.length) inds.push('Transaction aligns closely with historical baseline');
    return {
      risk_score: combined,
      risk_level: combined >= 70 ? 'High' : combined >= 40 ? 'Medium' : 'Low',
      components: { random_forest_score: Math.round(rf * 10) / 10, isolation_forest_score: Math.round(iso * 10) / 10, graph_context_score: Math.round(graph * 10) / 10, rule_baseline_score: Math.round(rule * 10) / 10 },
      indicators: inds,
      recommendation: combined >= 70 ? 'Escalate for human analyst review — do not auto-freeze.' : combined >= 40 ? 'Queue for enhanced monitoring.' : 'Low experimental risk score.',
    };
  },

  networkGraph: (clusterId = 'NET-MULE-01') => {
    const ds = getDataset();
    const gStats = { total_nodes: ds.accounts.length, total_edges: ds.edges.length, communities_detected: 7, cycle_account_count: 6, flagged_clusters: ds.clusters.length };
    const colY = (i, total, cy = 280, gap = 122) => cy - ((total - 1) * gap) / 2 + i * gap;

    if (clusterId === 'ALL') {
      const nodes = [];
      const ids = new Set();
      const origins = [[0, 0], [960, 0], [0, 590], [960, 590]];
      ds.clusters.forEach((c, ci) => {
        const [ox, oy] = origins[ci];
        [c.feeders, c.mules, c.hubs, c.cashouts].forEach((grp, colIdx) => {
          const tiers = ['feeder', 'mule', 'hub', 'cashout'];
          grp.forEach((aid, i) => {
            ids.add(aid);
            nodes.push({ id: aid, position: { x: ox + colIdx * 220, y: oy + colY(i, grp.length, 210, 95) }, data: { ...ds.nodeMetrics[aid], tier: tiers[colIdx], display_label: ds.nodeMetrics[aid].masked_id } });
          });
        });
      });
      return { graph_stats: gStats, clusters: ds.clusters, selected_cluster_id: 'ALL', cluster: null, nodes, edges: ds.edges.filter((e) => ids.has(e.source) && ids.has(e.target)) };
    }

    const c = ds.clusters.find((x) => x.cluster_id === clusterId) || ds.clusters[0];
    const nodes = [];
    const ids = new Set(c.account_ids);
    c.feeders.forEach((aid, i) => nodes.push({ id: aid, position: { x: 40, y: colY(i, c.feeders.length, 280, 125) }, data: { ...ds.nodeMetrics[aid], tier: 'feeder', display_label: ds.nodeMetrics[aid].masked_id } }));
    c.mules.forEach((aid, i) => nodes.push({ id: aid, position: { x: 315 + (i % 2 ? 28 : 0), y: colY(i, c.mules.length, 280, 118) }, data: { ...ds.nodeMetrics[aid], tier: 'mule', display_label: ds.nodeMetrics[aid].masked_id } }));
    c.hubs.forEach((aid, i) => nodes.push({ id: aid, position: { x: 615, y: colY(i, c.hubs.length, 280, 145) }, data: { ...ds.nodeMetrics[aid], tier: 'hub', display_label: ds.nodeMetrics[aid].masked_id } }));
    c.cashouts.forEach((aid, i) => nodes.push({ id: aid, position: { x: 865, y: colY(i, c.cashouts.length, 280, 140) }, data: { ...ds.nodeMetrics[aid], tier: 'cashout', display_label: ds.nodeMetrics[aid].masked_id } }));
    return { graph_stats: gStats, clusters: ds.clusters, selected_cluster_id: c.cluster_id, cluster: c, nodes, edges: ds.edges.filter((e) => ids.has(e.source) && ids.has(e.target)) };
  },

  accountDetails: (accountId) => {
    const ds = getDataset();
    const m = ds.nodeMetrics[accountId];
    if (!m) throw new Error('Account not found');
    const txs = ds.transactions.filter((t) => t.source_id === accountId || t.dest_id === accountId).slice(0, 18);
    const peers = m.connected_accounts.filter((id) => ds.nodeMetrics[id]).map((id) => ({ account_id: id, masked_id: ds.nodeMetrics[id].masked_id, risk_score: ds.nodeMetrics[id].risk_score }));
    const inds = m.role_tag === 'normal'
      ? ['Routine behaviour aligned with account baseline']
      : [`${m.rapid_hops} rapid pass-through transfer(s) (< 35 min)`, `Pass-through flow ratio: ${m.pass_through_ratio}×`, `Mock KYC status: ${m.kyc_status}`];
    return { ...m, risk_indicators: inds, connected_peers: peers, transactions: txs };
  },

  trails: () => ({ cases: getDataset().clusters }),

  trailCase: (clusterId) => {
    const ds = getDataset();
    const c = ds.clusters.find((x) => x.cluster_id === clusterId) || ds.clusters[0];
    const txs = ds.transactions.filter((t) => t.cluster_id === c.cluster_id).sort((a, b) => (a.timestamp > b.timestamp ? 1 : -1));
    const timeline = txs.map((t, i) => ({
      step: i + 1, tx_id: t.tx_id, timestamp: t.timestamp.replace('T', ' '), source_id: t.source_id, source_masked: t.source_masked,
      dest_id: t.dest_id, dest_masked: t.dest_masked, amount: t.amount, channel: t.channel, tx_type: t.tx_type, risk_score: t.risk_score, risk_level: t.risk_level,
      stage: ds.accMap[t.source_id].role_tag === 'feeder' ? 'Intake (Feeder → Mule)' : ds.accMap[t.dest_id].role_tag === 'cashout' ? 'Exit / Cash-Out (Hub → Exit)' : ds.accMap[t.dest_id].role_tag === 'hub' ? 'Aggregation (Mule → Hub)' : 'Layering (Mule → Mule)',
      delta_min: i === 0 ? 0 : Math.max(4, Math.round((new Date(t.timestamp) - new Date(txs[i - 1].timestamp)) / 60000)),
      context_note: t.context_note, indicators: t.indicators,
    }));
    return { case: c, scam_context: DEMO_SCAM_EXAMPLES.find((s) => s.linked_cluster === c.cluster_id) || null, timeline, total_hops: timeline.length, total_amount_moved: Math.round(timeline.reduce((s, t) => s + t.amount, 0)) };
  },

  scamExamples: () => ({ examples: DEMO_SCAM_EXAMPLES }),
  analyzeScam: (msg) => demoAnalyzeScam(msg),

  kycRecords: (status = 'All') => {
    const all = getDataset().kycRecords;
    const items = status && status !== 'All' ? all.filter((r) => r.kyc_verification_status === status) : all;
    return { total: all.length, review_required: all.filter((r) => r.kyc_verification_status === 'Review Required').length, duplicate_groups: new Set(all.map((r) => r.duplicate_profile_group).filter(Boolean)).size, mismatch_flags: all.filter((r) => r.document_status === 'Mismatch Flagged').length, items };
  },

  alerts: (params = {}) => {
    const all = getStoredAlerts();
    const counts = {};
    all.forEach((a) => { counts[a.status] = (counts[a.status] || 0) + 1; });
    let items = [...all];
    if (params.status && params.status !== 'All') items = items.filter((a) => a.status === params.status);
    if (params.risk_level && params.risk_level !== 'All') items = items.filter((a) => a.risk_level === params.risk_level);
    if (params.search) {
      const q = params.search.toLowerCase();
      items = items.filter((a) => a.alert_id.toLowerCase().includes(q) || a.masked_id.toLowerCase().includes(q) || a.category.toLowerCase().includes(q));
    }
    return { items, status_counts: counts, total: all.length };
  },

  updateAlertStatus: (alertId, payload) => {
    const all = getStoredAlerts();
    const target = all.find((a) => a.alert_id === alertId);
    if (!target) throw new Error('Alert not found');
    const old = target.status;
    target.status = payload.status;
    target.updated_at = new Date().toISOString().slice(0, 19).replace('T', ' ');
    saveAlerts(all);
    pushAudit('ALERT_STATUS_CHANGED', `${payload.actor || 'Analyst'} (${payload.role || 'Analyst'})`, alertId, `Status updated: ${old} → ${payload.status}`);
    return target;
  },

  addAlertNote: (alertId, payload) => {
    const all = getStoredAlerts();
    const target = all.find((a) => a.alert_id === alertId);
    if (!target) throw new Error('Alert not found');
    target.notes.unshift({ id: Date.now(), author: payload.author || 'Analyst', role: payload.role || 'Analyst', note: payload.note, created_at: new Date().toISOString().slice(0, 19).replace('T', ' ') });
    saveAlerts(all);
    pushAudit('ANALYST_NOTE_ADDED', `${payload.author || 'Analyst'} (${payload.role || 'Analyst'})`, alertId, payload.note.slice(0, 100));
    return target;
  },

  auditLogs: () => ({ items: getStoredAudit() }),

  report: (type) => {
    const ds = getDataset();
    if (type === 'daily') {
      const m = {};
      ds.transactions.forEach((t) => {
        if (!m[t.date]) m[t.date] = { date: t.date, tx_count: 0, flagged_high: 0, flagged_medium: 0, volume: 0 };
        m[t.date].tx_count++;
        m[t.date].volume += t.amount;
        if (t.risk_level === 'High') m[t.date].flagged_high++;
        if (t.risk_level === 'Medium') m[t.date].flagged_medium++;
      });
      const rows = Object.values(m).sort((a, b) => (b.date > a.date ? 1 : -1)).map((r) => ({ ...r, volume: Math.round(r.volume), flag_rate_pct: Math.round((r.flagged_high / r.tx_count) * 1000) / 10 }));
      return { title: 'Daily Fraud Detection Report (Synthetic)', columns: ['Date', 'Total TX', 'High Risk', 'Medium Risk', 'Volume (INR)', 'Flag Rate %'], rows };
    }
    if (type === 'weekly') {
      return {
        title: 'Weekly Transaction Risk Report (Synthetic)',
        columns: ['Week', 'Total TX', 'High Risk TX', 'Volume (INR)', 'Avg Risk Score'],
        rows: [
          { week: '2026-W52', tx_count: 148, high_risk: 28, volume: 1984200, avg_risk: 38.4 },
          { week: '2026-W51', tx_count: 156, high_risk: 24, volume: 2110500, avg_risk: 34.1 },
          { week: '2026-W50', tx_count: 142, high_risk: 19, volume: 1846000, avg_risk: 31.8 },
          { week: '2026-W49', tx_count: 109, high_risk: 11, volume: 1298000, avg_risk: 26.2 },
        ],
      };
    }
    if (type === 'suspicious-accounts') {
      const rows = Object.values(ds.nodeMetrics).filter((m) => m.risk_score >= 45).sort((a, b) => b.risk_score - a.risk_score).map((m) => ({
        masked_id: m.masked_id, account_type: m.account_type, city: m.city, cluster_id: m.cluster_id || 'Unclustered', in_out_tx: `${m.in_tx_count}/${m.out_tx_count}`, rapid_hops: m.rapid_hops, kyc_status: m.kyc_status, risk_score: m.risk_score,
      }));
      return { title: 'Suspicious Accounts Review Report (Synthetic)', columns: ['Masked ID', 'Type', 'City', 'Cluster', 'In/Out TX', 'Rapid Hops', 'KYC', 'Risk Score'], rows };
    }
    if (type === 'network') {
      return { title: 'Mule Network Cluster Report (Synthetic)', columns: ['Cluster ID', 'Name', 'Typology', 'Members', 'TX Count', 'Volume (INR)', 'Rapid Hops', 'Network Risk'], rows: ds.clusters.map((c) => ({ cluster_id: c.cluster_id, name: c.name, typology: c.typology, members: c.member_count, tx_count: c.tx_count, volume: c.total_volume, rapid_hops: c.rapid_hop_count, network_risk: c.network_risk_score })) };
    }
    const tot = ds.transactions.length;
    return {
      title: 'Risk Score Distribution Report (Synthetic)',
      columns: ['Risk Band', 'Transactions', 'Share %'],
      rows: [
        { band: 'Critical (85–100)', tx_count: ds.transactions.filter((t) => t.risk_score >= 85).length },
        { band: 'High (70–84)', tx_count: ds.transactions.filter((t) => t.risk_score >= 70 && t.risk_score < 85).length },
        { band: 'Medium (40–69)', tx_count: ds.transactions.filter((t) => t.risk_score >= 40 && t.risk_score < 70).length },
        { band: 'Low (0–39)', tx_count: ds.transactions.filter((t) => t.risk_score < 40).length },
      ].map((r) => ({ ...r, share_pct: Math.round((r.tx_count / tot) * 1000) / 10 })),
    };
  },

  submitContact: () => ({ id: Date.now(), status: 'received' }),
  chatLanguages: () => ({ languages: DEMO_LANGUAGES }),

  sendChat: (message, language = 'en') => {
    const q = String(message || '').toLowerCase();
    const ds = getDataset();
    const alerts = getStoredAlerts();
    const open = alerts.filter((a) => ['New', 'Under Investigation', 'Escalated'].includes(a.status)).length;
    const susp = ds.transactions.filter((t) => t.risk_level === 'High').length;
    const volL = (ds.transactions.reduce((s, t) => s + t.amount, 0) / 100000).toFixed(2);
    if (q.length >= 28 && ['job', 'telegram', 'otp', 'kyc', 'arrest', 'qr', 'upi', 'commission', 'forward', 'click', 'blocked'].some((k) => q.includes(k))) {
      const r = demoAnalyzeScam(message);
      return { reply: `🔍 **${r.category}** — Risk **${r.risk_level} (${r.risk_score}/100)**\n${r.recommended_action}`, language, intent: 'scam_check', scam_badge: { category: r.category, risk_level: r.risk_level, risk_score: r.risk_score }, action: { tab: 'scam', label: 'Open Scam Analyzer' } };
    }
    if (/stat|overview|summary|total|आँकड़े|आकडेवारी|புள்ளி|గణాంక|পরিসংখ্যান|આંકડા|ಅಂಕಿ|resumen/.test(q)) {
      const reply = language === 'hi'
        ? `📊 **लाइव सिंथेटिक सारांश**\n• लेनदेन: **${ds.transactions.length}** (₹${volL} लाख)\n• संदिग्ध: **${susp}** • म्यूल नेटवर्क: **${ds.clusters.length}**\n• खुले अलर्ट: **${open}** / ${alerts.length}`
        : language === 'mr'
        ? `📊 **थेट सिंथेटिक आढावा**\n• व्यवहार: **${ds.transactions.length}** (₹${volL} लाख)\n• संशयास्पद: **${susp}** • म्यूल नेटवर्क: **${ds.clusters.length}**\n• प्रलंबित अलर्ट्स: **${open}** / ${alerts.length}`
        : `📊 **Live Synthetic Overview (Demo)**\n• Transactions: **${ds.transactions.length}** (₹${volL} Lakh)\n• Suspicious (≥ 70): **${susp}**\n• Mule Networks: **${ds.clusters.length}**\n• Open Alerts: **${open}** / ${alerts.length}`;
      return { reply, language, intent: 'stats', action: { tab: 'network', label: 'Open Mule Network Graph' } };
    }
    if (/network|cluster|graph|नेटवर्क|நெட்வொர்க்|నెట్|নেট|નેટ|ನೆಟ್|red/.test(q)) {
      const lines = ds.clusters.map((c) => `• **${c.cluster_id}** — ${c.name} (Risk **${c.network_risk_score}**)`).join('\n');
      return { reply: `🕸️ **Detected Mule Networks (${ds.clusters.length})**\n${lines}`, language, intent: 'network', action: { tab: 'network', label: 'Open Mule Network Graph', cluster_id: 'NET-MULE-01' } };
    }
    if (/alert|अलर्ट|எச்சரிக்கை|అలర్ట్|অ্যালার্ট|એલર્ટ|ಅಲರ್ಟ್|alerta/.test(q)) {
      return { reply: `🚨 **Alert Queue:** **${alerts.length}** total (**${open}** open for review). Update status and add notes inside Alert Management.`, language, intent: 'alerts', action: { tab: 'alerts', label: 'Open Alert Management' } };
    }
    if (/model|f1|auc|ml|ai|मॉडल|मॉडेल|modelo/.test(q)) {
      const lines = MODEL_EVALUATION.models.map((m) => `• **${m.name}** — F1: **${m.f1_score}%** | PR-AUC: **${m.pr_auc}%**`).join('\n');
      return { reply: `🧠 **AI Model Benchmarks**\n${lines}`, language, intent: 'ml', action: { tab: 'ai-lab', label: 'Open AI Fraud Lab' } };
    }
    return {
      reply: language === 'hi'
        ? '🛡️ **मनी म्यूल सुरक्षा:** कमीशन के लिए अपना बैंक खाता/UPI कभी साझा न करें। साइबर हेल्पलाइन: **1930** (cybercrime.gov.in)। आप लाइव आँकड़े, नेटवर्क, अलर्ट पूछ सकते हैं या संदिग्ध संदेश पेस्ट कर सकते हैं!'
        : language === 'mr'
        ? '🛡️ **मनी म्यूल सुरक्षा:** कमिशनसाठी तुमचे बँक खाते/UPI कोणाशीही शेअर करू नका. सायबर हेल्पलाइन: **1930** (cybercrime.gov.in). नेटवर्क, अलर्ट किंवा आकडेवारी विचारा!'
        : '🛡️ **MuleTrace AI Assistant:** Never share your bank/UPI account for commission. India Cybercrime Helpline: **1930** (`cybercrime.gov.in`). Ask about **live stats**, **mule networks**, **alerts**, **AI benchmarks**, or paste a suspicious message to scan!',
      language,
      intent: 'mule_info',
      action: { tab: 'scam', label: 'Open Scam Analyzer' },
    };
  },
};
