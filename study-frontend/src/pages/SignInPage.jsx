import { useCallback, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import GoogleSignIn, { GOOGLE_CLIENT_ID } from '../components/GoogleSignIn';
import EukiScene from '../components/EukiScene';
import LoadingState from '../components/LoadingState';
import { Wordmark } from '../landing/PublicHeader';
import { studyDestination } from '../landing/studyDestination';

function failureMessage(err, method) {
  if (err?.response?.status === 429) return 'Too many attempts. Please wait a moment before trying again.';
  if (!err?.response) return 'We couldn’t connect. Check your connection and try again.';
  if (method === 'google') return 'Google sign-in failed. Try again or use email and password.';
  if (method === 'guest') return 'Local guest access is unavailable.';
  if (method === 'register') return 'Couldn’t create your account. Check your details or try signing in.';
  return 'Couldn’t sign in. Check your email and password and try again.';
}

export default function SignInPage() {
  const { status, login, register, googleSignIn, localGuest, restore } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const creating = new URLSearchParams(location.search).get('mode') === 'register';
  const destination = studyDestination(location.state?.from);
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [name,setName] = useState('');
  const [visible,setVisible] = useState(false);
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const pending = useRef(false);

  const submit = useCallback(async (method, action) => {
    if (pending.current) return;
    pending.current = true;
    setError('');
    setBusy(true);
    try {
      await action();
      if (method === 'guest') navigate('/app', { replace:true });
      else navigate('/welcome', { replace:true, state:{from:destination} });
    } catch (err) {
      setError(failureMessage(err, method));
      setPassword('');
      setVisible(false);
      pending.current = false;
      setBusy(false);
    }
  }, [destination,navigate]);

  const onGoogle = useCallback(credential => submit('google', () => googleSignIn(credential)),[googleSignIn,submit]);
  const googleError = useCallback(message => setError(message),[]);

  if (status === 'authenticated' && !pending.current) return <Navigate to={destination} replace/>;

  const switchMode = () => {
    setPassword('');
    setVisible(false);
    setError('');
    navigate(creating ? '/signin' : '/signin?mode=register', {replace:true,state:location.state});
  };
  const send = event => {
    event.preventDefault();
    const address = email.trim();
    if (!address || !event.currentTarget.elements.email.validity.valid) return setError('Enter a valid email address.');
    if (!password) return setError('Enter your password.');
    if (creating && password.length < 10) return setError('Use at least 10 characters for your password.');
    if (password.length > 128) return setError('Use at most 128 characters for your password.');
    if (creating) submit('register', () => register(address,password,name.trim()));
    else submit('signin', () => login(address,password));
  };

  return <div className="cc-shell public-club pub-entry">
    <header><Wordmark/></header>
    <main className="pub-auth">
      <aside aria-hidden="true">
        <EukiScene/>
        <h2>Stay curious.<br/><em>Make it click.</em></h2>
      </aside>
      <section aria-labelledby="account-heading">
        {status === 'loading' ? <LoadingState kind="resource" title="Checking your session…"/> : <>
          {status === 'unavailable' && <div role="alert"><p>We couldn’t connect to the server. It may be starting up.</p>
            <button type="button" className="pub-switch" onClick={restore}>Retry connection</button></div>}
          <h1 id="account-heading">{creating ? 'Create your account' : 'Welcome back'}</h1>
          <p>{creating ? 'Already have an account?' : 'New to EUREKA?'}{' '}
            <button type="button" className="pub-switch" disabled={busy} onClick={switchMode}>{creating ? 'Sign in' : 'Create account'}</button>
          </p>
          <div className="pub-google" inert={busy}>
            <GoogleSignIn onCredential={onGoogle} onError={googleError}/>
          </div>
          {GOOGLE_CLIENT_ID && <div className="pub-divider">or use email</div>}
          <form onSubmit={send} noValidate aria-busy={busy}>
            <fieldset disabled={busy}>
              {creating && <label>Name (optional)
                <input name="name" value={name} onChange={e => setName(e.target.value)} maxLength={80} autoComplete="name"/>
              </label>}
              <label>Email
                <input type="email" name="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="username"/>
              </label>
              <div>
                <label htmlFor="account-password">Password</label>
                <div className="pub-password">
                  <input id="account-password" name="password" type={visible ? 'text' : 'password'} value={password}
                    onChange={e => setPassword(e.target.value)} required minLength={creating ? 10 : 1}
                    aria-describedby={creating ? 'password-help' : undefined}
                    autoComplete={creating ? 'new-password' : 'current-password'}/>
                  <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? 'Hide' : 'Show'}</button>
                </div>
                {creating && <small id="password-help">Use 10 to 128 characters.</small>}
              </div>
              {error && <p role="alert">{error}</p>}
              <button className="pub-action" type="submit">{busy ? 'Please wait…' : creating ? 'Create account' : 'Sign in'}</button>
              {process.env.REACT_APP_LOCAL_GUEST === 'true' &&
                <button type="button" className="pub-switch" onClick={() => submit('guest',localGuest)}>Continue as local guest</button>}
            </fieldset>
          </form>
          {busy && <span className="visually-hidden" role="status">Checking your details…</span>}
        </>}
      </section>
    </main>
  </div>;
}
