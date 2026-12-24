import { useEffect, useState } from 'react';
import { RefreshCw, Save } from 'lucide-react';
import { useStorefront } from '../../hooks/useStorefront.js';
import { fetchSellerSettings, updateSellerSettings } from '../../services/sellerService.js';

const SECTIONS = [
  {
    title: 'Shipping',
    description: 'Used in the shopping bag and at checkout. Orders already placed do not change.',
    fields: [
      {
        key: 'shippingFee',
        label: 'Standard Shipping Fee (PKR) *',
        type: 'number',
        hint: 'Charged on orders below the free shipping threshold.',
      },
      {
        key: 'freeShippingThreshold',
        label: 'Free Shipping From (PKR) *',
        type: 'number',
        hint: 'Orders of this amount or more ship free. Set 0 to make every order free.',
      },
    ],
  },
  {
    title: 'Inventory',
    description: 'Used for the dashboard alerts and as the starting value on the Inventory page.',
    fields: [
      {
        key: 'lowStockThreshold',
        label: 'Low-Stock Threshold (Pairs) *',
        type: 'number',
        hint: 'A size counts as low stock at this many pairs or fewer.',
      },
    ],
  },
  {
    title: 'Customer Support',
    description: 'Shown in the storefront footer. Leave a field blank to hide it.',
    fields: [
      {
        key: 'supportEmail',
        label: 'Support Email',
        type: 'email',
        placeholder: 'support@example.com',
      },
      { key: 'supportPhone', label: 'Support Phone', type: 'tel', placeholder: '03XX-XXXXXXX' },
    ],
  },
];

const FIELDS = SECTIONS.flatMap((section) => section.fields);

function toFormValues(settings) {
  return Object.fromEntries(FIELDS.map((f) => [f.key, String(settings[f.key] ?? '')]));
}

export default function SellerSettingsPage() {
  const { refreshStoreSettings } = useStorefront();
  const [form, setForm] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    fetchSellerSettings()
      .then((settings) => {
        if (active) setForm(toFormValues(settings));
      })
      .catch((err) => {
        if (active) setLoadError(err.response?.data?.message || 'Unable to load store settings.');
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const retryLoad = () => {
    setLoadError('');
    setReloadKey((k) => k + 1);
  };

  const handleChange = (key, value) => {
    setSuccess('');
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const payload = Object.fromEntries(
        FIELDS.map((f) => [f.key, f.type === 'number' ? Number(form[f.key]) : form[f.key].trim()])
      );
      const res = await updateSellerSettings(payload);
      setForm(toFormValues(res.settings));
      setSuccess(res.message);
      refreshStoreSettings();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save store settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.2em] text-neutral-500 uppercase">
          Configuration
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-neutral-950">
          Store Settings
        </h1>
      </div>

      {loadError ? (
        <div className="border border-red-200 bg-white p-8">
          <p className="text-sm font-semibold text-red-700">Failed to load store settings</p>
          <p className="mt-1 text-xs text-red-600">{loadError}</p>
          <button
            type="button"
            onClick={retryLoad}
            className="mt-4 inline-flex items-center gap-2 bg-neutral-950 px-4 py-2 text-xs font-semibold text-white uppercase"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      ) : !form ? (
        <div className="border border-neutral-200 bg-white p-12 text-center text-xs tracking-[0.18em] text-neutral-500 uppercase">
          Loading store settings...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
          {SECTIONS.map((section) => (
            <section key={section.title} className="border border-neutral-200 bg-white p-6">
              <h2 className="text-xs font-semibold tracking-[0.16em] text-neutral-950 uppercase">
                {section.title}
              </h2>
              <p className="mt-1.5 text-xs text-neutral-500">{section.description}</p>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                {section.fields.map((field) => (
                  <div key={field.key}>
                    <label
                      htmlFor={field.key}
                      className="block text-xs font-medium text-neutral-700"
                    >
                      {field.label}
                    </label>
                    <input
                      id={field.key}
                      type={field.type}
                      value={form[field.key]}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      aria-describedby={field.hint ? `${field.key}-hint` : undefined}
                      {...(field.type === 'number' && { required: true, min: 0, step: 1 })}
                      className="mt-1.5 w-full border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-950 focus:outline-none"
                    />
                    {field.hint && (
                      <p id={`${field.key}-hint`} className="mt-1.5 text-[11px] text-neutral-500">
                        {field.hint}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}

          {error && (
            <div
              role="alert"
              className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
            >
              {error}
            </div>
          )}
          {success && (
            <div
              role="status"
              className="border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800"
            >
              {success}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 bg-neutral-950 px-6 py-2.5 text-xs font-semibold tracking-[0.14em] text-white uppercase hover:bg-neutral-800 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      )}
    </div>
  );
}
