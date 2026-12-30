import { demoFallback } from './demoFallback';

const API_BASE = import.meta.env.VITE_API_BASE || '';
const IS_STATIC_DEMO =
  !API_BASE &&
  typeof window !== 'undefined' &&
  window.location.hostname.endsWith('github.io');

const EFFECTIVE_BASE = API_BASE || '/api';

async function request(path, options = {}, fallbackFn) {
  if (IS_STATIC_DEMO && fallbackFn) {
    return fallbackFn();
  }
  try {
    const res = await fetch(`${EFFECTIVE_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });

    if (!res.ok) {
      // If a static host returns 404/405 for /api/* and we have a fallback, use it cleanly
      if (fallbackFn && (res.status === 404 || res.status === 405)) {
        return fallbackFn();
      }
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
  } catch (err) {
    if (fallbackFn && err instanceof TypeError) {
      return fallbackFn();
    }
    throw err;
  }
}

export const api = {
  health: () => request('/health', {}, () => demoFallback.health()),
  publicStats: () => request('/stats/public', {}, () => demoFallback.publicStats()),
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }, () => demoFallback.login(email, password)),
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }, () => demoFallback.register(payload)),
  forgotPassword: (email) =>
    request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }, () => demoFallback.forgotPassword(email)),

  dashboardOverview: () => request('/dashboard/overview', {}, () => demoFallback.dashboardOverview()),

  transactions: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    return request(`/transactions?${qs.toString()}`, {}, () => demoFallback.transactions(params));
  },

  mlMetrics: () => request('/ml/metrics', {}, () => demoFallback.mlMetrics()),
  scoreTransaction: (payload) =>
    request('/ml/score', { method: 'POST', body: JSON.stringify(payload) }, () => demoFallback.scoreTransaction(payload)),

  networkGraph: (clusterId = 'NET-MULE-01') =>
    request(`/network/graph?cluster_id=${encodeURIComponent(clusterId)}`, {}, () => demoFallback.networkGraph(clusterId)),
  accountDetails: (accountId) =>
    request(`/network/account/${encodeURIComponent(accountId)}`, {}, () => demoFallback.accountDetails(accountId)),

  trails: () => request('/trails', {}, () => demoFallback.trails()),
  trailCase: (clusterId) =>
    request(`/trails/${encodeURIComponent(clusterId)}`, {}, () => demoFallback.trailCase(clusterId)),

  scamExamples: () => request('/scam/examples', {}, () => demoFallback.scamExamples()),
  analyzeScam: (message) =>
    request('/scam/analyze', { method: 'POST', body: JSON.stringify({ message }) }, () => demoFallback.analyzeScam(message)),

  kycRecords: (status = 'All') =>
    request(`/kyc/records?status=${encodeURIComponent(status)}`, {}, () => demoFallback.kycRecords(status)),

  alerts: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    return request(`/alerts?${qs.toString()}`, {}, () => demoFallback.alerts(params));
  },
  updateAlertStatus: (alertId, payload) =>
    request(`/alerts/${encodeURIComponent(alertId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }, () => demoFallback.updateAlertStatus(alertId, payload)),
  addAlertNote: (alertId, payload) =>
    request(`/alerts/${encodeURIComponent(alertId)}/notes`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }, () => demoFallback.addAlertNote(alertId, payload)),

  auditLogs: () => request('/audit-logs', {}, () => demoFallback.auditLogs()),
  report: (reportType) => request(`/reports/${encodeURIComponent(reportType)}`, {}, () => demoFallback.report(reportType)),
  submitContact: (payload) =>
    request('/contact', { method: 'POST', body: JSON.stringify(payload) }, () => demoFallback.submitContact(payload)),
  chatLanguages: () => request('/chat/languages', {}, () => demoFallback.chatLanguages()),
  sendChat: (message, language = 'en') =>
    request('/chat', { method: 'POST', body: JSON.stringify({ message, language }) }, () => demoFallback.sendChat(message, language)),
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
