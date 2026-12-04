'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  PackageCheck,
  Phone,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { EmptyState } from '@/components/ui/EmptyState';
import { EvidenceBadge } from '@/components/ui/EvidenceBadge';
import {
  fetchEnquiriesForSellerAsync,
  respondToEnquiryAsync,
  sendMessageAsync,
} from '@/src/services/enquiryService';
import { fetchUserByIdAsync } from '@/src/services/authService';
import { fetchListingByIdAsync, updateListingAsync } from '@/src/services/listingService';
import type { EnquiryItem, ListingItem, UserProfile } from '@/src/types/domain';
import styles from '@/components/dashboard/dashboardPages.module.scss';

const QUICK_REPLIES = [
  'Batch is ready for sample inspection. When can you visit?',
  'Pickup available Mon–Sat, 10 AM – 6 PM.',
  'Please confirm your transport vehicle & pickup date.',
];

export default function SellerEnquiriesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'accepted' | 'declined'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [activeListing, setActiveListing] = useState<ListingItem | null>(null);
  const [activeBuyer, setActiveBuyer] = useState<UserProfile | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const messagesBoxRef = useRef<HTMLDivElement | null>(null);

  const reload = useCallback(async () => {
    if (!user) return;
    const list = await fetchEnquiriesForSellerAsync(user.id);
    setEnquiries(list);
    setSelectedId((prev) => prev || list[0]?.id || null);
  }, [user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        void reload();
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [reload]);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      reload(),
      new Promise((resolve) => window.setTimeout(resolve, 450)),
    ]);
    setRefreshing(false);
  };

  const pendingCount = enquiries.filter(
    (e) => e.status === 'pending' || e.status === 'sent'
  ).length;
  const acceptedCount = enquiries.filter((e) => e.status === 'accepted').length;

  const filtered =
    filter === 'all'
      ? enquiries
      : filter === 'pending'
        ? enquiries.filter((e) => e.status === 'pending' || e.status === 'sent')
        : enquiries.filter((e) => e.status === filter);

  const active = filtered.find((e) => e.id === selectedId) || filtered[0] || null;
  const buyerPhoneDigits = (activeBuyer?.phone || '').replace(/\D/g, '');

  useEffect(() => {
    if (!active || active.status !== 'accepted') {
      setActiveBuyer(null);
      return;
    }
    let cancelled = false;
    fetchUserByIdAsync(active.buyerId).then((profile) => {
      if (!cancelled) setActiveBuyer(profile);
    });
    return () => {
      cancelled = true;
    };
  }, [active?.id, active?.status, active?.buyerId]);

  useEffect(() => {
    const box = messagesBoxRef.current;
    if (!box) return;
    box.scrollTop = box.scrollHeight;
  }, [active?.id, active?.messages.length]);

  useEffect(() => {
    if (!active?.listingId) {
      setActiveListing(null);
      return;
    }
    let cancelled = false;
    fetchListingByIdAsync(active.listingId).then((item) => {
      if (!cancelled) setActiveListing(item);
    });
    return () => {
      cancelled = true;
    };
  }, [active?.listingId]);

  const handleDecision = async (status: 'accepted' | 'declined') => {
    if (!active || !user) return;
    await respondToEnquiryAsync(
      active.id,
      status,
      status === 'accepted'
        ? 'Accepted! Happy to coordinate pickup or sample inspection.'
        : 'Declined for now—thank you for reaching out.',
      user.name
    );
    await reload();
    showToast(`Enquiry ${status}.`, status === 'accepted' ? 'success' : 'info');
  };

  const handleMarkSold = async () => {
    if (!activeListing) return;
    await updateListingAsync(activeListing.id, { status: 'sold' });
    setActiveListing({ ...activeListing, status: 'sold' });
    showToast(`Marked "${activeListing.title}" as sold.`, 'success');
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !user || !replyText.trim()) return;
    await sendMessageAsync(active.id, 'seller', user.name, replyText);
    setReplyText('');
    await reload();
  };

  return (
    <>
      <div className={styles.pageHead}>
        <div className={styles.headCopy}>
          <span className="eyebrow">Seller Inbox</span>
          <h1 className="display-md">
            Incoming Buyer Requests ({enquiries.length})
          </h1>
          <p className={styles.muted}>
            {pendingCount} awaiting your response &bull; {acceptedCount} accepted
            for pickup
          </p>
        </div>

        <div
          className={styles.pillToggle}
          role="group"
          aria-label="Filter incoming requests by status"
        >
          {(['all', 'pending', 'accepted', 'declined'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              className={filter === tab ? styles.pillActive : ''}
              onClick={() => setFilter(tab)}
            >
              {tab === 'pending' ? `needs action (${pendingCount})` : tab}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={
            enquiries.length === 0
              ? 'No buyer requests yet'
              : `No ${filter} requests`
          }
          description={
            enquiries.length === 0
              ? 'When buyers request samples or pickup for your listed materials, their offers appear here.'
              : 'Switch tabs above to view other incoming buyer enquiries.'
          }
          action={
            enquiries.length === 0 ? (
              <Link href="/seller/add" className="btn btn--primary">
                Add a material listing
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className={styles.inboxSplit}>
          <div className={styles.threadList}>
            {filtered.map((enq) => {
              const needsAction = enq.status === 'pending' || enq.status === 'sent';
              return (
                <button
                  key={enq.id}
                  type="button"
                  onClick={() => setSelectedId(enq.id)}
                  className={`${styles.threadBtn} ${
                    active?.id === enq.id ? styles.threadBtnActive : ''
                  }`}
                >
                  <div className={styles.panelHead}>
                    <strong>
                      {enq.buyerName}
                      {enq.unreadForSeller ? ' •' : ''}
                    </strong>
                    <span className={`${styles.statusBadge} ${styles[`status_${enq.status}`]}`}>
                      {needsAction ? 'new request' : enq.status}
                    </span>
                  </div>
                  <span className={styles.muted}>
                    For: {enq.listingTitle}
                  </span>
                  <span className={styles.muted} style={{ fontSize: '0.82rem' }}>
                    Wants {enq.requestedQuantity} &bull; {enq.buyerCity}
                  </span>
                </button>
              );
            })}
          </div>

          {active && (
            <div className={styles.panel}>
              <div className={styles.panelHead}>
                <div>
                  <span className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <MapPin size={12} /> Buyer from {active.buyerCity || 'India'}
                  </span>
                  <h2 className="display-md" style={{ fontSize: '1.25rem' }}>
                    {active.buyerName} wants {active.requestedQuantity}
                  </h2>
                  <p className={styles.muted}>
                    Your listing: <strong>{active.listingTitle}</strong>
                    {activeListing && (
                      <>
                        {' '}
                        &bull; Available: {activeListing.quantity} {activeListing.unit} ({activeListing.status})
                      </>
                    )}
                  </p>
                </div>
                <div className={styles.inlineActionRow}>
                  {active.isDemo && <EvidenceBadge label="Sample data" tone="sample" />}
                  <Link
                    href={`/seller/items/${active.listingId}`}
                    className="btn btn--ghost"
                  >
                    <ExternalLink size={14} />
                    Edit lot
                  </Link>
                  <button
                    type="button"
                    className="btn btn--ghost refresh-icon-btn"
                    onClick={() => void handleManualRefresh()}
                    disabled={refreshing}
                    aria-label="Refresh messages"
                    title="Refresh messages"
                  >
                    <RefreshCw
                      size={16}
                      className={`refresh-icon ${refreshing ? 'is-refreshing' : ''}`}
                    />
                  </button>
                </div>
              </div>

              {(active.status === 'pending' || active.status === 'sent') && (
                <div
                  className={styles.disclaimerBox}
                  style={{
                    borderStyle: 'solid',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                  }}
                >
                  <span style={{ fontSize: '0.9rem' }}>
                    <strong>Respond to buyer:</strong> Accepting shares your contact details for pickup coordination.
                  </span>
                  <div className={styles.inlineActionRow}>
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() => void handleDecision('accepted')}
                    >
                      <Check size={16} />
                      Accept &amp; Unlock Contact
                    </button>
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={() => void handleDecision('declined')}
                    >
                      <X size={16} />
                      Decline
                    </button>
                  </div>
                </div>
              )}

              {active.status === 'accepted' && (
                <div className={styles.disclaimerBox} style={{ borderStyle: 'solid' }}>
                  <div className={styles.panelHead} style={{ marginBottom: '0.5rem' }}>
                    <span className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <CheckCircle2 size={13} /> Pickup / Inspection Accepted
                    </span>
                    {activeListing && activeListing.status !== 'sold' && (
                      <button
                        type="button"
                        className="btn btn--ghost"
                        onClick={() => void handleMarkSold()}
                      >
                        <PackageCheck size={15} />
                        Mark lot as sold
                      </button>
                    )}
                  </div>
                  {activeBuyer && (
                    <div
                      className={styles.inlineActionRow}
                      style={{ alignItems: 'center', justifyContent: 'space-between' }}
                    >
                      <div className={styles.inlineActionRow} style={{ gap: '1rem' }}>
                        {activeBuyer.phone && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                            <Phone size={14} /> <strong>{activeBuyer.phone}</strong>
                          </span>
                        )}
                        {activeBuyer.email && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                            <Mail size={14} /> <strong>{activeBuyer.email}</strong>
                          </span>
                        )}
                      </div>
                      {buyerPhoneDigits && (
                        <a
                          href={`https://wa.me/${buyerPhoneDigits}?text=${encodeURIComponent(
                            `Hi ${active.buyerName}, following up on your request for "${active.listingTitle}" on ByproductIQ.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn--primary"
                        >
                          <MessageCircle size={15} />
                          WhatsApp Buyer
                        </a>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className={styles.messagesBox} ref={messagesBoxRef}>
                {active.messages.map((msg) => {
                  const mine = msg.senderRole === 'seller';
                  return (
                    <div
                      key={msg.id}
                      className={`${styles.bubble} ${mine ? styles.bubbleMine : ''}`}
                    >
                      <div className={styles.bubbleMeta}>
                        <span>{mine ? 'You (Seller)' : `${msg.senderName} (Buyer)`}</span>
                        <span>{new Date(msg.timestamp).toLocaleDateString()}</span>
                      </div>
                      <p style={{ fontSize: '0.92rem' }}>{msg.text}</p>
                    </div>
                  );
                })}
              </div>

              <div className={styles.inlineActionRow} style={{ flexWrap: 'wrap', gap: '0.45rem' }}>
                {QUICK_REPLIES.map((tpl) => (
                  <button
                    key={tpl}
                    type="button"
                    className="btn btn--ghost"
                    style={{ fontSize: '0.78rem', padding: '0.35rem 0.65rem', minHeight: 32 }}
                    onClick={() => setReplyText(tpl)}
                  >
                    {tpl}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSendMessage} className={styles.inlineActionRow}>
                <input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Reply to buyer with pickup timings, sample availability, or price notes..."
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
                  Send Reply
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </>
  );
}
