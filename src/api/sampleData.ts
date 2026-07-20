import type { AliExpressProduct, EbayListing } from '@/types';

/**
 * Bundled sample data for demo mode — used only when API credentials are not
 * configured, so the extension can be evaluated end-to-end (matching, scoring,
 * ranking, UI) before any developer accounts are set up. Results shown from
 * this data are clearly labelled "Demo data" in the UI.
 */

export function sampleAliExpressProducts(keyword: string): AliExpressProduct[] {
  const base: Array<Partial<AliExpressProduct> & { title: string; price: number }> = [
    { title: `Interactive ${keyword} smart ball automatic rolling USB rechargeable`, price: 4.82, recentOrders: 3200, evaluateRate: 96.8, shippingDays: 12 },
    { title: `Durable chew ${keyword} rope cotton knot set 5 pack aggressive`, price: 2.15, recentOrders: 1850, evaluateRate: 94.2, shippingDays: 15 },
    { title: `LED flashing ${keyword} glow bouncing ball silicone pet safe`, price: 1.67, recentOrders: 940, evaluateRate: 92.5, shippingDays: 18 },
    { title: `Plush squeaky ${keyword} carrot shape soft stuffed bite resistant`, price: 3.4, recentOrders: 5600, evaluateRate: 97.3, shippingDays: 10 },
    { title: `Automatic laser ${keyword} teaser rotating rechargeable interactive exercise`, price: 8.9, recentOrders: 780, evaluateRate: 95.1, shippingDays: 14 },
    { title: `Snuffle mat ${keyword} slow feeding puzzle training blanket washable`, price: 6.25, recentOrders: 2400, evaluateRate: 96.0, shippingDays: 13 },
    { title: `TPR teeth cleaning ${keyword} molar stick bite toothbrush`, price: 1.98, recentOrders: 430, evaluateRate: 89.9, shippingDays: 20 },
    { title: `Tumbler leakage food dispenser ${keyword} treat ball IQ training`, price: 3.75, recentOrders: 1500, evaluateRate: 93.7, shippingDays: 15 },
  ];
  return base.map((p, i) => ({
    productId: `demo-ali-${i}`,
    title: p.title,
    imageUrl: '',
    detailUrl: 'https://www.aliexpress.com/',
    price: p.price,
    currency: 'USD',
    recentOrders: p.recentOrders ?? 100,
    evaluateRate: p.evaluateRate ?? 90,
    shippingDays: p.shippingDays ?? 15,
  }));
}

export function sampleEbayListings(keyword: string): EbayListing[] {
  const base: Array<{ title: string; price: number; feedback: number; shipping?: number }> = [
    { title: `Interactive smart ball ${keyword} automatic rolling rechargeable USB`, price: 16.99, feedback: 98.9 },
    { title: `Smart interactive rolling ball ${keyword} USB rechargeable motion`, price: 14.5, feedback: 99.2 },
    { title: `Automatic rolling ${keyword} ball interactive rechargeable`, price: 19.95, feedback: 97.4 },
    { title: `Rope chew ${keyword} cotton knot 5 pack durable aggressive chewers`, price: 11.99, feedback: 99.0 },
    { title: `Cotton rope knot chew set ${keyword} durable 5 pieces`, price: 9.49, feedback: 98.1, shipping: 2.99 },
    { title: `LED glow bouncing ball ${keyword} flashing silicone`, price: 7.99, feedback: 96.8 },
    { title: `Plush carrot squeaky ${keyword} soft stuffed bite resistant`, price: 12.99, feedback: 99.5 },
    { title: `Squeaky plush carrot ${keyword} stuffed soft`, price: 10.5, feedback: 98.7 },
    { title: `Carrot plush ${keyword} squeaky bite resistant soft`, price: 13.75, feedback: 97.9 },
    { title: `Automatic laser teaser ${keyword} rotating interactive exercise rechargeable`, price: 24.99, feedback: 98.4 },
    { title: `Rotating laser ${keyword} teaser automatic rechargeable`, price: 21.95, feedback: 96.5 },
    { title: `Snuffle mat ${keyword} slow feeder puzzle washable training`, price: 18.99, feedback: 99.1 },
    { title: `Slow feeding snuffle mat ${keyword} puzzle blanket`, price: 15.99, feedback: 98.6 },
    { title: `Teeth cleaning molar stick ${keyword} TPR toothbrush bite`, price: 8.99, feedback: 95.2 },
    { title: `Treat dispenser ball ${keyword} tumbler IQ training food leakage`, price: 13.49, feedback: 98.0 },
    { title: `Food dispensing treat ball ${keyword} IQ puzzle tumbler`, price: 11.25, feedback: 97.7 },
  ];
  return base.map((l, i) => ({
    itemId: `demo-ebay-${i}`,
    title: l.title,
    itemUrl: 'https://www.ebay.com/',
    price: l.price,
    currency: 'USD',
    sellerFeedbackPercentage: l.feedback,
    sellerFeedbackScore: 500 + i * 137,
    freeShipping: !l.shipping,
    shippingCost: l.shipping ?? 0,
    buyingOption: 'FIXED_PRICE',
  }));
}
