import 'dotenv/config';
import { initDatabase } from '../server/db/database.js';
import { createApp } from '../server/app.js';

const dbPath =
  process.env.DATABASE_PATH ||
  (process.env.VERCEL ? '/tmp/briefready.db' : './data/briefready.db');

const db = await initDatabase(dbPath);
const app = createApp({ db });

export default app;
