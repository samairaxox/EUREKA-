import { DAILY_QUESTION_COUNT, getDailyTriviaStatus } from '../TriviaBlast';
import { readBest } from './highScores';
import ArcadeArt, { Player } from './ArcadeArt';
import './arcade.css';

const games = [
  ['answer-rush','Answer Rush','12 questions','Catch the right bubble before it hits the floor.'],
  ['trivia-blast','Trivia Blast',`Daily · ${DAILY_QUESTION_COUNT} questions`,'Beat the buzzer in today’s trivia show.'],
  ['sequence-sprint','Sequence Sprint','Memory · 3 lives','Watch the tiles light up, then replay the pattern.'],
  ['logic-duel','Logic Duel','Easy to hard','Race the clock through twelve reasoning puzzles.'],
  ['digital-escape','Digital Escape Rooms','5 rooms','Follow the clues and unlock the archive.'],
  ['matching-pairs','Matching Pairs','8 pairs','Flip cards to match terms with their definitions.'],
  ['categorization-sort','Categorization Sorting','Drag or tap','Find the right category for each concept.'],
  ['concept-quest','Concept Quest','3 levels · Earn stars','Decode clues, investigate real cases and unlock the treasure.'],
];

export default function GameZoneHub({ onOpenGame }) {
  const daily = getDailyTriviaStatus();
  return <section className="arcade">
    <header className="ac-banner"><div><b className="ac-label">Game zone</b>
      <h1>Curiosity <em>Arcade</em></h1></div><Player/></header>
    <div className="ac-grid">{games.map(([id,name,mode,description])=>{
      const best = readBest(id);
      const complete = id === 'trivia-blast' && daily.playedToday;
      return <article key={id} data-game={id}>
        <ArcadeArt id={id}/>
        <div><b className="ac-label">{mode}</b><h2>{name}</h2><p>{description}</p>
        <footer><button aria-label={complete ? 'View Daily Trivia result' : `Play ${name}`} onClick={()=>onOpenGame(id)}>{complete ? 'View result' : 'Play ▶'}</button>
          {complete && <small>Today {daily.todayScore} / {DAILY_QUESTION_COUNT}</small>}
          {best > 0 && <small>Device best <strong>{best}</strong></small>}</footer></div>
      </article>;
    })}</div>
  </section>;
}
