'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Save, Sparkles } from 'lucide-react';
import { useToast } from '@/components/providers/ToastProvider';
import { FormField } from '@/components/ui/FormField';
import { SmartImage } from '@/components/ui/SmartImage';
import { isAiGeneratedImage } from '@/src/data/aiImageNames';
import { resolveListingPhoto } from '@/src/data/listingPhotoResolver';
import { CITIES, MATERIAL_CATEGORIES } from '@/src/data/materials';
import { fetchListingByIdAsync, updateListingAsync } from '@/src/services/listingService';
import type { ListingItem } from '@/src/types/domain';
import styles from '@/components/dashboard/dashboardPages.module.scss';

function SellerItemDetailClient() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { showToast } = useToast();

  const [item, setItem] = useState<ListingItem | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('');
  const [city, setCity] = useState('');
  const [price, setPrice] = useState('');
  const [negotiable, setNegotiable] = useState(true);
  const [negotiableTerms, setNegotiableTerms] = useState('');
  const [status, setStatus] = useState<'active' | 'paused' | 'sold'>('active');

  useEffect(() => {
    let cancelled = false;
    fetchListingByIdAsync(params.id).then((found) => {
      if (cancelled) return;
      if (found) {
        setItem(found);
        setTitle(found.title);
        setCategory(found.category);
        setDescription(found.description);
        setQuantity(String(found.quantity));
        setCity(found.city);
        setPrice(String(found.price));
        setNegotiable(found.negotiable);
        setNegotiableTerms(found.negotiableTerms);
        setStatus(found.status);
      }
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [params.id]);

  if (!loaded) {
    return <p className={styles.muted}>Loading listing...</p>;
  }

  if (!item) {
    return (
      <div className={styles.panel}>
        <h1 className="display-md">Listing not found</h1>
        <Link href="/seller/items" className="btn btn--primary" style={{ alignSelf: 'flex-start' }}>
          Back to My Items
        </Link>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateListingAsync(item.id, {
        title: title.trim() || item.title,
        category,
        description,
        quantity: Number(quantity) || item.quantity,
        city,
        price: Number(price) || 0,
        negotiable,
        negotiableTerms,
        status,
      });
      if (updated) {
        setItem(updated);
        showToast('Listing updated.', 'success');
        router.push('/seller/items');
      } else {
        showToast('Could not update listing.', 'error');
      }
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not update listing.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className={styles.pageHead}>
        <div className={styles.headCopy}>
          <Link href="/seller/items" className="eyebrow">
            <ArrowLeft size={14} style={{ display: 'inline', marginRight: 4 }} />
            Back to My Items
          </Link>
          <h1 className="display-md">{item.title}</h1>
        </div>
        <Link href={`/seller/items/${item.id}/report`} className="btn btn--primary">
          <Sparkles size={16} />
          View AI Report
        </Link>
      </div>

      <div className={styles.twoCol}>
        <form className={styles.panel} onSubmit={handleSave}>
          <FormField label="Listing Title" htmlFor="edit-title" required>
            <input
              id="edit-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </FormField>

          <div className={styles.equalTwoCol}>
            <FormField label="Category" htmlFor="edit-cat">
              <select
                id="edit-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {MATERIAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Status" htmlFor="edit-status">
              <select
                id="edit-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'active' | 'paused' | 'sold')}
              >
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="sold">Sold</option>
              </select>
            </FormField>
          </div>

          <FormField label="Description" htmlFor="edit-desc">
            <textarea
              id="edit-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FormField>

          <div className={styles.equalTwoCol}>
            <FormField label={`Quantity (${item.unit})`} htmlFor="edit-qty">
              <input
                id="edit-qty"
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </FormField>

            <FormField label="City" htmlFor="edit-city">
              <select
                id="edit-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className={styles.equalTwoCol}>
            <FormField label={`Asking Price (Rs ${item.priceUnit})`} htmlFor="edit-price">
              <input
                id="edit-price"
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </FormField>

            <label className={styles.toggleRow} style={{ alignSelf: 'end' }}>
              <span>
                <strong>Negotiable</strong>
              </span>
              <input
                type="checkbox"
                checked={negotiable}
                onChange={(e) => setNegotiable(e.target.checked)}
              />
            </label>
          </div>

          <FormField label="Negotiable terms" htmlFor="edit-terms">
            <input
              id="edit-terms"
              value={negotiableTerms}
              onChange={(e) => setNegotiableTerms(e.target.value)}
            />
          </FormField>

          <button type="submit" className="btn btn--primary" style={{ alignSelf: 'flex-start' }}>
            <Save size={16} />
            Save changes
          </button>
        </form>

        <div className={styles.panel}>
          <span className="eyebrow">Preview</span>
          <div style={{ aspectRatio: '4 / 3', borderRadius: 14, overflow: 'hidden', border: '2px solid var(--border)' }}>
            <SmartImage
              src={resolveListingPhoto(item)}
              alt={item.title}
              gradient={item.gradient}
              badgeText={item.isDemo ? 'Sample data' : undefined}
              aiGenerated={isAiGeneratedImage(resolveListingPhoto(item))}
            />
          </div>
          <p className={styles.muted}>
            Condition: <strong>{item.condition}</strong> &bull; Frequency:{' '}
            <strong>{item.frequency}</strong>
          </p>
        </div>
      </div>
    </>
  );
}

export default function SellerItemDetailPage() {
  return (
    <Suspense fallback={<div className={styles.muted}>Loading item...</div>}>
      <SellerItemDetailClient />
    </Suspense>
  );
}
