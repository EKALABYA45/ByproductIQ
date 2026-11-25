/**
 * Plain deterministic JavaScript unit economics calculator (NEVER AI).
 * No prefilled prices or yields — every projection comes strictly from user inputs.
 */

export const EXCLUDED_COSTS = [
  'Workshop / studio rent & facility lease',
  'Income tax, GST & municipal levies',
  'Business licences, testing & permits',
  'Marketing, ads & marketplace commissions',
  'Equipment purchase & depreciation',
];

export const HYPOTHESIS_SALES_CHANNELS = [
  {
    channel: 'Local weekend craft & flea pop-ups',
    note: 'Useful for small test runs and direct customer feedback.',
    badge: 'Hypothesis',
  },
  {
    channel: 'B2B hospitality / cafe / studio supply',
    note: 'Bulk trays, coasters, or planters sold directly to nearby venues.',
    badge: 'Hypothesis',
  },
  {
    channel: 'Campus & eco-boutique consignment shelves',
    note: 'Low upfront listing risk; confirm commission terms beforehand.',
    badge: 'Hypothesis',
  },
  {
    channel: 'Direct WhatsApp / Instagram studio orders',
    note: 'Made-to-order batches after sharing physical sample photos.',
    badge: 'Hypothesis',
  },
];

function numOrNull(val) {
  if (val === '' || val === null || val === undefined) return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

export function calculateUnitEconomics(inputs) {
  const quantity = numOrNull(inputs.quantity);
  const usableFractionPct = numOrNull(inputs.usableFractionPct);
  const yieldPerUnit = numOrNull(inputs.yieldPerUnit);
  const materialCostTotal = numOrNull(inputs.materialCostTotal);
  const labourCostTotal = numOrNull(inputs.labourCostTotal);
  const energyCostTotal = numOrNull(inputs.energyCostTotal);
  const packagingCostPerUnit = numOrNull(inputs.packagingCostPerUnit);
  const assumedSellingPrice = numOrNull(inputs.assumedSellingPrice);
  const fixedCosts = numOrNull(inputs.fixedCosts);

  const missingInputs = [];
  if (!quantity || quantity <= 0) missingInputs.push('Batch quantity (> 0)');
  if (!usableFractionPct || usableFractionPct <= 0) missingInputs.push('Usable fraction (%)');
  if (!yieldPerUnit || yieldPerUnit <= 0) missingInputs.push('Yield (output units per usable material unit)');
  if (materialCostTotal === null) missingInputs.push('Total material cost');
  if (labourCostTotal === null) missingInputs.push('Total labour cost');
  if (energyCostTotal === null) missingInputs.push('Total energy / utilities cost');
  if (packagingCostPerUnit === null) missingInputs.push('Packaging cost per output unit');
  if (!assumedSellingPrice || assumedSellingPrice <= 0) missingInputs.push('Assumed selling price per unit');
  if (fixedCosts === null) missingInputs.push('Batch fixed / setup costs');

  const safeQty = Math.max(0, quantity || 0);
  const safeFraction = Math.min(100, Math.max(0, usableFractionPct || 0));
  const safeYield = Math.max(0, yieldPerUnit || 0);

  const usableMaterial = +(safeQty * (safeFraction / 100)).toFixed(2);
  const outputUnits = Math.floor(usableMaterial * safeYield);

  const matCost = Math.max(0, materialCostTotal || 0);
  const labCost = Math.max(0, labourCostTotal || 0);
  const engCost = Math.max(0, energyCostTotal || 0);
  const packPerUnit = Math.max(0, packagingCostPerUnit || 0);
  const sellPrice = Math.max(0, assumedSellingPrice || 0);
  const fixCost = Math.max(0, fixedCosts || 0);

  const totalPackCost = packPerUnit * outputUnits;
  const totalVariableCost = matCost + labCost + engCost + totalPackCost;

  const variableCostPerUnit = outputUnits > 0 ? +(totalVariableCost / outputUnits).toFixed(2) : null;
  const contributionPerUnit =
    variableCostPerUnit !== null && assumedSellingPrice !== null
      ? +(sellPrice - variableCostPerUnit).toFixed(2)
      : null;

  let breakEvenUnits = null;
  let breakEvenReason = '';

  if (outputUnits <= 0) {
    breakEvenReason = 'Enter positive batch quantity, usable fraction, and yield to compute output units.';
  } else if (assumedSellingPrice === null || assumedSellingPrice <= 0) {
    breakEvenReason = 'Enter an assumed selling price above 0 to evaluate break-even units.';
  } else if (contributionPerUnit === null || contributionPerUnit <= 0) {
    breakEvenReason = `Contribution per unit is ${contributionPerUnit !== null ? `Rs ${contributionPerUnit}` : 'not positive'}. Selling price (Rs ${sellPrice}) does not exceed variable cost per unit (Rs ${variableCostPerUnit}), so fixed costs cannot be recovered.`;
  } else {
    breakEvenUnits = fixCost === 0 ? 0 : Math.ceil(fixCost / contributionPerUnit);
  }

  const totalBatchCost = totalVariableCost + fixCost;
  const breakdown = [
    { label: 'Material', amount: matCost, color: '#B7E36B' },
    { label: 'Labour', amount: labCost, color: '#3D7BFF' },
    { label: 'Energy', amount: engCost, color: '#FFD23F' },
    { label: 'Packaging', amount: +totalPackCost.toFixed(2), color: '#FF4F9A' },
    { label: 'Fixed / Setup', amount: fixCost, color: '#C8A26B' },
  ].map((item) => ({
    ...item,
    pct: totalBatchCost > 0 ? Math.round((item.amount / totalBatchCost) * 100) : 0,
  }));

  return {
    usableMaterial,
    outputUnits,
    variableCostPerUnit,
    contributionPerUnit,
    breakEvenUnits,
    breakEvenReason,
    totalVariableCost: +totalVariableCost.toFixed(2),
    totalBatchCost: +totalBatchCost.toFixed(2),
    missingInputs,
    excludedCosts: EXCLUDED_COSTS,
    breakdown,
    label: 'Estimate from your assumptions',
  };
}
