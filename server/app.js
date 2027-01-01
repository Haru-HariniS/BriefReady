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

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '100kb' }));
  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    const headerVisitor = req.headers['x-visitor-id'];
    req.visitorId =
      typeof headerVisitor === 'string' && headerVisitor.trim()
        ? headerVisitor.trim().slice(0, 128)
        : 'api-default';
    next();
  });
  app.use('/api', createApiLimiter());

  app.get('/api/health', (req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
      dbMode: db.mode || 'local-sqlite',
      tursoConfigured: Boolean(process.env.TURSO_DATABASE_URL && process.env.TURSO_DATABASE_URL.trim()),
    });
  });

  app.get('/api/auth/status', (req, res) => {
    res.json({ unlocked: true });
  });

  app.post('/api/auth/unlock', async (req, res) => {
    const passcode = req.body?.passcode;
    if (!verifyBuilderPasscode(passcode)) {
      return res.status(401).json({ error: 'Invalid builder passcode.' });
    }
    const token = await createBuilderSession(db);
    res.setHeader(
      'Set-Cookie',
      `${BUILDER_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax`
    );
    return res.json({ unlocked: true, token });
  });

  app.post('/api/auth/logout', async (req, res) => {
    const token = extractBuilderToken(req);
    if (token) {
      await db.run('DELETE FROM builder_sessions WHERE token = ?', [token]);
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
