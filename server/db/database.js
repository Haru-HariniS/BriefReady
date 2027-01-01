import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createClient } from '@libsql/client';

const require = createRequire(import.meta.url);

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    original_request TEXT NOT NULL,
    client_token TEXT UNIQUE NOT NULL,
    visitor_id TEXT,
    request_id TEXT,
    analysis_json TEXT NOT NULL,
    brief_json TEXT NOT NULL,
    pending_reply_json TEXT,
    progress_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS builder_sessions (
    token TEXT PRIMARY KEY,
    created_at TEXT NOT NULL
  )`,
];

const MIGRATION_STATEMENTS = [
  'ALTER TABLE projects ADD COLUMN visitor_id TEXT',
  'ALTER TABLE projects ADD COLUMN request_id TEXT',
];

function wrapLocalDb(rawDb) {
  return {
    mode: 'local-sqlite',
    async get(sql, params = []) {
      return rawDb.prepare(sql).get(...params);
    },
    async all(sql, params = []) {
      return rawDb.prepare(sql).all(...params);
    },
    async run(sql, params = []) {
      return rawDb.prepare(sql).run(...params);
    },
    async exec(sql) {
      return rawDb.exec(sql);
    },
  };
}

function wrapTursoClient(client) {
  return {
    mode: 'turso-libsql',
    async get(sql, params = []) {
      const res = await client.execute({ sql, args: params });
      return res.rows[0] ? { ...res.rows[0] } : undefined;
    },
    async all(sql, params = []) {
      const res = await client.execute({ sql, args: params });
      return res.rows.map((r) => ({ ...r }));
    },
    async run(sql, params = []) {
      const res = await client.execute({ sql, args: params });
      return { changes: res.rowsAffected ?? 0 };
    },
    async exec(sql) {
      return client.executeMultiple(sql);
    },
  };
}

export async function initDatabase(rawPath = process.env.DATABASE_PATH || './data/briefready.db') {
  const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
  const tursoAuthToken = process.env.TURSO_AUTH_TOKEN?.trim();

  // Use hosted SQLite (Turso / libSQL) when configured and not running in-memory tests
  if (rawPath !== ':memory:' && tursoUrl) {
    const client = createClient({
      url: tursoUrl,
      authToken: tursoAuthToken || undefined,
    });
    const db = wrapTursoClient(client);
    for (const stmt of SCHEMA_STATEMENTS) {
      await client.execute(stmt);
    }
    for (const mig of MIGRATION_STATEMENTS) {
      try {
        await client.execute(mig);
      } catch {
        // Column already exists
      }
    }
    return db;
  }

  let dbPath = rawPath;
  if (process.env.VERCEL && dbPath !== ':memory:' && !dbPath.startsWith('/tmp')) {
    dbPath = '/tmp/briefready.db';
  }

  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  let rawDb;
  try {
    const Database = require('better-sqlite3');
    rawDb = new Database(dbPath);
    rawDb.pragma('journal_mode = WAL');
  } catch {
    const { DatabaseSync } = require('node:sqlite');
    rawDb = new DatabaseSync(dbPath);
  }

  for (const stmt of SCHEMA_STATEMENTS) {
    rawDb.exec(stmt);
  }
  for (const mig of MIGRATION_STATEMENTS) {
    try {
      rawDb.exec(mig);
    } catch {
      // Column already exists
    }
  }

  return wrapLocalDb(rawDb);
}
