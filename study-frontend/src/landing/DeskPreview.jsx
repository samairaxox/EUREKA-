import { Link } from 'react-router-dom';
import Euki from '../components/Euki';
import { Sticker } from '../workspace/StickerBook';
import { StartLink } from './PublicHeader';

export default function DeskPreview({ signedIn }) {
  return <>
    <section className="pub-section pub-desk" id="desk">
      <div>
        <span className="pub-tag">Your study desk</span>
        <h2>A home for <em>loose ends.</em></h2>
        <p>Keep notes and checklists together. See your study days, track focus sessions and collect stickers as your longest streak grows.</p>
        <Link to="/app?tool=workspace">Open the study desk ↗</Link>
      </div>
      <figure>
        <figcaption>Example notebook &amp; Sticker Book</figcaption>
        <div className="pub-paper">
          <h3>Botany field notes</h3>
          <p>Why do leaves change colour in autumn?</p>
          <div>☑ Sketch a maple leaf</div>
          <div>☐ Review photosynthesis</div>
        </div>
        <div className="pub-stickers" aria-label="Sticker examples">
          {['Spark','On Fire','Rising Star','Legend','GOAT'].map(name=>
            <span key={name} title={name}><Sticker name={name}/></span>)}
        </div>
      </figure>
    </section>
    <section className="pub-end">
      <Euki size={100}/><h2>Stay curious. <em>Make it click.</em></h2>
      <StartLink signedIn={signedIn}>Get started with EUREKA</StartLink>
    </section>
  </>;
}

export function PublicFooter() {
  return <footer className="pub-footer">
    <strong>EUREKA.</strong>
    <a href="#study-tools">Study tools</a>
    <a href="#focus">Focus rooms</a>
    <a href="#games">Arcade</a>
    <a href="#desk">Study desk</a>
    <a href="#top">Back to top ↑</a>
  </footer>;
}
