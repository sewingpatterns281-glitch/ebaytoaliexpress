# DropShip Scout 🔎

A Chrome extension (Manifest V3) that finds **winning dropshipping products**: it fetches live
products from the **official AliExpress Affiliate API**, fetches live listings from the **official
eBay Browse API**, compares prices/ratings/shipping, estimates profit after eBay fees, and ranks
everything by an **opportunity score** — all inside a clean popup.

## Features

- 🔍 Keyword search (e.g. `pet toys`) across both marketplaces simultaneously
- 💰 Per-product comparison: AliExpress cost vs. eBay median resale price
- 📈 Estimated profit & margin (accounts for ~13.25% eBay final value fee + $0.30/order)
- 🚚 Shipping-time and ⭐ seller/product-rating signals
- 🏆 0–100 **opportunity score** (weighted: margin 35%, demand 25%, rating 15%, shipping 15%, competition 10%) with a per-component breakdown
- 🔗 Top matched eBay listings linked from every product card
- 🧪 **Demo mode**: runs on bundled sample data until API keys are configured, so you can try the full flow immediately
- ⚙️ Options page to enter/override API credentials at runtime (stored in `chrome.storage.sync`)
- 🛡️ Typed message protocol, centralized error handling, loading/empty/error states

## Tech stack

TypeScript · React 18 · Vite 5 · Tailwind CSS 3 · Chrome Manifest V3 · Node.js ≥ 18

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Configure API keys (optional — the extension runs in demo mode without them)
cp .env.example .env
#    ...then edit .env with your credentials

# 3. Build the extension
npm run build
```

Then load it in Chrome:

1. Open `chrome://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked** and select the `dist/` folder
4. Pin **DropShip Scout** and click it — type a keyword like `pet toys`

During development, `npm run dev` rebuilds on every file change; press the refresh icon on the
extension card in `chrome://extensions` to pick up changes.

## Getting API credentials

### eBay Browse API

1. Create a free account at [developer.ebay.com](https://developer.ebay.com)
2. Create an **application keyset** (production or sandbox)
3. Copy the **Client ID (App ID)** and **Client Secret (Cert ID)** into `.env`
   (`VITE_EBAY_CLIENT_ID`, `VITE_EBAY_CLIENT_SECRET`) — or paste them into the extension's
   Options page after installing

The extension uses the OAuth2 **client-credentials** flow, which the Browse API's public search
supports without user consent. Tokens are minted and cached by the background service worker.

### AliExpress Affiliate API

1. Register at the [AliExpress Open Platform](https://openservice.aliexpress.com) (Affiliate/Portals program)
2. Create an app to obtain an **AppKey** and **AppSecret**
3. Put them in `.env` (`VITE_ALIEXPRESS_APP_KEY`, `VITE_ALIEXPRESS_APP_SECRET`) or the Options page

The extension calls the official `aliexpress.affiliate.product.query` method on the
`api-sg.aliexpress.com/sync` gateway, signing every request with HMAC-SHA256 per the platform spec.

> **Key precedence:** values saved on the Options page override build-time `.env` values.
> **Security note:** anything bundled into a browser extension can be extracted. For a public
> release, route API calls through your own backend proxy and keep secrets server-side; build-time
> env keys are appropriate only for personal/MVP use.

## How the opportunity score works

For each AliExpress product:

1. **Match** — eBay listings (fetched with the same keyword) are matched by title token overlap
   (Jaccard similarity with stop-word filtering); non-matching listings are ignored.
2. **Price** — the *median* delivered price (item + shipping) of matched listings is used as the
   realistic resale price, so a single outlier listing can't skew the estimate.
3. **Profit** — `resale − (13.25% final value fee + $0.30) − AliExpress cost`.
4. **Score** — five components normalized to 0–100 and weighted:

   | Component   | Weight | Signal                                                        |
   |-------------|--------|---------------------------------------------------------------|
   | Margin      | 35%    | Profit as % of resale price (50%+ margin ⇒ max score)         |
   | Demand      | 25%    | AliExpress recent order volume (log scale)                    |
   | Rating      | 15%    | Product positive-feedback % blended with eBay seller quality  |
   | Shipping    | 15%    | Estimated delivery days (≤7d ⇒ max, 30d+ ⇒ 0)                 |
   | Competition | 10%    | Matched eBay listing count (sweet spot ≈ 5–15 sellers)        |

All assumptions (fee rates, weights, thresholds) live in `src/lib/config.ts` and
`src/lib/scoring.ts` and are easy to tune.

## Project structure

```
├── public/manifest.json      # Chrome MV3 manifest
├── popup.html / options.html # Vite entry pages
├── src/
│   ├── background/index.ts   # MV3 service worker: message router + API orchestration
│   ├── api/
│   │   ├── ebay.ts           # eBay Browse API client (OAuth2 client-credentials)
│   │   ├── aliexpress.ts     # AliExpress Affiliate API client (HMAC-SHA256 signed)
│   │   └── sampleData.ts     # Demo-mode fixtures
│   ├── lib/
│   │   ├── config.ts         # Credential resolution (.env + chrome.storage) & fee constants
│   │   ├── matching.ts       # Title tokenization + Jaccard matching, market stats
│   │   ├── scoring.ts        # Profit estimation + weighted opportunity score
│   │   ├── messaging.ts      # Typed popup ↔ background request helper
│   │   └── format.ts         # Money/percent formatters
│   ├── popup/                # Popup React app (App.tsx, main.tsx)
│   ├── options/              # Options React app for credentials
│   ├── components/           # SearchBar, ProductCard, ScoreBadge, ErrorBanner, Spinner, EmptyState
│   ├── styles/tailwind.css
│   └── types/index.ts        # Shared domain types + typed message protocol
├── vite.config.ts            # Multi-entry build (popup, options, background worker)
└── .env.example
```

## Scripts

| Command             | Purpose                                        |
|---------------------|------------------------------------------------|
| `npm run build`     | Type-check + production build into `dist/`     |
| `npm run dev`       | Watch-mode rebuild for development             |
| `npm run typecheck` | TypeScript check only                          |
| `npm run zip`       | Build and package `dropship-scout.zip`         |

## Architecture notes

- **All network calls live in the background service worker** — MV3 `host_permissions` grant it
  cross-origin `fetch`, and the popup stays a thin UI over a typed `chrome.runtime` message
  protocol (`src/types/index.ts`). This is also the natural seam for future AI features.
- **Errors are first-class**: every failure path maps to an `ApiError` with a machine-readable
  code; the popup renders actionable messages (e.g. auth failures deep-link to the Options page).
- **eBay tokens are cached in-memory** with expiry slack; if Chrome tears the worker down, the
  next search simply mints a new token.

## Roadmap / future AI features

The message-router architecture makes these straightforward to add as new request types:

- 🤖 LLM-based product–listing matching (replace Jaccard with embeddings/Claude)
- ✍️ AI-generated eBay listing titles & descriptions for a chosen product
- 📊 Trend analysis across saved searches, price-history tracking
- 🔔 Scheduled background scans (`chrome.alarms`) with opportunity alerts

## License

MIT
