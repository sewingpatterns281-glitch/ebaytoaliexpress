import type { ErrorCode } from '@/types';

interface Props {
  message: string;
  code?: ErrorCode;
  onRetry?: () => void;
}

export default function ErrorBanner({ message, code, onRetry }: Props) {
  const isConfigIssue =
    code === 'MISSING_CREDENTIALS' || code === 'EBAY_AUTH_FAILED' || code === 'ALIEXPRESS_API_ERROR';

  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm" role="alert">
      <p className="font-medium text-red-800">Something went wrong</p>
      <p className="mt-1 text-red-700">{message}</p>
      <div className="mt-2 flex gap-3">
        {onRetry && (
          <button onClick={onRetry} className="font-semibold text-red-800 underline hover:no-underline">
            Try again
          </button>
        )}
        {isConfigIssue && (
          <button
            onClick={() => chrome.runtime.openOptionsPage()}
            className="font-semibold text-red-800 underline hover:no-underline"
          >
            Open API settings
          </button>
        )}
      </div>
    </div>
  );
}
