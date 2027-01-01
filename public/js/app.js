import { api } from './api.js';
import {
  SAMPLE_REQUEST,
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
  unlocked: false,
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
  errorMessage: '',
};

const appEl = document.getElementById('app');
const bgCanvas = document.getElementById('bg');
const authModal = document.getElementById('auth-modal');
const authForm = document.getElementById('auth-form');
const authPasscodeInput = document.getElementById('auth-passcode');
const authErrorEl = document.getElementById('auth-error');

let pendingAuthAction = null;

function openAuthModal(onSuccess = null) {
  pendingAuthAction = onSuccess;
  authErrorEl.hidden = true;
  authPasscodeInput.value = '';
  authModal.hidden = false;
  authPasscodeInput.focus();
}

function closeAuthModal() {
  authModal.hidden = true;
  pendingAuthAction = null;
}

document.getElementById('auth-modal-close').addEventListener('click', closeAuthModal);
document.getElementById('auth-cancel').addEventListener('click', closeAuthModal);
authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  authErrorEl.hidden = true;
  try {
    await api.unlock(authPasscodeInput.value);
    state.unlocked = true;
    closeAuthModal();
    await loadProjects();
    if (pendingAuthAction) {
      const fn = pendingAuthAction;
      pendingAuthAction = null;
      await fn();
    }
    render();
  } catch (err) {
    authErrorEl.textContent = err.message;
    authErrorEl.hidden = false;
  }
});

async function ensureUnlocked(action) {
  if (state.unlocked) {
    return action();
  }
  openAuthModal(action);
}

async function loadProjects() {
  if (!state.unlocked) {
    state.projects = [];
    return;
  }
  try {
    const data = await api.listProjects();
    state.projects = data.projects || [];
    if (!state.currentProject && state.projects.length > 0) {
      const full = await api.getProject(state.projects[0].id);
      state.currentProject = full.project;
    }
  } catch {
    state.projects = [];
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

  // Paste screen
  const reqTextarea = document.getElementById('request-textarea');
  const charCount = document.getElementById('char-count');
  if (reqTextarea) {
    reqTextarea.addEventListener('input', () => {
      state.draftRequest = reqTextarea.value;
      if (charCount) charCount.textContent = `${state.draftRequest.length} / 20000`;
    });
  }
  document.getElementById('btn-use-sample')?.addEventListener('click', () => {
    state.draftRequest = SAMPLE_REQUEST;
    render();
  });
  document.getElementById('btn-clear-request')?.addEventListener('click', () => {
    state.draftRequest = '';
    state.errorMessage = '';
    render();
  });
  document.getElementById('btn-clear-error')?.addEventListener('click', () => {
    state.errorMessage = '';
    render();
  });
  document.getElementById('btn-analyse-request')?.addEventListener('click', async () => {
    const text = (reqTextarea?.value || state.draftRequest).trim();
    if (!text) {
      state.errorMessage = 'Please paste a client request before analysing.';
      render();
      return;
    }
    await ensureUnlocked(async () => {
      state.loading = true;
      state.errorMessage = '';
      render();
      try {
        const res = await api.createProject(text);
        state.currentProject = res.project;
        state.loading = false;
        await loadProjects();
        navigate('review');
      } catch (err) {
        state.loading = false;
        state.errorMessage = err.message;
        render();
      }
    });
  });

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
      await ensureUnlocked(async () => {
        if (action === 'edit') {
          const nextTitle = prompt('Edit item title:', btn.dataset.itemTitle || '');
          if (!nextTitle || !nextTitle.trim()) return;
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
      });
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

  document.getElementById('btn-copy-brief')?.addEventListener('click', (e) => {
    const b = state.currentProject.brief;
    const text = [
      `# ${b.title}`,
      `Summary: ${b.summary}`,
      `Target Launch Date: ${b.targetDate}`,
      `Budget: ${b.budget}`,
      '',
      '## Deliverables Checklist',
      ...(b.deliverablesChecklist || []).map((d) => `- [${d.done ? 'x' : ' '}] ${d.label}`),
      '',
      '## Unresolved (To be confirmed)',
      ...(b.unresolvedFields || []).map((u) => `- ${u.label}: To be confirmed`),
    ].join('\n');
    copyText(text, e.currentTarget, 'Copy Brief');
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

  try {
    const [health, auth] = await Promise.all([api.health(), api.authStatus()]);
    state.geminiConfigured = health.geminiConfigured;
    state.unlocked = auth.unlocked;
    if (state.unlocked) {
      await loadProjects();
    }
  } catch {
    // Ignore transient startup check errors
  }

  render();
}

init();
