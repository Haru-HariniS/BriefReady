import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { initDatabase } from '../server/db/database.js';
import { createApp } from '../server/app.js';
import { AIServiceError } from '../server/services/gemini.js';
import { computeIsOverdue, addDaysIsoDate } from '../server/routes/projects.js';

const SAMPLE_TEXT =
  'Build a modern, simple bakery website ASAP. Show our menu and let customers order online. No payments needed. Keep it cheap.';

function makeMockAi(overrides = {}) {
  return {
    async analyseRequest() {
      return {
        projectName: 'Artisan Bakery Website',
        deliverables: [
          {
            title: 'Bakery website',
            status: 'Confirmed',
            quote: 'bakery website',
            note: 'Core website deliverable.',
          },
          {
            title: 'Hallucinated mobile app',
            status: 'Confirmed',
            quote: 'build an iOS and Android app',
            note: 'Invented quote to test Quote-Lock.',
          },
        ],
        features: [
          {
            title: 'Menu display page',
            status: 'Confirmed',
            quote: 'Show our menu',
            note: '',
          },
          {
            title: 'Online payment gateway',
            status: 'Confirmed',
            quote: 'order online',
            note: 'Should be stripped by negation guard.',
          },
          {
            title: 'Online ordering flow',
            status: 'Unclear',
            quote: 'order online',
            note: 'Pickup form vs customer accounts.',
          },
        ],
        constraints: [
          {
            title: 'Low budget',
            status: 'Unclear',
            quote: 'Keep it cheap',
            note: 'No exact figure.',
          },
        ],
        dates: [
          {
            title: 'Exact launch date',
            status: 'Missing',
            quote: null,
            note: 'Only said ASAP.',
          },
        ],
        responsibilities: [
          {
            title: 'Menu copy and photos owner',
            status: 'Missing',
            quote: null,
            note: 'Not mentioned.',
          },
        ],
        vagueTerms: [
          { phrase: 'ASAP', question: 'What is the target launch date?' },
          { phrase: 'order online', question: 'Pickup form or customer accounts?' },
        ],
        warnings: [
          {
            title: 'Budget vs ordering scope clash',
            severity: 'high',
            clashes: '"Keep it cheap" vs "order online"',
            whyItMatters: 'Full accounts exceed a low budget.',
          },
        ],
        interpretations: {
          optionA: {
            label: 'Possible Interpretation A',
            title: 'Simple pickup request form',
            summary: 'Menu page with email order form.',
            includes: ['Menu page', 'Pickup form'],
          },
          optionB: {
            label: 'Possible Interpretation B',
            title: 'Customer accounts & tracking',
            summary: 'Full login and order history.',
            includes: ['Customer accounts', 'Order tracking'],
          },
          settlingQuestion: 'Do you want a simple pickup form or customer accounts?',
        },
        questions: [
          {
            priority: 1,
            question: 'How should online orders work?',
            why: 'Avoids building the wrong system.',
            choices: ['Simple pickup form', 'Customer accounts'],
          },
        ],
      };
    },
    async analyseReply() {
      return {
        changes: [
          {
            field: 'Ordering Scope',
            targetCategory: 'features',
            before: 'To be confirmed — Pickup form vs accounts',
            after: 'Simple pickup request form emailed to bakery.',
            quote: 'Just a simple pickup form is great.',
            clearsFogPhrases: ['order online'],
          },
          {
            field: 'Invented Reply Item',
            targetCategory: 'deliverables',
            before: 'To be confirmed',
            after: 'Weekly newsletter setup',
            quote: 'Please add a weekly newsletter',
            clearsFogPhrases: [],
          },
        ],
      };
    },
    ...overrides,
  };
}

describe('BriefReady API & Core Logic', () => {
  let db;
  let app;
  let builderToken;

  beforeEach(async () => {
    process.env.BUILDER_PASSCODE = 'test-passcode';
    db = await initDatabase(':memory:');
    app = createApp({ db, aiService: makeMockAi() });
    const authRes = await request(app)
      .post('/api/auth/unlock')
      .send({ passcode: 'test-passcode' });
    builderToken = authRes.body.token;
  });

  it('verifies real quotes with full sentences and flags invented quotes as Unverified: human check', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('X-Builder-Token', builderToken)
      .send({ requestText: SAMPLE_TEXT });

    expect(res.status).toBe(201);
    const { deliverables } = res.body.project.analysis;

    const realItem = deliverables.find((d) => d.title === 'Bakery website');
    expect(realItem.verified).toBe(true);
    expect(realItem.verificationLabel).toBeNull();
    expect(realItem.sentence).toBe('Build a modern, simple bakery website ASAP.');

    const inventedItem = deliverables.find((d) => d.title === 'Hallucinated mobile app');
    expect(inventedItem.verified).toBe(false);
    expect(inventedItem.verificationLabel).toBe('Unverified: human check');
    expect(inventedItem.sentence).toBeNull();
  });

  it('enforces negation so "No payments needed" never creates a payment requirement', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('X-Builder-Token', builderToken)
      .send({ requestText: SAMPLE_TEXT });

    expect(res.status).toBe(201);
    const { features, constraints } = res.body.project.analysis;

    const positivePayment = features.find((f) => f.title === 'Online payment gateway');
    expect(positivePayment).toBeUndefined();

    const paymentConstraint = constraints.find((c) => /no online payment/i.test(c.title));
    expect(paymentConstraint).toBeDefined();
    expect(paymentConstraint.status).toBe('Confirmed');
  });

  it('preserves Missing labels and builds brief with "To be confirmed" and never adds interpretations', async () => {
    const res = await request(app)
      .post('/api/projects')
      .set('X-Builder-Token', builderToken)
      .send({ requestText: SAMPLE_TEXT });

    const { analysis, brief } = res.body.project;
    expect(analysis.dates[0].status).toBe('Missing');
    expect(analysis.dates[0].quote).toBeNull();

    expect(brief.targetDate).toBe('To be confirmed');
    expect(brief.budget).toBe('To be confirmed');
    expect(brief.unresolvedFields.some((u) => u.value === 'To be confirmed')).toBe(true);
    expect(JSON.stringify(brief)).not.toContain('Possible Interpretation A');

    // Builder-added item is marked "Added by builder, not confirmed"
    const briefRes = await request(app)
      .patch(`/api/projects/${res.body.project.id}/brief`)
      .set('X-Builder-Token', builderToken)
      .send({ addBuilderItem: { label: 'SSL Setup', detail: 'Standard HTTPS' } });

    expect(briefRes.status).toBe(200);
    expect(briefRes.body.project.brief.builderItems[0].verificationLabel).toBe(
      'Added by builder, not confirmed'
    );
  });

  it('holds reply loop changes until builder approves, and applies only approved changes', async () => {
    const createRes = await request(app)
      .post('/api/projects')
      .set('X-Builder-Token', builderToken)
      .send({ requestText: SAMPLE_TEXT });

    const projectId = createRes.body.project.id;
    const beforeSummary = createRes.body.project.brief.summary;

    const replyRes = await request(app)
      .post(`/api/projects/${projectId}/reply`)
      .set('X-Builder-Token', builderToken)
      .send({ replyText: 'Just a simple pickup form is great.' });

    expect(replyRes.status).toBe(200);
    const changes = replyRes.body.project.pendingReply.changes;
    expect(changes).toHaveLength(2);
    expect(changes[0].verified).toBe(true);
    expect(changes[1].verified).toBe(false);
    expect(changes[1].verificationLabel).toBe('Unverified: human check');
    // Brief has NOT changed yet
    expect(replyRes.body.project.brief.summary).toBe(beforeSummary);

    // Approve first, reject second
    const applyRes = await request(app)
      .post(`/api/projects/${projectId}/reply/apply`)
      .set('X-Builder-Token', builderToken)
      .send({
        decisions: {
          [changes[0].id]: 'approved',
          [changes[1].id]: 'rejected',
        },
      });

    expect(applyRes.status).toBe(200);
    expect(applyRes.body.project.pendingReply).toBeNull();
    expect(applyRes.body.project.brief.summary).toContain('Ordering Scope');
    expect(applyRes.body.project.brief.summary).not.toContain('Invented Reply Item');
  });

  it('defaults nextUpdateDate to 6 days and detects overdue updates', async () => {
    const createRes = await request(app)
      .post('/api/projects')
      .set('X-Builder-Token', builderToken)
      .send({ requestText: SAMPLE_TEXT });

    const project = createRes.body.project;
    expect(project.progress.nextUpdateDate).toBe(addDaysIsoDate(6));
    expect(project.progress.isOverdue).toBe(false);

    const pastDate = '2020-01-01';
    const updRes = await request(app)
      .patch(`/api/projects/${project.id}/progress`)
      .set('X-Builder-Token', builderToken)
      .send({ stage: 'Build', nextUpdateDate: pastDate });

    expect(updRes.status).toBe(200);
    expect(updRes.body.project.progress.isOverdue).toBe(true);
    expect(computeIsOverdue({ stage: 'Delivered', nextUpdateDate: pastDate })).toBe(false);
  });

  it('allows direct builder access and enforces view-only client progress access', async () => {
    const directRes = await request(app).get('/api/projects');
    expect(directRes.status).toBe(200);

    const createRes = await request(app)
      .post('/api/projects')
      .set('X-Builder-Token', builderToken)
      .send({ requestText: SAMPLE_TEXT });

    const { id, clientToken } = createRes.body.project;
    expect(clientToken.length).toBeGreaterThanOrEqual(32);

    // Public client view-only GET succeeds and exposes ONLY progress
    const clientRes = await request(app).get(`/api/client/${clientToken}`);
    expect(clientRes.status).toBe(200);
    expect(clientRes.body.projectName).toBe('Artisan Bakery Website');
    expect(clientRes.body.stage).toBe('Brief approved');
    expect(clientRes.body.originalRequest).toBeUndefined();
    expect(clientRes.body.brief).toBeUndefined();
    expect(clientRes.body.analysis).toBeUndefined();

    // Client write attempt is blocked
    const writeAttempt = await request(app)
      .post(`/api/client/${clientToken}`)
      .send({ stage: 'Delivered' });
    expect(writeAttempt.status).toBe(405);

    // Builder can delete project
    const delRes = await request(app)
      .delete(`/api/projects/${id}`)
      .set('X-Builder-Token', builderToken);
    expect(delRes.status).toBe(200);
    expect(delRes.body.deleted).toBe(true);
  });

  it('rejects empty input and handles AI failures cleanly', async () => {
    const emptyRes = await request(app)
      .post('/api/projects')
      .set('X-Builder-Token', builderToken)
      .send({ requestText: '   ' });
    expect(emptyRes.status).toBe(400);

    const failingApp = createApp({
      db,
      aiService: makeMockAi({
        async analyseRequest() {
          throw new AIServiceError('AI request timed out.', 504);
        },
      }),
    });

    const failRes = await request(failingApp)
      .post('/api/projects')
      .set('X-Builder-Token', builderToken)
      .send({ requestText: SAMPLE_TEXT });

    expect(failRes.status).toBe(504);
    expect(failRes.body.error).toContain('timed out');
  });

  it('immediately updates brief and deliverablesChecklist when items are edited, accepted, or rejected, and flags vague/contradictory requests', async () => {
    const createRes = await request(app)
      .post('/api/projects')
      .send({ requestText: SAMPLE_TEXT });

    expect(createRes.status).toBe(201);
    const project = createRes.body.project;
    expect(project.analysis.warnings.length).toBeGreaterThan(0);
    expect(project.analysis.vagueTerms.length).toBeGreaterThan(0);
    expect(project.analysis.blockerCount).toBeGreaterThan(0);

    const unclearFeature = project.analysis.features.find((f) => f.title === 'Online ordering flow');
    const acceptRes = await request(app)
      .patch(`/api/projects/${project.id}/items/${unclearFeature.id}`)
      .send({ action: 'accept', title: 'Pickup order form' });

    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.project.brief.confirmedFeatures.some((f) => f.title === 'Pickup order form')).toBe(true);
    expect(acceptRes.body.project.brief.summary).toContain('Pickup order form');

    const deliverable = acceptRes.body.project.analysis.deliverables.find((d) => d.title === 'Bakery website');
    const editRes = await request(app)
      .patch(`/api/projects/${project.id}/items/${deliverable.id}`)
      .send({ action: 'edit', title: 'Custom Bakery Web App' });

    expect(editRes.status).toBe(200);
    expect(editRes.body.project.brief.deliverablesChecklist.some((d) => d.label === 'Custom Bakery Web App')).toBe(true);
  });

  it('isolates projects per visitor and prevents duplicate projects on double-click', async () => {
    const reqId = 'double-click-key-1';
    const first = await request(app)
      .post('/api/projects')
      .set('X-Visitor-Id', 'visitor-a')
      .send({ requestText: SAMPLE_TEXT, requestId: reqId });
    expect(first.status).toBe(201);

    const second = await request(app)
      .post('/api/projects')
      .set('X-Visitor-Id', 'visitor-a')
      .send({ requestText: SAMPLE_TEXT, requestId: reqId });
    expect(second.status).toBe(200);
    expect(second.body.deduplicated).toBe(true);
    expect(second.body.project.id).toBe(first.body.project.id);

    const listA = await request(app).get('/api/projects').set('X-Visitor-Id', 'visitor-a');
    expect(listA.body.projects).toHaveLength(1);

    const listB = await request(app).get('/api/projects').set('X-Visitor-Id', 'visitor-b');
    expect(listB.body.projects).toHaveLength(0);

    const crossGet = await request(app)
      .get(`/api/projects/${first.body.project.id}`)
      .set('X-Visitor-Id', 'visitor-b');
    expect(crossGet.status).toBe(404);
  });
});
