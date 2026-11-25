'use client';

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { CursorSprite, THEME_SPRITE_SETS } from '@/components/cursor/cursorSprites';
import type { UserRole } from '@/src/types/domain';
import styles from './AuthSplitShell.module.scss';

interface AuthSplitShellProps {
  role: UserRole;
  badge: string;
  headline: string;
  subcopy: string;
  highlights: string[];
  children: React.ReactNode;
}

export function AuthSplitShell({
  role,
  badge,
  headline,
  subcopy,
  highlights,
  children,
}: AuthSplitShellProps) {
  const artRef = useRef<HTMLDivElement | null>(null);
  const sprites = THEME_SPRITE_SETS[role];

  useEffect(() => {
    const container = artRef.current;
    if (!container) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const floaters = container.querySelectorAll('[data-float-item]');
    const ctx = gsap.context(() => {
      floaters.forEach((el, idx) => {
        gsap.to(el, {
          y: idx % 2 === 0 ? -16 : 16,
          rotation: idx % 2 === 0 ? 12 : -12,
          duration: 2.6 + idx * 0.4,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      });
    }, container);

    return () => ctx.revert();
  }, [role]);

  return (
    <section className={styles.splitSection}>
      <div className={styles.artPanel} ref={artRef}>
        <div className={styles.floatingField} aria-hidden="true">
          {sprites.map((kind, idx) => (
            <div
              key={`${role}-${kind}-${idx}`}
              data-float-item
              className={`${styles.floatObj} ${styles[`pos${idx % 6}`]}`}
            >
              <CursorSprite kind={kind} size={46 + (idx % 3) * 10} />
            </div>
          ))}
        </div>

        <div className={styles.artContent}>
          <span className="sticker sticker--yellow">{badge}</span>
          <h1 className="display-lg">{headline}</h1>
          <p className={`body-lg ${styles.artSub}`}>{subcopy}</p>

          <ul className={styles.highlights}>
            {highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className={styles.formPanel}>
        <div className={styles.formCard}>{children}</div>
      </div>
    </section>
  );
}
