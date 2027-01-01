import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApiLimiter } from './middleware/rateLimit.js';
import {
  BUILDER_COOKIE_NAME,
  createBuilderSession,
  extractBuilderToken,
  isValidBuilderSession,
  verifyBuilderPasscode,
} from './middleware/auth.js';
import { createProjectsRouter } from './routes/projects.js';
import { createGeminiService } from './services/gemini.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

export function createApp({ db, aiService = createGeminiService() }) {
  const app = express();

  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '100kb' }));
  app.use('/api', createApiLimiter());

  app.get('/api/health', (req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
    });
  });

  app.get('/api/auth/status', (req, res) => {
    const token = extractBuilderToken(req);
    const unlocked = isValidBuilderSession(db, token);
    res.json({ unlocked });
  });

  app.post('/api/auth/unlock', (req, res) => {
    const passcode = req.body?.passcode;
    if (!verifyBuilderPasscode(passcode)) {
      return res.status(401).json({ error: 'Invalid builder passcode.' });
    }
    const token = createBuilderSession(db);
    res.setHeader(
      'Set-Cookie',
      `${BUILDER_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax`
    );
    return res.json({ unlocked: true, token });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractBuilderToken(req);
    if (token) {
      db.prepare('DELETE FROM builder_sessions WHERE token = ?').run(token);
    }
    res.setHeader(
      'Set-Cookie',
      `${BUILDER_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
    );
    return res.json({ unlocked: false });
  });

  app.use('/api', createProjectsRouter({ db, aiService }));

  app.use(express.static(PUBLIC_DIR));

  // Client view-only progress route and SPA fallback
  app.get('/p/:clientToken', (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  });

  app.get('/', (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  });

  // Malformed JSON handler
  app.use((err, req, res, next) => {
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    return res.status(500).json({ error: 'Unexpected server error.' });
  });

  return app;
}
