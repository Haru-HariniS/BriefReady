# BriefReady

BriefReady turns one client project request into a clear, verified, editable brief—without presenting guesses as facts.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables in `.env` (already created from `.env.example`):
   - `GEMINI_API_KEY=` — paste your Gemini API key here and save.
   - `GEMINI_MODEL=gemini-3.5-flash-lite`
   - `PORT=3005`
   - `BUILDER_PASSCODE=briefready-builder`
   - `DATABASE_PATH=./data/briefready.db`
   - `TURSO_DATABASE_URL=` & `TURSO_AUTH_TOKEN=` *(optional locally; required for persistent hosted SQLite on Vercel)*
3. Start the server:
   ```bash
   npm start
   ```
4. Open `http://localhost:3005` in your browser.
5. Run tests:
   ```bash
   npm test
   ```

## Architecture

- **`server/index.js`** — Entry point; loads `.env`, initializes SQLite, starts Express on `PORT`.
- **`server/app.js`** — Express app factory (`createApp`), security headers, rate limiting, builder passcode auth (`/api/auth/*`), static serving, and `/p/:clientToken` route.
- **`server/db/database.js`** — SQLite schema (`projects`, `builder_sessions`) via `better-sqlite3`.
- **`server/services/gemini.js`** — Server-side Gemini API integration (`@google/genai`) with 25s timeout, prompt-injection data delimiters (`<client_request_data>`, `<client_reply_data>`), and strict JSON normalization.
- **`server/services/quoteLock.js`** — Deterministic Quote-Lock verifier (checks every quote against source text and extracts full sentences or marks `"Unverified: human check"`), negation guard (`"No payments needed"`), brief builder (`"To be confirmed"`), blocker counter, and WhatsApp/Email/Call Notes question formatter.
- **`server/routes/projects.js`** — Protected builder CRUD/workflow endpoints (`/api/projects/*`) and public view-only client progress endpoint (`/api/client/:clientToken`).
- **`public/`** — Connected frontend (`index.html`, `js/api.js`, `js/views.js`, `js/app.js`) preserving the Solar Obsidian design system and starfield/eclipse canvas animation, plus the original Stitch screens in `public/screens/`.
- **`tests/briefready.test.js`** — Vitest + Supertest integration suite with mocked Gemini.

## AI Tools, Services, Libraries & Templates Used

- **Google Stitch** — UI/UX screen designs and Solar Obsidian design system (`public/screens/`).
- **Google Gemini API (`@google/genai`)** — Server-side structured extraction and reply diff analysis (`gemini-3.5-flash-lite`).
- **Node.js & Express (`express`, `express-rate-limit`, `dotenv`)** — Backend API, auth, validation, and rate limiting.
- **SQLite (`better-sqlite3`)** — Local persistent storage.
- **Vitest & Supertest (`vitest`, `supertest`)** — Automated API and logic test suite.
- **Tailwind CSS (CDN) & Google Fonts (`Inter`, `Spline Sans Mono`, `Material Symbols Outlined`)** — Styling and typography.
