'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  ChevronDown,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { EvidenceBadge } from '@/components/ui/EvidenceBadge';
import { FormField } from '@/components/ui/FormField';
import { IdeaCard } from '@/components/cards/IdeaCard';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { SmartImage } from '@/components/ui/SmartImage';
import { useChatListingContext } from '@/components/providers/ChatContextProvider';
import { isAiGeneratedImage } from '@/src/data/aiImageNames';
import { resolveListingPhoto } from '@/src/data/listingPhotoResolver';
import { analyse, getSavedReport } from '@/src/services/aiService';
import {
  HYPOTHESIS_SALES_CHANNELS,
  calculateUnitEconomics,
} from '@/src/services/calcService';
import type { AiAnalysisReport, ListingItem } from '@/src/types/domain';
import styles from './AiIdeasDrawer.module.scss';

interface AiIdeasDrawerProps {
  listing: ListingItem | null;
  open: boolean;
  onClose: () => void;
}

export function AiIdeasDrawer({ listing, open, onClose }: AiIdeasDrawerProps) {
  const { setActiveListingContext } = useChatListingContext();
  const [tab, setTab] = useState<'ideas' | 'calc'>('ideas');
  const [report, setReport] = useState<AiAnalysisReport | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [showHowCalc, setShowHowCalc] = useState(false);

  // Calculator inputs — NO prefilled prices or yields!
  const [quantity, setQuantity] = useState('');
  const [usableFractionPct, setUsableFractionPct] = useState('');
  const [yieldPerUnit, setYieldPerUnit] = useState('');
  const [materialCostTotal, setMaterialCostTotal] = useState('');
  const [labourCostTotal, setLabourCostTotal] = useState('');
  const [energyCostTotal, setEnergyCostTotal] = useState('');
  const [packagingCostPerUnit, setPackagingCostPerUnit] = useState('');
  const [assumedSellingPrice, setAssumedSellingPrice] = useState('');
  const [fixedCosts, setFixedCosts] = useState('');

  useEffect(() => {
    if (open && listing) {
      setActiveListingContext({
        name: listing.title,
        category: listing.category,
        quantity: listing.quantity,
        unit: listing.unit,
        city: listing.city,
      });
      return () => setActiveListingContext(null);
    }
    return undefined;
  }, [open, listing, setActiveListingContext]);

  useEffect(() => {
    if (!open || !listing) return;
    let cancelled = false;

    const cached = getSavedReport(listing.id);
    if (cached) {
      const frame = window.requestAnimationFrame(() => {
        if (!cancelled) {
          setReport(cached);
          setLoadingAi(false);
        }
      });
      return () => {
        cancelled = true;
        window.cancelAnimationFrame(frame);
      };
    }

    const frame = window.requestAnimationFrame(() => {
      if (!cancelled) {
        setLoadingAi(true);
        setReport(null);
      }
    });

    void analyse(listing).then((res) => {
      if (!cancelled) {
        setReport(res);
        setLoadingAi(false);
      }
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [open, listing]);

  const calc = useMemo(
    () =>
      calculateUnitEconomics({
        quantity,
        usableFractionPct,
        yieldPerUnit,
        materialCostTotal,
        labourCostTotal,
        energyCostTotal,
        packagingCostPerUnit,
        assumedSellingPrice,
        fixedCosts,
      }),
    [
      quantity,
      usableFractionPct,
      yieldPerUnit,
      materialCostTotal,
      labourCostTotal,
      energyCostTotal,
      packagingCostPerUnit,
      assumedSellingPrice,
      fixedCosts,
    ]
  );

  const totalBarAmount = calc.breakdown.reduce((sum, b) => sum + b.amount, 0);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={listing ? `AI Ideas: ${listing.title}` : 'AI Ideas'}
      subtitle={
        listing
          ? `${listing.quantity} ${listing.unit} • ${listing.city} • ${listing.category}`
          : undefined
      }
      width={720}
    >
      {listing && (
        <div className={styles.drawerPreview}>
          <div className={styles.drawerThumb}>
            <SmartImage
              src={resolveListingPhoto(listing)}
              alt={listing.title}
              gradient={listing.gradient}
              badgeText={listing.isDemo ? 'Sample data' : undefined}
              aiGenerated={isAiGeneratedImage(resolveListingPhoto(listing))}
              sizes="180px"
            />
          </div>
          <div className={styles.drawerMeta}>
            <span className="eyebrow">{listing.category}</span>
            <strong>{listing.materialName}</strong>
            <span className={styles.muted}>
              {listing.quantity} {listing.unit} &bull; {listing.condition} &bull;{' '}
              {listing.city}
            </span>
          </div>
        </div>
      )}

      <div className={styles.tabs} role="tablist" aria-label="AI Ideas and Unit Economics">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'ideas'}
          className={`${styles.tabBtn} ${tab === 'ideas' ? styles.tabActive : ''}`}
          onClick={() => setTab('ideas')}
        >
          <Sparkles size={16} />
          What can be made
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'calc'}
          className={`${styles.tabBtn} ${tab === 'calc' ? styles.tabActive : ''}`}
          onClick={() => setTab('calc')}
        >
          <Calculator size={16} />
          Make and sell
        </button>
      </div>

      {tab === 'ideas' ? (
        loadingAi || !report ? (
          <div className={styles.stack}>
            <p className={styles.muted}>
              Matching &ldquo;{listing?.materialName}&rdquo; against curated material library...
            </p>
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : (
          <div className={styles.stack}>
            {report.isHazardous ? (
              <div className={styles.safetyBanner} role="alert">
                <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', marginBottom: '0.2rem' }}>
                    <EvidenceBadge label="Safety first" tone="safety" />
                    <strong>Authorised recycler / safe handover preferred</strong>
                  </div>
                  <p style={{ fontSize: '0.88rem' }}>{report.safetyBanner}</p>
                </div>
              </div>
            ) : (
              <div className={styles.safetyTipsAmber} role="note">
                <EvidenceBadge label="Safety tips" tone="sample" />
                <span>{report.safetyBanner}</span>
              </div>
            )}

            <div className={styles.rowBetween}>
              <span className="eyebrow">
                {report.ideas.length} structured possibilities
              </span>
              <EvidenceBadge label="AI-suggested, verify before use" tone="ai" />
            </div>

            {report.ideas.map((idea) => (
              <IdeaCard key={idea.title} idea={idea} />
            ))}

            <div className={styles.disclaimer}>{report.disclaimer}</div>
          </div>
        )
      ) : (
        <div className={styles.stack}>
          <div className={styles.rowBetween}>
            <div>
              <span className="eyebrow">Deterministic Plain-JS Math (Not AI)</span>
              <h3 className="display-md" style={{ fontSize: '1.18rem' }}>
                Make &amp; sell feasibility calculator
              </h3>
            </div>
            <EvidenceBadge label={calc.label} tone="estimate" />
          </div>

          <p className={styles.muted}>
            No prices or yields are prefilled. Enter your own realistic batch
            assumptions to check contribution margin and break-even units.
          </p>

          <div className={styles.inputsGrid}>
            <FormField
              label={`Batch quantity (${listing?.unit || 'units'})`}
              htmlFor="calc-qty"
            >
              <input
                id="calc-qty"
                type="number"
                min="0"
                step="any"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder={`e.g., ${listing?.quantity || 50}`}
              />
            </FormField>

            <FormField label="Usable fraction (%)" htmlFor="calc-frac">
              <input
                id="calc-frac"
                type="number"
                min="0"
                max="100"
                step="any"
                value={usableFractionPct}
                onChange={(e) => setUsableFractionPct(e.target.value)}
                placeholder="0 – 100"
              />
            </FormField>

            <FormField label="Yield (output units / usable unit)" htmlFor="calc-yield">
              <input
                id="calc-yield"
                type="number"
                min="0"
                step="any"
                value={yieldPerUnit}
                onChange={(e) => setYieldPerUnit(e.target.value)}
                placeholder="Enter your test yield"
              />
            </FormField>

            <FormField label="Total material cost (Rs)" htmlFor="calc-mat">
              <input
                id="calc-mat"
                type="number"
                min="0"
                step="any"
                value={materialCostTotal}
                onChange={(e) => setMaterialCostTotal(e.target.value)}
                placeholder="Enter batch cost"
              />
            </FormField>

            <FormField label="Total labour cost (Rs)" htmlFor="calc-lab">
              <input
                id="calc-lab"
                type="number"
                min="0"
                step="any"
                value={labourCostTotal}
                onChange={(e) => setLabourCostTotal(e.target.value)}
                placeholder="Enter labour total"
              />
            </FormField>

            <FormField label="Total energy / utilities (Rs)" htmlFor="calc-eng">
              <input
                id="calc-eng"
                type="number"
                min="0"
                step="any"
                value={energyCostTotal}
                onChange={(e) => setEnergyCostTotal(e.target.value)}
                placeholder="Enter energy cost"
              />
            </FormField>

            <FormField label="Packaging cost / unit (Rs)" htmlFor="calc-pack">
              <input
                id="calc-pack"
                type="number"
                min="0"
                step="any"
                value={packagingCostPerUnit}
                onChange={(e) => setPackagingCostPerUnit(e.target.value)}
                placeholder="Per finished unit"
              />
            </FormField>

            <FormField label="Assumed selling price / unit (Rs)" htmlFor="calc-sell">
              <input
                id="calc-sell"
                type="number"
                min="0"
                step="any"
                value={assumedSellingPrice}
                onChange={(e) => setAssumedSellingPrice(e.target.value)}
                placeholder="Your target price"
              />
            </FormField>

            <FormField label="Batch fixed / setup costs (Rs)" htmlFor="calc-fix">
              <input
                id="calc-fix"
                type="number"
                min="0"
                step="any"
                value={fixedCosts}
                onChange={(e) => setFixedCosts(e.target.value)}
                placeholder="Moulds, jigs, transport"
              />
            </FormField>
          </div>

          {/* Results */}
          <div className={styles.resultsBox}>
            <div className={styles.rowBetween}>
              <strong>Results</strong>
              <EvidenceBadge label="Estimate from your assumptions" tone="estimate" />
            </div>

            <div className={styles.metricsGrid}>
              <div className={styles.metric}>
                <span>Usable material</span>
                <strong>
                  {calc.usableMaterial} {listing?.unit || 'units'}
                </strong>
              </div>
              <div className={styles.metric}>
                <span>Output units</span>
                <strong>{calc.outputUnits}</strong>
              </div>
              <div className={styles.metric}>
                <span>Variable cost / unit</span>
                <strong>
                  {calc.variableCostPerUnit !== null
                    ? `Rs ${calc.variableCostPerUnit}`
                    : '—'}
                </strong>
              </div>
              <div className={styles.metric}>
                <span>Contribution / unit</span>
                <strong>
                  {calc.contributionPerUnit !== null
                    ? `Rs ${calc.contributionPerUnit}`
                    : '—'}
                </strong>
              </div>
              <div className={styles.metric}>
                <span>Break-even units</span>
                <strong>
                  {calc.breakEvenUnits !== null ? calc.breakEvenUnits : 'N/A'}
                </strong>
              </div>
            </div>

            {calc.breakEvenUnits === null && calc.breakEvenReason && (
              <div className={styles.reasonBox}>{calc.breakEvenReason}</div>
            )}

            {/* Simple SVG cost-breakdown bar */}
            {totalBarAmount > 0 && (
              <div className={styles.chartBox}>
                <span className="eyebrow">Cost breakdown (Rs {calc.totalBatchCost})</span>
                <svg
                  width="100%"
                  height="26"
                  viewBox="0 0 400 26"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label="Cost breakdown bar chart"
                  className={styles.svgBar}
                >
                  {(() => {
                    let offset = 0;
                    return calc.breakdown.map((seg) => {
                      const w = (seg.amount / totalBarAmount) * 400;
                      const x = offset;
                      offset += w;
                      if (w <= 0) return null;
                      return (
                        <rect
                          key={seg.label}
                          x={x}
                          y={0}
                          width={w}
                          height={26}
                          fill={seg.color}
                        />
                      );
                    });
                  })()}
                </svg>
                <div className={styles.legend}>
                  {calc.breakdown.map((seg) => (
                    <span key={seg.label} className={styles.legendItem}>
                      <i style={{ backgroundColor: seg.color }} />
                      {seg.label}: Rs {seg.amount} ({seg.pct}%)
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* How this was calculated */}
          <div className={styles.howBox}>
            <button
              type="button"
              className={styles.howToggle}
              onClick={() => setShowHowCalc((p) => !p)}
              aria-expanded={showHowCalc}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                <HelpCircle size={17} />
                How this was calculated
              </span>
              <ChevronDown
                size={18}
                style={{
                  transform: showHowCalc ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease',
                }}
              />
            </button>

            {showHowCalc && (
              <div className={styles.howBody}>
                <p>
                  <strong>Formulas:</strong> Usable material = Quantity × (Usable
                  % / 100). Output units = floor(Usable material × Yield).
                  Variable cost/unit = (Material + Labour + Energy + Packaging ×
                  Output units) / Output units. Contribution/unit = Selling price
                  − Variable cost/unit. Break-even units = ceil(Fixed costs /
                  Contribution/unit) when contribution &gt; 0.
                </p>

                {calc.missingInputs.length > 0 && (
                  <div>
                    <strong>Missing inputs ({calc.missingInputs.length}):</strong>
                    <ul>
                      {calc.missingInputs.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <strong>Excluded costs (add separately before committing):</strong>
                  <ul>
                    {calc.excludedCosts.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* Where could I sell it */}
          <div className={styles.channelsBox}>
            <div className={styles.rowBetween}>
              <strong>Where could I sell it?</strong>
              <EvidenceBadge label="Hypothesis" tone="hypothesis" />
            </div>
            <div className={styles.channelList}>
              {HYPOTHESIS_SALES_CHANNELS.map((ch) => (
                <div key={ch.channel} className={styles.channelItem}>
                  <div className={styles.rowBetween}>
                    <strong>{ch.channel}</strong>
                    <EvidenceBadge label={ch.badge} tone="hypothesis" />
                  </div>
                  <p className={styles.muted}>{ch.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Drawer>
  );
}
