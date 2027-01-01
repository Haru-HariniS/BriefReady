import crypto from 'node:crypto';

export const CATEGORIES = [
  'deliverables',
  'features',
  'constraints',
  'dates',
  'responsibilities',
];

export const VALID_STATUSES = ['Confirmed', 'Unclear', 'Missing', 'not confirmed'];

/**
 * Normalize text for quote comparison (collapses whitespace, normalizes smart quotes).
 */
function normalizeForMatch(str) {
  return String(str || '')
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Split source text into full sentences while keeping their exact original text.
 */
export function splitSentences(text) {
  const raw = String(text || '');
  if (!raw.trim()) return [];
  const matches = raw.match(/[^.!?\n]+(?:[.!?]+|$)/g);
  if (!matches) return [raw.trim()];
  return matches.map((s) => s.trim()).filter(Boolean);
}

/**
 * Quote-Lock: verify a quote exists in sourceText and return its exact quote and full sentence.
 */
export function findQuoteAndSentence(quote, sourceText) {
  const cleanQuote = normalizeForMatch(quote);
  if (!cleanQuote || cleanQuote.length < 2) {
    return { found: false, quote: quote || '', sentence: null };
  }

  const normSource = normalizeForMatch(sourceText);
  const idx = normSource.toLowerCase().indexOf(cleanQuote.toLowerCase());
  if (idx === -1) {
    return { found: false, quote: quote || '', sentence: null };
  }

  const sentences = splitSentences(sourceText);
  const matchedSentence =
    sentences.find((s) =>
      normalizeForMatch(s).toLowerCase().includes(cleanQuote.toLowerCase())
    ) || normSource.slice(idx, idx + cleanQuote.length);

  return {
    found: true,
    quote: quote.trim(),
    sentence: matchedSentence,
  };
}

/**
 * Verify all extracted items in an analysis object against sourceText.
 * Marks missing/invented quotes with "Unverified: human check".
 */
export function verifyAnalysisQuotes(analysis, sourceText) {
  const verified = { ...analysis };

  for (const cat of CATEGORIES) {
    const list = Array.isArray(verified[cat]) ? verified[cat] : [];
    verified[cat] = list.map((item) => {
      const id = item.id || crypto.randomUUID();
      if (item.builderAdded) {
        return {
          ...item,
          id,
          status: 'not confirmed',
          verified: false,
          verificationLabel: 'Added by builder, not confirmed',
        };
      }

      const status = VALID_STATUSES.includes(item.status) ? item.status : 'Unclear';
      if (status === 'Missing') {
        return {
          ...item,
          id,
          status: 'Missing',
          quote: null,
          sentence: null,
          verified: true,
          verificationLabel: null,
        };
      }

      const match = findQuoteAndSentence(item.quote, sourceText);
      if (match.found) {
        return {
          ...item,
          id,
          status,
          quote: match.quote,
          sentence: match.sentence,
          verified: true,
          verificationLabel: null,
        };
      }

      return {
        ...item,
        id,
        status: status === 'Confirmed' ? 'Unclear' : status,
        quote: item.quote || null,
        sentence: null,
        verified: false,
        verificationLabel: 'Unverified: human check',
      };
    });
  }

  return verified;
}

const PAYMENT_NEGATION_PATTERNS = [
  /\b(?:no|without|don'?t\s+need|do\s+not\s+need|not\s+need(?:ed)?|skip)\s+(?:online\s+)?payments?\b/i,
  /\bpayments?\s+(?:are\s+)?not\s+(?:needed|required|wanted)\b/i,
];

const POSITIVE_PAYMENT_PATTERN =
  /\b(payment\s*gateway|stripe|paypal|checkout\s*payment|accept\s*payments?|online\s*payments?|credit\s*card\s*processing|pay\s*online)\b/i;

const NEGATED_ITEM_PATTERN =
  /\b(no|without|not|exclude|excluding|none)\b/i;

/**
 * Negation guard: "No payments needed" must never create a positive payment requirement.
 */
export function enforceNegations(analysis, sourceText) {
  const sentences = splitSentences(sourceText);
  const negationSentence = sentences.find((s) =>
    PAYMENT_NEGATION_PATTERNS.some((re) => re.test(s))
  );

  if (!negationSentence) return analysis;

  const updated = { ...analysis };
  for (const cat of ['deliverables', 'features']) {
    updated[cat] = (updated[cat] || []).filter((item) => {
      const title = String(item.title || '');
      const text = `${title} ${item.note || ''}`;
      if (POSITIVE_PAYMENT_PATTERN.test(text) && !NEGATED_ITEM_PATTERN.test(title)) {
        return false;
      }
      return true;
    });
  }

  const constraints = [...(updated.constraints || [])];
  const hasPaymentConstraint = constraints.some((c) =>
    /payment/i.test(`${c.title || ''} ${c.quote || ''}`)
  );

  if (!hasPaymentConstraint) {
    const matchPhrase =
      negationSentence.match(PAYMENT_NEGATION_PATTERNS[0])?.[0] ||
      negationSentence.match(PAYMENT_NEGATION_PATTERNS[1])?.[0] ||
      negationSentence;
    constraints.push({
      id: crypto.randomUUID(),
      title: 'No online payment integration needed',
      status: 'Confirmed',
      quote: matchPhrase,
      sentence: negationSentence,
      verified: true,
      verificationLabel: null,
      note: 'Explicitly excluded by client.',
    });
  }

  updated.constraints = constraints;
  return updated;
}

/**
 * Compute unresolved blocker count.
 */
export function computeBlockerCount(analysis) {
  const openWarnings = (analysis.warnings || []).filter((w) => !w.resolved).length;
  let unresolvedItems = 0;
  for (const cat of CATEGORIES) {
    for (const item of analysis[cat] || []) {
      if (item.rejected) continue;
      if (item.status === 'Missing' || (item.status === 'Unclear' && !item.accepted)) {
        unresolvedItems += 1;
      }
    }
  }
  return openWarnings + unresolvedItems;
}

/**
 * Build an editable brief strictly from Confirmed items (never from interpretations or unconfirmed guesses).
 */
export function buildBriefFromAnalysis(analysis, projectName = 'Untitled Project') {
  const confirmedDeliverables = [];
  const confirmedFeatures = [];
  const confirmedConstraints = [];
  const confirmedDates = [];
  const confirmedResponsibilities = [];
  const unresolvedFields = [];

  const collect = (cat, target) => {
    for (const item of analysis[cat] || []) {
      if (item.rejected) continue;
      if (item.status === 'Confirmed' && item.verified !== false) {
        target.push({
          id: item.id,
          title: item.title,
          detail: item.note || item.sentence || item.quote || item.title,
          status: 'Confirmed',
        });
      } else if (item.status === 'Unclear' || item.status === 'Missing') {
        unresolvedFields.push({
          id: item.id,
          category: cat,
          label: item.title,
          value: 'To be confirmed',
          reason: item.note || (item.status === 'Missing' ? 'Not mentioned in client request' : 'Needs clarification'),
          status: 'To be confirmed',
        });
      }
    }
  };

  collect('deliverables', confirmedDeliverables);
  collect('features', confirmedFeatures);
  collect('constraints', confirmedConstraints);
  collect('dates', confirmedDates);
  collect('responsibilities', confirmedResponsibilities);

  const summaryParts = [
    ...confirmedDeliverables.map((d) => d.title),
    ...confirmedFeatures.map((f) => f.title),
  ];

  const deliverablesChecklist = confirmedDeliverables.map((d) => ({
    id: crypto.randomUUID(),
    label: d.title,
    done: false,
  }));

  const doneChecks = [
    ...confirmedDeliverables.map((d) => ({
      id: crypto.randomUUID(),
      label: `${d.title} matches confirmed client scope`,
      passed: false,
    })),
    ...confirmedConstraints.map((c) => ({
      id: crypto.randomUUID(),
      label: `Constraint respected: ${c.title}`,
      passed: false,
    })),
    {
      id: crypto.randomUUID(),
      label: 'All "To be confirmed" fields settled before build',
      passed: unresolvedFields.length === 0,
    },
  ];

  return {
    title: projectName,
    summary:
      summaryParts.length > 0
        ? `Confirmed scope: ${summaryParts.join(', ')}.`
        : 'To be confirmed',
    targetDate:
      confirmedDates.length > 0
        ? confirmedDates.map((d) => d.detail).join('; ')
        : 'To be confirmed',
    budget:
      confirmedConstraints.find((c) => /budget|\$|price|cost/i.test(c.title))?.detail ||
      'To be confirmed',
    confirmedDeliverables,
    confirmedFeatures,
    confirmedConstraints,
    confirmedDates,
    confirmedResponsibilities,
    unresolvedFields,
    builderItems: [],
    deliverablesChecklist,
    doneChecks,
  };
}

/**
 * Format prioritised questions for WhatsApp (numbered choices), Email, and Call Notes.
 */
export function formatQuestions(questions = []) {
  const sorted = [...questions].sort((a, b) => (a.priority || 99) - (b.priority || 99));

  const whatsappLines = [
    'Hi! Quick questions so I can lock in your brief accurately:',
    '',
  ];
  sorted.forEach((q, idx) => {
    const n = idx + 1;
    whatsappLines.push(`${n}. ${q.question}`);
    if (Array.isArray(q.choices) && q.choices.length > 0) {
      q.choices.forEach((c, cIdx) => {
        const letter = String.fromCharCode(97 + cIdx);
        whatsappLines.push(`   ${n}${letter}) ${c}`);
      });
    }
  });
  whatsappLines.push('', 'Reply with numbers (e.g. 1a, 2b) whenever you have a minute!');

  const emailLines = [
    'Subject: Quick questions to confirm your project brief',
    '',
    'Hi,',
    '',
    'Thanks for sending over your project details. Before I lock in the plan, could you confirm a few quick points?',
    '',
  ];
  sorted.forEach((q, idx) => {
    emailLines.push(`${idx + 1}. ${q.question}`);
    if (q.why) emailLines.push(`   (${q.why})`);
  });
  emailLines.push('', 'Once confirmed, I will update the brief and share the timeline.', '', 'Best regards,');

  const callNotesLines = ['CALL NOTES — PRIORITY QUESTIONS', ''];
  sorted.forEach((q, idx) => {
    callNotesLines.push(`[P${q.priority || idx + 1}] ${q.question}`);
    if (q.why) callNotesLines.push(`  Why it matters: ${q.why}`);
  });

  return {
    items: sorted,
    whatsapp: whatsappLines.join('\n'),
    email: emailLines.join('\n'),
    callNotes: callNotesLines.join('\n'),
  };
}
