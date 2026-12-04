'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Heart,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { useChatListingContext } from '@/components/providers/ChatContextProvider';
import { SmartImage } from '@/components/ui/SmartImage';
import { EvidenceBadge } from '@/components/ui/EvidenceBadge';
import { isAiGeneratedImage } from '@/src/data/aiImageNames';
import { resolveListingPhoto } from '@/src/data/listingPhotoResolver';
import { Modal } from '@/components/ui/Modal';
import { FormField } from '@/components/ui/FormField';
import { AiIdeasDrawer } from '@/components/buyer/AiIdeasDrawer';
import {
  fetchListingByIdAsync,
  fetchSavedIdsAsync,
  toggleSaveAsync,
} from '@/src/services/listingService';
import { fetchUserByIdAsync } from '@/src/services/authService';
import {
  createEnquiryAsync,
  fetchEnquiriesForBuyerAsync,
} from '@/src/services/enquiryService';
import type { ListingItem, UserProfile } from '@/src/types/domain';
import styles from '@/components/dashboard/dashboardPages.module.scss';

function BuyerListingDetailClient() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, role } = useAuth();
  const { showToast } = useToast();
  const { setActiveListingContext } = useChatListingContext();

  const [listing, setListing] = useState<ListingItem | null>(null);
  const [seller, setSeller] = useState<UserProfile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [activePhoto, setActivePhoto] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [reqQty, setReqQty] = useState('');
  const [message, setMessage] = useState('');
  const [hasAcceptedEnquiry, setHasAcceptedEnquiry] = useState(false);

  const loadData = useCallback(async () => {
    const found = await fetchListingByIdAsync(params.id);
    if (found) {
      setListing(found);
      const sellerProfile = await fetchUserByIdAsync(found.sellerId);
      setSeller(sellerProfile);
      setReqQty(`${found.quantity} ${found.unit}`);
      if (user) {
        const [savedList, buyerEnquiries] = await Promise.all([
          fetchSavedIdsAsync(user.id),
          fetchEnquiriesForBuyerAsync(user.id),
        ]);
        setIsSaved(savedList.includes(found.id));
        setHasAcceptedEnquiry(
          buyerEnquiries.some(
            (e) => e.listingId === found.id && e.status === 'accepted'
          )
        );
      }
    }
    setLoaded(true);
  }, [params.id, user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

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

  if (!loaded) {
    return <p className={styles.muted}>Loading listing details...</p>;
  }

  if (!listing) {
    return (
      <div className={styles.panel}>
        <h1 className="display-md">Listing not found</h1>
        <Link href="/buyer/browse" className="btn btn--strong" style={{ alignSelf: 'flex-start' }}>
          Back to Browse
        </Link>
      </div>
    );
  }

  const handleToggleSave = async () => {
    if (!user) return;
    const res = await toggleSaveAsync(user.id, listing.id);
    setIsSaved(res.saved);
    showToast(res.saved ? 'Saved listing.' : 'Removed from saved.', 'info');
  };

  const handleSendEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !message.trim()) return;
    try {
      await createEnquiryAsync({
        listing,
        buyer: user,
        requestedQuantity: reqQty.trim() || `${listing.quantity} ${listing.unit}`,
        message: message.trim(),
        initiatorRole: 'buyer',
      });
      setEnquiryOpen(false);
      setMessage('');
      showToast('Enquiry sent to seller!', 'success');
      router.push('/buyer/enquiries');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to send enquiry.',
        'error'
      );
    }
  };

  const resolvedFallback = resolveListingPhoto(listing);
  const photos = listing.photos?.length ? listing.photos : [resolvedFallback];
  const priceText = listing.openToOffers
    ? 'Open to offers'
    : listing.price === 0
      ? 'Free pickup'
      : `Rs ${listing.price} ${listing.priceUnit}`;

  const phoneDigits = (seller?.phone || '+91 90000 00000').replace(/\D/g, '');
  const whatsappUrl = `https://wa.me/${phoneDigits}?text=${encodeURIComponent(
    `Hi ${listing.sellerName}, I saw your "${listing.title}" listing on ByproductIQ.`
  )}`;

  return (
    <>
      <div className={styles.pageHead}>
        <div className={styles.headCopy}>
          <Link href="/buyer/browse" className="eyebrow">
            <ArrowLeft size={14} style={{ display: 'inline', marginRight: 4 }} />
            Back to Browse
          </Link>
          <h1 className="display-md">{listing.title}</h1>
        </div>

        <div className={styles.headActions}>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={handleToggleSave}
          >
            <Heart size={16} fill={isSaved ? 'currentColor' : 'none'} />
            {isSaved ? 'Saved' : 'Save'}
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setDrawerOpen(true)}
          >
            <Sparkles size={16} />
            AI Ideas &amp; Calculator
          </button>
          <button
            type="button"
            className="btn btn--strong"
            onClick={() => setEnquiryOpen(true)}
          >
            <Send size={16} />
            Send enquiry
          </button>
        </div>
      </div>

      <div className={styles.twoCol}>
        <div className={styles.panel}>
          <div
            style={{
              aspectRatio: '16 / 10',
              borderRadius: 14,
              overflow: 'hidden',
              border: '2px solid var(--border)',
            }}
          >
            <SmartImage
              src={photos[activePhoto]}
              alt={listing.title}
              gradient={listing.gradient}
              badgeText={listing.isDemo ? 'Sample data' : undefined}
              aiGenerated={isAiGeneratedImage(photos[activePhoto])}
              sizes="(max-width: 1024px) 95vw, 55vw"
            />
          </div>

          {photos.length > 1 && (
            <div className={styles.inlineActionRow}>
              {photos.map((src, idx) => (
                <button
                  key={`${idx}-${src?.slice(0, 18)}`}
                  type="button"
                  onClick={() => setActivePhoto(idx)}
                  style={{
                    width: 72,
                    height: 54,
                    borderRadius: 10,
                    overflow: 'hidden',
                    border:
                      activePhoto === idx
                        ? '3px solid var(--accent-strong)'
                        : '2px solid var(--border)',
                    padding: 0,
                  }}
                >
                  <SmartImage src={src} alt={`Thumbnail ${idx + 1}`} gradient={listing.gradient} />
                </button>
              ))}
            </div>
          )}

          <div>
            <span className="eyebrow">Description</span>
            <p style={{ marginTop: '0.35rem', lineHeight: 1.6 }}>{listing.description}</p>
          </div>

          <div className={styles.equalTwoCol}>
            <div className={styles.listItem}>
              <span>Condition</span>
              <strong>{listing.condition}</strong>
            </div>
            <div className={styles.listItem}>
              <span>Availability</span>
              <strong>{listing.frequency}</strong>
            </div>
            <div className={styles.listItem}>
              <span>Batch Size</span>
              <strong>
                {listing.quantity} {listing.unit}
              </strong>
            </div>
            <div className={styles.listItem}>
              <span>Asking Offer</span>
              <strong>{priceText}</strong>
            </div>
          </div>

          {listing.negotiableTerms && (
            <div className={styles.disclaimerBox}>
              <strong>Negotiable terms:</strong> {listing.negotiableTerms}
            </div>
          )}
        </div>

        <aside className={styles.listStack}>
          <div className={styles.panel}>
            <div className={styles.panelHead}>
              <span className="eyebrow">Seller Information</span>
              {listing.isDemo && <EvidenceBadge label="Sample data" tone="sample" />}
            </div>
            <h2 className="display-md" style={{ fontSize: '1.25rem' }}>
              {listing.sellerName}
            </h2>
            <p className={styles.muted}>
              <MapPin size={14} style={{ display: 'inline', marginRight: 4 }} />
              {listing.city}
              {seller?.organizationName ? ` • ${seller.organizationName}` : ''}
            </p>
          </div>

          {user && role === 'buyer' && (
            <div className={styles.panel}>
              <div className={styles.panelHead}>
                <span className="eyebrow">Contact Details</span>
                <EvidenceBadge label="Logged-in buyer only" tone="general" />
              </div>

              <div className={styles.listStack}>
                <div className={styles.listItem}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Phone size={15} /> Phone
                  </span>
                  <strong>
                    {seller?.showPhone === false && !hasAcceptedEnquiry
                      ? 'Hidden until enquiry accepted'
                      : seller?.phone || 'Not provided'}
                  </strong>
                </div>

                <div className={styles.listItem}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Mail size={15} /> Email
                  </span>
                  <strong>{seller?.email || 'Not provided'}</strong>
                </div>
              </div>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--primary"
              >
                <MessageCircle size={17} />
                Message on WhatsApp
              </a>
            </div>
          )}
        </aside>
      </div>

      <Modal
        open={enquiryOpen}
        onClose={() => setEnquiryOpen(false)}
        title="Send Enquiry to Seller"
        subtitle={listing.title}
      >
        <form onSubmit={handleSendEnquiry} className={styles.listStack}>
          <FormField label="Requested Quantity" htmlFor="enq-qty" required>
            <input
              id="enq-qty"
              value={reqQty}
              onChange={(e) => setReqQty(e.target.value)}
            />
          </FormField>

          <FormField label="Your Message" htmlFor="enq-msg" required>
            <textarea
              id="enq-msg"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Introduce what you plan to make, ask about inspection or pickup dates..."
              required
            />
          </FormField>

          <div className={styles.inlineActionRow} style={{ justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setEnquiryOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn--strong">
              <Send size={15} />
              Send enquiry
            </button>
          </div>
        </form>
      </Modal>

      <AiIdeasDrawer
        listing={listing}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </>
  );
}

export default function BuyerListingDetailPage() {
  return (
    <Suspense fallback={<div className={styles.muted}>Loading listing...</div>}>
      <BuyerListingDetailClient />
    </Suspense>
  );
}
