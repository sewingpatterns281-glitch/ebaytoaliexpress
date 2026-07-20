import type { ApiCredentials } from '@/types';

/**
 * Credential resolution order:
 *   1. Values saved on the Options page (chrome.storage.sync)
 *   2. Build-time environment variables (.env → import.meta.env)
 *
 * NOTE: keys bundled into a distributed extension are extractable by users.
 * For a public release, route API calls through your own backend proxy and
 * keep secrets server-side. For a personal/MVP build this is acceptable.
 */

const STORAGE_KEY = 'apiCredentials';

const envCredentials: ApiCredentials = {
  ebayClientId: import.meta.env.VITE_EBAY_CLIENT_ID ?? '',
  ebayClientSecret: import.meta.env.VITE_EBAY_CLIENT_SECRET ?? '',
  ebayEnv: import.meta.env.VITE_EBAY_ENV === 'SANDBOX' ? 'SANDBOX' : 'PRODUCTION',
  ebayMarketplace: import.meta.env.VITE_EBAY_MARKETPLACE ?? 'EBAY_US',
  aliAppKey: import.meta.env.VITE_ALIEXPRESS_APP_KEY ?? '',
  aliAppSecret: import.meta.env.VITE_ALIEXPRESS_APP_SECRET ?? '',
  aliTrackingId: import.meta.env.VITE_ALIEXPRESS_TRACKING_ID ?? 'default',
};

const isPlaceholder = (v: string) => !v || v.startsWith('your-');

export async function getCredentials(): Promise<ApiCredentials> {
  const stored = await chrome.storage.sync.get(STORAGE_KEY);
  const overrides = (stored[STORAGE_KEY] ?? {}) as Partial<ApiCredentials>;
  const merged = { ...envCredentials };
  for (const [key, value] of Object.entries(overrides)) {
    if (typeof value === 'string' && value.trim()) {
      (merged as Record<string, string>)[key] = value.trim();
    }
  }
  return merged;
}

export async function saveCredentialOverrides(overrides: Partial<ApiCredentials>): Promise<void> {
  await chrome.storage.sync.set({ [STORAGE_KEY]: overrides });
}

export async function getStoredOverrides(): Promise<Partial<ApiCredentials>> {
  const stored = await chrome.storage.sync.get(STORAGE_KEY);
  return (stored[STORAGE_KEY] ?? {}) as Partial<ApiCredentials>;
}

export function ebayConfigured(c: ApiCredentials): boolean {
  return !isPlaceholder(c.ebayClientId) && !isPlaceholder(c.ebayClientSecret);
}

export function aliConfigured(c: ApiCredentials): boolean {
  return !isPlaceholder(c.aliAppKey) && !isPlaceholder(c.aliAppSecret);
}

/** Business assumptions used in profit estimation. Tune as needed. */
export const FEES = {
  /** eBay final value fee (typical category) as a fraction of sale price. */
  ebayFinalValueRate: 0.1325,
  /** Fixed per-order fee eBay charges. */
  ebayPerOrderFee: 0.3,
  /** Assumed default AliExpress→buyer shipping days when the API omits it. */
  defaultShippingDays: 15,
} as const;
