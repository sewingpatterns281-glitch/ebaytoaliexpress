import { FEES } from '@/lib/config';
import { ApiError, type ApiCredentials, type AliExpressProduct } from '@/types';

/**
 * Client for the official AliExpress Open Platform Affiliate API.
 * Docs: https://openservice.aliexpress.com/doc/doc.htm
 *
 * Calls `aliexpress.affiliate.product.query` on the System Interface gateway
 * (api-sg.aliexpress.com/sync). Every request is signed with HMAC-SHA256 of
 * the alphabetically sorted parameters using the AppSecret, per the platform's
 * "sign_method=sha256" specification.
 */

const GATEWAY = 'https://api-sg.aliexpress.com/sync';
const METHOD = 'aliexpress.affiliate.product.query';

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return Array.from(new Uint8Array(signature))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

async function signParams(params: Record<string, string>, appSecret: string): Promise<string> {
  const base = Object.keys(params)
    .sort()
    .map((key) => key + params[key])
    .join('');
  return hmacSha256Hex(appSecret, base);
}

interface AffiliateProduct {
  product_id: number | string;
  product_title: string;
  product_main_image_url: string;
  product_detail_url: string;
  promotion_link?: string;
  target_sale_price: string;
  target_sale_price_currency: string;
  lastest_volume?: number;
  evaluate_rate?: string;
  shop_url?: string;
  second_level_category_name?: string;
  first_level_category_name?: string;
}

interface AffiliateQueryResponse {
  aliexpress_affiliate_product_query_response?: {
    resp_result?: {
      resp_code?: number;
      resp_msg?: string;
      result?: {
        products?: { product?: AffiliateProduct[] };
        total_record_count?: number;
      };
    };
  };
  error_response?: { code?: string | number; msg?: string; sub_msg?: string };
}

/** Search live AliExpress products for a keyword. */
export async function searchAliExpressProducts(
  creds: ApiCredentials,
  keyword: string,
  pageSize = 20,
): Promise<AliExpressProduct[]> {
  const params: Record<string, string> = {
    method: METHOD,
    app_key: creds.aliAppKey,
    sign_method: 'sha256',
    timestamp: String(Date.now()),
    keywords: keyword,
    page_size: String(pageSize),
    page_no: '1',
    target_currency: 'USD',
    target_language: 'EN',
    tracking_id: creds.aliTrackingId || 'default',
    sort: 'LAST_VOLUME_DESC',
  };
  params.sign = await signParams(params, creds.aliAppSecret);

  let response: Response;
  try {
    response = await fetch(GATEWAY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(params),
    });
  } catch {
    throw new ApiError(
      'NETWORK_ERROR',
      'Could not reach AliExpress. Check your internet connection.',
    );
  }

  if (!response.ok) {
    throw new ApiError(
      'ALIEXPRESS_API_ERROR',
      `AliExpress request failed (HTTP ${response.status}).`,
    );
  }

  const data = (await response.json()) as AffiliateQueryResponse;

  if (data.error_response) {
    const { msg, sub_msg } = data.error_response;
    throw new ApiError(
      'ALIEXPRESS_API_ERROR',
      `AliExpress API error: ${msg ?? 'unknown'}${sub_msg ? ` — ${sub_msg}` : ''}. Verify your AppKey/AppSecret.`,
    );
  }

  const respResult = data.aliexpress_affiliate_product_query_response?.resp_result;
  if (respResult?.resp_code !== undefined && respResult.resp_code !== 200) {
    throw new ApiError(
      'ALIEXPRESS_API_ERROR',
      `AliExpress API error ${respResult.resp_code}: ${respResult.resp_msg ?? 'unknown'}`,
    );
  }

  const products = respResult?.result?.products?.product ?? [];
  return products
    .filter((p) => p.target_sale_price)
    .map((p) => ({
      productId: String(p.product_id),
      title: p.product_title,
      imageUrl: p.product_main_image_url,
      detailUrl: p.promotion_link || p.product_detail_url,
      price: parseFloat(p.target_sale_price),
      currency: p.target_sale_price_currency || 'USD',
      recentOrders: p.lastest_volume ?? 0,
      // evaluate_rate arrives as "96.5%"
      evaluateRate: p.evaluate_rate ? parseFloat(p.evaluate_rate) : 0,
      // The affiliate query API does not expose per-item logistics; use a
      // realistic default (AliExpress Standard Shipping to the US/EU).
      shippingDays: FEES.defaultShippingDays,
      storeUrl: p.shop_url,
    }) satisfies AliExpressProduct);
}
