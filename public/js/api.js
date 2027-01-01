export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

let fallbackVisitorId = null;

export function getVisitorId() {
  try {
    let id = localStorage.getItem('briefready_visitor_id');
    if (!id) {
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem('briefready_visitor_id', id);
    }
    return id;
  } catch {
    if (!fallbackVisitorId) {
      fallbackVisitorId = `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }
    return fallbackVisitorId;
  }
}

async function request(url, options = {}) {
  const { headers: customHeaders = {}, ...restOptions } = options;
  const res = await fetch(url, {
    credentials: 'same-origin',
    cache: 'no-store',
    ...restOptions,
    headers: {
      'Content-Type': 'application/json',
      'X-Visitor-Id': getVisitorId(),
      ...customHeaders,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request('/api/health'),
  authStatus: () => request('/api/auth/status'),
  unlock: (passcode) =>
    request('/api/auth/unlock', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  listProjects: () => request('/api/projects'),
  createProject: (requestText, requestId) =>
    request('/api/projects', {
      method: 'POST',
      headers: requestId ? { 'Idempotency-Key': requestId } : {},
      body: JSON.stringify({ requestText, requestId }),
    }),
  getProject: (id) => request(`/api/projects/${encodeURIComponent(id)}`),
  deleteProject: (id) =>
    request(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  updateItem: (projectId, itemId, payload) =>
    request(`/api/projects/${encodeURIComponent(projectId)}/items/${encodeURIComponent(itemId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  addItem: (projectId, payload) =>
    request(`/api/projects/${encodeURIComponent(projectId)}/items`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  clearFog: (projectId, fogId, answer) =>
    request(`/api/projects/${encodeURIComponent(projectId)}/fog/${encodeURIComponent(fogId)}/clear`, {
      method: 'POST',
      body: JSON.stringify({ answer }),
    }),

  toggleWarning: (projectId, warningId, resolved) =>
    request(`/api/projects/${encodeURIComponent(projectId)}/warnings/${encodeURIComponent(warningId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ resolved }),
    }),

  updateBrief: (projectId, payload) =>
    request(`/api/projects/${encodeURIComponent(projectId)}/brief`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  analyseReply: (projectId, replyText) =>
    request(`/api/projects/${encodeURIComponent(projectId)}/reply`, {
      method: 'POST',
      body: JSON.stringify({ replyText }),
    }),
  applyReply: (projectId, decisions) =>
    request(`/api/projects/${encodeURIComponent(projectId)}/reply/apply`, {
      method: 'POST',
      body: JSON.stringify({ decisions }),
    }),

  updateProgress: (projectId, payload) =>
    request(`/api/projects/${encodeURIComponent(projectId)}/progress`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getClientProgress: (clientToken) =>
    request(`/api/client/${encodeURIComponent(clientToken)}`),
};
