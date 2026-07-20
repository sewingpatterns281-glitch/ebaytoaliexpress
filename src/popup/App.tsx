import { useCallback, useEffect, useState } from 'react';
import EmptyState from '@/components/EmptyState';
import ErrorBanner from '@/components/ErrorBanner';
import ProductCard from '@/components/ProductCard';
import SearchBar from '@/components/SearchBar';
import Spinner from '@/components/Spinner';
import { getCredentialStatus, searchOpportunities } from '@/lib/messaging';
import { ApiError, type CredentialStatus, type SearchResult } from '@/types';

type ViewState =
  | { status: 'idle' }
  | { status: 'loading'; keyword: string }
  | { status: 'error'; message: string; code?: ApiError['code']; keyword: string }
  | { status: 'success'; result: SearchResult };

export default function App() {
  const [view, setView] = useState<ViewState>({ status: 'idle' });
  const [credStatus, setCredStatus] = useState<CredentialStatus | null>(null);

  useEffect(() => {
    getCredentialStatus().then(setCredStatus).catch(() => setCredStatus(null));
  }, []);

  const runSearch = useCallback(async (keyword: string) => {
    setView({ status: 'loading', keyword });
    try {
      const result = await searchOpportunities(keyword);
      setView({ status: 'success', result });
    } catch (err) {
      setView({
        status: 'error',
        keyword,
        message: err instanceof Error ? err.message : 'Unexpected error.',
        code: err instanceof ApiError ? err.code : undefined,
      });
    }
  }, []);

  const liveMode = credStatus?.ebayConfigured && credStatus?.aliConfigured;

  return (
    <div className="flex w-[400px] flex-col" style={{ maxHeight: 580 }}>
      <header className="border-b border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-sm font-bold text-slate-900">DropShip Scout</h1>
            <p className="text-[11px] text-slate-500">AliExpress ↔ eBay opportunity finder</p>
          </div>
          <button
            onClick={() => chrome.runtime.openOptionsPage()}
            title="API settings"
            className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            ⚙️
          </button>
        </div>
        <div className="mt-3">
          <SearchBar onSearch={runSearch} loading={view.status === 'loading'} />
        </div>
        {credStatus && !liveMode && (
          <p className="mt-2 rounded-md bg-amber-50 px-2 py-1.5 text-[11px] text-amber-800 ring-1 ring-amber-200">
            Demo mode — API keys not configured, results use bundled sample data.{' '}
            <button
              onClick={() => chrome.runtime.openOptionsPage()}
              className="font-semibold underline hover:no-underline"
            >
              Add keys
            </button>{' '}
            to search live products.
          </p>
        )}
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-3">
        {view.status === 'idle' && <EmptyState />}

        {view.status === 'loading' && (
          <Spinner label={`Comparing AliExpress & eBay for “${view.keyword}”…`} />
        )}

        {view.status === 'error' && (
          <ErrorBanner
            message={view.message}
            code={view.code}
            onRetry={() => runSearch(view.keyword)}
          />
        )}

        {view.status === 'success' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>
                {view.result.opportunities.length} opportunities for{' '}
                <span className="font-semibold text-slate-700">“{view.result.keyword}”</span>
                {' · '}
                {view.result.ebayListingCount} eBay listings analysed
              </span>
              {view.result.demo && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                  Demo data
                </span>
              )}
            </div>
            {view.result.opportunities.map((opportunity, i) => (
              <ProductCard
                key={opportunity.product.productId}
                opportunity={opportunity}
                rank={i + 1}
              />
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white px-4 py-1.5 text-center text-[10px] text-slate-400">
        Profit estimates include ~13.25% eBay final value fee + $0.30 per order
      </footer>
    </div>
  );
}
