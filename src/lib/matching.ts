import type { AliExpressProduct, EbayListing, EbayMarketStats } from '@/types';

/**
 * Title-based matching between an AliExpress product and eBay listings.
 * Both sides were fetched with the same user keyword, so we refine with
 * token-overlap (Jaccard) similarity to pick the listings that most likely
 * sell the same kind of item.
 */

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'for', 'with', 'of', 'to', 'in', 'on', 'by',
  'new', 'hot', 'sale', 'free', 'shipping', 'pcs', 'pc', 'set', 'lot',
  '2024', '2025', '2026',
]);

export function tokenize(title: string): Set<string> {
  const tokens = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOP_WORDS.has(t));
  return new Set(tokens);
}

export function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }
  return intersection / (a.size + b.size - intersection);
}

function median(sorted: number[]): number {
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

const MIN_SIMILARITY = 0.12;
const TOP_MATCH_COUNT = 3;

/**
 * Returns aggregate eBay market stats for one AliExpress product, or null
 * when no listing is similar enough to make a meaningful comparison.
 */
export function buildMarketStats(
  product: AliExpressProduct,
  listings: EbayListing[],
): EbayMarketStats | null {
  const productTokens = tokenize(product.title);

  const scored = listings
    .map((listing) => ({ listing, sim: jaccardSimilarity(productTokens, tokenize(listing.title)) }))
    .filter(({ sim, listing }) => sim >= MIN_SIMILARITY && listing.price > 0)
    .sort((a, b) => b.sim - a.sim);

  if (scored.length === 0) return null;

  const prices = scored.map(({ listing }) => listing.price + listing.shippingCost).sort((a, b) => a - b);
  const feedbacks = scored
    .map(({ listing }) => listing.sellerFeedbackPercentage)
    .filter((f): f is number => typeof f === 'number');

  return {
    matchedCount: scored.length,
    medianPrice: median(prices),
    minPrice: prices[0],
    maxPrice: prices[prices.length - 1],
    avgSellerFeedback:
      feedbacks.length > 0 ? feedbacks.reduce((s, f) => s + f, 0) / feedbacks.length : 0,
    topMatches: scored.slice(0, TOP_MATCH_COUNT).map(({ listing }) => listing),
  };
}
