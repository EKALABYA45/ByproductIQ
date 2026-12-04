'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, Search } from 'lucide-react';
import { MATERIALS_LIBRARY, MATERIAL_CATEGORIES } from '@/src/data/materials';
import { isAiGeneratedImage } from '@/src/data/aiImageNames';
import { resolveListingPhoto } from '@/src/data/listingPhotoResolver';
import { EvidenceBadge } from '@/components/ui/EvidenceBadge';
import { SmartImage } from '@/components/ui/SmartImage';
import styles from './materials.module.scss';

export default function MaterialsDirectoryPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MATERIALS_LIBRARY.filter((m) => {
      if (category !== 'all' && m.category !== category) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.aliases.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [search, category]);

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.header}>
        <div>
          <span className="sticker sticker--yellow">MATERIAL LIBRARY</span>
          <h1 className="display-lg" style={{ marginTop: '0.65rem' }}>
            {MATERIALS_LIBRARY.length} Curated Byproduct Profiles
          </h1>
          <p className="body-lg" style={{ color: 'var(--ink-muted)', maxWidth: '62ch' }}>
            Explore common waste streams, indicative product possibilities, and
            safety guardrails before listing or sourcing.
          </p>
        </div>

        <div className={styles.ctaRow}>
          <Link href="/login/seller" className="btn btn--primary">
            List waste as Seller <ArrowRight size={16} />
          </Link>
          <Link href="/login/buyer" className="btn btn--strong">
            Browse batches as Buyer
          </Link>
        </div>
      </div>

      <div className={styles.controls}>
        <div className={styles.searchWrap}>
          <Search size={17} className={styles.searchIcon} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search material name, alias, or category..."
            aria-label="Search material library"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="all">All Categories ({MATERIALS_LIBRARY.length})</option>
          {MATERIAL_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.grid}>
        {filtered.map((mat) => {
          const matPhoto = resolveListingPhoto({
            materialName: mat.name,
            category: mat.category,
            photos: mat.photo ? [mat.photo] : [],
          });
          return (
          <article key={mat.slug} className={styles.card}>
            {matPhoto && (
              <div
                style={{
                  aspectRatio: '16 / 9',
                  borderRadius: 12,
                  overflow: 'hidden',
                  border: '2px solid var(--border)',
                }}
              >
                <SmartImage
                  src={matPhoto}
                  alt={mat.name}
                  aiGenerated={isAiGeneratedImage(matPhoto)}
                />
              </div>
            )}
            <div className={styles.cardTop}>
              <span className="eyebrow">{mat.category}</span>
              <EvidenceBadge
                label={mat.hazardLevel}
                tone={mat.hazardLevel === 'Authorised Recycler' ? 'safety' : 'general'}
              />
            </div>

            <h2 className={styles.title}>{mat.name}</h2>

            <ul className={styles.ideas}>
              {mat.ideas.slice(0, 3).map((i) => (
                <li key={i.title}>{i.title}</li>
              ))}
            </ul>

            <div className={styles.safety}>
              <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{mat.safetyNote}</span>
            </div>

            <EvidenceBadge label={mat.evidenceLabel} tone="ai" />
          </article>
          );
        })}
      </div>
    </div>
  );
}
