import crypto from 'node:crypto';

const COOKIE_NAME = 'briefready_builder';

export function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  }
  return cookies;
}

export function extractBuilderToken(req) {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  if (req.headers['x-builder-token']) {
    return String(req.headers['x-builder-token']).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[COOKIE_NAME] || null;
}

export function isValidBuilderSession(db, token) {
  if (!token || typeof token !== 'string') return false;
  const row = db.prepare('SELECT token FROM builder_sessions WHERE token = ?').get(token);
  return Boolean(row);
}

export function createBuilderSession(db) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO builder_sessions (token, created_at) VALUES (?, ?)').run(
    token,
    new Date().toISOString()
  );
  return token;
}

export function verifyBuilderPasscode(input) {
  const expected = process.env.BUILDER_PASSCODE || 'briefready-builder';
  const a = Buffer.from(String(input || ''), 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function requireBuilderAuth(db) {
  return (req, res, next) => {
    const token = extractBuilderToken(req);
    if (!isValidBuilderSession(db, token)) {
      return res.status(401).json({
        error: 'Builder authentication required.',
      });
    }
    req.builderToken = token;
    return next();
  };
}

export const BUILDER_COOKIE_NAME = COOKIE_NAME;
