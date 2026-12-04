'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Compass } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { ListingCard } from '@/components/cards/ListingCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { AiIdeasDrawer } from '@/components/buyer/AiIdeasDrawer';
import {
  fetchSavedIdsAsync,
  fetchSavedListingsAsync,
  toggleSaveAsync,
} from '@/src/services/listingService';
import type { ListingItem } from '@/src/types/domain';
import styles from '@/components/dashboard/dashboardPages.module.scss';

export default function BuyerSavedPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [savedItems, setSavedItems] = useState<ListingItem[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [drawerListing, setDrawerListing] = useState<ListingItem | null>(null);

  const reload = useCallback(async () => {
    if (!user) return;
    const [items, ids] = await Promise.all([
      fetchSavedListingsAsync(user.id),
      fetchSavedIdsAsync(user.id),
    ]);
    setSavedItems(items);
    setSavedIds(ids);
  }, [user]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleToggleSave = async (listingId: string) => {
    if (!user) return;
    const res = await toggleSaveAsync(user.id, listingId);
    await reload();
    showToast(res.saved ? 'Saved.' : 'Removed from saved.', 'info');
  };

  return (
    <>
      <div className={styles.pageHead}>
        <div className={styles.headCopy}>
          <span className="eyebrow">Shortlist</span>
          <h1 className="display-md">Saved Material Lots ({savedItems.length})</h1>
        </div>
        <Link href="/buyer/browse" className="btn btn--strong">
          <Compass size={16} />
          Browse more
        </Link>
      </div>

      {savedItems.length === 0 ? (
        <EmptyState
          title="No saved listings yet"
          description="Tap the heart icon on any material card while browsing to shortlist it for unit-economics testing."
          action={
            <Link href="/buyer/browse" className="btn btn--strong">
              Explore listings
            </Link>
          }
        />
      ) : (
        <div className={styles.cardsGrid}>
          {savedItems.map((item) => (
            <ListingCard
              key={item.id}
              listing={item}
              isSaved={savedIds.includes(item.id)}
              onToggleSave={handleToggleSave}
              onOpenAiIdeas={(l) => setDrawerListing(l)}
            />
          ))}
        </div>
      )}

      <AiIdeasDrawer
        listing={drawerListing}
        open={Boolean(drawerListing)}
        onClose={() => setDrawerListing(null)}
      />
    </>
  );
}
