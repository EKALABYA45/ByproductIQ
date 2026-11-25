import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import chatHandler from '../api/chat.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// Load .env.local first (real secret key), then .env fallback
dotenv.config({ path: path.join(rootDir, '.env.local') });
dotenv.config({ path: path.join(rootDir, '.env') });

const app = express();
const PORT = Number(process.env.CHAT_PORT || 8787);

app.use(express.json({ limit: '64kb' }));

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'byproductiq-chat-dev-server' });
});

app.post('/api/chat', chatHandler);

app.listen(PORT, () => {
  console.log(`[ByproductIQ chat dev-server] listening on http://localhost:${PORT}`);
});
