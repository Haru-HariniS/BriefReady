import { escapeHtml } from './api.js';

export const SAMPLE_REQUEST =
  'Build a modern, simple bakery website ASAP. Show our menu and let customers order online. No payments needed. Keep it cheap.';

export const SAMPLE_REQUESTS = [
  {
    id: 'bakery',
    label: 'Bakery Website',
    text: SAMPLE_REQUEST,
  },
  {
    id: 'fitness',
    label: 'Fitness Studio',
    text: 'Need a high-converting landing page for my personal training studio by next month. Include class schedules, trainer bios, and a booking form. No blog or member login needed. Make it look premium on mobile.',
  },
  {
    id: 'dental',
    label: 'Dental Clinic',
    text: "Our dental clinic site is outdated. Redesign it fast before our anniversary event. Patients should book appointments online and see insurance info. We'll send photos later maybe. Budget is tight.",
  },
  {
    id: 'saas',
    label: 'SaaS Waitlist',
    text: 'Build a clean SaaS waitlist site with pricing tiers, FAQ, and an email signup form connected to our CRM. No checkout or free trial flow yet. Launch in 3 weeks.',
  },
];

const STAGES = ['Brief approved', 'Design', 'Build', 'Testing', 'Delivered'];

const BRAND_LOGO_SVG = `<svg class="w-7 h-7 shrink-0" viewBox="0 0 64 64" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="br-ring" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#FFB689"/>
      <stop offset="100%" stop-color="#FF8C37"/>
    </linearGradient>
  </defs>
  <circle cx="32" cy="32" r="22" fill="#0D0F16" stroke="url(#br-ring)" stroke-width="4.5"/>
  <path d="M23 32.5L29 38.5L42 25.5" stroke="#FFB689" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export function renderHeader(state) {
  const { view, unlocked, currentProject, projects = [] } = state;
  if (view === 'client-progress') {
    return `
      <header class="sticky top-0 z-30 border-b border-outline-variant bg-surface-container-lowest">
        <div class="max-w-5xl mx-auto px-gutter-lg h-16 flex items-center justify-between gap-gutter-md">
          <div class="inline-flex items-center gap-2.5 text-on-surface">
            ${BRAND_LOGO_SVG}
            <span class="font-headline text-title-md">BriefReady</span>
          </div>
          <span class="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high border border-outline-variant px-3 py-1 text-label-sm text-on-surface-variant">
            <span class="material-symbols-outlined text-label-md" aria-hidden="true">visibility</span>
            <span>View-only client progress</span>
          </span>
        </div>
      </header>`;
  }

  if (view === 'landing') {
    return `
      <header class="relative z-20 w-full border-b border-outline-variant/60 bg-surface/90">
        <div class="max-w-6xl mx-auto px-gutter-lg h-16 flex items-center justify-between gap-gutter-md">
          <a href="#landing" class="inline-flex items-center gap-2.5 text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-full px-1">
            ${BRAND_LOGO_SVG}
            <span class="font-headline text-title-md tracking-tight">BriefReady</span>
          </a>
          <nav aria-label="Primary" class="hidden md:flex items-center gap-gutter-xl">
            <a href="#how-it-works" class="text-label-lg text-on-surface-variant hover:text-on-surface transition-colors">How it works</a>
            <a href="#features" class="text-label-lg text-on-surface-variant hover:text-on-surface transition-colors">Features</a>
            <a href="#progress" data-nav="progress" class="text-label-lg text-on-surface-variant hover:text-on-surface transition-colors">Progress</a>
          </nav>
          <div class="flex items-center gap-gutter-sm">
            ${
              projects.length > 0
                ? `<a href="#saved-briefs" class="rounded-full bg-surface-container-high text-on-surface border border-outline-variant px-4 py-2 text-label-md hover:border-primary/60">Saved Briefs (${projects.length})</a>`
                : ''
            }
            <button type="button" data-nav="paste" class="inline-flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary px-5 py-2 text-label-lg hover:opacity-90">
              <span>Start Brief</span>
            </button>
          </div>
        </div>
      </header>`;
  }

  const navItems = [
    { id: 'paste', label: 'Paste' },
    { id: 'review', label: 'Review', activeGroup: ['review', 'fog-map', 'scope-radar', 'two-builders'] },
    { id: 'brief', label: 'Brief' },
    { id: 'questions', label: 'Questions' },
    { id: 'reply-loop', label: 'Reply Loop' },
    { id: 'progress', label: 'Progress' },
  ];

  const navHtml = navItems
    .map((item) => {
      const isActive = item.activeGroup ? item.activeGroup.includes(view) : view === item.id;
      const disabled = item.id !== 'paste' && !currentProject;
      return `<button type="button" data-nav="${item.id}" ${disabled ? 'disabled title="Analyse a request first"' : ''} class="rounded-full px-4 py-1.5 text-label-lg transition-colors ${
        isActive
          ? 'bg-surface-container-high text-on-surface'
          : disabled
          ? 'text-outline cursor-not-allowed'
          : 'text-on-surface-variant hover:text-on-surface'
      }">${item.label}</button>`;
    })
    .join('');

  return `
    <header class="sticky top-0 z-30 border-b border-outline-variant bg-surface-container-lowest">
      <div class="max-w-7xl mx-auto px-gutter-md sm:px-gutter-lg h-16 flex items-center justify-between gap-gutter-sm">
        <button type="button" data-nav="landing" class="inline-flex items-center gap-2 text-on-surface rounded-full px-1 shrink-0">
          ${BRAND_LOGO_SVG}
          <span class="font-headline text-title-md">BriefReady</span>
        </button>

        <nav aria-label="Workspace" class="hidden lg:flex items-center gap-gutter-sm">
          ${navHtml}
        </nav>

        <div class="flex items-center gap-gutter-sm">
          ${
            state.projects.length > 0
              ? `<select id="project-switcher" aria-label="Switch saved brief" class="rounded-full bg-surface-container-high text-on-surface border border-outline-variant px-3 py-1.5 text-label-md max-w-[140px] sm:max-w-[200px] focus:border-primary focus:outline-none">
                  ${state.projects
                    .map(
                      (p) =>
                        `<option value="${escapeHtml(p.id)}" ${
                          currentProject?.id === p.id ? 'selected' : ''
                        }>${escapeHtml(p.name)}</option>`
                    )
                    .join('')}
                </select>`
              : ''
          }
          ${
            currentProject
              ? `<a href="/p/${encodeURIComponent(currentProject.clientToken)}" class="rounded-full bg-surface-container-high text-on-surface border border-outline-variant px-3 sm:px-4 py-1.5 text-label-md hover:bg-surface-container-highest shrink-0">Client View</a>`
              : ''
          }
        </div>
      </div>
      <nav aria-label="Mobile workspace" class="lg:hidden flex items-center gap-1.5 px-gutter-md pb-2.5 overflow-x-auto">
        ${navHtml}
      </nav>
    </header>`;
}

export function renderLanding(state) {
  const { projects, unlocked, projectsLoading } = state;
  const projectsHtml = unlocked
    ? projectsLoading
      ? `
      <section id="saved-briefs" class="border-t border-outline-variant bg-surface-container-lowest py-gutter-xl px-gutter-md sm:px-gutter-lg">
        <div class="max-w-6xl mx-auto flex flex-col gap-gutter-md">
          <div class="flex items-center justify-between">
            <h2 class="font-headline text-headline-sm text-on-surface">Your Saved Briefs</h2>
            <span class="text-label-md text-on-surface-variant font-mono">Loading...</span>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
            ${[0, 1]
              .map(
                () => `
              <div class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-3 animate-pulse">
                <div class="h-5 w-2/3 bg-surface-container-highest rounded"></div>
                <div class="h-4 w-1/2 bg-surface-container-highest rounded"></div>
                <div class="h-8 w-24 bg-surface-container-highest rounded-full mt-2"></div>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </section>`
      : projects.length > 0
      ? `
      <section id="saved-briefs" class="border-t border-outline-variant bg-surface-container-lowest py-gutter-xl px-gutter-md sm:px-gutter-lg">
        <div class="max-w-6xl mx-auto flex flex-col gap-gutter-md">
          <div class="flex items-center justify-between">
            <h2 class="font-headline text-headline-sm text-on-surface">Your Saved Briefs</h2>
            <span class="text-label-md text-on-surface-variant font-mono">${projects.length} project${projects.length === 1 ? '' : 's'}</span>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
            ${projects
              .map(
                (p) => `
              <div class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md">
                <div class="flex flex-col gap-1">
                  <div class="flex items-start justify-between gap-2">
                    <h3 class="text-title-md text-on-surface">${escapeHtml(p.name)}</h3>
                    <span class="rounded-full bg-surface-container-high px-2.5 py-0.5 text-label-sm text-on-surface-variant">${escapeHtml(p.stage)}</span>
                  </div>
                  <p class="text-label-md text-on-surface-variant font-mono">${p.blockerCount} blocker${p.blockerCount === 1 ? '' : 's'} ${p.isOverdue ? '• Update overdue' : ''}</p>
                </div>
                <div class="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant">
                  <button type="button" data-open-project="${escapeHtml(p.id)}" class="rounded-full bg-primary text-on-primary px-4 py-1.5 text-label-md hover:opacity-90">Open</button>
                  <button type="button" data-delete-project="${escapeHtml(p.id)}" class="rounded-full bg-surface-container-high text-missing border border-outline-variant px-3 py-1.5 text-label-md hover:border-missing/60">Delete</button>
                </div>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </section>`
      : ''
    : '';

  return `
    <main class="flex-1">
      <section class="relative pt-16 pb-48 md:pt-24 md:pb-56 px-gutter-lg overflow-hidden">
        <div class="starfield absolute inset-0 pointer-events-none" aria-hidden="true"></div>
        <div class="eclipse-corona absolute inset-x-0 bottom-0 h-80 pointer-events-none" aria-hidden="true"></div>
        <div class="eclipse-ring absolute left-1/2 -translate-x-1/2 -bottom-[520px] w-[1040px] h-[640px] rounded-full bg-surface-dim border-t border-primary-container/80 pointer-events-none" aria-hidden="true"></div>

        <div class="relative z-10 max-w-4xl mx-auto text-center flex flex-col items-center gap-gutter-lg">
          <div class="inline-flex items-center gap-2 rounded-full bg-surface-container-low border border-primary-container/40 px-4 py-1.5">
            <span class="w-2 h-2 rounded-full bg-primary-container" aria-hidden="true"></span>
            <span class="text-label-md text-on-surface">Never guess what the client meant</span>
          </div>

          <h1 class="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance max-w-3xl">
            Turn Vague Requests Into a Brief You Can Trust
          </h1>

          <p class="text-body-lg text-on-surface-variant text-pretty max-w-xl">
            Paste a client's message. BriefReady shows what's confirmed, unclear or missing, and what to ask next.
          </p>

          <div class="flex flex-wrap items-center justify-center gap-gutter-md pt-2">
            <button type="button" data-nav="paste" class="inline-flex items-center justify-center gap-2 rounded-full bg-primary text-on-primary px-6 py-3 text-label-lg hover:opacity-90">
              <span>Analyse a Request</span>
            </button>
            <button type="button" id="btn-try-sample-landing" class="inline-flex items-center justify-center gap-2 rounded-full bg-surface-container-high text-on-surface border border-outline-variant px-6 py-3 text-label-lg hover:bg-surface-container-highest">
              <span>Try a Sample</span>
            </button>
          </div>

          <div class="w-full max-w-4xl mt-8 marquee-wrapper overflow-hidden relative">
            <div class="marquee-track gap-gutter-md">
              ${[0, 1]
                .map(
                  (dup) => `
                <div class="flex items-center gap-gutter-md pr-gutter-md" ${dup ? 'aria-hidden="true"' : ''}>
                  <span class="inline-flex items-center gap-2 rounded-full bg-surface-container-low/90 border border-outline-variant px-4 py-2 text-label-md text-on-surface"><span class="material-symbols-outlined text-primary text-title-md">verified</span><span>Quote-Lock Verifier</span></span>
                  <span class="inline-flex items-center gap-2 rounded-full bg-surface-container-low/90 border border-outline-variant px-4 py-2 text-label-md text-on-surface"><span class="material-symbols-outlined text-primary text-title-md">sync</span><span>Client Reply Loop</span></span>
                  <span class="inline-flex items-center gap-2 rounded-full bg-surface-container-low/90 border border-outline-variant px-4 py-2 text-label-md text-on-surface"><span class="material-symbols-outlined text-primary text-title-md">radar</span><span>Scope Radar</span></span>
                  <span class="inline-flex items-center gap-2 rounded-full bg-surface-container-low/90 border border-outline-variant px-4 py-2 text-label-md text-on-surface"><span class="material-symbols-outlined text-primary text-title-md">blur_on</span><span>Fog Map</span></span>
                  <span class="inline-flex items-center gap-2 rounded-full bg-surface-container-low/90 border border-outline-variant px-4 py-2 text-label-md text-on-surface"><span class="material-symbols-outlined text-primary text-title-md">compare</span><span>Two Builders View</span></span>
                  <span class="inline-flex items-center gap-2 rounded-full bg-surface-container-low/90 border border-outline-variant px-4 py-2 text-label-md text-on-surface"><span class="material-symbols-outlined text-primary text-title-md">checklist</span><span>Done-or-Not Checklist</span></span>
                  <span class="inline-flex items-center gap-2 rounded-full bg-surface-container-low/90 border border-outline-variant px-4 py-2 text-label-md text-on-surface"><span class="material-symbols-outlined text-primary text-title-md">forum</span><span>Question Composer</span></span>
                  <span class="inline-flex items-center gap-2 rounded-full bg-surface-container-low/90 border border-outline-variant px-4 py-2 text-label-md text-on-surface"><span class="material-symbols-outlined text-primary text-title-md">timeline</span><span>Client Progress View</span></span>
                </div>`
                )
                .join('')}
            </div>
          </div>
        </div>
      </section>

      ${projectsHtml}

      <section id="how-it-works" class="border-t border-outline-variant bg-surface-container-lowest py-section px-gutter-lg">
        <div class="max-w-6xl mx-auto flex flex-col gap-gutter-xl">
          <div class="max-w-2xl flex flex-col gap-gutter-sm">
            <h2 class="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">How it works</h2>
            <p class="text-body-lg text-on-surface-variant">Five deliberate steps from a messy client message to calm, accountable delivery.</p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-gutter-md items-stretch">
            <div class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
              <span class="material-symbols-outlined text-primary text-headline-md" aria-hidden="true">content_paste</span>
              <h3 class="text-title-md text-on-surface">1. Paste</h3>
              <p class="text-body-md text-on-surface-variant">Drop in the raw email, DM, or call notes—personal data scrubbed first.</p>
            </div>
            <div class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
              <span class="material-symbols-outlined text-primary text-headline-md" aria-hidden="true">fact_check</span>
              <h3 class="text-title-md text-on-surface">2. Review</h3>
              <p class="text-body-md text-on-surface-variant">Inspect every claim locked to its exact quote, plus fogged ambiguities.</p>
            </div>
            <div class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
              <span class="material-symbols-outlined text-primary text-headline-md" aria-hidden="true">forum</span>
              <h3 class="text-title-md text-on-surface">3. Ask</h3>
              <p class="text-body-md text-on-surface-variant">Send ranked, low-friction questions via WhatsApp, Email, or Call Notes.</p>
            </div>
            <div class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
              <span class="material-symbols-outlined text-primary text-headline-md" aria-hidden="true">sync</span>
              <h3 class="text-title-md text-on-surface">4. Update</h3>
              <p class="text-body-md text-on-surface-variant">Paste the client's reply, review before-and-after diffs, and approve updates.</p>
            </div>
            <div class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
              <span class="material-symbols-outlined text-primary text-headline-md" aria-hidden="true">timeline</span>
              <h3 class="text-title-md text-on-surface">5. Track</h3>
              <p class="text-body-md text-on-surface-variant">Share a calm, view-only progress link with clear stages and next update dates.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="features" class="border-t border-outline-variant bg-surface py-section px-gutter-lg">
        <div class="max-w-6xl mx-auto flex flex-col gap-gutter-xl">
          <div class="max-w-2xl flex flex-col gap-gutter-sm">
            <h2 class="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">Built to stop scope creep before it starts</h2>
            <p class="text-body-lg text-on-surface-variant">Every requirement is traced back to the client's own words—so nothing is assumed.</p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg items-stretch">
            <article class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
              <div class="flex items-center justify-between gap-gutter-sm">
                <h3 class="text-headline-sm text-on-surface">Quote-Lock &amp; Fog Map</h3>
                <span class="rounded-full bg-confirmed-container text-on-confirmed-container px-3 py-1 text-label-sm">Zero guesswork</span>
              </div>
              <p class="text-body-md text-on-surface-variant">Click any extracted requirement to highlight the exact sentence in the original message. Unverified inferences are flagged for human check, and vague phrases stay visibly fogged until answered.</p>
            </article>
            <article class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
              <div class="flex items-center justify-between gap-gutter-sm">
                <h3 class="text-headline-sm text-on-surface">Scope Radar &amp; Two Builders</h3>
                <span class="rounded-full bg-unclear-container text-on-unclear-container px-3 py-1 text-label-sm">Catches clashes</span>
              </div>
              <p class="text-body-md text-on-surface-variant">Spot clashing constraints—like "keep it cheap" alongside "online ordering"—and compare two valid interpretations side by side with the single question that settles the difference.</p>
            </article>
          </div>
        </div>
      </section>
    </main>`;
}

export function renderPaste(state) {
  const { draftRequest, loading, errorMessage, geminiConfigured, showWalkthrough } = state;
  return `
    <main class="flex-1 max-w-4xl w-full mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg sm:py-gutter-xl flex flex-col gap-gutter-lg">
      <div class="flex flex-wrap items-end justify-between gap-gutter-sm">
        <div class="flex flex-col gap-gutter-xs">
          <h1 class="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">Paste a client request</h1>
          <p class="text-body-lg text-on-surface-variant">BriefReady extracts only what is stated and flags what is vague or missing.</p>
        </div>
        ${
          !showWalkthrough
            ? `<button type="button" id="btn-show-walkthrough" class="rounded-full bg-surface-container-high text-on-surface border border-outline-variant px-3.5 py-1.5 text-label-md hover:border-primary">Show Walkthrough</button>`
            : ''
        }
      </div>

      ${
        showWalkthrough
          ? `<section class="rounded-lg bg-surface-container border border-primary/40 p-gutter-md sm:p-gutter-lg flex flex-col gap-gutter-md" aria-label="Quick Walkthrough">
              <div class="flex items-center justify-between gap-2">
                <h2 class="text-title-md text-on-surface">Quick Walkthrough (3 Steps)</h2>
                <button type="button" id="btn-dismiss-walkthrough" class="text-label-md text-on-surface-variant hover:text-on-surface underline">Dismiss</button>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md text-body-md text-on-surface-variant">
                <div class="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md">
                  <p class="text-label-lg text-primary">1. Paste or Pick Sample</p>
                  <p class="mt-1">Drop a client message below (remove personal info) and click <strong>Analyse Request</strong>.</p>
                </div>
                <div class="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md">
                  <p class="text-label-lg text-primary">2. Review &amp; Clear Fog</p>
                  <p class="mt-1">Verify Quote-Lock sentences, check Scope Radar clashes, and Accept, Edit, or Reject items.</p>
                </div>
                <div class="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md">
                  <p class="text-label-lg text-primary">3. Export &amp; Track</p>
                  <p class="mt-1">Export the confirmed brief as Markdown, copy client questions, and share the view-only progress link.</p>
                </div>
              </div>
            </section>`
          : ''
      }

      ${
        geminiConfigured === false
          ? `<div class="rounded-lg bg-missing-container border border-missing/40 px-gutter-lg py-gutter-md flex items-start gap-gutter-md" role="alert">
              <span class="material-symbols-outlined text-missing text-headline-sm shrink-0 mt-0.5">key_off</span>
              <div>
                <p class="text-label-lg text-on-missing-container">GEMINI_API_KEY is empty in .env</p>
                <p class="text-body-md text-on-missing-container/90">Paste your Gemini API key into <code class="font-mono">.env</code>, save, and restart the server to run live AI analysis.</p>
              </div>
            </div>`
          : ''
      }

      <div class="rounded-lg bg-unclear-container border border-unclear/30 px-gutter-lg py-gutter-md flex items-start gap-gutter-md" role="note">
        <span class="material-symbols-outlined text-unclear text-headline-sm shrink-0 mt-0.5" aria-hidden="true">shield_person</span>
        <div class="flex flex-col gap-gutter-xs">
          <p class="text-label-lg text-on-unclear-container">Remove personal data before pasting</p>
          <p class="text-body-md text-on-unclear-container/90">Strip client names, email addresses, phone numbers, and street addresses so the brief stays clean and private.</p>
        </div>
      </div>

      ${
        errorMessage
          ? `<div id="paste-error-banner" class="rounded-lg bg-missing-container border border-missing/40 px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md" role="alert">
              <span class="text-body-md text-on-missing-container">${escapeHtml(errorMessage)}</span>
              <div class="flex items-center gap-gutter-sm">
                ${
                  draftRequest.trim()
                    ? `<button type="button" id="btn-retry-analyse" class="rounded-full bg-primary text-on-primary px-4 py-1 text-label-md hover:opacity-90">Retry</button>`
                    : ''
                }
                <button type="button" id="btn-clear-error" class="text-label-md text-on-missing-container underline">Dismiss</button>
              </div>
            </div>`
          : ''
      }

      <section class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
        <div class="flex items-center justify-between">
          <label for="request-textarea" class="text-title-md text-on-surface">Client Message</label>
          <span id="char-count" class="text-label-md font-mono text-on-surface-variant">${draftRequest.length} / 20000</span>
        </div>
        <textarea id="request-textarea" rows="7" maxlength="20000" placeholder="Paste the client's email, WhatsApp message, or call notes here..." class="w-full rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface p-gutter-md text-body-lg focus:border-primary focus:ring-2 focus:ring-primary/40 focus:outline-none">${escapeHtml(draftRequest)}</textarea>

        <div class="flex flex-wrap items-center justify-between gap-gutter-md pt-2">
          <div class="flex flex-wrap items-center gap-gutter-sm">
            ${SAMPLE_REQUESTS.map(
              (s) =>
                `<button type="button" data-sample-id="${escapeHtml(s.id)}" class="rounded-full bg-surface-container-high text-on-surface border border-outline-variant px-3.5 py-1.5 text-label-md hover:border-primary/60 hover:bg-surface-container-highest">Sample: ${escapeHtml(s.label)}</button>`
            ).join('')}
            <button type="button" id="btn-clear-request" class="rounded-full bg-surface-container-high text-on-surface-variant border border-outline-variant px-4 py-1.5 text-label-md hover:text-on-surface">Clear</button>
          </div>
          <button type="button" id="btn-analyse-request" ${loading ? 'disabled' : ''} class="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary px-6 py-2.5 text-label-lg hover:opacity-90 disabled:opacity-60">
            <span class="material-symbols-outlined text-title-md">${loading ? 'hourglass_top' : 'auto_awesome'}</span>
            <span>${loading ? 'Analysing Request...' : 'Analyse Request'}</span>
          </button>
        </div>
      </section>

      ${
        loading
          ? `<section class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md animate-pulse">
              <div class="h-5 w-48 bg-surface-container-highest rounded"></div>
              <div class="h-4 w-full bg-surface-container-highest rounded"></div>
              <div class="h-4 w-3/4 bg-surface-container-highest rounded"></div>
            </section>`
          : ''
      }
    </main>`;
}

function renderReviewSubNav(state) {
  const { view, currentProject } = state;
  const analysis = currentProject.analysis;
  const warningsCount = (analysis.warnings || []).filter((w) => !w.resolved).length;
  const tabs = [
    { id: 'review', label: 'Review', icon: 'fact_check' },
    { id: 'fog-map', label: 'Fog Map', icon: 'blur_on' },
    { id: 'scope-radar', label: 'Scope Radar', icon: 'radar', badge: warningsCount },
    { id: 'two-builders', label: 'Two Builders', icon: 'compare' },
  ];

  const allItems = [
    ...(analysis.deliverables || []),
    ...(analysis.features || []),
    ...(analysis.constraints || []),
    ...(analysis.dates || []),
    ...(analysis.responsibilities || []),
  ].filter((i) => !i.rejected);
  const confirmedCount = allItems.filter((i) => i.status === 'Confirmed').length;
  const unclearCount = allItems.filter((i) => i.status === 'Unclear' || i.status === 'not confirmed').length;
  const missingCount = allItems.filter((i) => i.status === 'Missing').length;

  return `
    <div class="flex flex-wrap items-center justify-between gap-gutter-md">
      <div role="tablist" aria-label="Review views" class="inline-flex flex-wrap items-center gap-1 rounded-full bg-surface-container p-1 border border-outline-variant">
        ${tabs
          .map((t) => {
            const active = view === t.id;
            return `<button type="button" data-nav="${t.id}" role="tab" aria-selected="${active}" class="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-label-lg ${
              active ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
            }">
              <span class="material-symbols-outlined text-title-md" aria-hidden="true">${t.icon}</span>
              <span>${t.label}</span>
              ${
                typeof t.badge === 'number'
                  ? `<span class="rounded-full bg-missing-container text-on-missing-container px-2 py-0.5 text-label-sm font-mono tabular-nums">${t.badge}</span>`
                  : ''
              }
            </button>`;
          })
          .join('')}
      </div>

      <div class="flex flex-wrap items-center gap-gutter-sm">
        <span class="inline-flex items-center gap-1.5 rounded-full bg-confirmed-container text-on-confirmed-container px-3 py-1 text-label-sm font-mono">${confirmedCount} Confirmed</span>
        <span class="inline-flex items-center gap-1.5 rounded-full bg-unclear-container text-on-unclear-container px-3 py-1 text-label-sm font-mono">${unclearCount} Unclear</span>
        <span class="inline-flex items-center gap-1.5 rounded-full bg-missing-container text-on-missing-container px-3 py-1 text-label-sm font-mono">${missingCount} Missing</span>
        <button type="button" data-nav="brief" class="rounded-full bg-primary text-on-primary px-4 py-1.5 text-label-md hover:opacity-90">Build Brief →</button>
      </div>
    </div>`;
}

function highlightOriginalHtml(originalText, highlightedSentence, vagueTerms) {
  let html = escapeHtml(originalText);
  if (highlightedSentence) {
    const escapedSent = escapeHtml(highlightedSentence);
    if (html.includes(escapedSent)) {
      html = html.replace(
        escapedSent,
        `<mark class="bg-primary/25 text-on-surface border border-primary/60 px-1 rounded-sm">${escapedSent}</mark>`
      );
    }
  }
  for (const v of vagueTerms || []) {
    if (v.cleared) continue;
    const escPhrase = escapeHtml(v.phrase);
    if (escPhrase && html.includes(escPhrase)) {
      html = html.replace(
        escPhrase,
        `<mark class="bg-unclear-container text-on-unclear-container px-1 rounded-sm">${escPhrase}</mark>`
      );
    }
  }
  return html;
}

function statusBadgeHtml(item) {
  if (item.rejected) {
    return `<span class="inline-flex items-center gap-1 rounded-full bg-missing-container text-on-missing-container border border-missing/40 px-2.5 py-0.5 text-label-sm"><span class="material-symbols-outlined text-label-md">block</span><span>Rejected</span></span>`;
  }
  if (item.builderAdded || item.status === 'not confirmed') {
    return `<span class="inline-flex items-center gap-1 rounded-full bg-tertiary-container text-on-tertiary-container border border-tertiary/40 px-2.5 py-0.5 text-label-sm">Added by builder, not confirmed</span>`;
  }
  if (item.verificationLabel === 'Unverified: human check') {
    return `<span class="inline-flex items-center gap-1 rounded-full bg-unclear-container text-on-unclear-container border border-unclear/40 px-2.5 py-0.5 text-label-sm"><span class="material-symbols-outlined text-label-md">warning</span><span>Unverified: human check</span></span>`;
  }
  if (item.status === 'Confirmed') {
    return `<span class="inline-flex items-center gap-1 rounded-full bg-confirmed-container text-on-confirmed-container border border-confirmed/30 px-2.5 py-0.5 text-label-sm"><span class="material-symbols-outlined text-label-md">check_circle</span><span>Confirmed</span></span>`;
  }
  if (item.status === 'Missing') {
    return `<span class="inline-flex items-center gap-1 rounded-full bg-missing-container text-on-missing-container border border-missing/30 px-2.5 py-0.5 text-label-sm"><span class="material-symbols-outlined text-label-md">error</span><span>Missing</span></span>`;
  }
  return `<span class="inline-flex items-center gap-1 rounded-full bg-unclear-container text-on-unclear-container border border-unclear/30 px-2.5 py-0.5 text-label-sm"><span class="material-symbols-outlined text-label-md">help</span><span>Unclear</span></span>`;
}

export function renderReview(state) {
  const { currentProject, reviewFilter, highlightedSentence } = state;
  const { analysis, originalRequest } = currentProject;
  const categories = [
    { key: 'deliverables', label: 'Deliverables' },
    { key: 'features', label: 'Features' },
    { key: 'constraints', label: 'Constraints' },
    { key: 'dates', label: 'Dates' },
    { key: 'responsibilities', label: 'Responsibilities' },
  ];

  const unsettled = [];
  for (const c of categories) {
    for (const item of analysis[c.key] || []) {
      if (!item.rejected && (item.status === 'Unclear' || item.status === 'Missing')) {
        unsettled.push(item);
      }
    }
  }

  return `
    <main class="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
      ${renderReviewSubNav(state)}

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <aside class="lg:col-span-5 flex flex-col gap-gutter-lg lg:sticky lg:top-20">
          <section class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div class="flex items-center justify-between gap-gutter-sm">
              <h2 class="text-title-md text-on-surface">Original Request</h2>
              <span class="text-label-md text-on-surface-variant">Click any item to highlight</span>
            </div>
            <div class="rounded-md bg-surface-container-lowest border border-outline-variant p-gutter-md text-body-lg leading-relaxed text-on-surface">
              ${highlightOriginalHtml(originalRequest, highlightedSentence, analysis.vagueTerms)}
            </div>
          </section>

          <section class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div class="flex items-center justify-between">
              <h2 class="text-title-md text-on-surface">Unsettled Decisions</h2>
              <span class="rounded-full bg-unclear-container text-on-unclear-container px-2.5 py-0.5 text-label-sm font-mono">${unsettled.length} open</span>
            </div>
            <ul class="flex flex-col gap-gutter-sm text-body-md text-on-surface-variant">
              ${
                unsettled.length === 0
                  ? '<li class="text-confirmed">All decisions settled!</li>'
                  : unsettled
                      .map(
                        (u) => `<li class="flex items-start gap-2"><span class="material-symbols-outlined text-unclear text-title-md shrink-0 mt-0.5">help</span><span>${escapeHtml(u.title)}${u.note ? ` — ${escapeHtml(u.note)}` : ''}</span></li>`
                      )
                      .join('')
              }
            </ul>
            <button type="button" data-nav="questions" class="inline-flex items-center justify-center gap-2 rounded-full bg-surface-container-high text-on-surface border border-outline-variant px-4 py-2 text-label-lg hover:bg-surface-container-highest">
              <span>Send Questions to Client</span>
              <span class="material-symbols-outlined text-title-md">arrow_forward</span>
            </button>
          </section>
        </aside>

        <section class="lg:col-span-7 flex flex-col gap-gutter-lg">
          <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
            <h1 class="font-headline text-headline-md text-on-surface">Extracted Brief Items</h1>
            <div class="flex flex-wrap items-center gap-1.5">
              ${['all', 'Confirmed', 'Unclear', 'Missing']
                .map(
                  (f) => `<button type="button" data-filter="${f}" class="rounded-full px-3 py-1 text-label-md ${
                    reviewFilter === f
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
                  }">${f === 'all' ? 'All' : f}</button>`
                )
                .join('')}
            </div>
          </div>

          ${categories
            .map((cat) => {
              const items = (analysis[cat.key] || []).filter((it) => {
                if (reviewFilter === 'all') return true;
                return it.status === reviewFilter;
              });
              if (items.length === 0) return '';
              return `
                <div class="flex flex-col gap-gutter-sm">
                  <h3 class="text-label-lg text-on-surface-variant uppercase tracking-wider">${cat.label}</h3>
                  ${items
                    .map(
                      (item) => `
                    <article data-highlight-sentence="${escapeHtml(item.sentence || '')}" class="review-card cursor-pointer rounded-lg bg-surface-container border ${
                        item.rejected
                          ? 'border-missing/40 opacity-60'
                          : item.accepted
                          ? 'border-confirmed/50'
                          : 'border-outline-variant'
                      } p-gutter-lg flex flex-col gap-gutter-sm hover:border-primary/50">
                      <div class="flex flex-wrap items-start justify-between gap-gutter-sm">
                        <h4 class="text-title-md text-on-surface">${escapeHtml(item.title)}</h4>
                        ${statusBadgeHtml(item)}
                      </div>
                      ${
                        item.quote
                          ? `<p class="font-mono text-body-md text-on-surface-variant leading-relaxed bg-surface-container-low rounded-md px-3 py-2 border border-outline-variant">Quote: "${escapeHtml(item.quote)}"${
                              item.sentence ? ` — "${escapeHtml(item.sentence)}"` : ''
                            }</p>`
                          : ''
                      }
                      ${item.note ? `<p class="text-body-md text-on-surface leading-relaxed">${escapeHtml(item.note)}</p>` : ''}
                      <div class="flex flex-wrap items-center gap-gutter-sm pt-2 border-t border-outline-variant">
                        <button type="button" data-item-action="accept" data-item-id="${escapeHtml(item.id)}" class="rounded-full px-3 py-1 text-label-md border ${
                        item.accepted
                          ? 'bg-confirmed text-on-confirmed border-confirmed font-semibold'
                          : 'bg-surface-container-high text-on-surface border-outline-variant hover:border-confirmed'
                      }">${item.accepted ? 'Accepted' : 'Accept'}</button>
                        <button type="button" data-item-action="edit" data-item-id="${escapeHtml(item.id)}" data-item-title="${escapeHtml(item.title)}" class="rounded-full bg-surface-container-high text-on-surface-variant border border-outline-variant px-3 py-1 text-label-md hover:text-on-surface">Edit</button>
                        <button type="button" data-item-action="reject" data-item-id="${escapeHtml(item.id)}" class="rounded-full px-3 py-1 text-label-md border ${
                        item.rejected
                          ? 'bg-missing text-on-missing border-missing font-semibold'
                          : 'bg-surface-container-high text-on-surface-variant border-outline-variant hover:text-missing'
                      }">${item.rejected ? 'Rejected' : 'Reject'}</button>
                      </div>
                    </article>`
                    )
                    .join('')}
                </div>`;
            })
            .join('')}
        </section>
      </div>
    </main>`;
}

export function renderFogMap(state) {
  const { currentProject, selectedFogId } = state;
  const { analysis, originalRequest } = currentProject;
  const vagueTerms = analysis.vagueTerms || [];
  const activeFog = vagueTerms.find((v) => v.id === selectedFogId) || vagueTerms.find((v) => !v.cleared) || vagueTerms[0];
  const fogLeft = vagueTerms.filter((v) => !v.cleared).length;

  let foggedMessageHtml = escapeHtml(originalRequest);
  for (const v of vagueTerms) {
    const escPhrase = escapeHtml(v.phrase);
    if (escPhrase && foggedMessageHtml.includes(escPhrase)) {
      const cls = v.cleared
        ? 'fog-cleared rounded-sm px-2 py-0.5 border cursor-pointer'
        : 'fogged rounded-sm px-2 py-0.5 text-on-unclear-container border border-unclear/40 cursor-pointer';
      foggedMessageHtml = foggedMessageHtml.replace(
        escPhrase,
        `<button type="button" data-fog-id="${escapeHtml(v.id)}" class="${cls}">${escPhrase}</button>`
      );
    }
  }

  const missingItems = [];
  for (const cat of ['deliverables', 'features', 'constraints', 'dates', 'responsibilities']) {
    for (const it of analysis[cat] || []) {
      if (it.status === 'Missing') missingItems.push(it);
    }
  }

  return `
    <main class="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
      ${renderReviewSubNav(state)}

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <section class="lg:col-span-7 rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <div class="flex items-center justify-between gap-gutter-sm">
            <h1 class="font-headline text-headline-md text-on-surface">Fog Map</h1>
            <span class="rounded-full bg-unclear-container text-on-unclear-container px-3 py-1 text-label-sm font-mono">${fogLeft} fogged phrase${fogLeft === 1 ? '' : 's'} left</span>
          </div>
          <p class="text-body-md text-on-surface-variant">Click any blurred phrase to reveal its question and clear the fog once answered.</p>

          <div class="rounded-md bg-surface-container-lowest border border-outline-variant p-gutter-lg text-body-lg leading-loose text-on-surface">
            ${foggedMessageHtml}
          </div>

          ${
            activeFog
              ? `<div class="rounded-lg bg-surface-container-high border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
                  <div class="flex items-center justify-between gap-gutter-sm">
                    <span class="text-label-sm uppercase tracking-wider text-unclear">${activeFog.cleared ? 'Fog Cleared' : 'Selected Fogged Phrase'}</span>
                    <span class="font-mono text-mono-md text-on-surface bg-surface-container-lowest px-2.5 py-0.5 rounded-sm border border-outline-variant">"${escapeHtml(activeFog.phrase)}"</span>
                  </div>
                  <p class="text-title-md text-on-surface">${escapeHtml(activeFog.question)}</p>
                  ${
                    activeFog.cleared
                      ? `<p class="text-body-md text-confirmed">Approved answer: ${escapeHtml(activeFog.answer || '')}</p>`
                      : `<div class="flex flex-col sm:flex-row gap-gutter-sm">
                          <input id="fog-answer-input" type="text" placeholder="Enter client's answer to clear fog..." class="flex-1 rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none">
                          <button type="button" id="btn-clear-fog" data-fog-id="${escapeHtml(activeFog.id)}" class="rounded-full bg-primary text-on-primary px-5 py-2 text-label-lg hover:opacity-90">Approve Answer &amp; Clear Fog</button>
                        </div>`
                  }
                </div>`
              : `<p class="text-body-md text-on-surface-variant">No vague phrases detected in this request.</p>`
          }
        </section>

        <aside class="lg:col-span-5 rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <div class="flex items-center justify-between gap-gutter-sm">
            <h2 class="text-title-md text-on-surface">Not Mentioned</h2>
            <span class="rounded-full bg-missing-container text-on-missing-container px-2.5 py-0.5 text-label-sm font-mono">${missingItems.length} missing</span>
          </div>
          <p class="text-body-md text-on-surface-variant">Important details absent from the client's message:</p>
          <ul class="flex flex-col gap-gutter-sm">
            ${
              missingItems.length === 0
                ? '<li class="text-body-md text-confirmed">No missing items flagged.</li>'
                : missingItems
                    .map(
                      (m) => `
                  <li class="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md flex items-start gap-gutter-sm">
                    <span class="material-symbols-outlined text-missing text-title-md shrink-0 mt-0.5">error</span>
                    <div>
                      <p class="text-label-lg text-on-surface">${escapeHtml(m.title)}</p>
                      <p class="text-body-md text-on-surface-variant">${escapeHtml(m.note || 'Not mentioned in client request.')}</p>
                    </div>
                  </li>`
                    )
                    .join('')
            }
          </ul>
        </aside>
      </div>
    </main>`;
}

export function renderScopeRadar(state) {
  const { currentProject } = state;
  const { analysis } = currentProject;
  const warnings = analysis.warnings || [];
  const blockers = analysis.blockerCount ?? 0;

  return `
    <main class="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
      ${renderReviewSubNav(state)}

      <div class="flex flex-wrap items-center justify-between gap-gutter-md">
        <div>
          <h1 class="font-headline text-headline-md text-on-surface">Scope &amp; Contradiction Radar</h1>
          <p class="text-body-md text-on-surface-variant">Clashing requirements and hidden blockers surfaced before you quote or build.</p>
        </div>
        <span class="rounded-full bg-missing-container text-on-missing-container px-4 py-1.5 text-label-md font-mono">${blockers} blocker${blockers === 1 ? '' : 's'} left</span>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
        ${
          warnings.length === 0
            ? `<div class="col-span-full rounded-lg bg-surface-container border border-outline-variant p-gutter-xl text-center text-body-md text-on-surface-variant">No scope contradictions detected.</div>`
            : warnings
                .map(
                  (w) => `
              <article class="rounded-lg bg-surface-container border ${
                w.resolved ? 'border-confirmed/40 opacity-75' : 'border-missing/40'
              } p-gutter-lg flex flex-col justify-between gap-gutter-md">
                <div class="flex flex-col gap-gutter-sm">
                  <div class="flex items-start justify-between gap-2">
                    <h2 class="text-title-md text-on-surface">${escapeHtml(w.title)}</h2>
                    <span class="rounded-full ${
                      w.resolved
                        ? 'bg-confirmed-container text-on-confirmed-container'
                        : w.severity === 'high'
                        ? 'bg-missing-container text-on-missing-container'
                        : 'bg-unclear-container text-on-unclear-container'
                    } px-2.5 py-0.5 text-label-sm">${w.resolved ? 'Resolved' : escapeHtml(w.severity)}</span>
                  </div>
                  ${w.clashes ? `<p class="font-mono text-mono-md text-primary">${escapeHtml(w.clashes)}</p>` : ''}
                  <p class="text-body-md text-on-surface-variant">${escapeHtml(w.whyItMatters)}</p>
                </div>
                <div class="pt-2 border-t border-outline-variant flex justify-end">
                  <button type="button" data-toggle-warning="${escapeHtml(w.id)}" data-resolved="${!w.resolved}" class="rounded-full bg-surface-container-high text-on-surface border border-outline-variant px-4 py-1.5 text-label-md hover:border-primary">
                    ${w.resolved ? 'Reopen Warning' : 'Mark Resolved'}
                  </button>
                </div>
              </article>`
                )
                .join('')
        }
      </div>
    </main>`;
}

export function renderTwoBuilders(state) {
  const { currentProject } = state;
  const interp = currentProject.analysis.interpretations;

  return `
    <main class="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
      ${renderReviewSubNav(state)}

      <div class="flex flex-col gap-gutter-xs">
        <h1 class="font-headline text-headline-md text-on-surface">Two Builders, One Request</h1>
        <p class="text-body-md text-on-surface-variant">Two valid interpretations of the client's ambiguous wording. Neither is added to the brief until the client decides.</p>
      </div>

      ${
        interp
          ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
              ${[interp.optionA, interp.optionB]
                .map(
                  (opt) => `
                <article class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
                  <div class="flex items-center justify-between gap-2">
                    <span class="rounded-full bg-unclear-container text-on-unclear-container px-3 py-1 text-label-sm">${escapeHtml(opt.label)}</span>
                    <span class="text-label-md text-on-surface-variant">Not in brief</span>
                  </div>
                  <h2 class="text-headline-sm text-on-surface">${escapeHtml(opt.title)}</h2>
                  <p class="text-body-md text-on-surface-variant">${escapeHtml(opt.summary)}</p>
                  <ul class="flex flex-col gap-1.5 text-body-md text-on-surface">
                    ${(opt.includes || []).map((inc) => `<li class="flex items-center gap-2"><span class="w-1.5 h-1.5 rounded-full bg-primary"></span><span>${escapeHtml(inc)}</span></li>`).join('')}
                  </ul>
                </article>`
                )
                .join('')}
            </div>
            <section class="rounded-lg bg-surface-container-high border border-primary/40 p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
              <div>
                <span class="text-label-sm uppercase tracking-wider text-primary">Question That Settles It</span>
                <p class="text-title-md text-on-surface mt-1">${escapeHtml(interp.settlingQuestion)}</p>
              </div>
              <button type="button" data-nav="questions" class="rounded-full bg-primary text-on-primary px-5 py-2 text-label-lg shrink-0 hover:opacity-90">Ask in Question Composer</button>
            </section>`
          : `<p class="text-body-md text-on-surface-variant">No competing interpretations generated for this request.</p>`
      }
    </main>`;
}

export function renderBrief(state) {
  const { currentProject } = state;
  const { brief } = currentProject;
  const tbcCount = (brief.unresolvedFields || []).length;

  return `
    <main class="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-xl">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
        <div class="flex flex-col gap-gutter-xs">
          <h1 class="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">Confirmed Brief &amp; Checklist</h1>
          <p class="text-body-md text-on-surface-variant">Built strictly from verified client statements. Unresolved items stay marked <span class="text-unclear font-medium">To be confirmed</span>.</p>
        </div>
        <div class="flex flex-wrap items-center gap-gutter-sm">
          <button type="button" id="btn-add-builder-note" class="inline-flex items-center gap-2 rounded-full bg-surface-container-high text-on-surface border border-outline-variant px-4 py-2 text-label-lg hover:bg-surface-container-highest">
            <span class="material-symbols-outlined text-title-md">add</span>
            <span>Add Builder Note</span>
          </button>
          <button type="button" id="btn-export-brief" class="inline-flex items-center gap-2 rounded-full bg-surface-container-high text-on-surface border border-outline-variant px-4 py-2 text-label-lg hover:border-primary">
            <span class="material-symbols-outlined text-title-md">download</span>
            <span>Export .md</span>
          </button>
          <button type="button" id="btn-copy-brief" class="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary px-5 py-2 text-label-lg hover:opacity-90">
            <span class="material-symbols-outlined text-title-md">content_copy</span>
            <span>Copy Brief</span>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <section class="lg:col-span-7 rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-lg">
          <div class="flex items-center justify-between border-b border-outline-variant pb-gutter-md gap-2">
            <input id="brief-title-input" type="text" value="${escapeHtml(brief.title)}" class="flex-1 bg-transparent border-0 border-b border-transparent focus:border-primary text-headline-sm text-on-surface p-0 focus:ring-0">
            <span class="rounded-full bg-unclear-container text-on-unclear-container px-3 py-1 text-label-sm shrink-0">Draft — ${tbcCount} TBC</span>
          </div>

          <div class="flex flex-col gap-gutter-md">
            <div class="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-1">
              <div class="flex items-center justify-between">
                <span class="text-label-md text-on-surface-variant">Confirmed Summary</span>
                <span class="rounded-full bg-confirmed-container text-on-confirmed-container px-2.5 py-0.5 text-label-sm">Confirmed</span>
              </div>
              <textarea id="brief-summary-input" rows="2" class="w-full bg-transparent border-0 text-body-md text-on-surface p-0 focus:ring-0">${escapeHtml(brief.summary)}</textarea>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div class="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-1">
                <span class="text-label-md text-on-surface-variant">Target Launch Date</span>
                <input id="brief-date-input" type="text" value="${escapeHtml(brief.targetDate)}" class="bg-transparent border-0 text-body-md ${brief.targetDate === 'To be confirmed' ? 'text-unclear' : 'text-on-surface'} p-0 focus:ring-0">
              </div>
              <div class="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-1">
                <span class="text-label-md text-on-surface-variant">Budget</span>
                <input id="brief-budget-input" type="text" value="${escapeHtml(brief.budget)}" class="bg-transparent border-0 text-body-md ${brief.budget === 'To be confirmed' ? 'text-unclear' : 'text-on-surface'} p-0 focus:ring-0">
              </div>
            </div>

            ${[
              { label: 'Confirmed Deliverable', list: brief.confirmedDeliverables || [] },
              { label: 'Confirmed Feature', list: brief.confirmedFeatures || [] },
              { label: 'Confirmed Constraint', list: brief.confirmedConstraints || [] },
              { label: 'Confirmed Date', list: brief.confirmedDates || [] },
              { label: 'Confirmed Responsibility', list: brief.confirmedResponsibilities || [] },
            ]
              .flatMap((group) =>
                group.list.map(
                  (c) => `
              <div class="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md flex flex-col gap-1">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-label-md text-on-surface-variant">${group.label}</span>
                  <span class="rounded-full bg-confirmed-container text-on-confirmed-container px-2.5 py-0.5 text-label-sm">Confirmed</span>
                </div>
                <p class="text-body-md text-on-surface">${escapeHtml(c.title)}${c.detail && c.detail !== c.title ? ` — ${escapeHtml(c.detail)}` : ''}</p>
              </div>`
                )
              )
              .join('')}

            ${(brief.unresolvedFields || [])
              .map(
                (u) => `
              <div class="rounded-md bg-surface-container-low border border-unclear/30 p-gutter-md flex flex-col gap-1">
                <div class="flex items-center justify-between">
                  <span class="text-label-md text-on-surface-variant">${escapeHtml(u.label)}</span>
                  <span class="rounded-full bg-unclear-container text-on-unclear-container px-2.5 py-0.5 text-label-sm">To be confirmed</span>
                </div>
                <p class="text-body-md text-unclear">To be confirmed — ${escapeHtml(u.reason)}</p>
              </div>`
              )
              .join('')}

            ${(brief.builderItems || [])
              .map(
                (b) => `
              <div class="rounded-md bg-tertiary-container/40 border border-tertiary/40 p-gutter-md flex flex-col gap-1">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-label-md text-on-tertiary-container">${escapeHtml(b.label)}</span>
                  <span class="rounded-full bg-tertiary-container text-on-tertiary-container px-2.5 py-0.5 text-label-sm">Added by builder, not confirmed</span>
                </div>
                <p class="text-body-md text-on-surface">${escapeHtml(b.detail)}</p>
              </div>`
              )
              .join('')}

            <div class="flex justify-end">
              <button type="button" id="btn-save-brief" class="rounded-full bg-surface-container-high text-on-surface border border-outline-variant px-5 py-2 text-label-md hover:border-primary">Save Brief Edits</button>
            </div>
          </div>
        </section>

        <aside class="lg:col-span-5 flex flex-col gap-gutter-lg">
          <section class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <h2 class="text-title-md text-on-surface">Deliverables Checklist</h2>
            <div class="flex flex-col gap-gutter-sm">
              ${
                (brief.deliverablesChecklist || []).length === 0
                  ? '<p class="text-body-md text-on-surface-variant">No confirmed deliverables yet.</p>'
                  : (brief.deliverablesChecklist || [])
                      .map(
                        (d, idx) => `
                    <label class="flex items-center gap-3 rounded-md bg-surface-container-low border border-outline-variant p-gutter-md cursor-pointer">
                      <input type="checkbox" data-checklist-idx="${idx}" ${d.done ? 'checked' : ''} class="rounded-sm bg-surface-container-lowest border-outline text-primary focus:ring-primary">
                      <span class="text-body-md text-on-surface">${escapeHtml(d.label)}</span>
                    </label>`
                      )
                      .join('')
              }
            </div>
          </section>

          <section class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div class="flex items-center justify-between">
              <h2 class="text-title-md text-on-surface">Done-or-Not Checks</h2>
              <span class="text-label-md text-on-surface-variant">Pass / Fail</span>
            </div>
            <div class="flex flex-col gap-gutter-sm">
              ${(brief.doneChecks || [])
                .map(
                  (c, idx) => `
                <div class="rounded-md bg-surface-container-low border border-outline-variant p-gutter-md flex items-center justify-between gap-2">
                  <span class="text-body-md text-on-surface">${escapeHtml(c.label)}</span>
                  <button type="button" data-donecheck-idx="${idx}" class="rounded-full ${
                    c.passed
                      ? 'bg-confirmed-container text-on-confirmed-container'
                      : 'bg-missing-container text-on-missing-container'
                  } px-3 py-1 text-label-sm shrink-0">${c.passed ? 'PASS' : 'FAIL'}</button>
                </div>`
                )
                .join('')}
            </div>
          </section>
        </aside>
      </div>
    </main>`;
}

export function renderQuestions(state) {
  const { currentProject, questionTab } = state;
  const qf = currentProject.questionsFormatted || { items: [], whatsapp: '', email: '', callNotes: '' };
  const textMap = {
    whatsapp: qf.whatsapp,
    email: qf.email,
    callNotes: qf.callNotes,
  };
  const currentText = textMap[questionTab] || qf.whatsapp;

  return `
    <main class="flex-1 max-w-5xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
      <div class="flex flex-col gap-gutter-xs">
        <h1 class="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">Question Composer</h1>
        <p class="text-body-md text-on-surface-variant">Prioritised questions formatted for how your client actually replies.</p>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-gutter-md">
        <div role="tablist" class="inline-flex items-center gap-1 rounded-full bg-surface-container p-1 border border-outline-variant">
          ${[
            { id: 'whatsapp', label: 'WhatsApp' },
            { id: 'email', label: 'Email' },
            { id: 'callNotes', label: 'Call Notes' },
          ]
            .map(
              (t) => `<button type="button" data-qtab="${t.id}" class="rounded-full px-4 py-1.5 text-label-lg ${
                questionTab === t.id ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
              }">${t.label}</button>`
            )
            .join('')}
        </div>

        <button type="button" id="btn-copy-questions" class="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary px-5 py-2 text-label-lg hover:opacity-90">
          <span class="material-symbols-outlined text-title-md">content_copy</span>
          <span>Copy Questions</span>
        </button>
      </div>

      <section class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
        <pre id="questions-preview" class="whitespace-pre-wrap font-mono text-mono-md text-on-surface bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-lg leading-relaxed">${escapeHtml(currentText)}</pre>
      </section>
    </main>`;
}

export function renderReplyLoop(state) {
  const { currentProject, draftReply, replyDecisions, loading, errorMessage } = state;
  const pending = currentProject.pendingReply;
  const changes = pending?.changes || [];

  return `
    <main class="flex-1 max-w-6xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
      <div class="flex flex-col gap-gutter-xs">
        <h1 class="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">Client Reply Loop</h1>
        <p class="text-body-md text-on-surface-variant">Paste the client's reply, inspect before-and-after changes, and approve only what was clearly answered. Nothing changes until you approve.</p>
      </div>

      ${
        errorMessage
          ? `<div class="rounded-lg bg-missing-container border border-missing/40 px-gutter-lg py-gutter-md text-body-md text-on-missing-container">${escapeHtml(errorMessage)}</div>`
          : ''
      }

      <section class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
        <label for="reply-input" class="text-title-md text-on-surface">Client's Reply</label>
        <textarea id="reply-input" rows="4" placeholder="Paste the client's reply here..." class="w-full rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface p-gutter-md text-body-md focus:border-primary focus:ring-2 focus:ring-primary/40 focus:outline-none">${escapeHtml(draftReply || pending?.replyText || '')}</textarea>
        <div class="flex justify-end">
          <button type="button" id="btn-analyse-reply" ${loading ? 'disabled' : ''} class="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary px-6 py-2 text-label-lg hover:opacity-90 disabled:opacity-60">
            <span>${loading ? 'Analysing Reply...' : 'Analyse Reply'}</span>
          </button>
        </div>
      </section>

      ${
        pending
          ? `<section class="flex flex-col gap-gutter-md">
              <div class="flex items-center justify-between">
                <h2 class="text-title-md text-on-surface">Proposed Brief Updates (Before → After)</h2>
                <span class="rounded-full bg-confirmed-container text-on-confirmed-container px-3 py-1 text-label-sm font-mono">${changes.length} proposed</span>
              </div>
              <div class="flex flex-col gap-gutter-md">
                ${
                  changes.length === 0
                    ? '<p class="text-body-md text-on-surface-variant">No clear brief updates found in this reply.</p>'
                    : changes
                        .map((c) => {
                          const dec = replyDecisions[c.id] || 'pending';
                          return `
                        <article class="rounded-lg bg-surface-container border ${
                          dec === 'approved'
                            ? 'border-confirmed/50'
                            : dec === 'rejected'
                            ? 'border-missing/50'
                            : 'border-outline-variant'
                        } p-gutter-lg flex flex-col gap-gutter-md">
                          <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
                            <h3 class="text-title-md text-on-surface">${escapeHtml(c.field)}</h3>
                            ${
                              c.verified
                                ? `<span class="font-mono text-label-md text-on-surface-variant">Quote: "${escapeHtml(c.quote)}"</span>`
                                : `<span class="rounded-full bg-unclear-container text-on-unclear-container px-2.5 py-0.5 text-label-sm">Unverified: human check</span>`
                            }
                          </div>
                          <div class="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                            <div class="rounded-md bg-missing-container/60 border border-missing/30 p-gutter-md">
                              <span class="text-label-sm uppercase tracking-wider text-on-missing-container">Before</span>
                              <p class="text-body-md text-on-surface mt-1">${escapeHtml(c.before)}</p>
                            </div>
                            <div class="rounded-md bg-confirmed-container/60 border border-confirmed/30 p-gutter-md">
                              <span class="text-label-sm uppercase tracking-wider text-on-confirmed-container">After</span>
                              <p class="text-body-md text-on-surface mt-1">${escapeHtml(c.after)}</p>
                            </div>
                          </div>
                          <div class="flex items-center gap-gutter-sm">
                            <button type="button" data-reply-decide="approved" data-change-id="${escapeHtml(c.id)}" class="rounded-full ${dec === 'approved' ? 'bg-confirmed text-on-confirmed font-semibold' : 'bg-primary text-on-primary'} px-4 py-1.5 text-label-md">${dec === 'approved' ? 'Approved' : 'Approve'}</button>
                            <button type="button" data-reply-decide="rejected" data-change-id="${escapeHtml(c.id)}" class="rounded-full ${dec === 'rejected' ? 'bg-missing text-on-missing font-semibold' : 'bg-surface-container-high text-on-surface-variant border border-outline-variant'} px-4 py-1.5 text-label-md">${dec === 'rejected' ? 'Rejected' : 'Reject'}</button>
                          </div>
                        </article>`;
                        })
                        .join('')
                }
              </div>
              <div class="flex justify-end">
                <button type="button" id="btn-apply-reply" class="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary px-6 py-2.5 text-label-lg hover:opacity-90">
                  <span>Update Brief with Approved Changes</span>
                  <span class="material-symbols-outlined text-title-md">arrow_forward</span>
                </button>
              </div>
            </section>`
          : ''
      }
    </main>`;
}

export function renderBuilderProgress(state) {
  const { currentProject } = state;
  const { progress, clientToken, id } = currentProject;
  const clientUrl = `${window.location.origin}/p/${clientToken}`;

  return `
    <main class="flex-1 max-w-5xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
      <div class="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <h1 class="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">Builder Progress Update</h1>
          <p class="text-body-md text-on-surface-variant">Update the project stage, tick completed tasks, log any delays, and share the view-only client link.</p>
        </div>
        <button type="button" data-delete-project="${escapeHtml(id)}" class="rounded-full bg-missing-container text-on-missing-container border border-missing/40 px-4 py-2 text-label-md hover:opacity-90">Delete Project</button>
      </div>

      <section class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
        <h2 class="text-title-md text-on-surface">Current Stage</h2>
        <div class="grid grid-cols-2 sm:grid-cols-5 gap-gutter-sm" role="radiogroup">
          ${STAGES.map(
            (s) => `<button type="button" data-stage="${escapeHtml(s)}" class="rounded-full px-3 py-2 text-label-md ${
              progress.stage === s
                ? 'bg-primary text-on-primary font-semibold'
                : 'bg-surface-container-high text-on-surface-variant border border-outline-variant'
            }">${escapeHtml(s)}</button>`
          ).join('')}
        </div>
      </section>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <section class="lg:col-span-7 rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <h2 class="text-title-md text-on-surface">Tasks</h2>
          <div class="flex flex-col gap-gutter-sm">
            ${(progress.tasks || [])
              .map(
                (t, idx) => `
              <label class="flex items-center gap-3 rounded-md bg-surface-container-low border border-outline-variant p-gutter-md cursor-pointer">
                <input type="checkbox" data-progress-task="${idx}" ${t.status === 'completed' ? 'checked' : ''} class="rounded-sm bg-surface-container-lowest border-outline text-primary focus:ring-primary">
                <span class="text-body-md text-on-surface">${escapeHtml(t.label)}</span>
              </label>`
              )
              .join('')}
          </div>
          <div class="flex gap-gutter-sm pt-2">
            <input id="new-task-input" type="text" placeholder="Add a progress task..." class="flex-1 rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none">
            <button type="button" id="btn-add-task" class="rounded-full bg-surface-container-high text-on-surface border border-outline-variant px-4 py-2 text-label-md">Add</button>
          </div>
        </section>

        <aside class="lg:col-span-5 rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <label class="flex flex-col gap-2">
            <span class="text-label-md text-on-surface">Builder Note</span>
            <textarea id="progress-note-input" rows="3" class="w-full rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface p-gutter-md text-body-md focus:border-primary focus:outline-none">${escapeHtml(progress.note || '')}</textarea>
          </label>
          <label class="flex flex-col gap-2">
            <span class="text-label-md text-on-surface">Delay (optional)</span>
            <input id="progress-delay-input" type="text" value="${escapeHtml(progress.delayNote || '')}" class="w-full rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface px-3 py-2 text-body-md focus:border-primary focus:outline-none">
          </label>
          <label class="flex flex-col gap-2">
            <span class="text-label-md text-on-surface">Next Update Date (default +6 days)</span>
            <input id="progress-nextdate-input" type="date" value="${escapeHtml(progress.nextUpdateDate || '')}" class="w-full rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface px-3 py-2 text-mono-md font-mono focus:border-primary focus:outline-none">
          </label>
          <button type="button" id="btn-save-progress" class="rounded-full bg-primary text-on-primary px-5 py-2.5 text-label-lg hover:opacity-90">Save Progress</button>
        </aside>
      </div>

      <section class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div class="flex flex-col gap-1 flex-1">
          <span class="text-label-md text-on-surface">Private Client Link (View Only)</span>
          <input id="client-link-input" type="url" readonly value="${escapeHtml(clientUrl)}" class="w-full rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface px-3 py-2 text-mono-md font-mono">
        </div>
        <div class="flex flex-wrap items-center gap-gutter-sm">
          <button type="button" id="btn-copy-client-link" class="inline-flex items-center gap-2 rounded-full bg-primary text-on-primary px-5 py-2.5 text-label-lg hover:opacity-90">
            <span class="material-symbols-outlined text-title-md">content_copy</span>
            <span>Copy Private Link</span>
          </button>
          <a href="/p/${encodeURIComponent(clientToken)}" class="rounded-full bg-surface-container-high text-on-surface border border-outline-variant px-4 py-2.5 text-label-md hover:bg-surface-container-highest">Open Client View</a>
        </div>
      </section>
    </main>`;
}

export function renderClientProgress(state) {
  const { clientProgress, errorMessage } = state;
  if (errorMessage) {
    return `
      <main class="flex-1 max-w-3xl w-full mx-auto px-gutter-lg py-gutter-xl">
        <div class="rounded-lg bg-missing-container border border-missing/40 p-gutter-xl text-center">
          <h1 class="font-headline text-headline-md text-on-missing-container">Progress link not found</h1>
          <p class="text-body-md text-on-missing-container/90 mt-2">${escapeHtml(errorMessage)}</p>
        </div>
      </main>`;
  }
  if (!clientProgress) {
    return `<main class="flex-1 max-w-5xl w-full mx-auto px-gutter-lg py-gutter-xl text-on-surface-variant">Loading progress...</main>`;
  }

  const completed = (clientProgress.tasks || []).filter((t) => t.status === 'completed');
  const inProgress = (clientProgress.tasks || []).filter((t) => t.status === 'in_progress');
  const pending = (clientProgress.tasks || []).filter((t) => t.status === 'pending');
  const activeIdx = STAGES.indexOf(clientProgress.stage);

  return `
    <main class="flex-1 max-w-5xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
      ${
        clientProgress.isOverdue
          ? `<div class="rounded-lg bg-missing-container border border-missing/40 px-gutter-lg py-gutter-md flex items-center gap-gutter-md" role="status">
              <span class="material-symbols-outlined text-missing text-headline-sm shrink-0">schedule</span>
              <div>
                <p class="text-label-lg text-on-missing-container">Update overdue</p>
                <p class="text-body-md text-on-missing-container/90">The scheduled update for ${escapeHtml(clientProgress.nextUpdateDate)} has passed.</p>
              </div>
            </div>`
          : ''
      }

      <section class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col md:flex-row md:items-center justify-between gap-gutter-lg">
        <div class="flex flex-col gap-1">
          <h1 class="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">${escapeHtml(clientProgress.projectName)}</h1>
          <p class="text-body-md text-on-surface-variant">Project progress status page (view only)</p>
        </div>
        <div class="flex flex-wrap items-center gap-gutter-lg">
          <div>
            <span class="text-label-sm text-on-surface-variant uppercase tracking-wider block">Last Update</span>
            <span class="font-mono text-mono-md text-on-surface">${escapeHtml(String(clientProgress.lastUpdated || '').slice(0, 10))}</span>
          </div>
          <div>
            <span class="text-label-sm text-on-surface-variant uppercase tracking-wider block">Next Update</span>
            <span class="font-mono text-mono-md text-primary">${escapeHtml(clientProgress.nextUpdateDate)}</span>
          </div>
        </div>
      </section>

      <section class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
        <h2 class="text-title-md text-on-surface">Stage Timeline</h2>
        <div class="grid grid-cols-1 sm:grid-cols-5 gap-gutter-sm">
          ${STAGES.map((s, i) => {
            const done = i < activeIdx;
            const active = i === activeIdx;
            return `<div class="rounded-md p-gutter-md flex items-center gap-2 border ${
              done
                ? 'bg-confirmed-container border-confirmed/30 text-on-confirmed-container'
                : active
                ? 'bg-primary-container/20 border-primary-container text-primary'
                : 'bg-surface-container-low border-outline-variant text-on-surface-variant'
            }">
              <span class="material-symbols-outlined text-title-md">${done ? 'check_circle' : active ? 'pending' : 'radio_button_unchecked'}</span>
              <span class="text-label-md">${escapeHtml(s)}${active ? ' (Active)' : ''}</span>
            </div>`;
          }).join('')}
        </div>
      </section>

      ${
        clientProgress.note
          ? `<section class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg">
              <h2 class="text-title-md text-on-surface mb-1">Latest Builder Note</h2>
              <p class="text-body-md text-on-surface-variant">${escapeHtml(clientProgress.note)}</p>
            </section>`
          : ''
      }

      <div class="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
        ${[
          { title: 'Completed', items: completed, icon: 'check_circle', iconCls: 'text-confirmed' },
          { title: 'In Progress', items: inProgress, icon: 'pending', iconCls: 'text-primary' },
          { title: 'Pending', items: pending, icon: 'radio_button_unchecked', iconCls: 'text-on-surface-variant' },
        ]
          .map(
            (col) => `
          <section class="rounded-lg bg-surface-container border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
            <div class="flex items-center justify-between">
              <h2 class="text-title-md text-on-surface">${col.title}</h2>
              <span class="rounded-full bg-surface-container-high px-2.5 py-0.5 text-label-sm font-mono">${col.items.length}</span>
            </div>
            <ul class="flex flex-col gap-gutter-sm text-body-md text-on-surface-variant">
              ${
                col.items.length === 0
                  ? '<li class="text-outline">None</li>'
                  : col.items
                      .map((t) => `<li class="flex items-start gap-2"><span class="material-symbols-outlined ${col.iconCls} text-title-md shrink-0 mt-0.5">${col.icon}</span><span>${escapeHtml(t.label)}</span></li>`)
                      .join('')
              }
            </ul>
          </section>`
          )
          .join('')}
      </div>

      ${
        clientProgress.delayNote
          ? `<section class="rounded-lg bg-unclear-container border border-unclear/30 p-gutter-lg flex items-start gap-gutter-md">
              <span class="material-symbols-outlined text-unclear text-headline-sm shrink-0 mt-0.5">info</span>
              <div>
                <h2 class="text-title-md text-on-unclear-container">Current Delay</h2>
                <p class="text-body-md text-on-unclear-container/90">${escapeHtml(clientProgress.delayNote)}</p>
              </div>
            </section>`
          : ''
      }
    </main>`;
}
