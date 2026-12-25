import EmptyState from '../components/ui/EmptyState.jsx';

export default function NotFoundPage() {
  return (
    <div className="shell py-12">
      <EmptyState
        title="Page not found"
        text="The link may be old, or the pair may have sold."
        to="/shop"
        action="See all shoes"
      />
    </div>
  );
}
