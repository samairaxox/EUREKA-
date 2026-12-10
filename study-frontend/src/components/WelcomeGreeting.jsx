export default function WelcomeGreeting({ name }) {
  const clean = (name || '').trim();
  return <h1 className="split-greeting">{clean ? `Welcome back, ${clean}.` : 'Welcome back.'}</h1>;
}
