# BriefReady: complete frontend design brief

## Instruction
Design the **complete frontend** described below. Create every screen in one go. Do not stop to ask for confirmation or wait for further prompts. Before finishing, check the screen list and feature checklist and add anything missing.

## Product
BriefReady turns one client project request into a clear, editable brief. It is for freelancers and small web or design teams. It never presents a guess as a fact.

## Visual style
Use the attached motion code and screenshot as the style reference: dark background, glowing orange eclipse, stars, motion, same fonts and rounded buttons. Use this theme on every screen. Keep motion subtle on working screens so text stays easy to read. Respect reduced-motion settings.

## Screen 1: Landing page
- Logo: BriefReady
- Nav: How it works, Features, Progress
- Top-right button: Start Brief
- Badge: Never guess what the client meant
- Headline: Turn Vague Requests Into a Brief You Can Trust
- Subtext: Paste a client's message. BriefReady shows what's confirmed, unclear or missing, and what to ask next.
- Buttons: Analyse a Request (primary), Try a Sample (secondary)
- Replace the brand logos with a scrolling strip with icons: Quote-Lock Verifier, Client Reply Loop, Scope Radar, Fog Map, Two Builders View, Done-or-Not Checklist, Question Composer, Client Progress View
- Below: "How it works" (Paste, Review, Ask, Update, Track) and a short feature section

## Screen 2: Paste request
Large text box, "Analyse" button, "Use sample" button, and a reminder to remove personal data.

Sample: "Build a modern, simple bakery website ASAP. Show our menu and let customers order online. No payments needed. Keep it cheap."

## Screen 3: Review
- Original request on the left, results on the right
- Group by deliverables, features, constraints, dates and responsibilities
- Labels: Confirmed, Unclear, Missing (text and colour)
- Confirmed and Unclear items show the exact quote and full sentence; clicking highlights it in the original
- "Unverified: human check" label when a quote is not found
- Highlight vague words and list unsettled decisions
- User can accept, edit or reject each item

## Screen 4: Fog Map (tab on Review)
Vague phrases are blurred or shaded. Clicking reveals the phrase and its question. Missing items sit in a "Not mentioned" panel. Fog clears when an answer is approved.

## Screen 5: Scope and Contradiction Radar (tab on Review)
Warnings for clashing requirements (example: "Keep it cheap" with "order online"), why each matters, and a count of blockers left.

## Screen 6: Two Builders, One Request (tab on Review)
Two clearly labelled "possible interpretations" side by side (simple order form, or customer accounts with order tracking), and the question that settles the difference.

## Screen 7: Brief and checklist
Editable brief built from confirmed details only. Unresolved fields say "To be confirmed". Items the builder adds are marked "Added by builder, not confirmed". Include a deliverables checklist, Done-or-Not pass/fail checks and a Copy button.

## Screen 8: Question Composer
Short questions ordered by importance. Tabs: WhatsApp (numbered choices), Email, Call Notes. Each has a Copy button.

## Screen 9: Client Reply Loop
Paste the client's reply, see before and after, approve or reject each change, then update the brief.

## Screen 10: Builder progress update
Choose stage (Brief approved, Design, Build, Testing, Delivered), tick tasks, add a note and any delay, set the next update date (default 6 days), copy the private client link.

## Screen 11: Client progress page (view only)
Stage timeline, completed, in-progress and pending tasks, delays, last update, next update date and an "Update overdue" state. No edit controls, comments or replies.

## Requirements for all screens
- Responsive on phone and desktop
- Keyboard friendly with readable contrast
- Loading, empty and error states
- Connected navigation between screens
- Use sample data only; the backend will be built separately
