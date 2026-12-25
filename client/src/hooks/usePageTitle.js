import { useEffect } from 'react';

const HOME_TITLE = 'STRIDE | Thrift shoes in Pakistan';

/** Names the browser tab. Without a title it shows the shop's own. */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | STRIDE` : HOME_TITLE;
  }, [title]);
}
