import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Euki from '../components/Euki';
import '../styles/curiosity-tokens.css';
import '../styles/curiosity-club.css';
import './public.css';

export function Wordmark() {
  return <Link className="pub-logo" to="/" aria-label="EUREKA home"><Euki size={44}/> EUREKA<span>.</span></Link>;
}

export function StartLink({ signedIn, children }) {
  return <Link className="pub-action" to={signedIn ? '/app' : '/signin?mode=register'}>
    {signedIn ? 'Open dashboard' : children || 'Get started'} <span aria-hidden="true">↗</span>
  </Link>;
}

export default function PublicHeader({ signedIn }) {
  const [open,setOpen] = useState(false);
  const toggle = useRef(null);
  return <header className="pub-top" id="top" onKeyDown={event => {
    if (open && event.key === 'Escape') { setOpen(false); toggle.current.focus(); }
  }}>
    <a className="pub-skip" href="#content">Skip to content</a>
    <Wordmark/>
    <button className="pub-menu" ref={toggle} onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="public-links">Menu</button>
    <nav id="public-links" aria-label="Features" className={open ? 'is-open' : ''} onClick={() => setOpen(false)}>
      <a href="#study-tools">Study tools</a>
      <a href="#focus">Focus rooms</a>
      <a href="#games">Arcade</a>
      <a href="#desk">Study desk</a>
      {!signedIn && <Link className="pub-mobile-start" to="/signin?mode=register">Get started ↗</Link>}
    </nav>
    <div className="pub-access">{!signedIn && <Link to="/signin">Sign in</Link>}<StartLink signedIn={signedIn}/></div>
  </header>;
}
