import { api } from './api.js';
import {
  SAMPLE_REQUEST,
  SAMPLE_REQUESTS,
  renderBrief,
  renderBuilderProgress,
  renderClientProgress,
  renderFogMap,
  renderHeader,
  renderLanding,
  renderPaste,
  renderQuestions,
  renderReplyLoop,
  renderReview,
  renderScopeRadar,
  renderTwoBuilders,
} from './views.js';

const state = {
  view: 'landing',
  unlocked: true,
  geminiConfigured: true,
  projects: [],
  currentProject: null,
  clientProgress: null,
  draftRequest: '',
  draftReply: '',
  reviewFilter: 'all',
  highlightedSentence: null,
  selectedFogId: null,
  questionTab: 'whatsapp',
  replyDecisions: {},
  loading: false,
  projectsLoading: false,
  errorMessage: '',
  showWalkthrough: true,
};

let isCreatingProject = false;
let pendingRequestId = null;

const appEl = document.getElementById('app');
const bgCanvas = document.getElementById('bg');

async function ensureUnlocked(action) {
  return action();
}

async function loadProjects() {
  if (!state.unlocked) {
    state.projects = [];
    state.projectsLoading = false;
    return;
  }
  state.projectsLoading = true;
  try {
    const data = await api.listProjects();
    state.projects = data.projects || [];
  } catch {
    state.projects = [];
  } finally {
    state.projectsLoading = false;
  }
}

function navigate(view) {
  state.view = view;
  state.errorMessage = '';
  if (window.location.pathname.startsWith('/p/')) {
    window.history.pushState({}, '', '/');
  }
  render();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function render() {
  if (bgCanvas) {
    bgCanvas.style.opacity = state.view === 'landing' ? '1' : '0.4';
  }

  let bodyHtml = '';
  switch (state.view) {
    case 'landing':
      bodyHtml = renderLanding(state);
      break;
    case 'paste':
      bodyHtml = renderPaste(state);
      break;
    case 'review':
      bodyHtml = state.currentProject ? renderReview(state) : renderPaste(state);
      break;
    case 'fog-map':
      bodyHtml = state.currentProject ? renderFogMap(state) : renderPaste(state);
      break;
    case 'scope-radar':
      bodyHtml = state.currentProject ? renderScopeRadar(state) : renderPaste(state);
      break;
    case 'two-builders':
      bodyHtml = state.currentProject ? renderTwoBuilders(state) : renderPaste(state);
      break;
    case 'brief':
      bodyHtml = state.currentProject ? renderBrief(state) : renderPaste(state);
      break;
    case 'questions':
      bodyHtml = state.currentProject ? renderQuestions(state) : renderPaste(state);
      break;
    case 'reply-loop':
      bodyHtml = state.currentProject ? renderReplyLoop(state) : renderPaste(state);
      break;
    case 'progress':
      bodyHtml = state.currentProject ? renderBuilderProgress(state) : renderPaste(state);
      break;
    case 'client-progress':
      bodyHtml = renderClientProgress(state);
      break;
    default:
      bodyHtml = renderLanding(state);
  }

  appEl.innerHTML = renderHeader(state) + bodyHtml;
  bindViewEvents();
}

function copyText(text, btn, defaultLabel) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
  const span = btn.querySelector('span:last-child');
  if (span) {
    span.textContent = 'Copied!';
    setTimeout(() => {
      span.textContent = defaultLabel;
    }, 1500);
  }
}

function bindViewEvents() {
  // Auth pill
  const authPill = document.getElementById('btn-auth-pill');
  if (authPill) {
    authPill.addEventListener('click', async () => {
      if (state.unlocked) {
        await api.logout();
        state.unlocked = false;
        state.projects = [];
        render();
      } else {
        openAuthModal();
      }
    });
  }

  // Navigation buttons
  appEl.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => {
      const target = el.dataset.nav;
      if (target) navigate(target);
    });
  });

  // Landing: Try Sample
  const trySampleLanding = document.getElementById('btn-try-sample-landing');
  if (trySampleLanding) {
    trySampleLanding.addEventListener('click', () => {
      state.draftRequest = SAMPLE_REQUEST;
      navigate('paste');
    });
  }

  // Workspace project switcher
  document.getElementById('project-switcher')?.addEventListener('change', async (e) => {
    const id = e.target.value;
    if (!id) return;
    const res = await api.getProject(id);
    state.currentProject = res.project;
    render();
  });

  // Open / Delete saved project
  appEl.querySelectorAll('[data-open-project]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.openProject;
      const res = await api.getProject(id);
      state.currentProject = res.project;
      navigate('review');
    });
  });

  appEl.querySelectorAll('[data-delete-project]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.deleteProject;
      if (!confirm('Delete this project permanently?')) return;
      await ensureUnlocked(async () => {
        await api.deleteProject(id);
        if (state.currentProject?.id === id) {
          state.currentProject = null;
        }
        await loadProjects();
        navigate('landing');
      });
    });
  });

  // Walkthrough banner toggle
  document.getElementById('btn-dismiss-walkthrough')?.addEventListener('click', () => {
    state.showWalkthrough = false;
    render();
  });
  document.getElementById('btn-show-walkthrough')?.addEventListener('click', () => {
    state.showWalkthrough = true;
    render();
  });

  // Paste screen
  const reqTextarea = document.getElementById('request-textarea');
  const charCount = document.getElementById('char-count');
  if (reqTextarea) {
    reqTextarea.addEventListener('input', () => {
      state.draftRequest = reqTextarea.value;
      pendingRequestId = null;
      if (state.errorMessage) {
        state.errorMessage = '';
        const errBanner = document.getElementById('paste-error-banner');
        if (errBanner) errBanner.hidden = true;
      }
      if (charCount) charCount.textContent = `${state.draftRequest.length} / 20000`;
    });
  }
  appEl.querySelectorAll('[data-sample-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sample = SAMPLE_REQUESTS.find((s) => s.id === btn.dataset.sampleId);
      if (sample) {
        state.draftRequest = sample.text;
        state.errorMessage = '';
        pendingRequestId = null;
        render();
      }
    });
  });
  document.getElementById('btn-clear-request')?.addEventListener('click', () => {
    state.draftRequest = '';
    state.errorMessage = '';
    pendingRequestId = null;
    render();
  });
  document.getElementById('btn-clear-error')?.addEventListener('click', () => {
    state.errorMessage = '';
    render();
  });
  async function submitAnalyseRequest() {
    if (isCreatingProject || state.loading) return;
    const liveTextarea = document.getElementById('request-textarea');
    const rawVal = liveTextarea ? liveTextarea.value : state.draftRequest;
    const text = String(rawVal || '').trim();
    if (!text) {
      state.errorMessage = 'Please paste a client request before analysing.';
      render();
      return;
    }
    state.draftRequest = rawVal;
    isCreatingProject = true;
    if (!pendingRequestId) {
      pendingRequestId =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }
    await ensureUnlocked(async () => {
      state.loading = true;
      state.errorMessage = '';
      render();
      try {
        const res = await api.createProject(text, pendingRequestId);
        state.currentProject = res.project;
        state.loading = false;
        pendingRequestId = null;
        await loadProjects();
        navigate('review');
      } catch (err) {
        state.loading = false;
        state.errorMessage = err.message;
        render();
      } finally {
        isCreatingProject = false;
      }
    });
  }

  document.getElementById('btn-analyse-request')?.addEventListener('click', submitAnalyseRequest);
  document.getElementById('btn-retry-analyse')?.addEventListener('click', submitAnalyseRequest);

  // Review screen
  appEl.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.reviewFilter = btn.dataset.filter;
      render();
    });
  });

  appEl.querySelectorAll('.review-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      const sent = card.dataset.highlightSentence;
      if (sent) {
        state.highlightedSentence = sent;
        render();
      }
    });
  });

  appEl.querySelectorAll('[data-item-action]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const action = btn.dataset.itemAction;
      const itemId = btn.dataset.itemId;
      btn.disabled = true;
      try {
        if (action === 'edit') {
          const nextTitle = prompt('Edit item title:', btn.dataset.itemTitle || '');
          if (!nextTitle || !nextTitle.trim()) {
            btn.disabled = false;
            return;
          }
          const res = await api.updateItem(state.currentProject.id, itemId, {
            action: 'edit',
            title: nextTitle.trim(),
          });
          state.currentProject = res.project;
          render();
        } else {
          const res = await api.updateItem(state.currentProject.id, itemId, { action });
          state.currentProject = res.project;
          render();
        }
      } catch (err) {
        btn.disabled = false;
        alert(err.message || 'Failed to update item.');
      }
    });
  });

  // Fog Map
  appEl.querySelectorAll('[data-fog-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedFogId = btn.dataset.fogId;
      render();
    });
  });
  document.getElementById('btn-clear-fog')?.addEventListener('click', async (e) => {
    const fogId = e.currentTarget.dataset.fogId;
    const answer = document.getElementById('fog-answer-input')?.value?.trim() || 'Confirmed by builder';
    await ensureUnlocked(async () => {
      const res = await api.clearFog(state.currentProject.id, fogId, answer);
      state.currentProject = res.project;
      render();
    });
  });

  // Scope Radar
  appEl.querySelectorAll('[data-toggle-warning]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const warningId = btn.dataset.toggleWarning;
      const resolved = btn.dataset.resolved === 'true';
      await ensureUnlocked(async () => {
        const res = await api.toggleWarning(state.currentProject.id, warningId, resolved);
        state.currentProject = res.project;
        render();
      });
    });
  });

  // Brief & Checklist
  document.getElementById('btn-save-brief')?.addEventListener('click', async () => {
    await ensureUnlocked(async () => {
      const title = document.getElementById('brief-title-input')?.value;
      const summary = document.getElementById('brief-summary-input')?.value;
      const targetDate = document.getElementById('brief-date-input')?.value;
      const budget = document.getElementById('brief-budget-input')?.value;
      const res = await api.updateBrief(state.currentProject.id, {
        title,
        summary,
        targetDate,
        budget,
      });
      state.currentProject = res.project;
      render();
    });
  });

  document.getElementById('btn-add-builder-note')?.addEventListener('click', async () => {
    const label = prompt('Builder note title:');
    if (!label || !label.trim()) return;
    const detail = prompt('Builder note detail:') || '';
    await ensureUnlocked(async () => {
      const res = await api.updateBrief(state.currentProject.id, {
        addBuilderItem: { label: label.trim(), detail: detail.trim() },
      });
      state.currentProject = res.project;
      render();
    });
  });

  appEl.querySelectorAll('[data-checklist-idx]').forEach((cb) => {
    cb.addEventListener('change', async () => {
      const idx = Number(cb.dataset.checklistIdx);
      const list = [...(state.currentProject.brief.deliverablesChecklist || [])];
      list[idx] = { ...list[idx], done: cb.checked };
      await ensureUnlocked(async () => {
        const res = await api.updateBrief(state.currentProject.id, { deliverablesChecklist: list });
        state.currentProject = res.project;
        render();
      });
    });
  });

  appEl.querySelectorAll('[data-donecheck-idx]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const idx = Number(btn.dataset.donecheckIdx);
      const list = [...(state.currentProject.brief.doneChecks || [])];
      list[idx] = { ...list[idx], passed: !list[idx].passed };
      await ensureUnlocked(async () => {
        const res = await api.updateBrief(state.currentProject.id, { doneChecks: list });
        state.currentProject = res.project;
        render();
      });
    });
  });

  function buildBriefMarkdown(b) {
    return [
      `# ${b.title}`,
      '',
      `**Summary:** ${b.summary}`,
      `**Target Launch Date:** ${b.targetDate}`,
      `**Budget:** ${b.budget}`,
      '',
      '## Confirmed Details',
      ...(b.confirmedDeliverables || []).map((d) => `- [Deliverable] ${d.title}: ${d.detail}`),
      ...(b.confirmedFeatures || []).map((f) => `- [Feature] ${f.title}: ${f.detail}`),
      ...(b.confirmedConstraints || []).map((c) => `- [Constraint] ${c.title}: ${c.detail}`),
      ...(b.confirmedDates || []).map((d) => `- [Date] ${d.title}: ${d.detail}`),
      ...(b.confirmedResponsibilities || []).map((r) => `- [Responsibility] ${r.title}: ${r.detail}`),
      '',
      '## Deliverables Checklist',
      ...(b.deliverablesChecklist || []).map((d) => `- [${d.done ? 'x' : ' '}] ${d.label}`),
      '',
      '## Done-or-Not Checks',
      ...(b.doneChecks || []).map((c) => `- [${c.passed ? 'PASS' : 'FAIL'}] ${c.label}`),
      '',
      '## Unresolved (To be confirmed)',
      ...(b.unresolvedFields || []).map((u) => `- ${u.label}: To be confirmed (${u.reason})`),
      ...(b.builderItems || []).length > 0
        ? [
            '',
            '## Builder Notes (Added by builder, not confirmed)',
            ...(b.builderItems || []).map((n) => `- ${n.label}: ${n.detail}`),
          ]
        : [],
    ].join('\n');
  }

  document.getElementById('btn-copy-brief')?.addEventListener('click', (e) => {
    const text = buildBriefMarkdown(state.currentProject.brief);
    copyText(text, e.currentTarget, 'Copy Brief');
  });

  document.getElementById('btn-export-brief')?.addEventListener('click', () => {
    const b = state.currentProject.brief;
    const text = buildBriefMarkdown(b);
    const slug = (b.title || 'briefready').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug || 'briefready'}-brief.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  // Question Composer
  appEl.querySelectorAll('[data-qtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.questionTab = btn.dataset.qtab;
      render();
    });
  });
  document.getElementById('btn-copy-questions')?.addEventListener('click', (e) => {
    const text = document.getElementById('questions-preview')?.textContent || '';
    copyText(text, e.currentTarget, 'Copy Questions');
  });

  // Reply Loop
  const replyInput = document.getElementById('reply-input');
  if (replyInput) {
    replyInput.addEventListener('input', () => {
      state.draftReply = replyInput.value;
    });
  }
  document.getElementById('btn-analyse-reply')?.addEventListener('click', async () => {
    const replyText = (replyInput?.value || state.draftReply).trim();
    if (!replyText) {
      state.errorMessage = 'Please paste the client reply before analysing.';
      render();
      return;
    }
    await ensureUnlocked(async () => {
      state.loading = true;
      state.errorMessage = '';
      render();
      try {
        const res = await api.analyseReply(state.currentProject.id, replyText);
        state.currentProject = res.project;
        state.replyDecisions = {};
        state.loading = false;
        render();
      } catch (err) {
        state.loading = false;
        state.errorMessage = err.message;
        render();
      }
    });
  });

  appEl.querySelectorAll('[data-reply-decide]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.replyDecisions[btn.dataset.changeId] = btn.dataset.replyDecide;
      render();
    });
  });

  document.getElementById('btn-apply-reply')?.addEventListener('click', async () => {
    await ensureUnlocked(async () => {
      const res = await api.applyReply(state.currentProject.id, state.replyDecisions);
      state.currentProject = res.project;
      state.replyDecisions = {};
      state.draftReply = '';
      navigate('brief');
    });
  });

  // Builder Progress Update
  appEl.querySelectorAll('[data-stage]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const stage = btn.dataset.stage;
      await ensureUnlocked(async () => {
        const res = await api.updateProgress(state.currentProject.id, { stage });
        state.currentProject = res.project;
        render();
      });
    });
  });

  appEl.querySelectorAll('[data-progress-task]').forEach((cb) => {
    cb.addEventListener('change', async () => {
      const idx = Number(cb.dataset.progressTask);
      const tasks = [...(state.currentProject.progress.tasks || [])];
      tasks[idx] = { ...tasks[idx], status: cb.checked ? 'completed' : 'pending' };
      await ensureUnlocked(async () => {
        const res = await api.updateProgress(state.currentProject.id, { tasks });
        state.currentProject = res.project;
        render();
      });
    });
  });

  document.getElementById('btn-add-task')?.addEventListener('click', async () => {
    const input = document.getElementById('new-task-input');
    const label = input?.value?.trim();
    if (!label) return;
    const tasks = [
      ...(state.currentProject.progress.tasks || []),
      { label, status: 'pending' },
    ];
    await ensureUnlocked(async () => {
      const res = await api.updateProgress(state.currentProject.id, { tasks });
      state.currentProject = res.project;
      render();
    });
  });

  document.getElementById('btn-save-progress')?.addEventListener('click', async () => {
    const note = document.getElementById('progress-note-input')?.value || '';
    const delayNote = document.getElementById('progress-delay-input')?.value || '';
    const nextUpdateDate = document.getElementById('progress-nextdate-input')?.value || '';
    await ensureUnlocked(async () => {
      const res = await api.updateProgress(state.currentProject.id, {
        note,
        delayNote,
        nextUpdateDate,
      });
      state.currentProject = res.project;
      render();
    });
  });

  document.getElementById('btn-copy-client-link')?.addEventListener('click', (e) => {
    const url = document.getElementById('client-link-input')?.value || '';
    copyText(url, e.currentTarget, 'Copy Private Link');
  });
}

async function init() {
  const path = window.location.pathname;
  if (path.startsWith('/p/')) {
    const clientToken = path.slice(3).split('/')[0];
    state.view = 'client-progress';
    render();
    try {
      state.clientProgress = await api.getClientProgress(clientToken);
    } catch (err) {
      state.errorMessage = err.message;
    }
    render();
    return;
  }

  // Render landing immediately without waiting for network requests
  if (window.location.hash === '#paste') {
    state.view = 'paste';
  }
  state.projectsLoading = true;
  render();

  try {
    const [health, auth] = await Promise.all([api.health(), api.authStatus()]);
    state.geminiConfigured = health.geminiConfigured;
    state.unlocked = auth.unlocked;
  } catch {
    // Ignore transient startup check errors
  }

  if (state.unlocked) {
    await loadProjects();
  } else {
    state.projectsLoading = false;
  }

  // Only re-render if still on landing/paste so we don't disrupt user typing
  if (state.view === 'landing') {
    render();
  } else if (state.view === 'paste') {
    const badge = document.querySelector('#saved-briefs');
    if (badge) render();
  }
}

init();
