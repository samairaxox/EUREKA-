import ArchiveScene from './ArchiveScene';
import ArcadeArt from './ArcadeArt';
import { GameResults } from './GameShell';
import { useEffect, useState } from 'react';
import { readBest, saveBest } from './highScores';
import { ROOM_OPENINGS, ROOM_STORIES, buildEscapeRun, isCorrect } from './bank/escape';
import { PAIR_PACKS, SORT_PACKS, drawPairs, drawSortCards } from './bank/pairs';
import './arcade-extra.css';

const packs = PAIR_PACKS;
const sortPacks = SORT_PACKS;
const POINTS_PER_ROOM = 10;
// The archive scene has three drawings. Observatory and clock rooms keep theirs, every other room shows the vault door.
const SCENE = { 'The Observatory': 0, 'The Clockwork Hall': 1 };

export function DigitalEscape({ onExit }) {
  const [started, setStarted] = useState(false);
  const [run, setRun] = useState(() => buildEscapeRun());
  const [room, setRoom] = useState(0);
  const [answer, setAnswer] = useState('');
  const [hints, setHints] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => readBest('digital-escape'));
  const done = room >= run.length;
  const stage = run[room];
  const maxScore = run.length * POINTS_PER_ROOM;

  useEffect(() => {
    if (done) setBest(saveBest('digital-escape', score));
  }, [done, score]);

  const restart = () => {
    setRun(buildEscapeRun());
    setRoom(0);
    setAnswer('');
    setHints(0);
    setFeedback('');
    setScore(0);
    setStarted(true);
  };
  const submit = event => {
    event.preventDefault();
    if (!isCorrect(stage, answer)) {
      setFeedback('Still locked. Recheck the clue.');
      return;
    }
    setScore(score + Math.max(1, POINTS_PER_ROOM - hints * 2));
    setFeedback(ROOM_OPENINGS[room % ROOM_OPENINGS.length]);
    setRoom(room + 1);
    setAnswer('');
    setHints(0);
  };

  if (done) return <GameResults title="You escaped!" score={score} best={best}
    stats={[[ 'Rooms unlocked', `${run.length} / ${run.length}` ], [ 'Points', `${score} / ${maxScore}` ]]} onReplay={restart} onExit={onExit}/>;

  return <section className="ac-archive">
    <ArchiveScene room={SCENE[stage.room] ?? 2}/>
    {!started ? <div className="archive-desk">
      <span className="ac-label">The archive · Five locks</span>
      <h1>Digital Escape Rooms</h1>
      <p>Solve five puzzles to escape. The rooms change every run and the puzzles get harder as you go. Each lock is worth ten points. Revealing a hint costs two.</p>
      <button onClick={restart}>Start game</button>
    </div> : <div className="archive-desk">
      <header className="ac-row">
        <span>Room {room+1} of {run.length}</span>
        <span aria-hidden="true">{run.map((r,i) =>
          <b key={r.clue} className={i === room ? 'active' : ''}>{i < room ? '✓' : i+1}</b>)}</span>
        <span>Score {score}</span>
      </header>
      <h1>{stage.room}</h1>
      <p>{ROOM_STORIES[stage.room][room % 2]}</p>
      <strong className="archive-note">{stage.clue}</strong>
      <form onSubmit={submit}>
        <input aria-label="Your answer" placeholder="Enter your answer" required
          value={answer} onChange={event => setAnswer(event.target.value)} autoComplete="off" autoCapitalize="none" spellCheck="false"/>
        <button type="submit" disabled={!answer.trim()}>Unlock</button>
      </form>
      {hints ? <p role="status">Hint · {stage.hint}</p> :
        <button className="archive-hint" onClick={() => setHints(1)}>Reveal a hint (−2 points)</button>}
      <p role="status">{feedback}</p>
    </div>}
  </section>;
}

function PackSetup({ id, title, children, packs, pack, onChange, onStart }) {
  return <section className="ac-panel ac-pack">
    <ArcadeArt id={id}/>
    <h1>{title}</h1>
    <p>{children}</p>
    <label>Topic pack <select value={pack} onChange={e => onChange(e.target.value)}>
      {Object.keys(packs).map(name => <option key={name}>{name}</option>)}
    </select></label>
    <button className="ac-primary" onClick={onStart}>Start game</button>
  </section>;
}

/** Turns pairs into shuffled term and definition cards. Exported so the shuffle can be tested with a fixed random source. */
export function buildDeck(pairs, rng = Math.random) {
  return pairs.flatMap(([term, definition], pair) => [{ id: `${pair}-a`, pair, text: term }, { id: `${pair}-b`, pair, text: definition }])
    .map(card => [rng(), card]).sort((a, b) => a[0] - b[0]).map(entry => entry[1]);
}

export function MatchingPairs({ onExit = () => {} }) {
  const [pack, setPack] = useState('Science');
  const [cards, setCards] = useState([]);
  const [selected, setSelected] = useState([]);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(() => readBest('matching-pairs'));
  const pairCount = cards.length / 2;
  const matched = cards.filter(card => card.matched).length / 2;
  const done = started && cards.length > 0 && matched === pairCount;
  useEffect(() => { if (!started || done) return undefined; const timer = window.setInterval(() => setSeconds(value => value + 1), 1000); return () => window.clearInterval(timer); }, [started, done]);
  useEffect(() => { if (done) setBest(saveBest('matching-pairs', Math.max(1, 1000 - moves * 25 - seconds))); }, [done, moves, seconds]);
  const start = () => {
    setCards(buildDeck(drawPairs(packs[pack])));
    setSelected([]);
    setMoves(0);
    setSeconds(0);
    setStarted(true);
  };
  // Only mismatched cards remain selected together. Cancel the reveal on exit.
  useEffect(() => {
    if (selected.length !== 2) return;
    const timer = setTimeout(() => setSelected([]), 850);
    return () => clearTimeout(timer);
  }, [selected]);

  const flip = card => {
    if (selected.length === 2 || card.matched || selected.includes(card.id)) return;
    const first = cards.find(item => item.id === selected[0]);
    if (!first) return setSelected([card.id]);
    setMoves(value => value + 1);
    if (first.pair !== card.pair) return setSelected([first.id, card.id]);
    setCards(value => value.map(item => item.pair === card.pair ? { ...item, matched: true } : item));
    setSelected([]);
  };

  if (!started) return <PackSetup id="matching-pairs" title="Matching Pairs" packs={packs} pack={pack} onChange={setPack} onStart={start}>
    Find eight terms and their definitions. Each round draws a new set from the pack. Each move costs 25 points and each second costs one.
  </PackSetup>;
  if (done) return <GameResults title={`All ${pairCount} pairs found!`} score={Math.max(1, 1000 - moves * 25 - seconds)}
    stats={[[pack, `${pairCount} pairs`], ['Moves', moves], ['Time', seconds + 's']]} best={best} onReplay={start} onExit={onExit}/>;

  return <section className="ac-panel ac-table">
    <header className="ac-row"><h1>Matching Pairs</h1><strong>{moves} moves · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</strong></header>
    <p role="status">{pack} · {matched} / {pairCount} pairs · {selected.length === 2 ? 'Try another pair' : selected.length ? 'Find its match' : 'Choose a card'}</p>
    <div className="ac-deck">{cards.map((card,i) => {
      const face = card.matched || selected.includes(card.id);
      return <button key={card.id} onClick={() => flip(card)} aria-label={face ? card.text : 'Face-down card ' + (i+1)}
        aria-pressed={face} disabled={card.matched} aria-disabled={card.matched || selected.length === 2}>
        {face ? <span>{card.matched && '✓ '}{card.text}</span> : <b aria-hidden="true">✦</b>}
      </button>;
    })}</div>
  </section>;
}

export function CategorizationSort({ onExit }) {
  const [topic, setTopic] = useState('Living things');
  const [items, setItems] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [best, setBest] = useState(() => readBest('categorization-sort'));
  const [dragged, setDragged] = useState(null);
  const pack = sortPacks[topic];
  const index = answers.length;
  const done = items.length > 0 && index === items.length;
  const score = answers.filter((bin,i) => items[i][1] === bin).length;
  const last = items[index-1];
  const feedback = last && (last[1] === answers[index-1]
    ? 'Correct! ' + last[0] + ' → ' + pack.bins[last[1]]
    : 'Not quite. ' + last[0] + ' belongs in “' + pack.bins[last[1]] + '”.');

  useEffect(() => {
    if (done) setBest(saveBest('categorization-sort', score));
  }, [done, score]);

  const start = () => {
    setItems(drawSortCards(pack));
    setAnswers([]);
    setDragged(null);
  };
  const classify = bin => {
    setDragged(null);
    setAnswers(previous => previous.length === index ? [...previous, bin] : previous);
  };
  if (!items.length) return <PackSetup id="categorization-sort" title="Categorization Sorting"
    packs={sortPacks} pack={topic} onChange={setTopic} onStart={start}>
    Sort twelve concepts into their categories. Drag each card into a bin, or choose a bin with a tap, click or keyboard. Each correct choice earns one point, and every round draws a new mix of cards.
  </PackSetup>;
  if (done) return <GameResults title="Sorting complete" score={score} best={best}
    stats={[[topic, score + ' / ' + items.length], ['Last card', feedback]]} onReplay={start} onExit={onExit}/>;

  return <section className="ac-panel ac-lab">
    <header className="ac-row"><b>{topic}</b><strong>Card {index + 1} of {items.length}</strong><b>Correct {score}</b></header>
    <progress aria-label="Cards sorted" value={index} max={items.length}/>
    <h1>Sorting Laboratory</h1>
    <div role="status">
      <p>{feedback || 'Drag the card or choose a bin.'}</p>
      <div className="ac-sample" draggable onDragStart={event => {
        setDragged(index);
        event.dataTransfer.setData('text/plain', String(index));
        event.dataTransfer.effectAllowed = 'move';
      }} onDragEnd={() => setDragged(null)}>
        <small className="ac-label">Unsorted</small>{items[index][0]}
      </div>
    </div>
    <div className="ac-bins" data-bins={pack.bins.length}>{pack.bins.map((bin,i) =>
      <section key={bin} onDragOver={event => event.preventDefault()} onDrop={event => {
        event.preventDefault();
        if (dragged === index && event.dataTransfer.getData('text/plain') === String(index)) classify(i);
      }}>
        <button aria-label={'Place in ' + bin} onClick={event => {
          if (event.detail < 2) classify(i);
        }}>{bin} ↓</button>
        {items.slice(0,index).map(([label,correct],j) => correct === i &&
          <span key={label}>{answers[j] === correct ? '✓ ' : '↪ '}{label}</span>)}
      </section>)}</div>
  </section>;
}
