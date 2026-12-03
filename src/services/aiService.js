import { MATERIALS_LIBRARY } from '@/src/data/materials';
import { getAllBuyers } from './authService';
import { STORAGE_KEYS, readJson, writeJson } from './storageHelper';
import { doesBuyerMatchCategory } from './categoryMatcher';

/**
 * Simulated AI Suggestion Engine (local library matcher, replaceable later).
 *
 * GEMINI API PLUG-IN POINT:
 * In production, replace this client-side simulation with a POST to a Next.js
 * Route Handler (e.g., `/api/ai/analyse`) that calls Google Gemini (`gemini-2.5-flash`)
 * with server-side `GEMINI_API_KEY`, validates the JSON output with Zod, and falls back
 * to `MATERIALS_LIBRARY` if Gemini fails or `AI_MODE=fixture`.
 */

const FORBIDDEN_PHRASES = [
  /guaranteed/gi,
  /assured profit/gi,
  /100% safe/gi,
  /certified/gi,
];

function scrubForbiddenWords(text) {
  if (!text) return '';
  let out = String(text);
  for (const regex of FORBIDDEN_PHRASES) {
    out = out.replace(regex, 'indicative');
  }
  return out;
}

const HIGH_HAZARD_KEYWORDS = [
  'e-waste',
  'ewaste',
  'pcb',
  'circuit board',
  'used wire',
  'insulated wire',
  'electrical cable',
  'scrap cable',
  'batteries',
  'lithium battery',
  'lead-acid',
  'old tyre',
  'old tyres',
  'scrap tyre',
  'rubber tyre',
  'used oil',
  'engine oil',
  'lubricating oil',
  'used cooking oil',
  'asbestos',
  'chemicals',
  'hazardous chemical',
  'toxic solvent',
  'pesticide',
];

const SAFE_BENIGN_CATEGORIES = new Set([
  'Timber & Wood',
  'Paper & Pulp',
  'Textiles',
  'Glass',
  'Agri-Waste',
  'Organic & Wax',
]);

export function isHazardousMaterial(listing, matchedRecord = null) {
  if (listing?.category === 'E-Waste & Hazardous') return true;
  if (matchedRecord?.hazardLevel === 'Authorised Recycler') return true;

  const titleAndName = `${listing?.materialName || ''} ${listing?.title || ''}`.toLowerCase();
  if (HIGH_HAZARD_KEYWORDS.some((kw) => titleAndName.includes(kw))) {
    return true;
  }

  // Never flag wood, paper, cardboard, fabric, glass, or food/agri waste from incidental description phrasing
  if (SAFE_BENIGN_CATEGORIES.has(listing?.category)) {
    return false;
  }

  // Strip negated phrases (e.g. "no chemical treatment", "chemical-free") before checking description
  const cleanedDesc = `${listing?.description || ''}`
    .toLowerCase()
    .replace(/\b(no|without|zero|free of|non-)\s+[a-z\s,-]{0,25}chemical[a-z]*/g, '');

  return HIGH_HAZARD_KEYWORDS.some((kw) => cleanedDesc.includes(kw));
}

function matchLibraryRecord(listing) {
  const needle = `${listing?.materialName || ''} ${listing?.title || ''}`.toLowerCase().trim();
  const category = (listing?.category || '').toLowerCase();

  // 1. Exact or partial match on name / aliases
  let best = MATERIALS_LIBRARY.find((m) => {
    if (needle && (m.name.toLowerCase().includes(needle) || needle.includes(m.name.toLowerCase()))) {
      return true;
    }
    return m.aliases.some((alias) => needle.includes(alias.toLowerCase()));
  });

  // 2. Token overlap across name + aliases
  if (!best && needle) {
    const tokens = needle.split(/\s+/).filter((t) => t.length >= 3);
    let topScore = 0;
    for (const m of MATERIALS_LIBRARY) {
      const pool = `${m.name} ${m.aliases.join(' ')}`.toLowerCase();
      const score = tokens.reduce((acc, tok) => (pool.includes(tok) ? acc + 1 : acc), 0);
      if (score > topScore) {
        topScore = score;
        best = m;
      }
    }
  }

  // 3. Category fallback
  if (!best && category) {
    best = MATERIALS_LIBRARY.find((m) => m.category.toLowerCase() === category);
  }

  return best || MATERIALS_LIBRARY[0];
}

export function matchRegisteredBuyersForListing(listing) {
  const buyers = getAllBuyers();
  const category = listing?.category || '';
  const city = (listing?.city || '').toLowerCase();

  const interested = buyers.filter((b) =>
    doesBuyerMatchCategory(b.interests, category)
  );

  // Prioritise category + same city, then category match in other cities
  const sorted = [...interested].sort((a, b) => {
    const aLocal = (a.city || '').toLowerCase() === city ? 1 : 0;
    const bLocal = (b.city || '').toLowerCase() === city ? 1 : 0;
    return bLocal - aLocal;
  });

  return sorted.map((b) => ({
    ...b,
    matchReason:
      (b.city || '').toLowerCase() === city
        ? `Matches ${category} interest + same city (${b.city})`
        : `Matches ${category} interest (${b.city})`,
  }));
}

function buildFallbackExtraIdeas(listing, baseCount) {
  const mat = listing?.materialName || listing?.title || 'this byproduct';
  const extras = [
    {
      title: `Sorted & Graded Bulk Feedstock Lot`,
      whySuits: `Cleanly sorted ${mat} reduces prep time for small local workshops.`,
      difficulty: 'Easy',
      whoCanMake: 'Local aggregators and studio makers',
      tools: ['Sorting bins', 'Weighing scale', 'Moisture check'],
      extraMaterials: ['Reusable woven sacks', 'Batch tag labels'],
      steps: [
        'Remove non-matching contaminants and moisture-damaged pieces.',
        'Sort into uniform size/colour lots and weigh each bundle.',
        'Label with clean condition notes for buyer inspection.',
      ],
      safety: 'Keep batch dry and free of sharp loose fasteners.',
      evidenceLabel: 'AI-suggested, verify before use',
    },
    {
      title: `Student Prototype & Sample Pack`,
      whySuits: `Smaller 5–10 kg bundles of ${mat} are accessible for design college studios.`,
      difficulty: 'Easy',
      whoCanMake: 'Design students & campus makerspaces',
      tools: ['Hand shears', 'Packing twine'],
      extraMaterials: ['Cardboard divider sheets'],
      steps: [
        'Select clean representative offcuts with flat workable surfaces.',
        'Bundle into manageable studio-sized packs.',
        'Include condition & thickness measurements on the listing.',
      ],
      safety: 'De-burr or wrap sharp edges before transit.',
      evidenceLabel: 'AI-suggested, verify before use',
    },
  ];
  return extras.slice(0, Math.max(0, 6 - baseCount));
}

export function getSavedReport(listingId) {
  const reports = readJson(STORAGE_KEYS.REPORTS, {});
  return reports[listingId] || null;
}

export function getSavedReportsMap() {
  return readJson(STORAGE_KEYS.REPORTS, {});
}

export async function analyse(listing) {
  // Realistic 2.0–2.5 second AI thinking delay
  const delayMs = 2100 + Math.floor(Math.random() * 450);
  await new Promise((resolve) => setTimeout(resolve, delayMs));

  const matchedRecord = matchLibraryRecord(listing);
  const hazardous = isHazardousMaterial(listing, matchedRecord);
  const hazardTier = hazardous
    ? 'high'
    : matchedRecord.hazardLevel === 'Caution'
      ? 'medium'
      : 'low';

  let rawIdeas = matchedRecord.ideas.map((idea) => ({
    ...idea,
    title: scrubForbiddenWords(idea.title),
    whySuits: scrubForbiddenWords(idea.whySuits),
    safety: scrubForbiddenWords(idea.safety),
    evidenceLabel: 'AI-suggested, verify before use',
  }));

  if (hazardous) {
    const handoverIdea = {
      title: 'Authorised Recycler / Safe Handover',
      whySuits:
        'Prioritised pathway when materials carry chemical, heavy-metal, fire, or environmental hazards.',
      difficulty: 'Easy',
      whoCanMake: 'Authorised recyclers & registered collection centres',
      tools: ['Sealed containment bin', 'PPE gloves & mask', 'Handover manifest'],
      extraMaterials: ['Hazard identification label'],
      steps: [
        'Keep items intact—never burn, crush, smelt, or open sealed cells.',
        'Store in a dry, ventilated, non-conductive container away from ignition sources.',
        'Transfer directly to a government-authorised recycler or registered take-back partner.',
      ],
      safety:
        'Safety first: Authorised recycler / safe handover is strongly preferred over DIY processing.',
      evidenceLabel: 'AI-suggested, verify before use',
    };
    const withoutDup = rawIdeas.filter(
      (i) => !i.title.toLowerCase().includes('authorised')
    );
    rawIdeas = [handoverIdea, ...withoutDup].slice(0, 6);
  } else {
    rawIdeas = rawIdeas.filter(
      (i) => !i.title.toLowerCase().includes('authorised recycler')
    );
    if (rawIdeas.length < 5) {
      rawIdeas = [...rawIdeas, ...buildFallbackExtraIdeas(listing, rawIdeas.length)];
    }
  }

  const ideas = rawIdeas.slice(0, 8);
  const matchedBuyers = matchRegisteredBuyersForListing(listing);

  const report = {
    listingId: listing?.id || 'draft',
    matchedMaterialName: matchedRecord.name,
    matchedCategory: matchedRecord.category,
    hazardLevel: hazardous ? 'Authorised Recycler' : matchedRecord.hazardLevel,
    hazardTier,
    isHazardous: hazardous,
    safetyBanner: hazardous
      ? scrubForbiddenWords(
          `Safety first: ${matchedRecord.safetyNote} Prefer authorised recycler / safe handover.`
        )
      : scrubForbiddenWords(
          `${matchedRecord.safetyNote} Wear protective gloves and a dust mask where cutting or sanding applies.`
        ),
    ideas,
    matchedBuyers,
    commonBuyerTypes: matchedRecord.buyerTypes.map((label) => ({
      label,
      badge: 'General suggestion',
    })),
    disclaimer:
      'AI-suggested, verify before use. These ideas are not guarantees of safety, market demand, or regulatory approval. Verify structural, chemical, and local legal requirements before making or selling.',
    evidenceLabel: 'AI-suggested, verify before use',
    generatedAt: new Date().toISOString(),
  };

  if (listing?.id) {
    const reports = readJson(STORAGE_KEYS.REPORTS, {});
    reports[listing.id] = report;
    writeJson(STORAGE_KEYS.REPORTS, reports);
  }

  return report;
}
