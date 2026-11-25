import React from 'react';
import styles from './Skeleton.module.scss';

export function Skeleton({
  height = 20,
  width = '100%',
  radius = 12,
}: {
  height?: number | string;
  width?: number | string;
  radius?: number;
}) {
  return (
    <div
      className={styles.skeleton}
      style={{ height, width, borderRadius: radius }}
      aria-hidden="true"
    />
  );
}

export function CardSkeleton() {
  return (
    <div className={styles.card}>
      <Skeleton height={150} radius={14} />
      <Skeleton height={22} width="72%" />
      <Skeleton height={16} width="50%" />
      <Skeleton height={40} />
    </div>
  );
}
