import 'dotenv/config';
import { initDatabase } from './db/database.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 3000;
const db = await initDatabase(process.env.DATABASE_PATH || './data/briefready.db');
const app = createApp({ db });

app.listen(PORT, () => {
  console.log(`BriefReady server running at http://localhost:${PORT}`);
});
