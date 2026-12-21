import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <p className="text-xs font-semibold tracking-[0.2em] text-neutral-500 uppercase">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-neutral-950">Page not found</h1>
      <Link
        to="/"
        className="mt-6 rounded-lg bg-neutral-950 px-4 py-2 text-xs font-medium text-white hover:bg-neutral-800"
      >
        Return to Storefront
      </Link>
    </div>
  );
}
