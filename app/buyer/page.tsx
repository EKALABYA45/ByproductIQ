'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Bookmark, Compass, Inbox, Sparkles } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { StatTile } from '@/components/dashboard/StatTile';
import { ListingCard } from '@/components/cards/ListingCard';
import { EvidenceBadge } from '@/components/ui/EvidenceBadge';
import { AiIdeasDrawer } from '@/components/buyer/AiIdeasDrawer';
import {
  fetchListingsAsync,
  fetchSavedIdsAsync,
  getRecommendedForBuyer,
  toggleSaveAsync,
} from '@/src/services/listingService';
import { fetchEnquiriesForBuyerAsync } from '@/src/services/enquiryService';
import { getSavedReportsMap } from '@/src/services/aiService';
import type { EnquiryItem, ListingItem } from '@/src/types/domain';
import styles from '@/components/dashboard/dashboardPages.module.scss';

export default function BuyerOverviewPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [recommended, setRecommended] = useState<ListingItem[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [aiReportsCount, setAiReportsCount] = useState(0);
  const [drawerListing, setDrawerListing] = useState<ListingItem | null>(null);

  const reload = useCallback(async () => {
    if (!user) return;
    await fetchListingsAsync({ onlyActive: true });
    setRecommended(getRecommendedForBuyer(user));
    const [ids, buyerEnquiries] = await Promise.all([
      fetchSavedIdsAsync(user.id),
      fetchEnquiriesForBuyerAsync(user.id),
    ]);
    setSavedIds(ids);
    setEnquiries(buyerEnquiries);
    setAiReportsCount(Object.keys(getSavedReportsMap()).length);
  }, [user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleToggleSave = async (listingId: string) => {
    if (!user) return;
    const res = await toggleSaveAsync(user.id, listingId);
    setSavedIds(res.ids);
    showToast(res.saved ? 'Saved listing.' : 'Removed from saved.', 'info');
  };

  return (
    <>
      <div className={styles.pageHead}>
        <div className={styles.headCopy}>
          <span className="eyebrow">Buyer &amp; Maker Workspace</span>
          <h1 className="display-md">
            Welcome back, {user?.name?.split(' ')[0]} &mdash; build with real local feedstock.
          </h1>
          <p className={styles.muted}>
            Matched around your interests:{' '}
            <strong>{(user?.interests || []).join(', ') || 'All materials'}</strong>.
          </p>
        </div>

        <Link href="/buyer/browse" className="btn btn--strong">
          <Compass size={17} />
          Browse materials
        </Link>
      </div>

      <div className={styles.statsGrid}>
        <StatTile
          label="Saved"
          value={savedIds.length}
          hint="Shortlisted material lots"
          icon={<Bookmark size={18} />}
        />
        <StatTile
          label="Enquiries"
          value={enquiries.length}
          hint={`${enquiries.filter((e) => e.status === 'accepted').length} accepted`}
          icon={<Inbox size={18} />}
          accent="blue"
        />
        <StatTile
          label="AI reports"
          value={aiReportsCount || 8}
          hint="Available product idea scans"
          icon={<Sparkles size={18} />}
          accent="warm"
        />
        <StatTile
          label="New matches"
          value={recommended.length}
          hint="Based on interests & city"
          icon={<Compass size={18} />}
          accent="pop"
        />
      </div>

      <section className={styles.panel}>
        <div className={styles.panelHead}>
          <div>
            <span className="eyebrow">Deterministic Interest Match</span>
            <h2 className="display-md" style={{ fontSize: '1.25rem' }}>
              Recommended for you
            </h2>
          </div>
          <Link href="/buyer/browse" className="btn btn--ghost">
            Browse all batches
          </Link>
        </div>

        <div className={styles.cardsGrid}>
          {recommended.slice(0, 6).map((item) => (
            <ListingCard
              key={item.id}
              listing={item}
              isSaved={savedIds.includes(item.id)}
              onToggleSave={handleToggleSave}
              onOpenAiIdeas={(l) => setDrawerListing(l)}
            />
          ))}
        </div>
      </section>

      <section className={styles.panel}>
        <div className={styles.panelHead}>
          <h2 className="display-md" style={{ fontSize: '1.2rem' }}>
            Recent activity
          </h2>
          <Link href="/buyer/enquiries" className="eyebrow">
            All enquiries &rarr;
          </Link>
        </div>

        <div className={styles.listStack}>
          {enquiries.slice(0, 4).map((enq) => (
            <div key={enq.id} className={styles.listItem}>
              <div>
                <div className={styles.listItemTitle}>{enq.listingTitle}</div>
                <span className={styles.muted}>
                  Seller: {enq.sellerName} &bull; Requested: {enq.requestedQuantity}
                </span>
              </div>
              <div className={styles.inlineActionRow}>
                {enq.isDemo && <EvidenceBadge label="Sample data" tone="sample" />}
                <span className={`${styles.statusBadge} ${styles[`status_${enq.status}`]}`}>
                  {enq.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <AiIdeasDrawer
        listing={drawerListing}
        open={Boolean(drawerListing)}
        onClose={() => setDrawerListing(null)}
      />
    </>
  );
}
