const API_BASE = import.meta.env.VITE_API_BASE || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    let errText = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) errText = data.detail;
    } catch {
      // ignore json parse failure
    }
    throw new Error(errText);
  }
  return res.json();
}

export const api = {
  health: () => request('/health'),
  publicStats: () => request('/stats/public'),
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  forgotPassword: (email) =>
    request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),

  dashboardOverview: () => request('/dashboard/overview'),

  transactions: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    return request(`/transactions?${qs.toString()}`);
  },

  mlMetrics: () => request('/ml/metrics'),
  scoreTransaction: (payload) =>
    request('/ml/score', { method: 'POST', body: JSON.stringify(payload) }),

  networkGraph: (clusterId = 'NET-MULE-01') =>
    request(`/network/graph?cluster_id=${encodeURIComponent(clusterId)}`),
  accountDetails: (accountId) =>
    request(`/network/account/${encodeURIComponent(accountId)}`),

  trails: () => request('/trails'),
  trailCase: (clusterId) => request(`/trails/${encodeURIComponent(clusterId)}`),

  scamExamples: () => request('/scam/examples'),
  analyzeScam: (message) =>
    request('/scam/analyze', { method: 'POST', body: JSON.stringify({ message }) }),

  kycRecords: (status = 'All') =>
    request(`/kyc/records?status=${encodeURIComponent(status)}`),

  alerts: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    return request(`/alerts?${qs.toString()}`);
  },
  updateAlertStatus: (alertId, payload) =>
    request(`/alerts/${encodeURIComponent(alertId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  addAlertNote: (alertId, payload) =>
    request(`/alerts/${encodeURIComponent(alertId)}/notes`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  auditLogs: () => request('/audit-logs'),
  report: (reportType) => request(`/reports/${encodeURIComponent(reportType)}`),
  submitContact: (payload) =>
    request('/contact', { method: 'POST', body: JSON.stringify(payload) }),
  chatLanguages: () => request('/chat/languages'),
  sendChat: (message, language = 'en') =>
    request('/chat', { method: 'POST', body: JSON.stringify({ message, language }) }),
};

export function formatINR(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatINRShort(value) {
  const num = Number(value || 0);
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(2)} Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(2)} L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)} K`;
  return `₹${num.toFixed(0)}`;
}
