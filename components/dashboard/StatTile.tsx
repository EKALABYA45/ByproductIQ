import React from 'react';
import styles from './StatTile.module.scss';

interface StatTileProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  accent?: 'default' | 'warm' | 'pop' | 'blue';
}

export function StatTile({
  label,
  value,
  hint,
  icon,
  accent = 'default',
}: StatTileProps) {
  return (
    <div className={`${styles.tile} ${styles[`accent_${accent}`]}`}>
      <div className={styles.top}>
        <span className="eyebrow">{label}</span>
        {icon && <span className={styles.iconBox}>{icon}</span>}
      </div>
      <div className={styles.value}>{value}</div>
      {hint && <p className={styles.hint}>{hint}</p>}
    </div>
  );
}
