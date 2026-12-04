'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Inbox,
  Package,
  PlusCircle,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { StatTile } from '@/components/dashboard/StatTile';
import { EvidenceBadge } from '@/components/ui/EvidenceBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { fetchListingsBySellerAsync, getListingsBySeller } from '@/src/services/listingService';
import {
  fetchEnquiriesForSellerAsync,
  getEnquiriesForSeller,
  getEnquiryCountsByListing,
} from '@/src/services/enquiryService';
import { getSavedReportsMap } from '@/src/services/aiService';
import styles from '@/components/dashboard/dashboardPages.module.scss';

export default function SellerOverviewPage() {
  const { user } = useAuth();
  const [syncVersion, setSyncVersion] = useState(0);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      fetchListingsBySellerAsync(user.id),
      fetchEnquiriesForSellerAsync(user.id),
    ]).then(() => {
      setSyncVersion((v) => v + 1);
    });
  }, [user]);

  const { items, enquiries, countsMap, aiReportCount } = useMemo(() => {
    void syncVersion;
    if (!user) {
      return { items: [], enquiries: [], countsMap: {}, aiReportCount: 0 };
    }
    const sellerItems = getListingsBySeller(user.id);
    const sellerEnquiries = getEnquiriesForSeller(user.id);
    const counts = getEnquiryCountsByListing(user.id);
    const savedReports = getSavedReportsMap();
    const reportTotal = sellerItems.filter(
      (i) => i.hasAiReport || Boolean(savedReports[i.id])
    ).length;

    return {
      items: sellerItems,
      enquiries: sellerEnquiries,
      countsMap: counts,
      aiReportCount: reportTotal,
    };
  }, [user]);

  const activeCount = items.filter((i) => i.status === 'active').length;
  const maxChartCount = Math.max(
    1,
    ...items.map((item) => countsMap[item.id] || 0)
  );

  return (
    <>
      <div className={styles.pageHead}>
        <div className={styles.headCopy}>
          <span className="eyebrow">Seller Workspace</span>
          <h1 className="display-md">Hey {user?.name?.split(' ')[0]}, turn scraps into signal.</h1>
          <p className={styles.muted}>
            Track your listed byproducts, inspect incoming buyer requests, and
            run AI possibility reports.
          </p>
        </div>

        <Link href="/seller/add" className="btn btn--primary">
          <PlusCircle size={18} />
          Add item
        </Link>
      </div>

      <div className={styles.statsGrid}>
        <StatTile
          label="My items"
          value={items.length}
          hint="Total byproduct lots listed"
          icon={<Package size={18} />}
        />
        <StatTile
          label="Active"
          value={activeCount}
          hint="Live in buyer browse"
          icon={<CheckCircle2 size={18} />}
          accent="warm"
        />
        <StatTile
          label="Enquiries"
          value={enquiries.length}
          hint={`${enquiries.filter((e) => e.status === 'pending' || e.status === 'sent').length} awaiting reply`}
          icon={<Inbox size={18} />}
          accent="pop"
        />
        <StatTile
          label="AI reports"
          value={aiReportCount}
          hint="Idea & safety scans generated"
          icon={<Sparkles size={18} />}
          accent="blue"
        />
      </div>

      <div className={styles.twoCol}>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <div>
              <span className="eyebrow">Activity chart</span>
              <h2 className="display-md" style={{ fontSize: '1.2rem' }}>
                Enquiries per item
              </h2>
            </div>
            <Link href="/seller/items" className="btn btn--ghost">
              Manage items
            </Link>
          </div>

          {items.length === 0 ? (
            <EmptyState
              title="No items listed yet"
              description="Add your first material batch to start collecting AI product ideas and buyer enquiries."
              action={
                <Link href="/seller/add" className="btn btn--primary">
                  Add your first item
                </Link>
              }
            />
          ) : (
            <div className={styles.chartList}>
              {items.slice(0, 6).map((item) => {
                const count = countsMap[item.id] || 0;
                const widthPct = Math.round((count / maxChartCount) * 100);
                return (
                  <div key={item.id} className={styles.chartRow}>
                    <div className={styles.chartLabel}>
                      <span>{item.title}</span>
                      <span>
                        {count} {count === 1 ? 'enquiry' : 'enquiries'}
                      </span>
                    </div>
                    <div className={styles.chartTrack} aria-hidden="true">
                      <div
                        className={styles.chartFill}
                        style={{ width: `${Math.max(count > 0 ? 14 : 4, widthPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <aside className={styles.tipCard}>
          <span className="sticker sticker--yellow">NO CAP TIP</span>
          <h2 className="display-md" style={{ fontSize: '1.25rem' }}>
            Clean pics + real condition notes hit different.
          </h2>
          <p style={{ fontSize: '0.94rem' }}>
            Buyers ghost vague listings—add dry/clean status, approximate
            dimensions, and whether your batch repeats weekly. Zero fluff, faster
            pickups.
          </p>
          <Link href="/seller/add" className="btn btn--strong">
            Upload a batch now <ArrowRight size={16} />
          </Link>
        </aside>
      </div>

      <div className={styles.equalTwoCol}>
        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2 className="display-md" style={{ fontSize: '1.2rem' }}>
              Recent items
            </h2>
            <Link href="/seller/items" className="eyebrow">
              View all &rarr;
            </Link>
          </div>

          {items.length === 0 ? (
            <p className={styles.muted}>No items yet.</p>
          ) : (
            <div className={styles.listStack}>
              {items.slice(0, 4).map((item) => (
                <div key={item.id} className={styles.listItem}>
                  <div>
                    <div className={styles.listItemTitle}>{item.title}</div>
                    <span className={styles.muted}>
                      {item.quantity} {item.unit} &bull; {item.city}
                    </span>
                  </div>
                  <div className={styles.inlineActionRow}>
                    {item.isDemo && <EvidenceBadge label="Sample data" tone="sample" />}
                    <span className={`${styles.statusBadge} ${styles[`status_${item.status}`]}`}>
                      {item.status}
                    </span>
                    <Link href={`/seller/items/${item.id}/report`} className="btn btn--ghost">
                      AI Report
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHead}>
            <h2 className="display-md" style={{ fontSize: '1.2rem' }}>
              Recent enquiries
            </h2>
            <Link href="/seller/enquiries" className="eyebrow">
              Open inbox &rarr;
            </Link>
          </div>

          {enquiries.length === 0 ? (
            <p className={styles.muted}>No buyer enquiries yet.</p>
          ) : (
            <div className={styles.listStack}>
              {enquiries.slice(0, 4).map((enq) => (
                <div key={enq.id} className={styles.listItem}>
                  <div>
                    <div className={styles.listItemTitle}>
                      {enq.buyerName} ({enq.buyerCity})
                    </div>
                    <span className={styles.muted}>
                      {enq.listingTitle} &bull; {enq.requestedQuantity}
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
          )}
        </section>
      </div>
    </>
  );
}
