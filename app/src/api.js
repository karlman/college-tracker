// Thin fetch layer. All endpoints require a rostered family member;
// 401s are handled by SWA (redirect to login), 403 means "not invited".

async function req(path, options = {}) {
  const res = await fetch(`/api/${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let detail = null;
    try {
      const body = await res.json();
      message = body.error || message;
      detail = body.detail || null;
    } catch { /* keep default */ }
    const err = new Error(message);
    err.status = res.status;
    err.detail = detail;
    throw err;
  }
  return res.json();
}

export const api = {
  me: () => req('me'),
  schools: () => req('schools'),
  impressions: () => req('impressions'),
  saveImpression: (schoolId, body) => req(`impressions/${schoolId}`, { method: 'PUT', body: JSON.stringify(body) }),
  visits: () => req('visits'),
  saveVisit: (schoolId, body) => req(`visits/${schoolId}`, { method: 'PUT', body: JSON.stringify(body) }),
  questions: () => req('questions'),
  addQuestion: (schoolId, text) => req('questions', { method: 'POST', body: JSON.stringify({ schoolId, text }) }),
  updateQuestion: (schoolId, id, patch) => req(`questions/${schoolId}/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
};

// ---- shared helpers ----

export const money = (n) => (n == null ? '—' : `$${Math.round(n).toLocaleString()}`);
export const moneyK = (n) => (n == null ? '—' : `$${(n / 1000).toFixed(1)}k`);
export const pct = (n) => (n == null ? '—' : `${(n * 100).toFixed(1)}%`);

export function familyAverage(impressions, schoolId) {
  const rated = impressions.filter((i) => i.schoolId === schoolId && i.rating != null);
  if (!rated.length) return null;
  return rated.reduce((a, i) => a + i.rating, 0) / rated.length;
}

export const FILING_OPENS = new Date('2026-11-01T00:00:00-07:00');
export const FILING_CLOSES = new Date('2026-11-30T23:59:59-08:00');

export function daysUntilFiling(now = new Date()) {
  return Math.ceil((FILING_OPENS - now) / 86400000);
}
