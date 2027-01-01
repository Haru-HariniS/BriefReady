import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

export function initDatabase(dbPath = process.env.DATABASE_PATH || './data/briefready.db') {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');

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
