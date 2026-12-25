import { useCallback, useEffect, useState } from 'react';
import { AuthContext } from './authContextValue.js';
import { onSignInExpired } from '../services/api.js';
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../services/authService.js';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // True when the server could not say who is signed in, which is not the same as signed out
  const [unreachable, setUnreachable] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const data = await fetchCurrentUser();
      setUser(data.user || null);
      setUnreachable(false);
    } catch (error) {
      const signedOut = error.response?.status === 401;
      setUnreachable(!signedOut);
      if (signedOut) setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // The state is set after the request, not while the effect runs
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshUser();
    return onSignInExpired(() => setUser(null));
  }, [refreshUser]);

  const login = async (credentials) => {
    const data = await loginUser(credentials);
    setUser(data.user);
    setUnreachable(false);
    return data;
  };

  const register = async (payload) => {
    const data = await registerUser(payload);
    setUser(data.user);
    setUnreachable(false);
    return data;
  };

  /** Throws if the server was not reached, because the browser is then still signed in. */
  const logout = async () => {
    await logoutUser();
    setUser(null);
  };

  const value = {
    user,
    loading,
    unreachable,
    isAuthenticated: Boolean(user),
    isSeller: user?.role === 'seller',
    login,
    register,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
