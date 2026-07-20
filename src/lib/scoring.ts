import { FEES } from '@/lib/config';
import type {
  AliExpressProduct,
  EbayListing,
  ProductOpportunity,
  ScoreBreakdown,
} from '@/types';
import { buildMarketStats } from '@/lib/matching';

/**
 * Opportunity scoring: each component is normalised to 0–100, then combined
 * with weights that favour profit margin and proven demand.
 */
const WEIGHTS: Record<keyof ScoreBreakdown, number> = {
  margin: 0.35,
  demand: 0.25,
  rating: 0.15,
  shipping: 0.15,
  competition: 0.1,
};

const clamp = (v: number, min = 0, max = 100) => Math.min(max, Math.max(min, v));

/** Profit after estimated eBay fees when reselling at `resalePrice`. */
export function estimateProfit(costPrice: number, resalePrice: number): number {
  const fees = resalePrice * FEES.ebayFinalValueRate + FEES.ebayPerOrderFee;
  return resalePrice - fees - costPrice;
}

function scoreMargin(profitMargin: number): number {
  // 0 % margin → 0 points; 50 %+ margin → 100 points.
  return clamp((profitMargin / 0.5) * 100);
}

function scoreDemand(recentOrders: number): number {
  // Log scale: 10 orders ≈ 33, 100 ≈ 66, 1000+ ≈ 100.
  if (recentOrders <= 0) return 0;
  return clamp((Math.log10(recentOrders) / 3) * 100);
}

function scoreRating(evaluateRate: number, avgSellerFeedback: number): number {
  // Blend product rating (AliExpress) with matched eBay seller quality.
  // Ratings below 80 % are treated as 0 — bad products, not "slightly worse".
  const productScore = clamp(((evaluateRate - 80) / 20) * 100);
  const marketScore = avgSellerFeedback > 0 ? clamp(((avgSellerFeedback - 80) / 20) * 100) : productScore;
  return productScore * 0.7 + marketScore * 0.3;
}

function scoreShipping(shippingDays: number): number {
  // ≤7 days → 100; 30+ days → 0.
  return clamp(((30 - shippingDays) / 23) * 100);
}

function scoreCompetition(matchedCount: number): number {
  // Sweet spot: some eBay sellers prove the market exists, too many means
  // a crowded race to the bottom. Peak around 5–15 matched listings.
  if (matchedCount === 0) return 0;
  if (matchedCount <= 15) return clamp((matchedCount / 5) * 100);
  return clamp(100 - (matchedCount - 15) * 4);
}

/**
 * Pairs each AliExpress product with its eBay market stats, computes profit
 * and the weighted opportunity score, and returns opportunities ranked
 * best-first. Products with no comparable eBay listings or negative profit
 * are still returned (ranked low) so the user sees why they scored poorly —
 * except products with zero matches, which are dropped as incomparable.
 */
export function rankOpportunities(
  products: AliExpressProduct[],
  listings: EbayListing[],
): ProductOpportunity[] {
  const opportunities: ProductOpportunity[] = [];

  for (const product of products) {
    const ebay = buildMarketStats(product, listings);
    if (!ebay) continue;

    const resalePrice = ebay.medianPrice;
    const estimatedProfit = estimateProfit(product.price, resalePrice);
    const profitMargin = resalePrice > 0 ? estimatedProfit / resalePrice : 0;

    const breakdown: ScoreBreakdown = {
      margin: scoreMargin(profitMargin),
      demand: scoreDemand(product.recentOrders),
      rating: scoreRating(product.evaluateRate, ebay.avgSellerFeedback),
      shipping: scoreShipping(product.shippingDays),
      competition: scoreCompetition(ebay.matchedCount),
    };

    const opportunityScore = clamp(
      Object.entries(WEIGHTS).reduce(
        (sum, [key, weight]) => sum + breakdown[key as keyof ScoreBreakdown] * weight,
        0,
      ),
    );

    opportunities.push({
      product,
      ebay,
      resalePrice,
      estimatedProfit,
      profitMargin,
      opportunityScore,
      breakdown,
    });
  }

  return opportunities.sort((a, b) => b.opportunityScore - a.opportunityScore);
}
