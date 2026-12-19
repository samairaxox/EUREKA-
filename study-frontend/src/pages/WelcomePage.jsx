import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import Euki from '../components/Euki';
import { studyDestination } from '../landing/studyDestination';
import '../landing/public.css';

const WELCOME_MS = 1500;

export default function WelcomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = studyDestination(location.state?.from);
  const name = user?.display_name?.trim();

  useEffect(() => {
    const timer = window.setTimeout(() => navigate(destination, { replace:true }), WELCOME_MS);
    return () => window.clearTimeout(timer);
  }, [navigate,destination]);

  return <main className="cc-shell public-club pub-welcome">
    <section>
      <Euki size={136}/>
      <h1>{name ? 'Hello, ' + name + '.' : 'Hello.'}</h1>
      <p role="status">Your study space is ready.</p>
      <button className="pub-action" onClick={() => navigate(destination,{replace:true})}>Continue now →</button>
      <div aria-hidden="true" style={{animationDuration:WELCOME_MS + 'ms'}}/>
    </section>
  </main>;
}
