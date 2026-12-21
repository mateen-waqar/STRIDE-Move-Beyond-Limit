import { AppContext } from './appContextValue.js';

export function AppProvider({ children }) {
  const value = {
    brandName: 'STRIDE',
    tagline: 'Move Beyond Limits',
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
