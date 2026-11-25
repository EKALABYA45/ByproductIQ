'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Send } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { EmptyState } from '@/components/ui/EmptyState';
import { EvidenceBadge } from '@/components/ui/EvidenceBadge';
import {
  getEnquiriesForBuyer,
  sendMessage,
} from '@/src/services/enquiryService';
import type { EnquiryItem } from '@/src/types/domain';
import styles from '@/components/dashboard/dashboardPages.module.scss';

export default function BuyerEnquiriesPage() {
  const { user } = useAuth();
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [filter, setFilter] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const reload = useCallback(() => {
    if (!user) return;
    const list = getEnquiriesForBuyer(user.id);
    setEnquiries(list);
    setSelectedId((prev) => prev || list[0]?.id || null);
  }, [user]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(reload);
    return () => window.cancelAnimationFrame(frame);
  }, [reload]);

  const filtered =
    filter === 'all' ? enquiries : enquiries.filter((e) => e.status === filter);
  const active = filtered.find((e) => e.id === selectedId) || filtered[0] || null;

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !user || !replyText.trim()) return;
    sendMessage(active.id, 'buyer', user.name, replyText);
    setReplyText('');
    reload();
  };

  return (
    <>
      <div className={styles.pageHead}>
        <div className={styles.headCopy}>
          <span className="eyebrow">Outreach</span>
          <h1 className="display-md">My Enquiries ({enquiries.length})</h1>
        </div>

        <div className={styles.pillToggle} role="group" aria-label="Filter enquiries by status">
          {(['all', 'pending', 'accepted', 'declined'] as const).map((status) => (
            <button
              key={status}
              type="button"
              className={filter === status ? styles.pillActive : ''}
              onClick={() => setFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No enquiries in this tab"
          description="Browse available batches and send an enquiry to connect with sellers."
          action={
            <Link href="/buyer/browse" className="btn btn--strong">
              Browse materials
            </Link>
          }
        />
      ) : (
        <div className={styles.inboxSplit}>
          <div className={styles.threadList}>
            {filtered.map((enq) => (
              <button
                key={enq.id}
                type="button"
                onClick={() => setSelectedId(enq.id)}
                className={`${styles.threadBtn} ${
                  active?.id === enq.id ? styles.threadBtnActive : ''
                }`}
              >
                <div className={styles.panelHead}>
                  <strong>{enq.listingTitle}</strong>
                  <span className={`${styles.statusBadge} ${styles[`status_${enq.status}`]}`}>
                    {enq.status}
                  </span>
                </div>
                <span className={styles.muted}>
                  Seller: {enq.sellerName} &bull; {enq.requestedQuantity}
                </span>
              </button>
            ))}
          </div>

          {active && (
            <div className={styles.panel}>
              <div className={styles.panelHead}>
                <div>
                  <span className="eyebrow">Seller: {active.sellerName}</span>
                  <h2 className="display-md" style={{ fontSize: '1.22rem' }}>
                    {active.listingTitle}
                  </h2>
                </div>
                <div className={styles.inlineActionRow}>
                  {active.isDemo && <EvidenceBadge label="Sample data" tone="sample" />}
                  <Link href={`/buyer/listing/${active.listingId}`} className="btn btn--ghost">
                    View listing
                  </Link>
                </div>
              </div>

              <div className={styles.messagesBox}>
                {active.messages.map((msg) => {
                  const mine = msg.senderRole === 'buyer';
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

              <form onSubmit={handleSend} className={styles.inlineActionRow}>
                <input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a follow-up message..."
                  style={{
                    flex: 1,
                    minHeight: 44,
                    padding: '0.5rem 0.9rem',
                    borderRadius: 12,
                    border: '2px solid var(--border)',
                    backgroundColor: 'var(--surface)',
                  }}
                />
                <button type="submit" className="btn btn--strong">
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
