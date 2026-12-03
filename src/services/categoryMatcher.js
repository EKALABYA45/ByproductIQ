/**
 * Normalizes category labels so buyer interests like "Plastic", "Paper & Cardboard",
 * and "Fabric" match canonical library categories ("Plastics", "Paper & Pulp", "Textiles").
 */

const CATEGORY_ALIASES = {
  rubber: 'rubber',
  plastics: 'plastic',
  plastic: 'plastic',
  'paper & pulp': 'paper',
  'paper & cardboard': 'paper',
  paper: 'paper',
  cardboard: 'paper',
  textiles: 'textile',
  fabric: 'textile',
  glass: 'glass',
  'timber & wood': 'wood',
  timber: 'wood',
  wood: 'wood',
  'stone & ceramic': 'stone',
  metals: 'metal',
  'agri-waste': 'agri',
  'e-waste & hazardous': 'ewaste',
  'organic & wax': 'organic',
  'composite & packaging': 'composite',
};

export function normalizeCategoryGroup(label) {
  const key = String(label || '').trim().toLowerCase();
  return CATEGORY_ALIASES[key] || key;
}

export function doesBuyerMatchCategory(interests, listingCategory) {
  if (!Array.isArray(interests) || !listingCategory) return false;
  const target = normalizeCategoryGroup(listingCategory);
  return interests.some((item) => normalizeCategoryGroup(item) === target);
}
