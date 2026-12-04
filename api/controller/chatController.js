import { processChatPayload } from '../chat.js';

export { processChatPayload };

export async function handleChatController(req, res) {
  const result = await processChatPayload(req.body || {});
  res.status(result.status).json(result.payload);
}
