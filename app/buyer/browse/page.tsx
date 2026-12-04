'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, RefreshCw, RotateCcw } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { ListingCard } from '@/components/cards/ListingCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { AiIdeasDrawer } from '@/components/buyer/AiIdeasDrawer';
import { CITIES, MATERIAL_CATEGORIES } from '@/src/data/materials';
import {
  fetchListingsAsync,
  fetchSavedIdsAsync,
  getListings,
  toggleSaveAsync,
} from '@/src/services/listingService';
import type { ListingItem } from '@/src/types/domain';
import styles from '@/components/dashboard/dashboardPages.module.scss';

const PAGE_SIZE = 9;

function BuyerBrowseClient() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState('all');
  const [city, setCity] = useState('all');
  const [condition, setCondition] = useState('all');
  const [minQty, setMinQty] = useState('');
  const [maxQty, setMaxQty] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [negotiableOnly, setNegotiableOnly] = useState(false);
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [drawerListing, setDrawerListing] = useState<ListingItem | null>(null);
  const [syncVersion, setSyncVersion] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      fetchListingsAsync({ onlyActive: true }),
      refreshSaved(),
      new Promise((resolve) => window.setTimeout(resolve, 450)),
    ]);
    setSyncVersion((v) => v + 1);
    setRefreshing(false);
    showToast('Listings refreshed.', 'info');
  };

  useEffect(() => {
    fetchListingsAsync({ onlyActive: true }).then(() => {
      setSyncVersion((v) => v + 1);
    });
  }, []);

  const refreshSaved = useCallback(async () => {
    if (!user) return;
    const ids = await fetchSavedIdsAsync(user.id);
    setSavedIds(ids);
  }, [user]);

  useEffect(() => {
    void refreshSaved();
  }, [refreshSaved]);

  const results = useMemo(() => {
    void syncVersion;
    return getListings({
      onlyActive: true,
      search,
      category,
      city,
      condition,
      minQty,
      maxQty,
      minPrice,
      maxPrice,
      negotiableOnly,
      sort,
    });
  }, [
    syncVersion,
    search,
    category,
    city,
    condition,
    minQty,
    maxQty,
    minPrice,
    maxPrice,
    negotiableOnly,
    sort,
  ]);

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = results.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleToggleSave = async (listingId: string) => {
    if (!user) return;
    const res = await toggleSaveAsync(user.id, listingId);
    setSavedIds(res.ids);
    showToast(res.saved ? 'Added to saved items.' : 'Removed from saved.', 'info');
  };

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setCity('all');
    setCondition('all');
    setMinQty('');
    setMaxQty('');
    setMinPrice('');
    setMaxPrice('');
    setNegotiableOnly(false);
    setSort('newest');
    setPage(1);
  };

  return (
    <>
      <div className={styles.pageHead}>
        <div className={styles.headCopy}>
          <span className="eyebrow">Material Marketplace</span>
          <h1 className="display-md">Browse Available Feedstock ({results.length})</h1>
          <p className={styles.muted}>
            Filter active byproduct lots across 12 cities. Open AI Ideas to test
            products and run your own unit-economics math.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--ghost refresh-icon-btn"
          onClick={() => void handleRefresh()}
          disabled={refreshing}
          aria-label="Refresh listings"
          title="Refresh listings"
        >
          <RefreshCw
            size={16}
            className={`refresh-icon ${refreshing ? 'is-refreshing' : ''}`}
          />
        </button>
      </div>

      <section className={styles.panel}>
        <div className={styles.toolbarGroup}>
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search material, keyword, or city..."
            style={{ flex: '1 1 220px' }}
          />

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
          >
            <option value="all">All categories</option>
            {MATERIAL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by city"
          >
            <option value="all">All cities</option>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={condition}
            onChange={(e) => {
              setCondition(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by condition"
          >
            <option value="all">Any condition</option>
            <option value="clean">Clean / Dry</option>
            <option value="rinsed">Rinsed / Washed</option>
            <option value="unused">Unused / New</option>
            <option value="used">Used / Scrap</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort listings"
          >
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="qty-desc">Quantity: High to Low</option>
          </select>
        </div>

        <div className={styles.toolbarGroup}>
          <input
            type="number"
            min="0"
            value={minQty}
            onChange={(e) => {
              setMinQty(e.target.value);
              setPage(1);
            }}
            placeholder="Min qty"
            style={{ width: 110 }}
          />
          <input
            type="number"
            min="0"
            value={maxQty}
            onChange={(e) => {
              setMaxQty(e.target.value);
              setPage(1);
            }}
            placeholder="Max qty"
            style={{ width: 110 }}
          />
          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            placeholder="Min Rs"
            style={{ width: 110 }}
          />
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            placeholder="Max Rs"
            style={{ width: 110 }}
          />

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', minHeight: 44, fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={negotiableOnly}
              onChange={(e) => {
                setNegotiableOnly(e.target.checked);
                setPage(1);
              }}
              style={{ width: 18, height: 18 }}
            />
            Negotiable only
          </label>

          <button type="button" className="btn btn--ghost" onClick={resetFilters}>
            <RotateCcw size={15} />
            Reset
          </button>
        </div>
      </section>

      {paged.length === 0 ? (
        <EmptyState
          title="No materials match your filters"
          description="Try broadening your city, price range, or quantity filters."
          action={
            <button type="button" className="btn btn--strong" onClick={resetFilters}>
              Clear all filters
            </button>
          }
        />
      ) : (
        <>
          <div className={styles.cardsGrid}>
            {paged.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                isSaved={savedIds.includes(item.id)}
                onToggleSave={handleToggleSave}
                onOpenAiIdeas={(l) => setDrawerListing(l)}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className={styles.panelHead} style={{ justifyContent: 'center', gap: '0.75rem' }}>
              <button
                type="button"
                className="btn btn--ghost"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={16} />
                Prev
              </button>
              <span className="eyebrow">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                className="btn btn--ghost"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}

      <AiIdeasDrawer
        listing={drawerListing}
        open={Boolean(drawerListing)}
        onClose={() => setDrawerListing(null)}
      />
    </>
  );
}

export default function BuyerBrowsePage() {
  return (
    <Suspense fallback={<div className={styles.muted}>Loading browse feed...</div>}>
      <BuyerBrowseClient />
    </Suspense>
  );
}
