import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CLUB_TOOLS } from '../components/ClubToolGrid';
import CuriosityIllustration from '../components/CuriosityIllustration';
import RadioArtwork from '../components/RadioArtwork';
import ArcadeArt from '../games/ArcadeArt';
import room from '../assets/focus/curiosity.webp';
import cafe from '../assets/focus/cafe.webp';

const games = [
  ['answer-rush','Answer Rush','#ffa18b'],
  ['trivia-blast','Trivia Blast','#ffd45c'],
  ['sequence-sprint','Sequence Sprint','#584590'],
  ['logic-duel','Logic Duel','#92dec5'],
  ['digital-escape','Digital Escape Rooms','#9280ca'],
  ['matching-pairs','Matching Pairs','#ffbada'],
  ['categorization-sort','Categorization Sorting','#9ed9ff'],
];

export function Toolkit() {
  return <section className="pub-section" id="study-tools">
    <span className="pub-tag">AI study toolkit</span>
    <h2>One set of notes. <em>Seven ways to study.</em></h2>
    <div className="pub-tools">{CLUB_TOOLS.map(([id,name,description]) =>
      <Link key={id} to={'/app?tool='+id}>
        {id === 'podcast' ? <RadioArtwork/> : <CuriosityIllustration kind={id}/>}
        <div><h3>{name} <span aria-hidden="true">↗</span></h3><p>{description}</p></div>
      </Link>
    )}</div>
  </section>;
}

export function FocusPreview() {
  const [duration,setDuration] = useState(25);
  const [nearby,setNearby] = useState(false);
  const rooms = useRef(null);
  useEffect(() => {
    // Native lazy loading can still request both large images at the top of the page.
    if (!window.IntersectionObserver) {
      setNearby(true);
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setNearby(true);
        observer.disconnect();
      }
    }, {rootMargin:'180px'});
    observer.observe(rooms.current);
    return () => observer.disconnect();
  }, []);
  return <section className="pub-section pub-focus" id="focus">
    <div>
      <span className="pub-tag">Focus rooms</span>
      <h2>Make room<br/>to <em>concentrate.</em></h2>
      <p>Settle into the Curiosity Room, pull up a chair at Rainy Café or clear the scene with Minimal Mode.</p>
      <div role="group" aria-label="Preview session length">
        {[25,45,60].map(n => <button key={n} aria-pressed={n === duration} onClick={() => setDuration(n)}>{n} min</button>)}
      </div>
      <Link className="pub-action" to="/focus">Open focus mode ↗</Link>
    </div>
    <div className="pub-rooms" ref={rooms}>
      <figure><div className="pub-room-art">{nearby && <img src={room} alt="" loading="lazy"/>}</div><figcaption>Curiosity Room</figcaption></figure>
      <figure><div className="pub-room-art">{nearby && <img src={cafe} alt="" loading="lazy"/>}</div><figcaption>Rainy Café</figcaption></figure>
      <div aria-live="polite">Timer preview<strong>{duration}:00</strong></div>
    </div>
  </section>;
}

export function ArcadePreview() {
  return <section className="pub-section" id="games">
    <span className="pub-tag">Learning games</span>
    <h2>The Curiosity <em>Arcade</em></h2>
    <p>Replay a pattern, catch the right answer or solve your way out of a locked archive.</p>
    <div className="pub-games">{games.map(([id,name,color]) =>
      <Link to={'/app?tool='+id} key={id}><div style={{background:color}}><ArcadeArt id={id}/></div>{name}</Link>
    )}</div>
  </section>;
}
