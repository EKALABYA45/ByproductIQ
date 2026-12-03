'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, Send, X } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { EmptyState } from '@/components/ui/EmptyState';
import { EvidenceBadge } from '@/components/ui/EvidenceBadge';
import {
  getEnquiriesForSeller,
  respondToEnquiry,
  sendMessage,
} from '@/src/services/enquiryService';
import type { EnquiryItem } from '@/src/types/domain';
import styles from '@/components/dashboard/dashboardPages.module.scss';

export default function SellerEnquiriesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const reload = useCallback(() => {
    if (!user) return;
    const list = getEnquiriesForSeller(user.id);
    setEnquiries(list);
    setSelectedId((prev) => prev || list[0]?.id || null);
  }, [user]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(reload);
    return () => window.cancelAnimationFrame(frame);
  }, [reload]);

  const active = enquiries.find((e) => e.id === selectedId) || null;

  const handleDecision = (status: 'accepted' | 'declined') => {
    if (!active || !user) return;
    respondToEnquiry(
      active.id,
      status,
      status === 'accepted'
        ? 'Accepted! Happy to coordinate pickup or sample inspection.'
        : 'Declined for now—thank you for reaching out.',
      user.name
    );
    reload();
    showToast(`Enquiry ${status}.`, status === 'accepted' ? 'success' : 'info');
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !user || !replyText.trim()) return;
    sendMessage(active.id, 'seller', user.name, replyText);
    setReplyText('');
    reload();
  };

  return (
    <>
      <div className={styles.pageHead}>
        <div className={styles.headCopy}>
          <span className="eyebrow">Inbox</span>
          <h1 className="display-md">Buyer Enquiries</h1>
        </div>
      </div>

      {enquiries.length === 0 ? (
        <EmptyState
          title="No buyer enquiries yet"
          description="When buyers request samples or pickup for your materials, threads appear here."
        />
      ) : (
        <div className={styles.inboxSplit}>
          <div className={styles.threadList}>
            {enquiries.map((enq) => (
              <button
                key={enq.id}
                type="button"
                onClick={() => setSelectedId(enq.id)}
                className={`${styles.threadBtn} ${
                  selectedId === enq.id ? styles.threadBtnActive : ''
                }`}
              >
                <div className={styles.panelHead}>
                  <strong>{enq.buyerName}</strong>
                  <span className={`${styles.statusBadge} ${styles[`status_${enq.status}`]}`}>
                    {enq.status}
                  </span>
                </div>
                <span className={styles.muted}>
                  {enq.listingTitle} &bull; {enq.requestedQuantity}
                </span>
              </button>
            ))}
          </div>

          {active && (
            <div className={styles.panel}>
              <div className={styles.panelHead}>
                <div>
                  <span className="eyebrow">{active.buyerCity}</span>
                  <h2 className="display-md" style={{ fontSize: '1.25rem' }}>
                    {active.buyerName} &mdash; {active.listingTitle}
                  </h2>
                  <p className={styles.muted}>
                    Requested: <strong>{active.requestedQuantity}</strong>
                  </p>
                </div>
                {active.isDemo && <EvidenceBadge label="Sample data" tone="sample" />}
              </div>

              {(active.status === 'pending' || active.status === 'sent') && (
                <div className={styles.inlineActionRow}>
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={() => handleDecision('accepted')}
                  >
                    <Check size={16} />
                    Accept enquiry
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => handleDecision('declined')}
                  >
                    <X size={16} />
                    Decline
                  </button>
                </div>
              )}

              <div className={styles.messagesBox}>
                {active.messages.map((msg) => {
                  const mine = msg.senderRole === 'seller';
                  return (
                    <div
                      key={msg.id}
                      className={`${styles.bubble} ${mine ? styles.bubbleMine : ''}`}
                    >
                      <div className={styles.bubbleMeta}>
                        <span>{msg.senderName}</span>
                        <span>{new Date(msg.timestamp).toLocaleDateString()}</span>
                      </div>
                      <p style={{ fontSize: '0.92rem' }}>{msg.text}</p>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSendMessage} className={styles.inlineActionRow}>
                <input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a reply to the buyer..."
                  style={{
                    flex: 1,
                    minHeight: 44,
                    padding: '0.5rem 0.9rem',
                    borderRadius: 12,
                    border: '2px solid var(--border)',
                    backgroundColor: 'var(--surface)',
                  }}
                />
                <button type="submit" className="btn btn--primary">
                  <Send size={16} />
                  Send
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </>
  );
}
