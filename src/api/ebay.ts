import { ApiError, type ApiCredentials, type EbayListing } from '@/types';

/**
 * Client for the official eBay Browse API.
 * Docs: https://developer.ebay.com/api-docs/buy/browse/overview.html
 *
 * Uses the OAuth2 client-credentials flow (Application access token) — the
 * Browse API's public search does not require user consent. Tokens are cached
 * in memory until shortly before expiry (the MV3 worker may be torn down at
 * any time, in which case we simply mint a new token on the next search).
 */

const SCOPE = 'https://api.ebay.com/oauth/api_scope';

interface CachedToken {
  token: string;
  expiresAt: number;
}

let cachedToken: CachedToken | null = null;

function apiHost(env: ApiCredentials['ebayEnv']): string {
  return env === 'SANDBOX' ? 'https://api.sandbox.ebay.com' : 'https://api.ebay.com';
}

async function getAccessToken(creds: ApiCredentials): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.token;
  }

  const basic = btoa(`${creds.ebayClientId}:${creds.ebayClientSecret}`);
  let response: Response;
  try {
    response = await fetch(`${apiHost(creds.ebayEnv)}/identity/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${basic}`,
      },
      body: new URLSearchParams({ grant_type: 'client_credentials', scope: SCOPE }),
    });
  } catch {
    throw new ApiError('NETWORK_ERROR', 'Could not reach eBay. Check your internet connection.');
  }

  if (!response.ok) {
    throw new ApiError(
      'EBAY_AUTH_FAILED',
      `eBay authentication failed (HTTP ${response.status}). Verify your Client ID/Secret and environment (${creds.ebayEnv}).`,
    );
  }

  const data = (await response.json()) as { access_token: string; expires_in: number };
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  return data.access_token;
}

interface BrowseItemSummary {
  itemId: string;
  title: string;
  image?: { imageUrl: string };
  itemWebUrl: string;
  price?: { value: string; currency: string };
  seller?: { feedbackPercentage?: string; feedbackScore?: number };
  shippingOptions?: Array<{
    shippingCostType?: string;
    shippingCost?: { value: string; currency: string };
  }>;
  buyingOptions?: string[];
}

interface BrowseSearchResponse {
  itemSummaries?: BrowseItemSummary[];
  total?: number;
}

/** Search live eBay listings for a keyword. */
export async function searchEbayListings(
  creds: ApiCredentials,
  keyword: string,
  limit = 50,
): Promise<EbayListing[]> {
  const token = await getAccessToken(creds);

  const params = new URLSearchParams({
    q: keyword,
    limit: String(limit),
    // Fixed-price listings are what dropshippers compete with.
    filter: 'buyingOptions:{FIXED_PRICE}',
  });

  let response: Response;
  try {
    response = await fetch(
      `${apiHost(creds.ebayEnv)}/buy/browse/v1/item_summary/search?${params}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-EBAY-C-MARKETPLACE-ID': creds.ebayMarketplace,
          'Content-Type': 'application/json',
        },
      },
    );
  } catch {
    throw new ApiError('NETWORK_ERROR', 'Could not reach eBay. Check your internet connection.');
  }

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new ApiError(
      'EBAY_API_ERROR',
      `eBay search failed (HTTP ${response.status}). ${body.slice(0, 200)}`,
    );
  }

  const data = (await response.json()) as BrowseSearchResponse;
  return (data.itemSummaries ?? [])
    .filter((item) => item.price?.value)
    .map((item) => {
      const shipping = item.shippingOptions?.[0];
      const shippingCost = shipping?.shippingCost ? parseFloat(shipping.shippingCost.value) : 0;
      return {
        itemId: item.itemId,
        title: item.title,
        imageUrl: item.image?.imageUrl,
        itemUrl: item.itemWebUrl,
        price: parseFloat(item.price!.value),
        currency: item.price!.currency,
        sellerFeedbackPercentage: item.seller?.feedbackPercentage
          ? parseFloat(item.seller.feedbackPercentage)
          : undefined,
        sellerFeedbackScore: item.seller?.feedbackScore,
        freeShipping: shippingCost === 0,
        shippingCost: Number.isFinite(shippingCost) ? shippingCost : 0,
        buyingOption: item.buyingOptions?.[0],
      } satisfies EbayListing;
    });
}
