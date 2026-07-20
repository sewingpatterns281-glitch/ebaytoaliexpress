import { useState } from 'react';
import ScoreBadge from './ScoreBadge';
import { formatCompact, formatMoney, formatPercent } from '@/lib/format';
import type { ProductOpportunity } from '@/types';

interface Props {
  opportunity: ProductOpportunity;
  rank: number;
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <dt className="text-[10px] uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className={`text-xs font-semibold ${accent ? 'text-emerald-700' : 'text-slate-700'}`}>
        {value}
      </dd>
    </div>
  );
}

export default function ProductCard({ opportunity, rank }: Props) {
  const [expanded, setExpanded] = useState(false);
  const { product, ebay, resalePrice, estimatedProfit, profitMargin, opportunityScore, breakdown } =
    opportunity;
  const profitable = estimatedProfit > 0;

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-brand-500/40 hover:shadow">
      <div className="flex items-start gap-3">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt=""
            loading="lazy"
            className="h-14 w-14 flex-none rounded-lg border border-slate-100 object-cover"
          />
        ) : (
          <div className="flex h-14 w-14 flex-none items-center justify-center rounded-lg bg-slate-100 text-lg">
            📦
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-slate-800">
              <span className="mr-1 text-slate-400">#{rank}</span>
              {product.title}
            </h3>
            <ScoreBadge score={opportunityScore} />
          </div>
          <dl className="mt-2 grid grid-cols-4 gap-2">
            <Stat label="Cost" value={formatMoney(product.price)} />
            <Stat label="eBay median" value={formatMoney(resalePrice)} />
            <Stat
              label="Profit"
              value={`${formatMoney(estimatedProfit)} (${formatPercent(profitMargin)})`}
              accent={profitable}
            />
            <Stat label="Orders" value={formatCompact(product.recentOrders)} />
          </dl>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
        <span>
          ⭐ {product.evaluateRate.toFixed(1)}% · 🚚 ~{product.shippingDays}d ·{' '}
          {ebay.matchedCount} eBay match{ebay.matchedCount === 1 ? '' : 'es'} (
          {formatMoney(ebay.minPrice)}–{formatMoney(ebay.maxPrice)})
        </span>
        <button
          onClick={() => setExpanded((v) => !v)}
          className="font-medium text-brand-600 hover:text-brand-700"
        >
          {expanded ? 'Less' : 'Details'}
        </button>
      </div>

      {expanded && (
        <div className="mt-2 space-y-2 border-t border-slate-100 pt-2">
          <div className="grid grid-cols-5 gap-1 text-center">
            {(
              [
                ['Margin', breakdown.margin],
                ['Demand', breakdown.demand],
                ['Rating', breakdown.rating],
                ['Shipping', breakdown.shipping],
                ['Compet.', breakdown.competition],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="rounded-md bg-slate-50 px-1 py-1.5">
                <div className="text-[10px] text-slate-400">{label}</div>
                <div className="text-xs font-bold text-slate-700">{Math.round(value)}</div>
              </div>
            ))}
          </div>
          <div className="space-y-1">
            {ebay.topMatches.map((listing) => (
              <a
                key={listing.itemId}
                href={listing.itemUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-2 py-1.5 text-[11px] hover:bg-brand-50"
              >
                <span className="line-clamp-1 text-slate-600">{listing.title}</span>
                <span className="flex-none font-semibold text-slate-800">
                  {formatMoney(listing.price + listing.shippingCost)}
                  {listing.sellerFeedbackPercentage !== undefined && (
                    <span className="ml-1 font-normal text-slate-400">
                      · {listing.sellerFeedbackPercentage.toFixed(1)}%
                    </span>
                  )}
                </span>
              </a>
            ))}
          </div>
          <a
            href={product.detailUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-block text-[11px] font-semibold text-brand-600 hover:text-brand-700"
          >
            View on AliExpress →
          </a>
        </div>
      )}
    </article>
  );
}
