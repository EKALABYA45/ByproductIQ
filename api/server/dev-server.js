import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import apiRouter from '../route/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../..');

// Load .env.local first (real secret key), then .env fallback
dotenv.config({ path: path.join(rootDir, '.env.local') });
dotenv.config({ path: path.join(rootDir, '.env') });

const app = express();
const PORT = Number(process.env.CHAT_PORT || process.env.PORT || 8787);

// Allow Next.js frontend (localhost:3000) to call this backend directly when NEXT_PUBLIC_API_URL is set
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', process.env.CORS_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
});

app.use(express.json({ limit: '256kb' }));

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'byproductiq-backend-server' });
});

app.use('/api', apiRouter);

app.listen(PORT, () => {
  console.log(`[ByproductIQ API server] listening on http://localhost:${PORT}`);
});
