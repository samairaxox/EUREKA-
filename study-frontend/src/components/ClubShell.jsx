import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import Euki from './Euki';
import ClubIcon from './ClubIcon';

const primary = [
  ['home', 'Home', '⌂'], ['study-tools', 'Study Tools', '▤'],
  ['focus', 'Focus Mode', '◷'], ['game-zone', 'Game Zone', '◇'],
];
const secondary = [
  ['workspace', 'Notes & Checklists', '▧'], ['planner', 'Study Planner', '▦'],
  ['profile', 'Profile & Progress', '◎'],
];

export default function ClubShell({ page, onOpen, children, onSignOut }) {
  const { user } = useAuth();
  const [more, setMore] = useState(false);
  useEffect(() => {
    if (!more) return undefined;
    const escape = event => { if (event.key === 'Escape') setMore(false); };
    const resize = () => { if (window.innerWidth >= 1024) setMore(false); };
    document.addEventListener('keydown', escape);
    window.addEventListener('resize', resize);
    return () => { document.removeEventListener('keydown', escape); window.removeEventListener('resize', resize); };
  }, [more]);
  const active = id => page === id || (id === 'study-tools' && ['summarizer','quiz','flashcards','practice-test','rag','podcast'].includes(page)) || (id === 'game-zone' && ['answer-rush','trivia-blast','sequence-sprint','logic-duel','digital-escape','matching-pairs','categorization-sort'].includes(page));
  const item = ([id, label]) => {
    const content = <><span className="cc-nav-icon" aria-hidden="true"><ClubIcon name={id}/></span><span>{label}</span></>;
    if (id === 'focus' || id === 'profile') return <Link aria-current={active(id) ? 'page' : undefined} key={id} className={'cc-nav-item'+(active(id) ? ' is-active' : '')} to={'/'+id} onClick={() => setMore(false)}>{content}</Link>;
    return <button key={id} type="button" className={'cc-nav-item'+(active(id) ? ' is-active' : '')}
      aria-current={active(id) ? 'page' : undefined} onClick={() => { setMore(false); onOpen(id); }}>{content}</button>;
  };
  return <div className="cc-shell">
    <a className="cc-skip" href="#club-main">Skip to content</a>
    <aside className="cc-sidebar">
      <button type="button" className="cc-brand" onClick={() => onOpen('home')} aria-label="EUREKA home">
        <Euki size={46}/><span>EUREKA<span className="cc-brand-dot">.</span></span>
      </button>
      <div className="cc-sidebar-label">Club space</div>
      <nav aria-label="Main navigation">{primary.map(item)}</nav>
      <div className="cc-sidebar-label">Your workspace</div>
      <nav aria-label="Workspace navigation">{secondary.map(item)}</nav>
      <div className="cc-sidebar-account">
        <span className="cc-avatar" aria-hidden="true">{(user?.display_name || 'S').slice(0, 1).toUpperCase()}</span>
        <div><strong>{user?.display_name || 'Student'}</strong><small>Student account</small></div>
        <button type="button" onClick={onSignOut} aria-label="Sign out" title="Sign out">↪</button>
      </div>
    </aside>
    <div className="cc-body">
      <div className="cc-mobile-brand"><Euki size={36}/><strong>EUREKA.</strong></div>
      <main id="club-main" className="cc-main">{children}</main>
    </div>
    <nav className="cc-bottom-nav" aria-label="Mobile navigation">
      {primary.map(item)}
      <button type="button" className={'cc-nav-item'+(more || secondary.some(([id]) => active(id)) ? ' is-active' : '')}
        aria-expanded={more} aria-controls="club-more" onClick={() => setMore(v => !v)}>
        <span className="cc-nav-icon" aria-hidden="true">•••</span><span>More</span>
      </button>
      {more && <div id="club-more" className="cc-more" onKeyDown={e => { if (e.key === 'Escape') setMore(false); }}>
        {secondary.map(item)}<button type="button" className="cc-nav-item" onClick={() => { setMore(false); onSignOut(); }}>Sign out</button>
      </div>}
    </nav>
  </div>;
}
