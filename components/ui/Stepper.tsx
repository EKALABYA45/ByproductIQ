'use client';

import React from 'react';
import { Check } from 'lucide-react';
import styles from './Stepper.module.scss';

export interface StepItem {
  id: string;
  label: string;
}

interface StepperProps {
  steps: StepItem[];
  currentIndex: number;
  onStepClick?: (index: number) => void;
}

export function Stepper({ steps, currentIndex, onStepClick }: StepperProps) {
  const pct = Math.round(((currentIndex + 1) / steps.length) * 100);

  return (
    <div className={styles.wrap}>
      <div className={styles.progressMeta}>
        <span className="eyebrow">
          Step {currentIndex + 1} of {steps.length}: {steps[currentIndex]?.label}
        </span>
        <span className="eyebrow">{pct}%</span>
      </div>

      <div className={styles.barTrack} aria-hidden="true">
        <div className={styles.barFill} style={{ width: `${pct}%` }} />
      </div>

      <ol className={styles.list}>
        {steps.map((step, idx) => {
          const isDone = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          const canClick = onStepClick && idx <= currentIndex;
          return (
            <li key={step.id}>
              <button
                type="button"
                disabled={!canClick}
                onClick={() => canClick && onStepClick(idx)}
                className={`${styles.stepBtn} ${
                  isCurrent ? styles.current : ''
                } ${isDone ? styles.done : ''}`}
              >
                <span className={styles.num}>
                  {isDone ? <Check size={14} /> : idx + 1}
                </span>
                <span className={styles.label}>{step.label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
