import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const WELCOME_MS = 1500;

export default function WelcomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = location.state?.from || '/app';
  const name = (user?.display_name || '').trim();
  const text = name ? `Hello, ${name}.` : 'Hello.';

  useEffect(() => {
    const timer = window.setTimeout(() => navigate(destination, { replace: true }), WELCOME_MS);
    return () => window.clearTimeout(timer);
  }, [navigate, destination]);

  return (
    <main className="welcome-page">
      <div className="welcome-background" aria-hidden="true"><span /><span /><span /></div>
      <section className="welcome-content" aria-live="polite">
        <span className="welcome-mark" aria-hidden="true">✳</span>
        <p className="eyebrow">YOUR STUDY SPACE IS READY</p>
        <h1 className="welcome-title">{text}</h1>
        <p className="welcome-caption">Let’s make learning make sense.</p>
        <span className="welcome-progress" aria-hidden="true" />
      </section>
    </main>
  );
}
