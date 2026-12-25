import { useEffect, useState } from 'react';
import Notice from '../../components/ui/Notice.jsx';
import { useStorefront } from '../../hooks/useStorefront.js';
import { fetchSellerSettings, updateSellerSettings } from '../../services/sellerService.js';

const SECTIONS = [
  {
    title: 'Delivery',
    description: 'Used in the bag and at checkout. Orders already placed do not change.',
    fields: [
      {
        key: 'shippingFee',
        label: 'Delivery fee (PKR)',
        type: 'number',
        hint: 'Charged on orders below the free delivery amount.',
      },
      {
        key: 'freeShippingThreshold',
        label: 'Free delivery from (PKR)',
        type: 'number',
        hint: 'Orders of this amount or more get free delivery. Set 0 to make every order free.',
      },
    ],
  },
  {
    title: 'Inventory',
    description: 'Used for the overview and as the starting value on the Inventory page.',
    fields: [
      {
        key: 'lowStockThreshold',
        label: 'Running low at (pairs)',
        type: 'number',
        hint: 'A size counts as running low at this many pairs or fewer.',
      },
    ],
  },
  {
    title: 'Customer support',
    description: 'Shown at the bottom of the shop. Leave a field blank to hide it.',
    fields: [
      {
        key: 'supportEmail',
        label: 'Support email',
        type: 'email',
        placeholder: 'support@example.com',
      },
      { key: 'supportPhone', label: 'Support phone', type: 'tel', placeholder: '03XX-XXXXXXX' },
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
        <h1 className="display text-[2.75rem] sm:text-[3.25rem]">Store settings</h1>
      </div>

      {loadError ? (
        <Notice onRetry={retryLoad}>{loadError}</Notice>
      ) : !form ? (
        <div className="panel p-12 text-center text-[15px] text-body">Loading store settings…</div>
      ) : (
        <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
          {SECTIONS.map((section) => (
            <section key={section.title} className="panel p-6">
              <h2 className="panel-title">{section.title}</h2>
              <p className="mt-1.5 text-[15px] text-body">{section.description}</p>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                {section.fields.map((field) => (
                  <div key={field.key}>
                    <label htmlFor={field.key} className="label">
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
                      className="field"
                    />
                    {field.hint && (
                      <p id={`${field.key}-hint`} className="mt-1.5 text-sm text-body">
                        {field.hint}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}

          {error && <Notice>{error}</Notice>}
          {success && <Notice tone="success">{success}</Notice>}

          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving ? 'Saving…' : 'Save settings'}
          </button>
        </form>
      )}
    </div>
  );
}
