import { useEffect, useRef, useState } from 'react';

const GIS_SRC = 'https://accounts.google.com/gsi/client';
export const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID || '';

/**
 * Renders Google's official sign-in button. The browser only receives a Google ID token; the server
 * verifies it. If REACT_APP_GOOGLE_CLIENT_ID is not set, the button is replaced by a clear notice.
 */
export default function GoogleSignIn({ onCredential, onError }) {
  const containerRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed,setFailed] = useState(false);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return undefined;
    let cancelled = false;

    const init = () => {
      if (cancelled || !containerRef.current) return;
      if (!window.google?.accounts?.id) {
        setFailed(true);
        onError('Google sign-in could not load. You can still use email.');
        return;
      }
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: response => {
          if (cancelled) return;
          if (response?.credential) onCredential(response.credential);
          else onError('Google did not return a sign-in credential. Please try again.');
        },
      });
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: Math.min(320,containerRef.current.clientWidth || 320),
      });
      setReady(true);
    };

    if (window.google?.accounts?.id) {
      init();
    } else {
      let script = document.querySelector(`script[src="${GIS_SRC}"]`);
      if (!script) {
        script = document.createElement('script');
        script.src = GIS_SRC;
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      const fail = () => {
        if (cancelled) return;
        cancelled = true;
        setFailed(true);
        script.remove();
        onError('Google sign-in could not load. You can still use email.');
      };
      const timeout = window.setTimeout(fail, 12000);
      const loaded = () => {
        window.clearTimeout(timeout);
        init();
      };
      script.addEventListener('load', loaded);
      script.addEventListener('error',fail);
      return () => {
        cancelled = true;
        window.clearTimeout(timeout);
        script.removeEventListener('load',loaded);
        script.removeEventListener('error',fail);
      };
    }
    return () => { cancelled = true; };
  }, [onCredential, onError]);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <p className="google-unavailable">
        Google sign-in is not configured yet. Please use email.
      </p>
    );
  }
  return (
    <div className="pub-google-inner">
      <div ref={containerRef} className="pub-google-slot" />
      {!ready && !failed && <span role="status">Loading Google sign-in…</span>}
    </div>
  );
}
