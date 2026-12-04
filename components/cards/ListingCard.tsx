'use client';

import React from 'react';
import Link from 'next/link';
import { Heart, MapPin, Sparkles, ArrowRight } from 'lucide-react';
import { SmartImage } from '@/components/ui/SmartImage';
import { EvidenceBadge } from '@/components/ui/EvidenceBadge';
import { isAiGeneratedImage } from '@/src/data/aiImageNames';
import { resolveListingPhoto } from '@/src/data/listingPhotoResolver';
import type { ListingItem } from '@/src/types/domain';
import styles from './ListingCard.module.scss';

interface ListingCardProps {
  listing: ListingItem;
  isSaved?: boolean;
  onToggleSave?: (id: string) => void;
  onOpenAiIdeas?: (listing: ListingItem) => void;
  detailHref?: string;
}

export function ListingCard({
  listing,
  isSaved = false,
  onToggleSave,
  onOpenAiIdeas,
  detailHref,
}: ListingCardProps) {
  const href = detailHref || `/buyer/listing/${listing.id}`;
  const photoSrc = resolveListingPhoto(listing);
  const priceLabel = listing.openToOffers
    ? 'Open to offers'
    : listing.price === 0
      ? 'Free pickup'
      : `Rs ${listing.price} ${listing.priceUnit}`;

  return (
    <article className={styles.card}>
      <div className={styles.media}>
        <SmartImage
          src={photoSrc}
          alt={listing.title}
          gradient={listing.gradient}
          badgeText={listing.isDemo ? 'Sample data' : undefined}
          aiGenerated={isAiGeneratedImage(photoSrc)}
        />

        {onToggleSave && (
          <button
            type="button"
            className={`${styles.heartBtn} ${isSaved ? styles.heartSaved : ''}`}
            onClick={() => onToggleSave(listing.id)}
            aria-label={isSaved ? 'Remove from saved' : 'Save listing'}
            aria-pressed={isSaved}
          >
            <Heart size={18} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        )}
      </div>

      <div className={styles.body}>
        <div className={styles.metaTop}>
          <span className="eyebrow">{listing.category}</span>
          <span className={styles.cityTag}>
            <MapPin size={13} />
            {listing.city}
          </span>
        </div>

        <h3 className={styles.title}>{listing.title}</h3>

        <div className={styles.facts}>
          <span className={styles.factPill}>
            {listing.quantity} {listing.unit}
          </span>
          <span className={styles.factPill}>{listing.condition}</span>
          <span className={styles.factPill}>{priceLabel}</span>
          {listing.negotiable && (
            <EvidenceBadge label="Negotiable" tone="general" />
          )}
        </div>

        <div className={styles.actions}>
          {onOpenAiIdeas && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => onOpenAiIdeas(listing)}
              style={{ flex: 1 }}
            >
              <Sparkles size={16} />
              AI Ideas
            </button>
          )}
          <Link href={href} className="btn btn--ghost" style={{ flex: 1 }}>
            View more
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}
