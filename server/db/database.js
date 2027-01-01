import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

function createJsonFallbackDb(filePath) {
  const storePath = filePath === ':memory:' ? null : filePath.replace(/\.db$/, '.json');
  let data = { projects: [], builder_sessions: [] };

  if (storePath && fs.existsSync(storePath)) {
    try {
      data = JSON.parse(fs.readFileSync(storePath, 'utf8'));
    } catch {
      data = { projects: [], builder_sessions: [] };
    }
  }

  function persist() {
    if (!storePath) return;
    fs.mkdirSync(path.dirname(storePath), { recursive: true });
    fs.writeFileSync(storePath, JSON.stringify(data));
  }

  return {
    pragma() {},
    exec() {},
    prepare(sql) {
      const s = sql.replace(/\s+/g, ' ').trim();
      return {
        get(...params) {
          if (s.startsWith('SELECT token FROM builder_sessions WHERE token = ?')) {
            return data.builder_sessions.find((r) => r.token === params[0]);
          }
          if (s.startsWith('SELECT name, progress_json FROM projects WHERE client_token = ?')) {
            const p = data.projects.find((r) => r.client_token === params[0]);
            return p ? { name: p.name, progress_json: p.progress_json } : undefined;
          }
          if (s.startsWith('SELECT * FROM projects WHERE id = ?')) {
            return data.projects.find((r) => r.id === params[0]);
          }
          return undefined;
        },
        all() {
          if (s.includes('FROM projects ORDER BY updated_at DESC')) {
            return [...data.projects].sort((a, b) =>
              String(b.updated_at).localeCompare(String(a.updated_at))
            );
          }
          return [];
        },
        run(...params) {
          if (s.startsWith('INSERT INTO builder_sessions')) {
            data.builder_sessions.push({ token: params[0], created_at: params[1] });
            persist();
            return { changes: 1 };
          }
          if (s.startsWith('DELETE FROM builder_sessions WHERE token = ?')) {
            const before = data.builder_sessions.length;
            data.builder_sessions = data.builder_sessions.filter((r) => r.token !== params[0]);
            persist();
            return { changes: before - data.builder_sessions.length };
          }
          if (s.startsWith('INSERT INTO projects')) {
            data.projects.push({
              id: params[0],
              name: params[1],
              original_request: params[2],
              client_token: params[3],
              analysis_json: params[4],
              brief_json: params[5],
              pending_reply_json: null,
              progress_json: params[6],
              created_at: params[7],
              updated_at: params[8],
            });
            persist();
            return { changes: 1 };
          }
          if (s.startsWith('DELETE FROM projects WHERE id = ?')) {
            const before = data.projects.length;
            data.projects = data.projects.filter((r) => r.id !== params[0]);
            persist();
            return { changes: before - data.projects.length };
          }
          if (s.startsWith('UPDATE projects SET analysis_json = ?, brief_json = ?, updated_at = ? WHERE id = ?')) {
            const p = data.projects.find((r) => r.id === params[3]);
            if (!p) return { changes: 0 };
            p.analysis_json = params[0];
            p.brief_json = params[1];
            p.updated_at = params[2];
            persist();
            return { changes: 1 };
          }
          if (s.startsWith('UPDATE projects SET analysis_json = ?, updated_at = ? WHERE id = ?')) {
            const p = data.projects.find((r) => r.id === params[2]);
            if (!p) return { changes: 0 };
            p.analysis_json = params[0];
            p.updated_at = params[1];
            persist();
            return { changes: 1 };
          }
          if (s.startsWith('UPDATE projects SET name = ?, brief_json = ?, updated_at = ? WHERE id = ?')) {
            const p = data.projects.find((r) => r.id === params[3]);
            if (!p) return { changes: 0 };
            p.name = params[0];
            p.brief_json = params[1];
            p.updated_at = params[2];
            persist();
            return { changes: 1 };
          }
          if (s.startsWith('UPDATE projects SET pending_reply_json = ?, updated_at = ? WHERE id = ?')) {
            const p = data.projects.find((r) => r.id === params[2]);
            if (!p) return { changes: 0 };
            p.pending_reply_json = params[0];
            p.updated_at = params[1];
            persist();
            return { changes: 1 };
          }
          if (s.startsWith('UPDATE projects SET analysis_json = ?, brief_json = ?, pending_reply_json = NULL, updated_at = ? WHERE id = ?')) {
            const p = data.projects.find((r) => r.id === params[3]);
            if (!p) return { changes: 0 };
            p.analysis_json = params[0];
            p.brief_json = params[1];
            p.pending_reply_json = null;
            p.updated_at = params[2];
            persist();
            return { changes: 1 };
          }
          if (s.startsWith('UPDATE projects SET progress_json = ?, updated_at = ? WHERE id = ?')) {
            const p = data.projects.find((r) => r.id === params[2]);
            if (!p) return { changes: 0 };
            p.progress_json = params[0];
            p.updated_at = params[1];
            persist();
            return { changes: 1 };
          }
          return { changes: 0 };
        },
      };
    },
  };
}

export function initDatabase(rawPath = process.env.DATABASE_PATH || './data/briefready.db') {
  let dbPath = rawPath;
  if (process.env.VERCEL && dbPath !== ':memory:' && !dbPath.startsWith('/tmp')) {
    dbPath = '/tmp/briefready.db';
  }

  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  let db;
  try {
    const Database = require('better-sqlite3');
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
  } catch {
    try {
      const { DatabaseSync } = require('node:sqlite');
      db = new DatabaseSync(dbPath);
    } catch {
      db = createJsonFallbackDb(dbPath);
    }
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      original_request TEXT NOT NULL,
      client_token TEXT UNIQUE NOT NULL,
      analysis_json TEXT NOT NULL,
      brief_json TEXT NOT NULL,
      pending_reply_json TEXT,
      progress_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS builder_sessions (
      token TEXT PRIMARY KEY,
      created_at TEXT NOT NULL
    );
  `);

  return db;
}
