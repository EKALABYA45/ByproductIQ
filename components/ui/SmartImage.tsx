'use client';

import React, { useState } from 'react';
import { Recycle } from 'lucide-react';
import styles from './SmartImage.module.scss';

interface SmartImageProps {
  src?: string | null;
  alt: string;
  gradient?: [string, string];
  badgeText?: string;
  className?: string;
}

export function SmartImage({
  src,
  alt,
  gradient = ['#123D33', '#B7E36B'],
  badgeText,
  className = '',
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);
  const showFallback = !src || failed;

  return (
    <div className={`${styles.frame} ${className}`}>
      {!showFallback ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          className={styles.img}
          onError={() => setFailed(true)}
        />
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
    </div>
  );
}
