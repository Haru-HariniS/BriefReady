---
name: "BriefReady Solar Obsidian"
description: "Dark space-obsidian design system with a glowing orange solar eclipse accent, crisp Inter typography, and high-contrast semantic clarity for client brief verification."
---

## Overview

BriefReady is built for freelancers and small web or design teams who turn vague client messages into verified, editable project briefs. The aesthetic pairs a **deep space-obsidian** canvas with a **glowing solar-eclipse orange** focal accent—evoking clarity emerging from darkness.

- **Brand personality:** Honest, sharp, calm under pressure, and allergic to guesswork.
- **Target audience:** Independent designers, frontend developers, and small studio leads scoping client work.
- **Design style:** Dark-mode **Minimalism** with subtle **Solar Corona** atmospheric accents on the marketing landing page, transitioning to crisp, low-motion **Tonal Layers** on working screens so dense text and quote comparisons stay effortless to read.

## Colors

The palette anchors on deep neutral obsidian surfaces (`#090A0F` to `#262B3B`) so light typography (`#F4F5F7`) reads cleanly without pure-black halation. Solar-eclipse orange (`#FFB689` primary pill, `#FF8C37` corona accent) drives primary actions, while distinct semantic hues—**Confirmed** (emerald), **Unclear** (amber), and **Missing / Contradiction** (rose-coral)—never rely on color alone and always pair with explicit text labels and icons.

```yaml
colors:
  primary: "#FFB689"
  on-primary: "#311300"
  primary-container: "#FF8C37"
  on-primary-container: "#240D00"
  secondary: "#E2C3AE"
  on-secondary: "#2E1C10"
  secondary-container: "#262B3B"
  on-secondary-container: "#E8EBF2"
  tertiary: "#6ED2FF"
  on-tertiary: "#003547"
  tertiary-container: "#0B2938"
  on-tertiary-container: "#BFE8FF"
  confirmed: "#34D399"
  on-confirmed: "#052E1E"
  confirmed-container: "#0C291E"
  on-confirmed-container: "#A7F3D0"
  unclear: "#FBBF24"
  on-unclear: "#331F00"
  unclear-container: "#2B1E08"
  on-unclear-container: "#FDE68A"
  missing: "#FB7185"
  on-missing: "#3B0612"
  missing-container: "#2E0E17"
  on-missing-container: "#FECDD3"
  error: "#FB7185"
  on-error: "#3B0612"
  error-container: "#2E0E17"
  on-error-container: "#FECDD3"
  background: "#090A0F"
  on-background: "#F4F5F7"
  surface: "#090A0F"
  surface-dim: "#050608"
  surface-bright: "#1D202B"
  surface-container-lowest: "#0D0F16"
  surface-container-low: "#12151E"
  surface-container: "#171B26"
  surface-container-high: "#1E2230"
  surface-container-highest: "#262B3B"
  on-surface: "#F4F5F7"
  surface-variant: "#262B3B"
  on-surface-variant: "#A8B0C2"
  outline: "#5E667A"
  outline-variant: "#262B3B"
  inverse-surface: "#F4F5F7"
  inverse-on-surface: "#12151E"
  inverse-primary: "#984800"
  shadow: "#000000"
  scrim: "#000000"
```

## Typography

**Inter** handles both display headlines and functional UI/body copy for tight, geometric precision across landing and working screens. **Spline Sans Mono** is reserved for exact client quotes, timestamps, numeric counters, and copyable message blocks. Every display/headline size above `32px` includes a `-mobile` counterpart.

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 56px
    fontWeight: 700
    lineHeight: 62px
    letterSpacing: -1.5px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.75px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.75px
  headline-lg-mobile:
    fontFamily: "Inter"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.4px
  headline-sm:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.4px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

BriefReady uses a **Fixed-Max-Width Grid** (`1200px` max width on desktop, collapsing cleanly to a single-column fluid stack on mobile) built on a strict `4px`/`8px` spacing scale. Working screens (Review, Fog Map, Scope Radar, Two Builders) use a 12-column split with the original client request pinned on the left (5 columns) and structured analysis on the right (7 columns).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **Tonal Layers** (`surface` → `surface-container-low` → `surface-container` → `surface-container-high`) paired with subtle **Low-Contrast Outlines** (`outline-variant` at 1px). On the landing page only, a soft radial solar-eclipse glow sits behind the hero horizon. Working screens omit heavy shadows and decorative blurs so text remains crisp and scannable.

## Shapes

Buttons and status badges use full-pill (`9999px`) geometry inspired by the Eclipsio reference, while cards, split panels, and inputs use clean `12px`–`16px` radii.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is atmospheric on the landing page (smooth staggered entrance, subtle starfield drift, and infinite marquee strip) and restrained on all working screens so text never shifts under the user's eyes. All animations animate `transform` and `opacity` only, and respect `@media (prefers-reduced-motion: reduce)`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 350ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Direct, grounded, and protective of the builder's time. Never presents a guess as a fact.
- **Capitalisation:** Sentence case for all UI labels, tabs, and buttons; Title Case for the hero headline.
- **Terminology:** Always use **Confirmed**, **Unclear**, **Missing**, **Unverified: human check**, **To be confirmed**, and **Added by builder, not confirmed**.
- **Button labels:** Action-verb phrases (`Analyse Request`, `Use Sample`, `Copy WhatsApp Questions`, `Update Brief`).
- **Empty, loading, and error states:** Every working screen provides clear loading skeletons, empty-state guidance, and actionable error recovery.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
