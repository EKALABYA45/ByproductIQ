'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Recycle } from 'lucide-react';
import { hasManifestImage } from '@/src/data/imageManifestHelper';
import styles from './SmartImage.module.scss';

interface SmartImageProps {
  src?: string | null;
  alt: string;
  gradient?: [string, string];
  badgeText?: string;
  aiGenerated?: boolean;
  sizes?: string;
  className?: string;
}

export function SmartImage({
  src,
  alt,
  gradient = ['#123D33', '#B7E36B'],
  badgeText,
  aiGenerated = false,
  sizes = '(max-width: 768px) 95vw, (max-width: 1200px) 48vw, 33vw',
  className = '',
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);
  const existsInManifest = Boolean(src && hasManifestImage(src));
  const showFallback = !src || !existsInManifest || failed;
  const isDataUrl = Boolean(src && src.startsWith('data:'));

  return (
    <div className={`${styles.frame} ${className}`}>
      {!showFallback && src ? (
        isDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            className={styles.img}
            onError={() => setFailed(true)}
          />
        ) : (
          <Image
            src={src}
            alt={alt}
            fill
            sizes={sizes}
            className={styles.img}
            onError={() => setFailed(true)}
          />
        )
      ) : (
        <div
          className={styles.fallback}
          style={{
            background: `linear-gradient(135deg, ${gradient[0]} 0%, ${gradient[1]} 100%)`,
          }}
        >
          <div className={styles.iconCircle}>
            <Recycle size={26} />
          </div>
          <span className={styles.fallbackLabel}>{alt}</span>
        </div>
      )}

      {badgeText && <span className={styles.badge}>{badgeText}</span>}
      {aiGenerated && !showFallback && (
        <span className={styles.aiBadge}>AI-generated image</span>
      )}
    </div>
  );
}
