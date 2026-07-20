/** Shared domain types used across the popup, background worker and API clients. */

export interface AliExpressProduct {
  productId: string;
  title: string;
  imageUrl: string;
  detailUrl: string;
  /** Sale price in the target currency (USD by default). */
  price: number;
  currency: string;
  /** Orders in the last period — AliExpress "lastest_volume". Demand proxy. */
  recentOrders: number;
  /** Positive feedback rate of the product, 0–100. */
  evaluateRate: number;
  /** Estimated door-to-door shipping time in days. */
  shippingDays: number;
  storeName?: string;
  storeUrl?: string;
}

export interface EbayListing {
  itemId: string;
  title: string;
  imageUrl?: string;
  itemUrl: string;
  price: number;
  currency: string;
  /** Seller positive feedback percentage, 0–100. */
  sellerFeedbackPercentage?: number;
  sellerFeedbackScore?: number;
  freeShipping: boolean;
  shippingCost: number;
  buyingOption?: string;
}

/** Aggregate stats about the eBay listings matched to one AliExpress product. */
export interface EbayMarketStats {
  matchedCount: number;
  medianPrice: number;
  minPrice: number;
  maxPrice: number;
  avgSellerFeedback: number;
  /** The strongest-matching listings, for display. */
  topMatches: EbayListing[];
}

export interface ScoreBreakdown {
  /** 0–100 each; weighted into the final opportunity score. */
  margin: number;
  demand: number;
  rating: number;
  shipping: number;
  competition: number;
}

export interface ProductOpportunity {
  product: AliExpressProduct;
  ebay: EbayMarketStats;
  /** Suggested eBay resale price (median of matched listings). */
  resalePrice: number;
  /** Absolute profit in USD after estimated eBay fees. */
  estimatedProfit: number;
  /** Profit as a fraction of the resale price, e.g. 0.35 = 35 %. */
  profitMargin: number;
  /** Final 0–100 opportunity score. */
  opportunityScore: number;
  breakdown: ScoreBreakdown;
}

export interface SearchResult {
  keyword: string;
  opportunities: ProductOpportunity[];
  /** True when results came from bundled sample data instead of live APIs. */
  demo: boolean;
  fetchedAt: number;
  ebayListingCount: number;
}

/** Runtime credentials — build-time env vars overridable via the Options page. */
export interface ApiCredentials {
  ebayClientId: string;
  ebayClientSecret: string;
  ebayEnv: 'PRODUCTION' | 'SANDBOX';
  ebayMarketplace: string;
  aliAppKey: string;
  aliAppSecret: string;
  aliTrackingId: string;
}

/** Typed request/response protocol between popup and background worker. */
export type BackgroundRequest =
  | { type: 'SEARCH'; keyword: string }
  | { type: 'GET_CREDENTIAL_STATUS' };

export type BackgroundResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: ErrorCode };

export type ErrorCode =
  | 'MISSING_CREDENTIALS'
  | 'EBAY_AUTH_FAILED'
  | 'EBAY_API_ERROR'
  | 'ALIEXPRESS_API_ERROR'
  | 'NETWORK_ERROR'
  | 'NO_RESULTS'
  | 'UNKNOWN';

export interface CredentialStatus {
  ebayConfigured: boolean;
  aliConfigured: boolean;
}

export class ApiError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
