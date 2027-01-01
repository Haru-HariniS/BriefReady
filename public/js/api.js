export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function request(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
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
  createProject: (requestText) =>
    request('/api/projects', {
      method: 'POST',
      body: JSON.stringify({ requestText }),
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
