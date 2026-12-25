import { AlertCircle, Check } from 'lucide-react';

const TONES = {
  error: { box: 'border-red-700 bg-red-50 text-red-900', icon: AlertCircle, role: 'alert' },
  success: { box: 'border-green-700 bg-green-50 text-green-900', icon: Check, role: 'status' },
};

/** Inline message. Pass onRetry to offer another attempt. */
export default function Notice({ tone = 'error', onRetry, className = '', children }) {
  const { box, icon: Icon, role } = TONES[tone];
  return (
    <div
      role={role}
      className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-chip border px-4 py-3 text-[15px] ${box} ${className}`}
    >
      <span className="flex min-w-0 flex-1 items-start gap-2.5">
        <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="min-w-0">{children}</span>
      </span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn btn-sm">
          Try again
        </button>
      )}
    </div>
  );
}
