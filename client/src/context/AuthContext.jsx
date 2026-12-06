import { createContext, useContext, useEffect, useState } from 'react';
import api, { TOKEN_KEY } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Only "loading" if there is a saved token we still need to verify
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));
  const [savedIds, setSavedIds] = useState(() => new Set());

  // Restore the session on first load
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    api
      .get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  // The axios interceptor fires this event when the token is rejected
  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('reusehub:logout', onLogout);
    return () => window.removeEventListener('reusehub:logout', onLogout);
  }, []);

  // Load the ids of saved items so hearts can be drawn filled
  useEffect(() => {
    if (!user) {
      setSavedIds(new Set());
      return;
    }
    api
      .get('/users/saved/ids')
      .then(({ data }) => setSavedIds(new Set(data.ids)))
      .catch(() => {});
  }, [user?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveSession = ({ token, user: nextUser }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(nextUser);
    return nextUser;
  };

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    return saveSession(data);
  };

  const register = async (form) => {
    const { data } = await api.post('/auth/register', form);
    return saveSession(data);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  };

  // Optimistic: the heart changes at once and is put back if the server refuses
  const toggleSaved = async (itemId) => {
    const wasSaved = savedIds.has(itemId);
    const flip = (on) =>
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (on) next.add(itemId);
        else next.delete(itemId);
        return next;
      });

    flip(!wasSaved);
    try {
      if (wasSaved) await api.delete(`/users/saved/${itemId}`);
      else await api.post(`/users/saved/${itemId}`);
    } catch (err) {
      flip(wasSaved);
      throw err;
    }
  };

  const value = {
    user, setUser, loading, isAdmin: user?.role === 'admin',
    login, register, logout, savedIds, toggleSaved,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
