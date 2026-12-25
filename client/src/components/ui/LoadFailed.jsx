import Notice from './Notice.jsx';

/** Shown in place of a page that could not be loaded. Trying again reloads the whole page. */
export default function LoadFailed({ children }) {
  return (
    <div className="shell py-12">
      <Notice onRetry={() => window.location.reload()}>
        {children || 'We could not reach the shop. Check your connection and try again.'}
      </Notice>
    </div>
  );
}
