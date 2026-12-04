'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  MapPin,
  RefreshCw,
  Send,
} from 'lucide-react';
import { useToast } from '@/components/providers/ToastProvider';
import { useChatListingContext } from '@/components/providers/ChatContextProvider';
import { IdeaCard } from '@/components/cards/IdeaCard';
import { EvidenceBadge } from '@/components/ui/EvidenceBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { SmartImage } from '@/components/ui/SmartImage';
import { isAiGeneratedImage } from '@/src/data/aiImageNames';
import { fetchListingByIdAsync, updateListingAsync } from '@/src/services/listingService';
import { resolveListingPhoto } from '@/src/data/listingPhotoResolver';
import { getListingById, updateListing } from '@/src/services/listingService';
import { analyse, getSavedReport } from '@/src/services/aiService';
import { createEnquiryAsync } from '@/src/services/enquiryService';
import type { AiAnalysisReport, ListingItem, UserProfile } from '@/src/types/domain';
import styles from '@/components/dashboard/dashboardPages.module.scss';

function SellerAiReportClient() {
  const params = useParams<{ id: string }>();
  const { showToast } = useToast();
  const { setActiveListingContext } = useChatListingContext();

  const [listing, setListing] = useState<ListingItem | null>(null);
  const [report, setReport] = useState<AiAnalysisReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [contactedBuyerIds, setContactedBuyerIds] = useState<string[]>([]);

  const runAnalysis = useCallback(async (target: ListingItem) => {
    setLoading(true);
    const result = await analyse(target);
    await updateListingAsync(target.id, { hasAiReport: true });
    setReport(result);
    setLoading(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchListingByIdAsync(params.id).then((found) => {
      if (cancelled) return;
      if (!found) {
        setLoading(false);
        return;
      }
      setListing(found);
      const cached = getSavedReport(found.id);
      if (cached) {
        setReport(cached);
        setLoading(false);
      } else {
        void runAnalysis(found);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [params.id, runAnalysis]);

  useEffect(() => {
    if (!listing) return;
    setActiveListingContext({
      name: listing.title,
      category: listing.category,
      quantity: listing.quantity,
      unit: listing.unit,
      city: listing.city,
    });
    return () => setActiveListingContext(null);
  }, [listing, setActiveListingContext]);

  const handleSendOutreach = async (buyer: UserProfile) => {
    if (!listing) return;
    await createEnquiryAsync({
      listing,
      buyer,
      requestedQuantity: `${listing.quantity} ${listing.unit}`,
      message: `Hi ${buyer.name}, we listed "${listing.title}" (${listing.quantity} ${listing.unit} in ${listing.city}) which matches your ${listing.category} interests. Let us know if you would like to inspect a sample.`,
      initiatorRole: 'seller',
    });
    setContactedBuyerIds((prev) => [...prev, buyer.id]);
    showToast(`Enquiry sent to ${buyer.name}!`, 'success');
  };

  if (!loading && !listing) {
    return (
      <div className={styles.panel}>
        <h1 className="display-md">Listing not found</h1>
        <Link href="/seller/items" className="btn btn--primary" style={{ alignSelf: 'flex-start' }}>
          Back to My Items
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className={styles.pageHead}>
        <div className={styles.headCopy}>
          <Link href="/seller/items" className="eyebrow">
            <ArrowLeft size={14} style={{ display: 'inline', marginRight: 4 }} />
            Back to My Items
          </Link>
          <h1 className="display-md">
            AI Possibility Report: {listing?.title || 'Loading...'}
          </h1>
        </div>

        {listing && (
          <button
            type="button"
            className="btn btn--ghost"
            disabled={loading}
            onClick={() => void runAnalysis(listing)}
          >
            {loading ? (
              <Loader2 size={16} className="refresh-icon is-refreshing" />
            ) : (
              <RefreshCw size={16} className="refresh-icon" />
            )}
            Re-analyse
          </button>
        )}
      </div>

      {loading || !report ? (
        <div className={styles.ideasGrid}>
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <>
          {listing && (
            <section className={styles.panel}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
                <div
                  style={{
                    width: 160,
                    aspectRatio: '4 / 3',
                    borderRadius: 12,
                    overflow: 'hidden',
                    border: '2px solid var(--border)',
                    flexShrink: 0,
                  }}
                >
                  <SmartImage
                    src={resolveListingPhoto(listing)}
                    alt={listing.title}
                    gradient={listing.gradient}
                    badgeText={listing.isDemo ? 'Sample data' : undefined}
                    aiGenerated={isAiGeneratedImage(resolveListingPhoto(listing))}
                    sizes="160px"
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1, minWidth: 200 }}>
                  <span className="eyebrow">
                    {listing.category} &bull; {listing.city}
                  </span>
                  <strong className="display-md" style={{ fontSize: '1.18rem' }}>
                    {listing.materialName}
                  </strong>
                  <p className={styles.muted}>
                    {listing.quantity} {listing.unit} &bull; {listing.condition} &bull; {listing.frequency}
                  </p>
                </div>
              </div>
            </section>
          )}

          {report.isHazardous ? (
            <div className={styles.safetyBanner} role="alert">
              <AlertTriangle size={22} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.25rem' }}>
                  <EvidenceBadge label="Safety first" tone="safety" />
                  <strong>Authorised Recycler / Safe Handover Preferred</strong>
                </div>
                <p style={{ fontSize: '0.92rem' }}>{report.safetyBanner}</p>
              </div>
            </div>
          ) : (
            <div className={styles.safetyTipsAmber} role="note">
              <EvidenceBadge label="Safety tips" tone="sample" />
              <span>{report.safetyBanner}</span>
            </div>
          )}

          {/* (a) What this can become */}
          <section className={styles.panel}>
            <div className={styles.panelHead}>
              <div>
                <span className="eyebrow">Section A</span>
                <h2 className="display-md" style={{ fontSize: '1.3rem' }}>
                  What this can become ({report.ideas.length} ideas)
                </h2>
              </div>
              <EvidenceBadge label="AI-suggested, verify before use" tone="ai" />
            </div>

            <div className={styles.ideasGrid}>
              {report.ideas.map((idea) => (
                <IdeaCard key={idea.title} idea={idea} />
              ))}
            </div>
          </section>

          {/* (b) Registered buyers who may want this */}
          <section className={styles.panel}>
            <div className={styles.panelHead}>
              <div>
                <span className="eyebrow">Section B &bull; Deterministic Match</span>
                <h2 className="display-md" style={{ fontSize: '1.3rem' }}>
                  Registered buyers who may want this
                </h2>
                <p className={styles.muted}>
                  Matched strictly from buyer records by category interest first,
                  then city ({listing?.city}).
                </p>
              </div>
            </div>

            {report.matchedBuyers.length === 0 ? (
              <EmptyState
                title="No registered buyers matched yet"
                description="No buyer profiles currently list this material category in their interests. Your listing remains visible in Buyer Browse."
              />
            ) : (
              <div className={styles.listStack}>
                {report.matchedBuyers.map((buyer) => {
                  const sent = contactedBuyerIds.includes(buyer.id);
                  return (
                    <div key={buyer.id} className={styles.listItem}>
                      <div>
                        <div className={styles.inlineActionRow} style={{ alignItems: 'center', marginBottom: '0.2rem' }}>
                          <span className={styles.listItemTitle}>{buyer.name}</span>
                          {buyer.isDemo && <EvidenceBadge label="Sample data" tone="sample" />}
                        </div>
                        <p className={styles.muted}>
                          <MapPin size={13} style={{ display: 'inline', marginRight: 4 }} />
                          {buyer.city} &bull; {buyer.buyerType} &bull; {buyer.matchReason}
                        </p>
                      </div>

                      <button
                        type="button"
                        className="btn btn--primary"
                        disabled={sent}
                        onClick={() => handleSendOutreach(buyer)}
                      >
                        <Send size={15} />
                        {sent ? 'Enquiry sent' : 'Send enquiry'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* (c) Buyer types who commonly use this */}
          <section className={styles.panel}>
            <div className={styles.panelHead}>
              <div>
                <span className="eyebrow">Section C</span>
                <h2 className="display-md" style={{ fontSize: '1.25rem' }}>
                  Buyer types who commonly use this
                </h2>
              </div>
              <EvidenceBadge label="General suggestion" tone="general" />
            </div>

            <div className={styles.suggestionChips}>
              {report.commonBuyerTypes.map((bt) => (
                <span key={bt.label} className={styles.suggestionChip}>
                  {bt.label} &bull; {bt.badge}
                </span>
              ))}
            </div>
          </section>

          {/* (d) Disclaimer */}
          <div className={styles.disclaimerBox} role="note">
            <strong>Disclaimer:</strong> {report.disclaimer}
          </div>
        </>
      )}
    </>
  );
}

export default function SellerAiReportPage() {
  return (
    <Suspense fallback={<div className={styles.muted}>Loading AI report...</div>}>
      <SellerAiReportClient />
    </Suspense>
  );
}
