export type UserRole = 'seller' | 'buyer';

export interface UserProfile {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  city: string;
  organizationName?: string;
  sellerType?: string;
  showPhone?: boolean;
  buyerType?: string;
  interests?: string[];
  isDemo: boolean;
  isTeamTestAccount?: boolean;
  createdAt: string;
}

export interface ListingItem {
  id: string;
  sellerId: string;
  sellerName: string;
  title: string;
  materialName: string;
  category: string;
  description: string;
  quantity: number;
  unit: string;
  frequency: string;
  condition: string;
  city: string;
  price: number;
  priceUnit: string;
  negotiable: boolean;
  negotiableTerms: string;
  openToOffers: boolean;
  photos: string[];
  gradient: [string, string];
  status: 'active' | 'paused' | 'sold';
  hasAiReport: boolean;
  isDemo: boolean;
  createdAt: string;
}

export interface EnquiryMessage {
  id: string;
  senderRole: UserRole;
  senderName: string;
  text: string;
  timestamp: string;
}

export interface EnquiryItem {
  id: string;
  listingId: string;
  listingTitle: string;
  sellerId: string;
  sellerName: string;
  buyerId: string;
  buyerName: string;
  buyerCity: string;
  requestedQuantity: string;
  status: 'pending' | 'sent' | 'accepted' | 'declined';
  unreadForSeller: boolean;
  unreadForBuyer: boolean;
  isDemo: boolean;
  createdAt: string;
  messages: EnquiryMessage[];
}

export interface AiIdeaItem {
  title: string;
  whySuits: string;
  difficulty: string;
  whoCanMake: string;
  tools: string[];
  extraMaterials: string[];
  steps: string[];
  safety: string;
  evidenceLabel: string;
}

export interface MatchedBuyerItem extends UserProfile {
  matchReason: string;
}

export interface AiAnalysisReport {
  listingId: string;
  matchedMaterialName: string;
  matchedCategory: string;
  hazardLevel: string;
  hazardTier: 'low' | 'medium' | 'high';
  isHazardous: boolean;
  safetyBanner: string;
  ideas: AiIdeaItem[];
  matchedBuyers: MatchedBuyerItem[];
  commonBuyerTypes: { label: string; badge: string }[];
  disclaimer: string;
  evidenceLabel: string;
  generatedAt: string;
}

export interface MaterialRecord {
  slug: string;
  name: string;
  category: string;
  aliases: string[];
  photo?: string;
  hazardLevel: string;
  safetyNote: string;
  buyerTypes: string[];
  isDemo: boolean;
  evidenceLabel: string;
  ideas: AiIdeaItem[];
}

export interface UnitEconomicsResult {
  usableMaterial: number;
  outputUnits: number;
  variableCostPerUnit: number | null;
  contributionPerUnit: number | null;
  breakEvenUnits: number | null;
  breakEvenReason: string;
  totalVariableCost: number;
  totalBatchCost: number;
  missingInputs: string[];
  excludedCosts: string[];
  breakdown: { label: string; amount: number; color: string; pct: number }[];
  label: string;
}

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}
