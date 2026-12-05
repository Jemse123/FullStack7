import { createContext, useContext, useEffect, useState } from 'react';
import api from '../lib/api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) { setLoading(false); return; }
    
    // Initial fetch
    api.get('/auth/me')
      .then(r => { if (r.data) setUser(r.data); })
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));

    // â±ï¸ HEARTBEAT: Check status every 10 seconds for real-time bans
    const interval = setInterval(() => {
      if (localStorage.getItem('token')) {
        api.get('/auth/me')
          .then(r => { const u = r.data; if (u) setUser(u);
            // ðŸš¨ AGGRESSIVE BAN DETECTION
            if (u.suspensionUntil && new Date(u.suspensionUntil) > new Date() && window.location.pathname !== '/suspended') {
              window.location.replace('/suspended');
            }
            if (u.blocked && window.location.pathname !== '/suspended') {
              window.location.replace('/suspended');
            }
          })
          .catch((err) => {
            if ((err.response?.status === 401 || err.response?.status === 403) && window.location.pathname !== '/verify') {
              localStorage.removeItem('token');
              setUser(null);
              window.location.replace('/signin');
            }
          });
      }
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', data.token);
    setUser(data.user);
    return data.user;
  };
  
  // THIS IS THE FIX: Added "phone" to the arguments
  const signup = async (name, email, phone, password) => {
    const { data } = await api.post('/auth/signup', { name, email, phone, password });
    localStorage.setItem('token', data.token);
    setUser(data.user);
    return data.user;
  };
  
  const logout = () => { localStorage.removeItem('token'); setUser(null); };

  return (
    <Ctx.Provider value={{ user, loading, login, signup, logout, setUser }}>
      {children}
    </Ctx.Provider>
  );
}

