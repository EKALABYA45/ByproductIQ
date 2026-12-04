'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { LayoutGrid, List, PlusCircle, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { SmartImage } from '@/components/ui/SmartImage';
import { DataTable, DataColumn } from '@/components/dashboard/DataTable';
import { isAiGeneratedImage } from '@/src/data/aiImageNames';
import { resolveListingPhoto } from '@/src/data/listingPhotoResolver';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { EvidenceBadge } from '@/components/ui/EvidenceBadge';
import {
  deleteListing,
  getListingsBySeller,
  updateListing,
} from '@/src/services/listingService';
import type { ListingItem } from '@/src/types/domain';
import styles from '@/components/dashboard/dashboardPages.module.scss';

function SellerItemsClient() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const searchParams = useSearchParams();

  const [items, setItems] = useState<ListingItem[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<ListingItem | null>(null);

  const reload = useCallback(() => {
    if (!user) return;
    setItems(getListingsBySeller(user.id));
  }, [user]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(reload);
    return () => window.cancelAnimationFrame(frame);
  }, [reload]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.materialName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q)
      );
    });
  }, [items, search, statusFilter]);

  const handleStatusChange = (item: ListingItem, nextStatus: 'active' | 'paused' | 'sold') => {
    updateListing(item.id, { status: nextStatus });
    reload();
    showToast(`Marked "${item.title}" as ${nextStatus}.`, 'success');
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteListing(deleteTarget.id);
    setDeleteTarget(null);
    reload();
    showToast('Listing deleted.', 'info');
  };

  const columns: DataColumn<ListingItem>[] = [
    {
      key: 'title',
      header: 'Material',
      render: (row) => (
        <div>
          <strong>{row.title}</strong>
          <div className={styles.muted}>{row.category}</div>
        </div>
      ),
    },
    {
      key: 'qty',
      header: 'Quantity',
      render: (row) => `${row.quantity} ${row.unit}`,
    },
    {
      key: 'city',
      header: 'City',
      render: (row) => row.city,
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <span className={`${styles.statusBadge} ${styles[`status_${row.status}`]}`}>
          {row.status}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className={styles.inlineActionRow}>
          <Link href={`/seller/items/${row.id}`} className="btn btn--ghost">
            Edit
          </Link>
          <Link href={`/seller/items/${row.id}/report`} className="btn btn--primary">
            AI Report
          </Link>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => setDeleteTarget(row)}
            aria-label={`Delete ${row.title}`}
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className={styles.pageHead}>
        <div className={styles.headCopy}>
          <span className="eyebrow">Inventory</span>
          <h1 className="display-md">My Listed Materials</h1>
        </div>
        <Link href="/seller/add" className="btn btn--primary">
          <PlusCircle size={17} />
          Add item
        </Link>
      </div>

      <div className={styles.toolbar}>
        <div className={styles.toolbarGroup}>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search items..."
            aria-label="Search my items"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="sold">Sold</option>
          </select>
        </div>

        <div className={styles.pillToggle} role="group" aria-label="View mode">
          <button
            type="button"
            className={viewMode === 'grid' ? styles.pillActive : ''}
            onClick={() => setViewMode('grid')}
          >
            <LayoutGrid size={15} style={{ display: 'inline', marginRight: 4 }} />
            Grid
          </button>
          <button
            type="button"
            className={viewMode === 'list' ? styles.pillActive : ''}
            onClick={() => setViewMode('list')}
          >
            <List size={15} style={{ display: 'inline', marginRight: 4 }} />
            List
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching items"
          description="Try clearing your search or status filter, or add a new material batch."
          action={
            <Link href="/seller/add" className="btn btn--primary">
              Add new item
            </Link>
          }
        />
      ) : viewMode === 'list' ? (
        <DataTable rows={filtered} columns={columns} getRowKey={(r) => r.id} />
      ) : (
        <div className={styles.cardsGrid}>
          {filtered.map((item) => {
            const photoSrc = resolveListingPhoto(item);
            return (
            <article key={item.id} className={styles.panel} style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ aspectRatio: '16 / 9', borderBottom: '2px solid var(--border)' }}>
                <SmartImage
                  src={photoSrc}
                  alt={item.title}
                  gradient={item.gradient}
                  badgeText={item.isDemo ? 'Sample data' : undefined}
                  aiGenerated={isAiGeneratedImage(photoSrc)}
                />
              </div>

              <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', flex: 1 }}>
                <div className={styles.panelHead}>
                  <span className="eyebrow">{item.category}</span>
                  <span className={`${styles.statusBadge} ${styles[`status_${item.status}`]}`}>
                    {item.status}
                  </span>
                </div>

                <h2 className={styles.listItemTitle} style={{ fontSize: '1.12rem' }}>
                  {item.title}
                </h2>
                <p className={styles.muted}>
                  {item.quantity} {item.unit} &bull; {item.city} &bull;{' '}
                  {item.openToOffers ? 'Open to offers' : `Rs ${item.price} ${item.priceUnit}`}
                </p>

                {item.negotiable && <EvidenceBadge label="Negotiable" tone="general" />}

                <div className={styles.inlineActionRow} style={{ marginTop: 'auto', paddingTop: '0.4rem' }}>
                  <Link href={`/seller/items/${item.id}`} className="btn btn--ghost">
                    Edit
                  </Link>
                  <Link href={`/seller/items/${item.id}/report`} className="btn btn--primary">
                    <Sparkles size={15} />
                    Re-analyse
                  </Link>
                  {item.status !== 'paused' ? (
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={() => handleStatusChange(item, 'paused')}
                    >
                      Pause
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={() => handleStatusChange(item, 'active')}
                    >
                      Resume
                    </button>
                  )}
                  {item.status !== 'sold' && (
                    <button
                      type="button"
                      className="btn btn--ghost"
                      onClick={() => handleStatusChange(item, 'sold')}
                    >
                      Mark sold
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete ${item.title}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete this listing?"
        subtitle={deleteTarget?.title}
      >
        <p className={styles.muted}>
          This removes the material listing from your workspace and buyer search.
        </p>
        <div className={styles.inlineActionRow} style={{ justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => setDeleteTarget(null)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn--strong"
            onClick={confirmDelete}
          >
            Confirm delete
          </button>
        </div>
      </Modal>
    </>
  );
}

export default function SellerItemsPage() {
  return (
    <Suspense fallback={<div className={styles.muted}>Loading items...</div>}>
      <SellerItemsClient />
    </Suspense>
  );
}
