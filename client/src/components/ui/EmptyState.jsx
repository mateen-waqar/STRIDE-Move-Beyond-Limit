import { Link } from 'react-router-dom';

export default function EmptyState({ title, text, to, action, onAction }) {
  return (
    <div className="rounded-chip bg-bone px-6 py-16 text-center sm:py-24">
      <h2 className="display text-4xl">{title}</h2>
      <p className="mx-auto mt-3 max-w-[46ch] text-body">{text}</p>
      {to && (
        <Link to={to} className="btn btn-primary mt-7">
          {action}
        </Link>
      )}
      {onAction && (
        <button type="button" onClick={onAction} className="btn btn-primary mt-7">
          {action}
        </button>
      )}
    </div>
  );
}
