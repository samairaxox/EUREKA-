import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { profileApi } from '../api/auth';
import { ACTIVITY_EVENT } from '../api/client';
import { useAuth } from '../auth/AuthContext';

const ProgressContext = createContext(null);

export function ProgressProvider({ children }) {
  const { status, user } = useAuth();
  const account = status === 'authenticated' ? user?.id : null;
  const request = useRef(0);
  const activeAccount = useRef(null);
  const invalidate = useCallback(() => {
    request.current++;
    activeAccount.current = null;
  }, []);
  const [owner, setOwner] = useState(null);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (account == null || activeAccount.current !== account) return null;
    const id = ++request.current;
    setLoading(true);
    try {
      const data = await profileApi.getProgress();
      if (id !== request.current) return null;
      setOwner(account);
      setProgress(data);
      setError('');
      return data;
    } catch {
      if (id !== request.current) return null;
      setError('Your progress could not be loaded. Check your connection and try again.');
      return null;
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, [account]);

  useEffect(() => {
    setProgress(null);
    setError('');
    setLoading(false);
    if (status !== 'authenticated') return;
    activeAccount.current = account;
    refresh();
    // Any completed study action (AI generation, quiz, focus session) changes progress.
    const onActivity = () => refresh();
    window.addEventListener(ACTIVITY_EVENT, onActivity);
    return () => { invalidate(); window.removeEventListener(ACTIVITY_EVENT, onActivity); };
  }, [status, refresh, account, invalidate]);

  const value = useMemo(() => ({ progress: owner === account ? progress : null, error, loading, refresh }), [account, owner, progress, error, loading, refresh]);
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const context = useContext(ProgressContext);
  if (!context) throw new Error('useProgress must be used inside ProgressProvider');
  return context;
}
