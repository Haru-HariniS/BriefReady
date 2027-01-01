# BriefReady Testing Record

Test runner: **Vitest** (`npm test`) with **Supertest** and an in-memory SQLite database (`:memory:`).
Gemini API calls are mocked via dependency injection (`createApp({ db, aiService })`).

## Automated Test Results

Command: `npm test` (`vitest run`)
Result: **9 passed (9)** in `tests/briefready.test.js`

### Covered Cases
1. **Real and invented quotes (Quote-Lock)** — Passed
   - Verifies exact quotes exist in the original request and attaches the full sentence.
   - Flags invented/unmatched quotes with `"Unverified: human check"` and `sentence: null`.
2. **Negation handling** — Passed
   - `"No payments needed"` strips any hallucinated positive payment feature/deliverable and records `"No online payment integration needed"` as a `Confirmed` constraint.
3. **Missing labels, "To be confirmed", and builder-added items** — Passed
   - Missing details keep `status: "Missing"` and `quote: null`.
   - Briefs are built from confirmed items only; unresolved fields say `"To be confirmed"`.
   - `interpretations` are never added to the brief.
   - Builder-added items are labelled `"Added by builder, not confirmed"`.
4. **Reply loop approval** — Passed
   - `POST /api/projects/:id/reply` stores proposed before/after diffs with Quote-Lock verification without modifying the brief.
   - `POST /api/projects/:id/reply/apply` applies only `approved` changes and ignores `rejected` ones.
5. **Overdue updates** — Passed
   - `nextUpdateDate` defaults to `+6` days.
   - Past `nextUpdateDate` sets `isOverdue: true` (unless stage is `'Delivered'`).
6. **Direct builder access & view-only client access** — Passed
   - `GET /api/projects` returns `200` directly without a passcode gate.
   - `GET /api/client/:clientToken` returns only progress fields (no original request, brief, or analysis).
   - `POST` to `/api/client/:clientToken` returns `405`.
   - `DELETE /api/projects/:id` removes the project.
7. **Empty input & AI failure** — Passed
   - Empty/whitespace `requestText` returns `400`.
   - `AIServiceError` (e.g. timeout `504`) returns a structured JSON error without crashing.
8. **Immediate brief sync on item edit/accept & vague/contradictory detection** — Passed
   - Accepting/editing items in Review immediately updates `brief.confirmedFeatures`, `brief.summary`, and `brief.deliverablesChecklist`.
   - Vague & contradictory requests populate `vagueTerms`, `warnings`, and `blockerCount`.
9. **Per-visitor isolation & duplicate prevention** — Passed
   - Each visitor (`X-Visitor-Id`) sees only their own projects and cannot access another visitor's project (`404`).
   - Rapid duplicate `POST /api/projects` with the same `requestId` or identical text within 15s returns the existing project (`deduplicated: true`) without creating duplicates.
