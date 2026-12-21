import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { authApi } from '../api/auth';
import { refreshSession, setAccessToken, SESSION_EXPIRED_EVENT, sessionRestoreUnavailable } from '../api/client';
import { api, CSRF_HEADERS } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // status: 'loading' while restoring a session, then 'authenticated' or 'anonymous'.
  const [status, setStatus] = useState('loading');
  const [user, setUser] = useState(null);
  const refreshTimer = useRef(null);
  const restoreGeneration = useRef(0);

  const applySession = useCallback(payload => {
    setAccessToken(payload.access_token);
    setUser(payload.user);
    setStatus('authenticated');
    // Renew the access token a minute before it expires so the user is never interrupted.
    window.clearTimeout(refreshTimer.current);
    const seconds = Math.max(30, (payload.expires_in || 900) - 60);
    refreshTimer.current = window.setTimeout(async () => {
      const next = await refreshSession();
      if (next) applySession(next);
    }, seconds * 1000);
  }, []);

  const clearSession = useCallback(() => {
    window.clearTimeout(refreshTimer.current);
    setAccessToken(null);
    setUser(null);
    setStatus('anonymous');
  }, []);

  const restore = useCallback(async () => {
    const generation = ++restoreGeneration.current;
    setStatus('loading');
    try {
      const payload = await refreshSession();
      if (generation !== restoreGeneration.current) return;
      if (payload) applySession(payload);
      else if (sessionRestoreUnavailable?.()) setStatus('unavailable');
      else clearSession();
    } catch {
      if (generation === restoreGeneration.current) setStatus('unavailable');
    }
  }, [applySession, clearSession]);

  useEffect(() => {
    const generation = restoreGeneration;
    restore();
    return () => { generation.current++; window.clearTimeout(refreshTimer.current); };
  }, [restore]);

  useEffect(() => {
    const onExpired = () => clearSession();
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [clearSession]);

  const login = useCallback(async (email, password) => {
    const payload = await authApi.login(email, password);
    applySession(payload);
    return payload.user;
  }, [applySession]);

  const localGuest = useCallback(async () => {
    const { data } = await api.post('/auth/local-session', null, { headers: CSRF_HEADERS });
    applySession(data);
    return data.user;
  }, [applySession]);

  const register = useCallback(async (email, password, displayName) => {
    const payload = await authApi.register(email, password, displayName);
    applySession(payload);
    return payload.user;
  }, [applySession]);

  const googleSignIn = useCallback(async credential => {
    const payload = await authApi.googleSignIn(credential);
    applySession(payload);
    return payload.user;
  }, [applySession]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Even if the server is unreachable, the local session must end.
    }
    clearSession();
  }, [clearSession]);

  const updateUser = useCallback(patch => setUser(current => (current && current.id === user?.id ? { ...current, ...patch } : current)), [user?.id]);

  const value = useMemo(
    () => ({ status, user, login, register, googleSignIn, logout, updateUser, localGuest, restore }),
    [status, user, login, register, googleSignIn, logout, updateUser, localGuest, restore],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
