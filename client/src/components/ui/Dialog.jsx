import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

/**
 * Modal built on the native <dialog>, which keeps keyboard focus inside it, closes on Escape
 * and hands focus back when it closes. Render it only while it should be open. An element with
 * `data-autofocus` gets focus first, otherwise the close button does.
 */
export default function Dialog({ label, onClose, className = '', children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    const openedFrom = document.activeElement;
    dialog.showModal();
    dialog.querySelector('[data-autofocus]')?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      dialog.close();
      // React has already removed the dialog, so the browser cannot hand focus back itself
      openedFrom?.focus?.({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`max-h-none max-w-none rounded-chip bg-white text-ink ${className}`}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="icon-btn absolute top-2 right-2 z-10 bg-white"
      >
        <X className="h-5 w-5" />
      </button>
      {children}
    </dialog>
  );
}
