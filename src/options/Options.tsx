import { useEffect, useState, type FormEvent } from 'react';
import { getStoredOverrides, saveCredentialOverrides } from '@/lib/config';
import type { ApiCredentials } from '@/types';

type FormValues = Partial<ApiCredentials>;

interface FieldSpec {
  key: keyof ApiCredentials;
  label: string;
  placeholder: string;
  secret?: boolean;
}

const EBAY_FIELDS: FieldSpec[] = [
  { key: 'ebayClientId', label: 'Client ID (App ID)', placeholder: 'MyApp-xxxx-PRD-xxxxxxxxx-xxxxxxxx' },
  { key: 'ebayClientSecret', label: 'Client Secret (Cert ID)', placeholder: 'PRD-xxxxxxxxxxxx-xxxx-xxxx-xxxx-xxxx', secret: true },
  { key: 'ebayMarketplace', label: 'Marketplace ID', placeholder: 'EBAY_US' },
];

const ALI_FIELDS: FieldSpec[] = [
  { key: 'aliAppKey', label: 'App Key', placeholder: '12345678' },
  { key: 'aliAppSecret', label: 'App Secret', placeholder: 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', secret: true },
  { key: 'aliTrackingId', label: 'Tracking ID (optional)', placeholder: 'default' },
];

function Field({
  spec,
  value,
  onChange,
}: {
  spec: FieldSpec;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-slate-600">{spec.label}</span>
      <input
        type={spec.secret ? 'password' : 'text'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={spec.placeholder}
        autoComplete="off"
        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      />
    </label>
  );
}

export default function Options() {
  const [values, setValues] = useState<FormValues>({});
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getStoredOverrides()
      .then(setValues)
      .finally(() => setLoaded(true));
  }, []);

  const set = (key: keyof ApiCredentials) => (v: string) => {
    setSaved(false);
    setValues((prev) => ({ ...prev, [key]: v }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await saveCredentialOverrides(values);
    setSaved(true);
  };

  if (!loaded) return null;

  return (
    <div className="mx-auto max-w-xl px-6 py-8">
      <h1 className="text-xl font-bold text-slate-900">DropShip Scout — API Settings</h1>
      <p className="mt-1 text-sm text-slate-500">
        Credentials entered here are stored in <code>chrome.storage.sync</code> and take precedence
        over any build-time <code>.env</code> values. Leave a field empty to keep using the
        build-time value.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-slate-800">eBay Browse API</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            From your keyset at{' '}
            <a href="https://developer.ebay.com/my/keys" target="_blank" rel="noreferrer" className="text-brand-600 underline">
              developer.ebay.com/my/keys
            </a>
          </p>
          <div className="mt-3 space-y-3">
            {EBAY_FIELDS.map((spec) => (
              <Field key={spec.key} spec={spec} value={values[spec.key] ?? ''} onChange={set(spec.key)} />
            ))}
            <label className="block">
              <span className="text-xs font-medium text-slate-600">Environment</span>
              <select
                value={values.ebayEnv ?? ''}
                onChange={(e) => set('ebayEnv')(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-brand-500"
              >
                <option value="">(use build-time value)</option>
                <option value="PRODUCTION">Production</option>
                <option value="SANDBOX">Sandbox</option>
              </select>
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-slate-800">AliExpress Affiliate API</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            From your app on the{' '}
            <a href="https://openservice.aliexpress.com" target="_blank" rel="noreferrer" className="text-brand-600 underline">
              AliExpress Open Platform
            </a>
          </p>
          <div className="mt-3 space-y-3">
            {ALI_FIELDS.map((spec) => (
              <Field key={spec.key} spec={spec} value={values[spec.key] ?? ''} onChange={set(spec.key)} />
            ))}
          </div>
        </section>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
          >
            Save settings
          </button>
          {saved && <span className="text-sm font-medium text-emerald-600">✓ Saved</span>}
        </div>
      </form>

      <p className="mt-8 text-xs leading-relaxed text-slate-400">
        Security note: any key bundled into or stored by a browser extension can be extracted by
        someone with access to the machine. For a public release, proxy API calls through your own
        backend and keep secrets server-side.
      </p>
    </div>
  );
}
