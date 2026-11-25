import { STORAGE_KEYS, readJson, writeJson, removeKey } from './storageHelper';

const MAX_STORED_MESSAGES = 20;
const MAX_SENT_MESSAGES = 6;
const MAX_USER_CHARS = 500;

export function createChatMessage(role, text) {
  return {
    id: `${role === 'assistant' ? 'a' : 'u'}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    role,
    text,
    timestamp: new Date().toISOString(),
  };
}

export function getCooldownInfo(lastSendAt, cooldownMs = 3000) {
  const now = Date.now();
  const remainingMs = Math.max(0, lastSendAt + cooldownMs - now);
  return {
    now,
    remainingSeconds: Math.ceil(remainingMs / 1000),
  };
}

export function getChatHistory() {
  const list = readJson(STORAGE_KEYS.CHAT, []);
  return Array.isArray(list) ? list.slice(-MAX_STORED_MESSAGES) : [];
}

export function saveChatHistory(messages) {
  const trimmed = Array.isArray(messages)
    ? messages.slice(-MAX_STORED_MESSAGES)
    : [];
  writeJson(STORAGE_KEYS.CHAT, trimmed);
  return trimmed;
}

export function clearChatHistory() {
  removeKey(STORAGE_KEYS.CHAT);
  return [];
}

export async function sendChatMessage({ messages, context }) {
  const payloadMessages = (Array.isArray(messages) ? messages : [])
    .slice(-MAX_SENT_MESSAGES)
    .map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      text:
        m.role === 'user'
          ? String(m.text || '').slice(0, MAX_USER_CHARS)
          : String(m.text || ''),
    }));

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: payloadMessages,
        context: context || null,
      }),
    });

    const data = await res.json().catch(() => ({}));

    if (res.status === 429) {
      return {
        ok: false,
        error: data?.error || "I'm resting for a moment, try again in a minute.",
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        error:
          data?.error ||
          "I'm resting for a moment, try again in a minute.",
      };
    }

    return {
      ok: true,
      reply: String(data?.reply || '').trim(),
    };
  } catch {
    return {
      ok: false,
      error: 'Chat server is unreachable right now. Check your connection or local server.',
    };
  }
}
