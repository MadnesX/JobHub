import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { TOKEN_KEY, api } from '../api.js';

export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    window.addEventListener('session-expired', logout);
    if (localStorage.getItem(TOKEN_KEY)) {
      api.get('/auth/me')
        .then(({ data }) => setUser(data.user))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
    return () => window.removeEventListener('session-expired', logout);
  }, [logout]);

  /** path: „login” sau „register” */
  const authenticate = async (path, body) => {
    const { data } = await api.post(`/auth/${path}`, body);
    localStorage.setItem(TOKEN_KEY, data.token);
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, authenticate, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
