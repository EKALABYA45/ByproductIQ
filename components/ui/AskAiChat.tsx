'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MessageSquare, Send, Sparkles, Trash2, X } from 'lucide-react';
import { useChatListingContext } from '@/components/providers/ChatContextProvider';
import {
  clearChatHistory,
  createChatMessage,
  getChatHistory,
  getCooldownInfo,
  saveChatHistory,
  sendChatMessage,
} from '@/src/services/chatService';
import type { ChatMessageItem } from '@/src/types/domain';
import styles from './AskAiChat.module.scss';

const QUICK_SUGGESTIONS = [
  'What can I make from old tyres?',
  'How do I price my waste?',
  'Is plastic safe to reuse?',
  'How to sell on this platform?',
];

const MAX_CHARS = 500;
const COOLDOWN_MS = 3000;

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function SimpleMarkdown({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let bullets: string[] = [];

  const flushBullets = (keyPrefix: string) => {
    if (bullets.length === 0) return;
    blocks.push(
      <ul key={`${keyPrefix}-ul`} className={styles.mdList}>
        {bullets.map((b, i) => (
          <li key={i}>{renderInlineBold(b)}</li>
        ))}
      </ul>
    );
    bullets = [];
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (/^[-*•]\s+/.test(trimmed)) {
      bullets.push(trimmed.replace(/^[-*•]\s+/, ''));
    } else {
      flushBullets(`b-${idx}`);
      if (trimmed) {
        blocks.push(
          <p key={`p-${idx}`} className={styles.mdPara}>
            {renderInlineBold(trimmed)}
          </p>
        );
      }
    }
  });
  flushBullets('end');

  return <div className={styles.mdWrap}>{blocks}</div>;
}

export function AskAiChat() {
  const { activeListingContext } = useChatListingContext();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const lastSendAtRef = useRef(0);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setMessages(getChatHistory());
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!open || !listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, sending, open]);

  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const timer = window.setInterval(() => {
      const remaining = Math.ceil(
        Math.max(0, lastSendAtRef.current + COOLDOWN_MS - Date.now()) / 1000
      );
      setCooldownLeft(remaining);
    }, 250);
    return () => window.clearInterval(timer);
  }, [cooldownLeft]);

  const handleSend = async (overrideText?: string) => {
    const raw = typeof overrideText === 'string' ? overrideText : input;
    const text = raw.trim().slice(0, MAX_CHARS);
    if (!text || sending) return;

    const { now, remainingSeconds } = getCooldownInfo(lastSendAtRef.current, COOLDOWN_MS);
    if (remainingSeconds > 0) {
      setCooldownLeft(remainingSeconds);
      setErrorMsg(`Please wait ${remainingSeconds}s before sending again.`);
      return;
    }

    setErrorMsg('');
    if (typeof overrideText !== 'string') {
      setInput('');
    }

    const userMsg = createChatMessage('user', text);

    const nextHistory = saveChatHistory([...messages, userMsg]);
    setMessages(nextHistory);
    lastSendAtRef.current = now;
    setCooldownLeft(3);
    setSending(true);

    const res = await sendChatMessage({
      messages: nextHistory,
      context: activeListingContext,
    });

    setSending(false);

    if (!res.ok || !res.reply) {
      setErrorMsg(res.error || "I'm resting for a moment, try again in a minute.");
      return;
    }

    const aiMsg = createChatMessage('assistant', res.reply);
    setMessages(saveChatHistory([...nextHistory, aiMsg]));
  };

  const handleClear = () => {
    clearChatHistory();
    setMessages([]);
    setErrorMsg('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  return (
    <>
      <button
        type="button"
        className={styles.fab}
        onClick={() => setOpen((p) => !p)}
        aria-expanded={open}
        aria-label="Ask ByproductIQ AI"
        data-cursor="button"
      >
        <MessageSquare size={18} />
        <span>Ask ByproductIQ AI</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.aside
            className={styles.panel}
            role="dialog"
            aria-label="ByproductIQ AI Assistant"
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.2 }}
          >
            <div className={styles.header}>
              <div className={styles.headerTitle}>
                <span className={styles.sparkIcon}>
                  <Sparkles size={16} />
                </span>
                <div>
                  <strong>Ask ByproductIQ AI</strong>
                  <span className={styles.sub}>
                    Suggestions only &bull; Verify safety
                  </span>
                </div>
              </div>

              <div className={styles.headerActions}>
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={handleClear}
                  title="Clear chat"
                  aria-label="Clear chat"
                >
                  <Trash2 size={16} />
                </button>
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={() => setOpen(false)}
                  aria-label="Close chat"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {activeListingContext && (
              <div className={styles.contextBar}>
                <span className="eyebrow">Context</span>
                <span>
                  {activeListingContext.name}
                  {activeListingContext.city ? ` (${activeListingContext.city})` : ''}
                </span>
              </div>
            )}

            <div className={styles.messages} ref={listRef} data-lenis-prevent>
              {messages.length === 0 && (
                <div className={styles.welcomeBox}>
                  <p>
                    Hey! Ask me what you can upcycle from leftover materials, how
                    to list or price waste, or safety rules.
                  </p>
                  <div className={styles.chips}>
                    {QUICK_SUGGESTIONS.map((q) => (
                      <button
                        key={q}
                        type="button"
                        className={styles.chip}
                        disabled={sending || cooldownLeft > 0}
                        onClick={() => void handleSend(q)}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`${styles.bubble} ${
                    msg.role === 'user' ? styles.bubbleUser : styles.bubbleAi
                  }`}
                >
                  {msg.role === 'assistant' ? (
                    <SimpleMarkdown text={msg.text} />
                  ) : (
                    <p className={styles.userText}>{msg.text}</p>
                  )}
                </div>
              ))}

              {sending && (
                <div className={`${styles.bubble} ${styles.bubbleAi}`}>
                  <span className={styles.typing}>
                    <i />
                    <i />
                    <i />
                  </span>
                </div>
              )}
            </div>

            {errorMsg && (
              <div className={styles.errorBanner} role="alert">
                {errorMsg}
              </div>
            )}

            <form
              className={styles.composer}
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
            >
              <textarea
                rows={2}
                maxLength={MAX_CHARS}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about reuse ideas, safety, or pricing..."
                aria-label="Message ByproductIQ AI"
              />
              <div className={styles.composerFoot}>
                <span className={styles.charCount}>
                  {input.length}/{MAX_CHARS}
                  {cooldownLeft > 0 ? ` • wait ${cooldownLeft}s` : ''}
                </span>
                <button
                  type="submit"
                  className="btn btn--primary"
                  disabled={sending || !input.trim() || cooldownLeft > 0}
                  style={{ minHeight: 40, padding: '0.45rem 0.95rem' }}
                >
                  <Send size={15} />
                  Send
                </button>
              </div>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
