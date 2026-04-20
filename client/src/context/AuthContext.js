import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

// In production (inside Kubernetes), nginx proxies /api/* to backend-service.
// In local dev, set REACT_APP_API_URL=http://localhost:5000 in .env
const API = process.env.REACT_APP_API_URL || '';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser]     = useState(null);
  const [token, setToken]   = useState(() => localStorage.getItem('vc_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    else delete axios.defaults.headers.common['Authorization'];
  }, [token]);

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    axios.get(`${API}/api/auth/me`)
      .then(r => setUser(r.data.user))
      .catch(() => { localStorage.removeItem('vc_token'); setToken(null); })
      .finally(() => setLoading(false));
  }, [token]);

  const save = (data) => {
    localStorage.setItem('vc_token', data.token);
    setToken(data.token);
    setUser(data.user);
  };

  const register = useCallback(async (username, password) => {
    const { data } = await axios.post(`${API}/api/auth/register`, { username, password });
    save(data);
  }, []);

  const login = useCallback(async (username, password) => {
    const { data } = await axios.post(`${API}/api/auth/login`, { username, password });
    save(data);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('vc_token');
    setToken(null);
    setUser(null);
    delete axios.defaults.headers.common['Authorization'];
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, register, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
