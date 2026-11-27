import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { get, post, put as apiPut } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('gate-token');
    if (!token) { setLoading(false); return; }
    get('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => localStorage.removeItem('gate-token'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', user?.theme === 'dark');
  }, [user?.theme]);

  const login = useCallback(async (email, password) => {
    const d = await post('/auth/login', { email, password });
    localStorage.setItem('gate-token', d.token);
    setUser(d.user);
    return d.user;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const d = await post('/auth/register', { name, email, password });
    localStorage.setItem('gate-token', d.token);
    setUser(d.user);
    return d.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('gate-token');
    setUser(null);
  }, []);

  const updateUser = useCallback(async (updates) => {
    const d = await apiPut('/auth/me', updates);
    setUser(d.user);
    return d.user;
  }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout, updateUser, setUser }), [user, loading, login, register, logout, updateUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
