'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useToast } from '@/components/providers/ToastProvider';
import { Stepper } from '@/components/ui/Stepper';
import { FormField } from '@/components/ui/FormField';
import { FileUploader } from '@/components/ui/FileUploader';
import { CITIES, MATERIALS_LIBRARY, MATERIAL_CATEGORIES } from '@/src/data/materials';
import { clearDraft, createListingAsync, getDraft, saveDraft } from '@/src/services/listingService';
import { analyse } from '@/src/services/aiService';
import styles from '@/components/dashboard/dashboardPages.module.scss';

const STEPS = [
  { id: 'upload', label: 'Upload Material' },
  { id: 'details', label: 'Material Details' },
  { id: 'location', label: 'Location' },
  { id: 'offer', label: 'Offer' },
  { id: 'review', label: 'Review & AI' },
];

const UNITS = ['kg', 'tonne', 'piece', 'bag', 'litre', 'sq ft'];
const FREQUENCIES = ['One-time', 'Weekly', 'Bi-weekly', 'Monthly'];
const CONDITIONS = [
  'Clean & Dry',
  'Rinsed & Sorted',
  'Dry Bagged',
  'Unused Offcuts',
  'Used / Washed',
  'Raw Cut Edges',
];

const AI_STEPS = [
  'Matching material against 43-profile curated library...',
  'Running safety & authorised-recycler guardrails...',
  'Scanning registered buyers by category & city...',
];

export default function SellerAddItemPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [initialDraft] = useState(() => (user ? getDraft(user.id) : null));

  const [step, setStep] = useState(0);
  const [photos, setPhotos] = useState<string[]>(
    Array.isArray(initialDraft?.photos) ? (initialDraft.photos as string[]) : []
  );
  const [materialName, setMaterialName] = useState(
    typeof initialDraft?.materialName === 'string' ? initialDraft.materialName : ''
  );
  const [title, setTitle] = useState(
    typeof initialDraft?.title === 'string' ? initialDraft.title : ''
  );
  const [category, setCategory] = useState(
    typeof initialDraft?.category === 'string'
      ? initialDraft.category
      : MATERIAL_CATEGORIES[0]
  );
  const [description, setDescription] = useState(
    typeof initialDraft?.description === 'string' ? initialDraft.description : ''
  );
  const [quantity, setQuantity] = useState(
    typeof initialDraft?.quantity === 'string' ? initialDraft.quantity : ''
  );
  const [unit, setUnit] = useState(
    typeof initialDraft?.unit === 'string' ? initialDraft.unit : 'kg'
  );
  const [frequency, setFrequency] = useState(
    typeof initialDraft?.frequency === 'string' ? initialDraft.frequency : 'Weekly'
  );
  const [condition, setCondition] = useState(
    typeof initialDraft?.condition === 'string' ? initialDraft.condition : CONDITIONS[0]
  );
  const [city, setCity] = useState(
    typeof initialDraft?.city === 'string'
      ? initialDraft.city
      : user?.city || 'Bhubaneswar'
  );
  const [price, setPrice] = useState(
    typeof initialDraft?.price === 'string' ? initialDraft.price : ''
  );
  const [negotiable, setNegotiable] = useState(
    typeof initialDraft?.negotiable === 'boolean' ? initialDraft.negotiable : true
  );
  const [negotiableTerms, setNegotiableTerms] = useState(
    typeof initialDraft?.negotiableTerms === 'string'
      ? initialDraft.negotiableTerms
      : ''
  );
  const [openToOffers, setOpenToOffers] = useState(
    typeof initialDraft?.openToOffers === 'boolean'
      ? initialDraft.openToOffers
      : false
  );

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [analysing, setAnalysing] = useState(false);
  const [aiStepIndex, setAiStepIndex] = useState(0);

  // Auto-save draft whenever fields change
  useEffect(() => {
    if (!user) return;
    saveDraft(user.id, {
      photos,
      materialName,
      title,
      category,
      description,
      quantity,
      unit,
      frequency,
      condition,
      city,
      price,
      negotiable,
      negotiableTerms,
      openToOffers,
    });
  }, [
    user,
    photos,
    materialName,
    title,
    category,
    description,
    quantity,
    unit,
    frequency,
    condition,
    city,
    price,
    negotiable,
    negotiableTerms,
    openToOffers,
  ]);

  const suggestions = useMemo(() => {
    const q = materialName.trim().toLowerCase();
    if (!q) return MATERIALS_LIBRARY.slice(0, 6);
    return MATERIALS_LIBRARY.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.aliases.some((a) => a.toLowerCase().includes(q))
    ).slice(0, 6);
  }, [materialName]);

  const validateStep = (idx: number) => {
    const next: Record<string, string> = {};
    if (idx === 0) {
      if (!materialName.trim()) next.materialName = 'Enter a material name (or pick a suggestion).';
      if (!category) next.category = 'Choose a category.';
    }
    if (idx === 1) {
      if (description.trim().length < 12) {
        next.description = 'Add a short description (at least 12 characters) on condition & size.';
      }
      if (!quantity || Number(quantity) <= 0) {
        next.quantity = 'Enter a positive quantity.';
      }
    }
    if (idx === 2) {
      if (!city.trim()) next.city = 'Select or enter a city/district.';
    }
    if (idx === 3) {
      if (!openToOffers && (price === '' || Number(price) < 0)) {
        next.price = 'Enter an asking price (0 or higher) or toggle "Open to offers".';
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const handleAnalyseAndPublish = async () => {
    if (!user) return;
    setAnalysing(true);
    setAiStepIndex(0);

    const t1 = window.setTimeout(() => setAiStepIndex(1), 700);
    const t2 = window.setTimeout(() => setAiStepIndex(2), 1450);

    try {
      const draftListing = await createListingAsync(
        {
          title: title.trim() || materialName.trim(),
          materialName: materialName.trim(),
          category,
          description: description.trim(),
          quantity: Number(quantity),
          unit,
          frequency,
          condition,
          city: city.trim(),
          price: openToOffers ? 0 : Number(price || 0),
          priceUnit: `per ${unit}`,
          negotiable,
          negotiableTerms: negotiableTerms.trim(),
          openToOffers,
          photos,
          hasAiReport: true,
        },
        user
      );

      await analyse(draftListing);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      clearDraft(user.id);
      setAnalysing(false);
      showToast('Listing saved and AI possibility report generated!', 'success');
      router.push(`/seller/items/${draftListing.id}/report`);
    } catch (err) {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      setAnalysing(false);
      showToast(
        err instanceof Error ? err.message : 'Could not save listing to database.',
        'error'
      );
    }
  };

  return (
    <>
      <div className={styles.pageHead}>
        <div className={styles.headCopy}>
          <span className="eyebrow">5-Step Listing Wizard</span>
          <h1 className="display-md">Add Byproduct / Waste Material</h1>
          <p className={styles.muted}>
            Draft auto-saves automatically. You set your own price—AI only
            suggests product possibilities and safety notes.
          </p>
        </div>
      </div>

      <Stepper
        steps={STEPS}
        currentIndex={step}
        onStepClick={(idx) => !analysing && setStep(idx)}
      />

      {analysing ? (
        <div className={styles.aiLoaderBox} role="status" aria-live="polite">
          <Loader2 size={36} style={{ animation: 'spin 1s linear infinite' }} />
          <h2 className="display-md">Analysing your material with AI...</h2>
          <p className={styles.muted}>
            Checking curated reuse routes, hazard guardrails, and matching
            registered buyers.
          </p>
          <ul className={styles.aiSteps}>
            {AI_STEPS.map((label, idx) => (
              <li
                key={label}
                className={idx <= aiStepIndex ? styles.aiStepDone : ''}
              >
                <CheckCircle2 size={17} />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className={styles.wizardCard}>
          {step === 0 && (
            <>
              <h2 className="display-md" style={{ fontSize: '1.25rem' }}>
                1. Upload Material &amp; Identify Stream
              </h2>

              <FormField label="Material Photos (Up to 4)" hint="Optional in prototype mode—if skipped, a colour-coded material card is generated.">
                <FileUploader photos={photos} onChange={setPhotos} maxFiles={4} />
              </FormField>

              <FormField
                label="Material Name"
                htmlFor="add-mat-name"
                error={errors.materialName}
                hint="Start typing to see autocomplete suggestions from our 43-material library."
                required
              >
                <input
                  id="add-mat-name"
                  list="material-autocomplete"
                  value={materialName}
                  onChange={(e) => setMaterialName(e.target.value)}
                  placeholder="e.g., PET Plastic Bottles, Untreated Wood Offcuts, Old Tyres"
                />
                <datalist id="material-autocomplete">
                  {MATERIALS_LIBRARY.map((m) => (
                    <option key={m.slug} value={m.name} />
                  ))}
                </datalist>
              </FormField>

              <div className={styles.suggestionChips}>
                {suggestions.map((m) => (
                  <button
                    key={m.slug}
                    type="button"
                    className={styles.suggestionChip}
                    onClick={() => {
                      setMaterialName(m.name);
                      setCategory(m.category);
                      if (!title.trim()) setTitle(m.name);
                    }}
                  >
                    {m.name}
                  </button>
                ))}
              </div>

              <div className={styles.equalTwoCol}>
                <FormField label="Listing Headline (Optional)" htmlFor="add-title">
                  <input
                    id="add-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Defaults to material name"
                  />
                </FormField>

                <FormField label="Category" htmlFor="add-category" error={errors.category} required>
                  <select
                    id="add-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {MATERIAL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h2 className="display-md" style={{ fontSize: '1.25rem' }}>
                2. Material Details
              </h2>

              <FormField
                label="Describe the material & condition"
                htmlFor="add-desc"
                error={errors.description}
                required
              >
                <textarea
                  id="add-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mention approximate dimensions, contamination/cleanliness, sorting status, and packaging."
                />
              </FormField>

              <div className={styles.equalTwoCol}>
                <FormField label="Quantity" htmlFor="add-qty" error={errors.quantity} required>
                  <input
                    id="add-qty"
                    type="number"
                    min="0.1"
                    step="any"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="e.g., 50"
                  />
                </FormField>

                <FormField label="Unit" htmlFor="add-unit" required>
                  <select
                    id="add-unit"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>

              <div className={styles.equalTwoCol}>
                <FormField label="How often available" htmlFor="add-freq" required>
                  <select
                    id="add-freq"
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value)}
                  >
                    {FREQUENCIES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Condition" htmlFor="add-cond" required>
                  <select
                    id="add-cond"
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                  >
                    {CONDITIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="display-md" style={{ fontSize: '1.25rem' }}>
                3. Pickup Location
              </h2>
              <FormField label="City / District" htmlFor="add-city" error={errors.city} required>
                <input
                  id="add-city"
                  list="city-suggestions"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Bhubaneswar"
                />
                <datalist id="city-suggestions">
                  {CITIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </FormField>
            </>
          )}

          {step === 3 && (
            <>
              <h2 className="display-md" style={{ fontSize: '1.25rem' }}>
                4. Your Asking Offer
              </h2>

              <label className={styles.toggleRow}>
                <span>
                  <strong>Open to offers</strong>
                  <span className={styles.muted} style={{ display: 'block' }}>
                    Skip a fixed asking price and invite buyer offers instead.
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={openToOffers}
                  onChange={(e) => setOpenToOffers(e.target.checked)}
                />
              </label>

              {!openToOffers && (
                <div className={styles.equalTwoCol}>
                  <FormField label={`Asking Price (Rs per ${unit})`} htmlFor="add-price" error={errors.price} required>
                    <input
                      id="add-price"
                      type="number"
                      min="0"
                      step="any"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="e.g., 20 (0 for free pickup)"
                    />
                  </FormField>

                  <label className={styles.toggleRow} style={{ alignSelf: 'end' }}>
                    <span>
                      <strong>Negotiable</strong>
                    </span>
                    <input
                      type="checkbox"
                      checked={negotiable}
                      onChange={(e) => setNegotiable(e.target.checked)}
                    />
                  </label>
                </div>
              )}

              <FormField label="Negotiable / Pickup Terms (Optional)" htmlFor="add-terms">
                <textarea
                  id="add-terms"
                  value={negotiableTerms}
                  onChange={(e) => setNegotiableTerms(e.target.value)}
                  placeholder="e.g., Student discount, bring returnable sacks, or bulk pickup pricing."
                />
              </FormField>
            </>
          )}

          {step === 4 && (
            <>
              <h2 className="display-md" style={{ fontSize: '1.25rem' }}>
                5. Review &amp; Analyse with AI
              </h2>

              <div className={styles.listStack}>
                <div className={styles.listItem}>
                  <div>
                    <span className="eyebrow">{category}</span>
                    <div className={styles.listItemTitle}>{title || materialName}</div>
                    <p className={styles.muted}>{description}</p>
                  </div>
                </div>
                <div className={styles.listItem}>
                  <span>
                    <strong>Batch:</strong> {quantity} {unit} &bull; {frequency} &bull; {condition}
                  </span>
                  <span>
                    <strong>Location:</strong> {city}
                  </span>
                  <span>
                    <strong>Offer:</strong>{' '}
                    {openToOffers
                      ? 'Open to offers'
                      : `Rs ${price || 0} per ${unit}${negotiable ? ' (Negotiable)' : ''}`}
                  </span>
                </div>
              </div>

              <div className={styles.disclaimerBox}>
                AI outputs are suggestions, not guarantees. Hazardous streams
                will be flagged with Safety first guidance preferring authorised
                recyclers.
              </div>
            </>
          )}

          <div className={styles.wizardFooter}>
            <button
              type="button"
              className="btn btn--ghost"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              <ArrowLeft size={16} />
              Back
            </button>

            {step < STEPS.length - 1 ? (
              <button type="button" className="btn btn--primary" onClick={handleNext}>
                Next step
                <ArrowRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn--strong"
                onClick={handleAnalyseAndPublish}
              >
                <Sparkles size={17} />
                Analyse with AI
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
