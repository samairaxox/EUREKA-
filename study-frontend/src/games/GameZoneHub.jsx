import { readBest } from './highScores';
import ArcadeArt, { Player } from './ArcadeArt';
import './arcade.css';

const games = [
  ['answer-rush','Answer Rush','10 questions','Catch the right bubble before it hits the floor.'],
  ['trivia-blast','Trivia Blast','Daily · 5 questions','Beat the buzzer in today’s trivia show.'],
  ['sequence-sprint','Sequence Sprint','Memory · 3 lives','Watch the tiles light up, then replay the pattern.'],
  ['logic-duel','Logic Duel','Easy to hard','Race the clock through ten reasoning puzzles.'],
  ['digital-escape','Digital Escape Rooms','3 rooms','Follow the clues and unlock the archive.'],
  ['matching-pairs','Matching Pairs','6 pairs','Flip cards to match terms with their definitions.'],
  ['categorization-sort','Categorization Sorting','Drag or tap','Find the right category for each concept.'],
];

export default function GameZoneHub({ onOpenGame }) {
  return <section className="arcade">
    <header className="ac-banner"><div><b className="ac-label">Game zone</b>
      <h1>Curiosity <em>Arcade</em></h1></div><Player/></header>
    <div className="ac-grid">{games.map(([id,name,mode,description])=>{
      const best = readBest(id);
      return <article key={id} data-game={id}>
        <ArcadeArt id={id}/>
        <div><b className="ac-label">{mode}</b><h2>{name}</h2><p>{description}</p>
        <footer><button aria-label={`Play ${name}`} onClick={()=>onOpenGame(id)}>Play ▶</button>
          {best > 0 && <small>Device best <strong>{best}</strong></small>}</footer></div>
      </article>;
    })}</div>
  </section>;
}
