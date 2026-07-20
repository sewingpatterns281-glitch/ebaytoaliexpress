import { searchAliExpressProducts } from '@/api/aliexpress';
import { searchEbayListings } from '@/api/ebay';
import { sampleAliExpressProducts, sampleEbayListings } from '@/api/sampleData';
import { aliConfigured, ebayConfigured, getCredentials } from '@/lib/config';
import { rankOpportunities } from '@/lib/scoring';
import {
  ApiError,
  type BackgroundRequest,
  type BackgroundResponse,
  type CredentialStatus,
  type SearchResult,
} from '@/types';

/**
 * MV3 service worker: owns all network calls (host_permissions grant it
 * cross-origin fetch, which the popup page does not have) and responds to
 * typed messages from the popup.
 */

async function handleSearch(keyword: string): Promise<SearchResult> {
  const trimmed = keyword.trim();
  if (!trimmed) {
    throw new ApiError('UNKNOWN', 'Please enter a keyword to search.');
  }

  const creds = await getCredentials();
  const live = ebayConfigured(creds) && aliConfigured(creds);

  // Fetch both marketplaces in parallel.
  const [products, listings] = live
    ? await Promise.all([
        searchAliExpressProducts(creds, trimmed),
        searchEbayListings(creds, trimmed),
      ])
    : [sampleAliExpressProducts(trimmed), sampleEbayListings(trimmed)];

  if (products.length === 0) {
    throw new ApiError('NO_RESULTS', `No AliExpress products found for “${trimmed}”.`);
  }
  if (listings.length === 0) {
    throw new ApiError('NO_RESULTS', `No eBay listings found for “${trimmed}” to compare against.`);
  }

  const opportunities = rankOpportunities(products, listings);
  if (opportunities.length === 0) {
    throw new ApiError(
      'NO_RESULTS',
      'Found products on both marketplaces, but none were similar enough to compare. Try a more specific keyword.',
    );
  }

  return {
    keyword: trimmed,
    opportunities,
    demo: !live,
    fetchedAt: Date.now(),
    ebayListingCount: listings.length,
  };
}

async function handleCredentialStatus(): Promise<CredentialStatus> {
  const creds = await getCredentials();
  return {
    ebayConfigured: ebayConfigured(creds),
    aliConfigured: aliConfigured(creds),
  };
}

function toErrorResponse(err: unknown): BackgroundResponse<never> {
  if (err instanceof ApiError) {
    return { ok: false, error: err.message, code: err.code };
  }
  console.error('[DropShip Scout] unexpected error', err);
  return {
    ok: false,
    error: err instanceof Error ? err.message : 'Something went wrong. Please try again.',
    code: 'UNKNOWN',
  };
}

chrome.runtime.onMessage.addListener(
  (request: BackgroundRequest, _sender, sendResponse: (response: BackgroundResponse<unknown>) => void) => {
    (async () => {
      try {
        switch (request.type) {
          case 'SEARCH':
            sendResponse({ ok: true, data: await handleSearch(request.keyword) });
            break;
          case 'GET_CREDENTIAL_STATUS':
            sendResponse({ ok: true, data: await handleCredentialStatus() });
            break;
          default:
            sendResponse({ ok: false, error: 'Unknown request type.', code: 'UNKNOWN' });
        }
      } catch (err) {
        sendResponse(toErrorResponse(err));
      }
    })();
    // Keep the message channel open for the async response.
    return true;
  },
);
