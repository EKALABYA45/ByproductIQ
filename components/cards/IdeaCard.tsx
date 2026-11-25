import React from 'react';
import { AlertTriangle, Hammer, Layers, Users } from 'lucide-react';
import { EvidenceBadge } from '@/components/ui/EvidenceBadge';
import type { AiIdeaItem } from '@/src/types/domain';
import styles from './IdeaCard.module.scss';

export function IdeaCard({ idea }: { idea: AiIdeaItem }) {
  return (
    <article className={styles.card}>
      <div className={styles.top}>
        <div className={styles.badges}>
          <EvidenceBadge label={idea.evidenceLabel || 'AI-suggested, verify before use'} tone="ai" />
          <span className={styles.difficulty}>{idea.difficulty}</span>
        </div>
        <h3 className={styles.title}>{idea.title}</h3>
        <p className={styles.why}>{idea.whySuits}</p>
      </div>

      <div className={styles.metaGrid}>
        <div className={styles.metaBox}>
          <span className={styles.metaLabel}>
            <Users size={14} /> Who can make it
          </span>
          <p className={styles.metaVal}>{idea.whoCanMake}</p>
        </div>

        <div className={styles.metaBox}>
          <span className={styles.metaLabel}>
            <Hammer size={14} /> Tools
          </span>
          <p className={styles.metaVal}>{idea.tools.join(', ')}</p>
        </div>

        <div className={styles.metaBox}>
          <span className={styles.metaLabel}>
            <Layers size={14} /> Extra materials
          </span>
          <p className={styles.metaVal}>{idea.extraMaterials.join(', ')}</p>
        </div>
      </div>

      <div className={styles.stepsBlock}>
        <span className="eyebrow">Quick steps</span>
        <ol className={styles.steps}>
          {idea.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>

      <div className={styles.safetyBox} role="note">
        <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
        <span>{idea.safety}</span>
      </div>
    </article>
  );
}
