import { createContext, useContext } from 'react';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const value = {
    brandName: 'STRIDE',
    tagline: 'Move Beyond Limits',
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
