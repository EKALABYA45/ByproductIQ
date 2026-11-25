import React from 'react';
import styles from './EvidenceBadge.module.scss';

export type EvidenceTone = 'sample' | 'ai' | 'general' | 'hypothesis' | 'estimate' | 'safety';

interface EvidenceBadgeProps {
  label: string;
  tone?: EvidenceTone;
}

export function EvidenceBadge({ label, tone = 'ai' }: EvidenceBadgeProps) {
  return <span className={`${styles.badge} ${styles[`tone_${tone}`]}`}>{label}</span>;
}
