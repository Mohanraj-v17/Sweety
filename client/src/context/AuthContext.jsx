import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import * as authService from '../services/authService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('sweety_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('sweety_token'));
  const [initializing, setInitializing] = useState(Boolean(localStorage.getItem('sweety_token')));

  const clearSession = useCallback(() => {
    localStorage.removeItem('sweety_token');
    localStorage.removeItem('sweety_user');
    setToken(null);
    setUser(null);
  }, []);

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem('sweety_token', nextToken);
    localStorage.setItem('sweety_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  useEffect(() => {
    let active = true;

    async function verifyToken() {
      if (!token) {
        if (active) setInitializing(false);
        return;
      }
      try {
        const freshUser = await authService.getMe();
        if (active) {
          setUser(freshUser);
          localStorage.setItem('sweety_user', JSON.stringify(freshUser));
        }
      } catch {
        if (active) {
          clearSession();
        }
      } finally {
        if (active) setInitializing(false);
      }
    }

    verifyToken();

    const handleUnauthorized = () => clearSession();
    window.addEventListener('sweety:unauthorized', handleUnauthorized);

    return () => {
      active = false;
      window.removeEventListener('sweety:unauthorized', handleUnauthorized);
    };
  }, [token, clearSession]);

  const login = useCallback(
    async (credentials) => {
      const data = await authService.login(credentials);
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      const data = await authService.register(payload);
      persistSession(data.token, data.user);
      return data.user;
    },
    [persistSession]
  );

  const updateUser = useCallback((nextUser) => {
    setUser(nextUser);
    localStorage.setItem('sweety_user', JSON.stringify(nextUser));
  }, []);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      initializing,
      login,
      register,
      logout,
      updateUser,
    }),
    [user, token, initializing, login, register, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
