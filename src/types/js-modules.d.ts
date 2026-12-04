import type {
  AiAnalysisReport,
  ChatMessageItem,
  EnquiryItem,
  ListingItem,
  MaterialRecord,
  UnitEconomicsResult,
  UserProfile,
  UserRole,
} from './domain';

declare module '@/src/data/materials' {
  export const MATERIAL_CATEGORIES: string[];
  export const CITIES: string[];
  export const MATERIALS_LIBRARY: MaterialRecord[];
}

declare module '@/src/data/aiImageNames' {
  export const AI_IMAGE_NAMES: string[];
  export function isAiGeneratedImage(src?: string | null): boolean;
}

declare module '@/src/data/imageManifestHelper' {
  export function hasManifestImage(src?: string | null): boolean;
}

declare module '@/src/data/listingPhotoResolver' {
  export function resolveListingPhoto(listing?: Partial<ListingItem> | null): string | null;
}

declare module '@/src/services/authService' {
  export interface NotificationItem {
    id: string;
    title: string;
    detail: string;
    time: string;
    href: string;
    isDemo: boolean;
  }

  export function getDemoCredentials(role: UserRole): { email: string; password: string };
  export function getSession(): UserProfile | null;
  export function getSessionAsync(): Promise<UserProfile | null>;
  export function login(params: {
    email: string;
    password: string;
    expectedRole?: UserRole;
  }): Promise<{ ok: boolean; user?: UserProfile; error?: string }>;
  export function register(payload: {
    role: UserRole;
    name: string;
    email: string;
    password: string;
    phone?: string;
    city: string;
    organizationName?: string;
    sellerType?: string;
    buyerType?: string;
    interests?: string[];
  }): Promise<{ ok: boolean; user?: UserProfile; error?: string }>;
  export function logout(): Promise<void> | void;
  export function updateProfile(
    userId: string,
    updates: Partial<UserProfile>
  ): Promise<{ ok: boolean; user?: UserProfile; error?: string }>;
  export function getAllSellers(): UserProfile[];
  export function getAllBuyers(): UserProfile[];
  export function getUserById(userId: string): UserProfile | null;
  export function getNotificationsForUser(user: UserProfile | null): NotificationItem[];
}

declare module '@/src/services/listingService' {
  export interface ListingFilters {
    status?: string;
    onlyActive?: boolean;
    sellerId?: string;
    category?: string;
    city?: string;
    condition?: string;
    negotiableOnly?: boolean;
    minQty?: string | number;
    maxQty?: string | number;
    minPrice?: string | number;
    maxPrice?: string | number;
    search?: string;
    sort?: string;
  }

  export function getListings(filters?: ListingFilters): ListingItem[];
  export function getListingById(id: string): ListingItem | null;
  export function getListingsBySeller(sellerId: string): ListingItem[];
  export function createListing(data: Partial<ListingItem>, seller: UserProfile): ListingItem;
  export function updateListing(id: string, updates: Partial<ListingItem>): ListingItem | null;
  export function deleteListing(id: string): boolean;
  export function saveDraft(sellerId: string, draftData: Record<string, unknown>): void;
  export function getDraft(sellerId: string): Record<string, unknown> | null;
  export function clearDraft(sellerId?: string): void;
  export function getSavedIds(buyerId: string): string[];
  export function toggleSave(buyerId: string, listingId: string): { saved: boolean; ids: string[] };
  export function getSavedListings(buyerId: string): ListingItem[];
  export function getRecommendedForBuyer(buyer: UserProfile | null): ListingItem[];
}

declare module '@/src/services/enquiryService' {
  export function getEnquiriesForSeller(sellerId: string): EnquiryItem[];
  export function getEnquiriesForBuyer(buyerId: string): EnquiryItem[];
  export function getEnquiryById(id: string): EnquiryItem | null;
  export function createEnquiry(params: {
    listing: ListingItem;
    buyer: UserProfile;
    requestedQuantity?: string;
    message: string;
    initiatorRole?: UserRole;
  }): EnquiryItem;
  export function respondToEnquiry(
    enquiryId: string,
    status: 'accepted' | 'declined',
    replyText?: string,
    sellerName?: string
  ): EnquiryItem | null;
  export function sendMessage(
    enquiryId: string,
    senderRole: UserRole,
    senderName: string,
    text: string
  ): EnquiryItem | null;
  export function getEnquiryCountsByListing(sellerId: string): Record<string, number>;
}

declare module '@/src/services/aiService' {
  export function isHazardousMaterial(listing: Partial<ListingItem>): boolean;
  export function matchRegisteredBuyersForListing(listing: Partial<ListingItem>): Array<UserProfile & { matchReason: string }>;
  export function getSavedReport(listingId: string): AiAnalysisReport | null;
  export function getSavedReportsMap(): Record<string, AiAnalysisReport>;
  export function analyse(listing: Partial<ListingItem>): Promise<AiAnalysisReport>;
}

declare module '@/src/services/chatService' {
  export function createChatMessage(role: 'user' | 'assistant', text: string): ChatMessageItem;
  export function getCooldownInfo(lastSendAt: number, cooldownMs?: number): {
    now: number;
    remainingSeconds: number;
  };
  export function getChatHistory(): ChatMessageItem[];
  export function saveChatHistory(messages: ChatMessageItem[]): ChatMessageItem[];
  export function clearChatHistory(): ChatMessageItem[];
  export function sendChatMessage(params: {
    messages: ChatMessageItem[];
    context?: {
      name: string;
      category?: string;
      quantity?: number | string;
      unit?: string;
      city?: string;
    } | null;
  }): Promise<{ ok: boolean; reply?: string; error?: string }>;
}

declare module '@/api/chat' {
  export function processChatPayload(body: unknown): Promise<{
    status: number;
    payload: { reply?: string; error?: string };
  }>;
}

declare module '@/api/controller/*' {
  const controller: Record<string, (...args: unknown[]) => unknown>;
  export = controller;
}

declare module '@/src/services/calcService' {
  export const EXCLUDED_COSTS: string[];
  export const HYPOTHESIS_SALES_CHANNELS: { channel: string; note: string; badge: string }[];
  export function calculateUnitEconomics(inputs: {
    quantity?: string | number;
    usableFractionPct?: string | number;
    yieldPerUnit?: string | number;
    materialCostTotal?: string | number;
    labourCostTotal?: string | number;
    energyCostTotal?: string | number;
    packagingCostPerUnit?: string | number;
    assumedSellingPrice?: string | number;
    fixedCosts?: string | number;
  }): UnitEconomicsResult;
}
