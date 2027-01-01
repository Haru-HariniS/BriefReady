import express from 'express';
import crypto from 'node:crypto';
import {
  CATEGORIES,
  buildBriefFromAnalysis,
  computeBlockerCount,
  enforceNegations,
  findQuoteAndSentence,
  formatQuestions,
  verifyAnalysisQuotes,
} from '../services/quoteLock.js';
import { AIServiceError } from '../services/gemini.js';
import { requireBuilderAuth } from '../middleware/auth.js';
import { createAiLimiter } from '../middleware/rateLimit.js';

export const VALID_STAGES = [
  'Brief approved',
  'Design',
  'Build',
  'Testing',
  'Delivered',
];

const MAX_TEXT_LENGTH = 20000;

export function addDaysIsoDate(days = 6, baseDate = new Date()) {
  const d = new Date(baseDate.getTime());
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function computeIsOverdue(progress, now = new Date()) {
  if (!progress || progress.stage === 'Delivered' || !progress.nextUpdateDate) {
    return false;
  }
  const todayStr = now.toISOString().slice(0, 10);
  return String(progress.nextUpdateDate).slice(0, 10) < todayStr;
}

function hydrateProject(row) {
  if (!row) return null;
  const analysis = JSON.parse(row.analysis_json);
  const brief = JSON.parse(row.brief_json);
  const pendingReply = row.pending_reply_json ? JSON.parse(row.pending_reply_json) : null;
  const progressRaw = JSON.parse(row.progress_json);
  const progress = {
    ...progressRaw,
    isOverdue: computeIsOverdue(progressRaw),
  };
  return {
    id: row.id,
    name: row.name,
    originalRequest: row.original_request,
    clientToken: row.client_token,
    analysis,
    questionsFormatted: formatQuestions(analysis.questions || []),
    brief,
    pendingReply,
    progress,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function refreshBriefKeepingEdits(existingBrief, analysis, projectName) {
  const rebuilt = buildBriefFromAnalysis(analysis, existingBrief?.title || projectName);
  const doneByLabel = new Map(
    (existingBrief?.deliverablesChecklist || []).map((d) => [d.label, Boolean(d.done)])
  );
  const passedByLabel = new Map(
    (existingBrief?.doneChecks || []).map((c) => [c.label, Boolean(c.passed)])
  );

  return {
    ...rebuilt,
    title: existingBrief?.title || rebuilt.title,
    builderItems: Array.isArray(existingBrief?.builderItems) ? existingBrief.builderItems : [],
    deliverablesChecklist: rebuilt.deliverablesChecklist.map((d) => ({
      ...d,
      done: doneByLabel.get(d.label) ?? d.done,
    })),
    doneChecks: rebuilt.doneChecks.map((c) => ({
      ...c,
      passed: passedByLabel.get(c.label) ?? c.passed,
    })),
  };
}

export function createProjectsRouter({ db, aiService }) {
  const router = express.Router();
  const builderAuth = requireBuilderAuth(db);
  const aiLimiter = createAiLimiter();

  // Public view-only client progress endpoint
  router.get('/client/:clientToken', async (req, res) => {
    const token = String(req.params.clientToken || '').trim();
    if (!token || token.length < 16) {
      return res.status(404).json({ error: 'Progress link not found.' });
    }
    const row = await db.get(
      'SELECT name, progress_json FROM projects WHERE client_token = ?',
      [token]
    );

    if (!row) {
      return res.status(404).json({ error: 'Progress link not found.' });
    }

    const progress = JSON.parse(row.progress_json);
    return res.json({
      projectName: row.name,
      stage: progress.stage,
      tasks: Array.isArray(progress.tasks) ? progress.tasks : [],
      note: progress.note || '',
      delayNote: progress.delayNote || '',
      lastUpdated: progress.lastUpdated,
      nextUpdateDate: progress.nextUpdateDate,
      isOverdue: computeIsOverdue(progress),
    });
  });

  // Explicitly block any write attempts on client view-only endpoint
  router.all('/client/:clientToken', (req, res) => {
    return res.status(405).json({ error: 'Client progress view is read-only.' });
  });

  // All builder routes below require authentication
  router.use('/projects', builderAuth);

  async function getOwnedProject(id, visitorId) {
    const row = await db.get('SELECT * FROM projects WHERE id = ?', [id]);
    if (!row) return null;
    if (row.visitor_id && row.visitor_id !== visitorId) return null;
    return row;
  }

  router.get('/projects', async (req, res) => {
    const rows = await db.all(
      'SELECT id, name, client_token, analysis_json, progress_json, created_at, updated_at FROM projects WHERE visitor_id = ? ORDER BY updated_at DESC',
      [req.visitorId]
    );

    const list = rows.map((r) => {
      const analysis = JSON.parse(r.analysis_json);
      const progress = JSON.parse(r.progress_json);
      return {
        id: r.id,
        name: r.name,
        clientToken: r.client_token,
        stage: progress.stage,
        blockerCount: analysis.blockerCount ?? computeBlockerCount(analysis),
        isOverdue: computeIsOverdue(progress),
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      };
    });

    res.json({ projects: list });
  });

  router.post('/projects', aiLimiter, async (req, res) => {
    const rawText = typeof req.body?.requestText === 'string' ? req.body.requestText.trim() : '';
    if (!rawText) {
      return res.status(400).json({ error: 'Please paste a client request before analysing.' });
    }
    if (rawText.length > MAX_TEXT_LENGTH) {
      return res.status(400).json({ error: `Request text must be ${MAX_TEXT_LENGTH} characters or fewer.` });
    }

    const requestId =
      typeof req.body?.requestId === 'string' && req.body.requestId.trim()
        ? req.body.requestId.trim().slice(0, 128)
        : typeof req.headers['idempotency-key'] === 'string' && req.headers['idempotency-key'].trim()
        ? req.headers['idempotency-key'].trim().slice(0, 128)
        : null;

    if (requestId) {
      const existingByReqId = await db.get(
        'SELECT * FROM projects WHERE visitor_id = ? AND request_id = ?',
        [req.visitorId, requestId]
      );
      if (existingByReqId) {
        return res.status(200).json({ project: hydrateProject(existingByReqId), deduplicated: true });
      }
    }

    const recentCutoff = new Date(Date.now() - 15000).toISOString();
    const recentSame = await db.get(
      'SELECT * FROM projects WHERE visitor_id = ? AND original_request = ? AND created_at >= ? ORDER BY created_at DESC LIMIT 1',
      [req.visitorId, rawText, recentCutoff]
    );
    if (recentSame) {
      return res.status(200).json({ project: hydrateProject(recentSame), deduplicated: true });
    }

    try {
      const aiResult = await aiService.analyseRequest(rawText);
      const verified = verifyAnalysisQuotes(aiResult, rawText);
      const guarded = enforceNegations(verified, rawText);
      guarded.blockerCount = computeBlockerCount(guarded);

      const brief = buildBriefFromAnalysis(guarded, guarded.projectName);
      const now = new Date().toISOString();
      const id = crypto.randomUUID();
      const clientToken = crypto.randomBytes(24).toString('hex');

      const initialTasks = brief.confirmedDeliverables.map((d) => ({
        id: crypto.randomUUID(),
        label: d.title,
        status: 'pending',
      }));

      const progress = {
        stage: 'Brief approved',
        tasks: initialTasks,
        note: 'Initial brief analysis created.',
        delayNote: '',
        lastUpdated: now,
        nextUpdateDate: addDaysIsoDate(6),
      };

      await db.run(
        `INSERT INTO projects (id, name, original_request, client_token, visitor_id, request_id, analysis_json, brief_json, pending_reply_json, progress_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?)`,
        [
          id,
          guarded.projectName,
          rawText,
          clientToken,
          req.visitorId,
          requestId,
          JSON.stringify(guarded),
          JSON.stringify(brief),
          JSON.stringify(progress),
          now,
          now,
        ]
      );

      const created = await db.get('SELECT * FROM projects WHERE id = ?', [id]);
      return res.status(201).json({ project: hydrateProject(created) });
    } catch (err) {
      if (err instanceof AIServiceError) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      return res.status(500).json({ error: 'Failed to analyse request.' });
    }
  });

  router.get('/projects/:id', async (req, res) => {
    const row = await getOwnedProject(req.params.id, req.visitorId);
    if (!row) return res.status(404).json({ error: 'Project not found.' });
    return res.json({ project: hydrateProject(row) });
  });

  router.delete('/projects/:id', async (req, res) => {
    const row = await getOwnedProject(req.params.id, req.visitorId);
    if (!row) {
      return res.status(404).json({ error: 'Project not found.' });
    }
    await db.run('DELETE FROM projects WHERE id = ?', [row.id]);
    return res.json({ deleted: true, id: req.params.id });
  });

  router.patch('/projects/:id/items/:itemId', async (req, res) => {
    const row = await getOwnedProject(req.params.id, req.visitorId);
    if (!row) return res.status(404).json({ error: 'Project not found.' });

    const analysis = JSON.parse(row.analysis_json);
    const existingBrief = JSON.parse(row.brief_json);
    const { action, title, note, status } = req.body || {};
    let found = false;

    for (const cat of CATEGORIES) {
      analysis[cat] = (analysis[cat] || []).map((item) => {
        if (item.id !== req.params.itemId) return item;
        found = true;
        const next = { ...item };
        if (action === 'accept') {
          next.accepted = true;
          next.rejected = false;
          if (next.status === 'Unclear' && next.verified !== false) {
            next.status = 'Confirmed';
          }
        } else if (action === 'reject') {
          next.rejected = true;
          next.accepted = false;
        }
        if (typeof title === 'string' && title.trim()) {
          next.title = title.trim().slice(0, 200);
        }
        if (typeof note === 'string') {
          next.note = note.trim().slice(0, 1000);
        }
        if (['Confirmed', 'Unclear', 'Missing', 'not confirmed'].includes(status)) {
          next.status = status;
        }
        return next;
      });
    }

    if (!found) return res.status(404).json({ error: 'Item not found.' });

    analysis.blockerCount = computeBlockerCount(analysis);
    const brief = refreshBriefKeepingEdits(existingBrief, analysis, row.name);
    const now = new Date().toISOString();

    await db.run(
      'UPDATE projects SET analysis_json = ?, brief_json = ?, updated_at = ? WHERE id = ?',
      [JSON.stringify(analysis), JSON.stringify(brief), now, row.id]
    );

    const updated = await db.get('SELECT * FROM projects WHERE id = ?', [row.id]);
    return res.json({ project: hydrateProject(updated) });
  });

  router.post('/projects/:id/items', async (req, res) => {
    const row = await getOwnedProject(req.params.id, req.visitorId);
    if (!row) return res.status(404).json({ error: 'Project not found.' });

    const { category, title, note } = req.body || {};
    const cat = CATEGORIES.includes(category) ? category : 'deliverables';
    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    if (!cleanTitle) {
      return res.status(400).json({ error: 'Item title is required.' });
    }

    const analysis = JSON.parse(row.analysis_json);
    const existingBrief = JSON.parse(row.brief_json);
    const newItem = {
      id: crypto.randomUUID(),
      title: cleanTitle.slice(0, 200),
      status: 'not confirmed',
      quote: null,
      sentence: null,
      note: typeof note === 'string' ? note.trim().slice(0, 1000) : '',
      builderAdded: true,
      verified: false,
      verificationLabel: 'Added by builder, not confirmed',
    };

    analysis[cat] = [...(analysis[cat] || []), newItem];
    analysis.blockerCount = computeBlockerCount(analysis);
    const brief = refreshBriefKeepingEdits(existingBrief, analysis, row.name);
    const now = new Date().toISOString();

    await db.run(
      'UPDATE projects SET analysis_json = ?, brief_json = ?, updated_at = ? WHERE id = ?',
      [JSON.stringify(analysis), JSON.stringify(brief), now, row.id]
    );

    const updated = await db.get('SELECT * FROM projects WHERE id = ?', [row.id]);
    return res.status(201).json({ project: hydrateProject(updated) });
  });

  router.post('/projects/:id/fog/:fogId/clear', async (req, res) => {
    const row = await getOwnedProject(req.params.id, req.visitorId);
    if (!row) return res.status(404).json({ error: 'Project not found.' });

    const answer = typeof req.body?.answer === 'string' ? req.body.answer.trim() : '';
    const analysis = JSON.parse(row.analysis_json);
    let found = false;

    analysis.vagueTerms = (analysis.vagueTerms || []).map((v) => {
      if (v.id !== req.params.fogId) return v;
      found = true;
      return {
        ...v,
        cleared: true,
        answer: answer || 'Approved by builder',
      };
    });

    if (!found) return res.status(404).json({ error: 'Fog item not found.' });

    analysis.blockerCount = computeBlockerCount(analysis);
    const now = new Date().toISOString();
    await db.run(
      'UPDATE projects SET analysis_json = ?, updated_at = ? WHERE id = ?',
      [JSON.stringify(analysis), now, row.id]
    );

    const updated = await db.get('SELECT * FROM projects WHERE id = ?', [row.id]);
    return res.json({ project: hydrateProject(updated) });
  });

  router.patch('/projects/:id/warnings/:warningId', async (req, res) => {
    const row = await getOwnedProject(req.params.id, req.visitorId);
    if (!row) return res.status(404).json({ error: 'Project not found.' });

    const analysis = JSON.parse(row.analysis_json);
    let found = false;
    analysis.warnings = (analysis.warnings || []).map((w) => {
      if (w.id !== req.params.warningId) return w;
      found = true;
      return { ...w, resolved: Boolean(req.body?.resolved ?? !w.resolved) };
    });

    if (!found) return res.status(404).json({ error: 'Warning not found.' });

    analysis.blockerCount = computeBlockerCount(analysis);
    const now = new Date().toISOString();
    await db.run(
      'UPDATE projects SET analysis_json = ?, updated_at = ? WHERE id = ?',
      [JSON.stringify(analysis), now, row.id]
    );

    const updated = await db.get('SELECT * FROM projects WHERE id = ?', [row.id]);
    return res.json({ project: hydrateProject(updated) });
  });

  router.patch('/projects/:id/brief', async (req, res) => {
    const row = await getOwnedProject(req.params.id, req.visitorId);
    if (!row) return res.status(404).json({ error: 'Project not found.' });

    const brief = JSON.parse(row.brief_json);
    const body = req.body || {};

    let nextName = row.name;
    if (typeof body.title === 'string' && body.title.trim()) {
      brief.title = body.title.trim().slice(0, 120);
      nextName = brief.title;
    }
    if (typeof body.summary === 'string') {
      brief.summary = body.summary.trim().slice(0, 2000) || 'To be confirmed';
    }
    if (typeof body.targetDate === 'string') {
      brief.targetDate = body.targetDate.trim().slice(0, 200) || 'To be confirmed';
    }
    if (typeof body.budget === 'string') {
      brief.budget = body.budget.trim().slice(0, 200) || 'To be confirmed';
    }
    if (Array.isArray(body.deliverablesChecklist)) {
      brief.deliverablesChecklist = body.deliverablesChecklist.map((d) => ({
        id: d.id || crypto.randomUUID(),
        label: String(d.label || '').trim().slice(0, 200),
        done: Boolean(d.done),
      }));
    }
    if (Array.isArray(body.doneChecks)) {
      brief.doneChecks = body.doneChecks.map((c) => ({
        id: c.id || crypto.randomUUID(),
        label: String(c.label || '').trim().slice(0, 200),
        passed: Boolean(c.passed),
      }));
    }
    if (body.addBuilderItem && typeof body.addBuilderItem.label === 'string' && body.addBuilderItem.label.trim()) {
      brief.builderItems = [
        ...(brief.builderItems || []),
        {
          id: crypto.randomUUID(),
          label: body.addBuilderItem.label.trim().slice(0, 120),
          detail: String(body.addBuilderItem.detail || '').trim().slice(0, 500),
          status: 'not confirmed',
          verificationLabel: 'Added by builder, not confirmed',
        },
      ];
    }

    const now = new Date().toISOString();
    await db.run(
      'UPDATE projects SET name = ?, brief_json = ?, updated_at = ? WHERE id = ?',
      [nextName, JSON.stringify(brief), now, row.id]
    );

    const updated = await db.get('SELECT * FROM projects WHERE id = ?', [row.id]);
    return res.json({ project: hydrateProject(updated) });
  });

  // Reply Loop Step 1: analyse reply and store pending diff WITHOUT changing brief/analysis
  router.post('/projects/:id/reply', aiLimiter, async (req, res) => {
    const row = await getOwnedProject(req.params.id, req.visitorId);
    if (!row) return res.status(404).json({ error: 'Project not found.' });

    const replyText = typeof req.body?.replyText === 'string' ? req.body.replyText.trim() : '';
    if (!replyText) {
      return res.status(400).json({ error: 'Please paste the client reply before analysing.' });
    }
    if (replyText.length > MAX_TEXT_LENGTH) {
      return res.status(400).json({ error: `Reply text must be ${MAX_TEXT_LENGTH} characters or fewer.` });
    }

    try {
      const analysis = JSON.parse(row.analysis_json);
      const brief = JSON.parse(row.brief_json);
      const aiReply = await aiService.analyseReply(replyText, analysis, brief);

      const verifiedChanges = (aiReply.changes || []).map((c) => {
        const match = findQuoteAndSentence(c.quote, replyText);
        return {
          ...c,
          id: c.id || crypto.randomUUID(),
          quote: match.found ? match.quote : c.quote || null,
          sentence: match.found ? match.sentence : null,
          verified: match.found,
          verificationLabel: match.found ? null : 'Unverified: human check',
          decision: 'pending',
        };
      });

      const pendingReply = {
        replyText,
        analysedAt: new Date().toISOString(),
        changes: verifiedChanges,
      };

      await db.run(
        'UPDATE projects SET pending_reply_json = ?, updated_at = ? WHERE id = ?',
        [JSON.stringify(pendingReply), new Date().toISOString(), row.id]
      );

      const updated = await db.get('SELECT * FROM projects WHERE id = ?', [row.id]);
      return res.json({ project: hydrateProject(updated) });
    } catch (err) {
      if (err instanceof AIServiceError) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      return res.status(500).json({ error: 'Failed to analyse client reply.' });
    }
  });

  // Reply Loop Step 2: apply only builder-approved changes
  router.post('/projects/:id/reply/apply', async (req, res) => {
    const row = await getOwnedProject(req.params.id, req.visitorId);
    if (!row) return res.status(404).json({ error: 'Project not found.' });

    if (!row.pending_reply_json) {
      return res.status(400).json({ error: 'No pending reply analysis to apply.' });
    }

    const pending = JSON.parse(row.pending_reply_json);
    const decisions = req.body?.decisions || {};
    const analysis = JSON.parse(row.analysis_json);
    const existingBrief = JSON.parse(row.brief_json);

    const approvedChanges = (pending.changes || []).filter(
      (c) => decisions[c.id] === 'approved'
    );

    for (const change of approvedChanges) {
      const cat = CATEGORIES.includes(change.targetCategory) ? change.targetCategory : 'features';
      analysis[cat] = [
        ...(analysis[cat] || []),
        {
          id: crypto.randomUUID(),
          title: change.field,
          status: 'Confirmed',
          quote: change.quote,
          sentence: change.sentence,
          verified: change.verified,
          verificationLabel: change.verified ? null : 'Unverified: human check',
          note: change.after,
          fromReply: true,
        },
      ];

      // Clear matching fogged phrases
      const phrasesToClear = (change.clearsFogPhrases || []).map((p) => p.toLowerCase());
      analysis.vagueTerms = (analysis.vagueTerms || []).map((v) => {
        if (
          phrasesToClear.includes(v.phrase.toLowerCase()) ||
          change.before.toLowerCase().includes(v.phrase.toLowerCase())
        ) {
          return { ...v, cleared: true, answer: change.after };
        }
        return v;
      });
    }

    analysis.blockerCount = computeBlockerCount(analysis);
    const brief = refreshBriefKeepingEdits(existingBrief, analysis, row.name);

    // Also update targetDate/budget if an approved change specifically addressed them
    for (const change of approvedChanges) {
      if (/date|launch|deadline/i.test(change.field)) {
        brief.targetDate = change.after;
      }
      if (/budget|cost|price/i.test(change.field)) {
        brief.budget = change.after;
      }
    }

    const now = new Date().toISOString();
    await db.run(
      'UPDATE projects SET analysis_json = ?, brief_json = ?, pending_reply_json = NULL, updated_at = ? WHERE id = ?',
      [JSON.stringify(analysis), JSON.stringify(brief), now, row.id]
    );

    const updated = await db.get('SELECT * FROM projects WHERE id = ?', [row.id]);
    return res.json({ project: hydrateProject(updated) });
  });

  // Builder progress update
  router.patch('/projects/:id/progress', async (req, res) => {
    const row = await getOwnedProject(req.params.id, req.visitorId);
    if (!row) return res.status(404).json({ error: 'Project not found.' });

    const current = JSON.parse(row.progress_json);
    const body = req.body || {};

    const stage = VALID_STAGES.includes(body.stage) ? body.stage : current.stage;
    const tasks = Array.isArray(body.tasks)
      ? body.tasks.map((t) => ({
          id: t.id || crypto.randomUUID(),
          label: String(t.label || '').trim().slice(0, 200),
          status: ['completed', 'in_progress', 'pending'].includes(t.status)
            ? t.status
            : t.done
            ? 'completed'
            : 'pending',
        }))
      : current.tasks;

    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 2000) : current.note;
    const delayNote =
      typeof body.delayNote === 'string' ? body.delayNote.trim().slice(0, 500) : current.delayNote;
    const nextUpdateDate =
      typeof body.nextUpdateDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.nextUpdateDate)
        ? body.nextUpdateDate
        : current.nextUpdateDate || addDaysIsoDate(6);

    const now = new Date().toISOString();
    const updatedProgress = {
      stage,
      tasks,
      note,
      delayNote,
      lastUpdated: now,
      nextUpdateDate,
    };

    await db.run(
      'UPDATE projects SET progress_json = ?, updated_at = ? WHERE id = ?',
      [JSON.stringify(updatedProgress), now, row.id]
    );

    const updated = await db.get('SELECT * FROM projects WHERE id = ?', [row.id]);
    return res.json({ project: hydrateProject(updated) });
  });

  return router;
}
