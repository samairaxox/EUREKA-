import ArchiveScene from './ArchiveScene';
import ArcadeArt from './ArcadeArt';
import { GameResults } from './GameShell';
import { useEffect, useState } from 'react';
import { readBest, saveBest } from './highScores';

const escapeRooms = [
  { room: 'The Observatory', story: 'A storm has locked the observatory. Decode the star chart to open the first door.', clue: 'Multiply the number of sides on a hexagon by 2.', answer: '12', hint: 'A hexagon has six sides.', next: 'The telescope points to a clock. Its hands show 3:15.' },
  { room: 'The Clockwork Hall', story: 'A brass clock guards the next passage. Find the missing number in its sequence.', clue: '2, 6, 12, 20, 30, ?', answer: '42', hint: 'The gaps grow by two each time.', next: 'The clock stops. A brass key opens the archive.' },
  { room: 'The Archive', story: 'The archive exit is sealed. Solve its final academic riddle.', clue: 'What is the only even prime number?', answer: '2', hint: 'It is the smallest prime.', next: 'The archive door unlocks. You escaped!' },
];

const pairs = [
  ['Photosynthesis', 'Plants convert light into chemical energy'], ['Mitosis', 'Cell division producing two matching cells'],
  ['Evaporation', 'Liquid changes into gas'], ['Molecule', 'Two or more atoms bonded together'],
  ['Gravity', 'Attraction between objects with mass'], ['Ecosystem', 'Organisms interacting with their environment'],
];
const packs = { Science: pairs, Geography: [['Peninsula', 'Land surrounded by water on three sides'], ['Equator', 'Line at zero degrees latitude'], ['Delta', 'Landform at a river mouth'], ['Archipelago', 'A chain or group of islands'], ['Glacier', 'A slow-moving mass of ice'], ['Isthmus', 'Narrow land joining two larger land areas']] };

const sortPacks = {
  'Living things': { bins: ['Mammal', 'Not a mammal'], cards: [['Dolphin', 0], ['Bat', 0], ['Penguin', 1], ['Frog', 1], ['Whale', 0], ['Lizard', 1], ['Elephant', 0], ['Salmon', 1]] },
  'Technology': { bins: ['Hardware', 'Software'], cards: [['Keyboard', 0], ['Operating system', 1], ['Graphics card', 0], ['Web browser', 1], ['SSD', 0], ['Spreadsheet app', 1], ['Microphone', 0], ['Video editor', 1]] },
  'Energy': { bins: ['Renewable', 'Non-renewable'], cards: [['Wind', 0], ['Coal', 1], ['Solar', 0], ['Natural gas', 1], ['Hydropower', 0], ['Oil', 1], ['Geothermal', 0], ['Uranium', 1]] },
};

export function DigitalEscape({ onExit }) {
  const [started, setStarted] = useState(false);
  const [room, setRoom] = useState(0);
  const [answer, setAnswer] = useState('');
  const [hints, setHints] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => readBest('digital-escape'));
  const done = room >= escapeRooms.length;
  const stage = escapeRooms[room];

  useEffect(() => {
    if (done) setBest(saveBest('digital-escape', score));
  }, [done, score]);

  const restart = () => {
    setRoom(0);
    setAnswer('');
    setHints(0);
    setFeedback('');
    setScore(0);
    setStarted(true);
  };
  const submit = event => {
    event.preventDefault();
    if (answer.trim().toLowerCase() !== stage.answer.toLowerCase()) {
      setFeedback('Still locked. Recheck the clue.');
      return;
    }
    setScore(score + Math.max(1, 10 - hints * 2));
    setFeedback(stage.next);
    setRoom(room + 1);
    setAnswer('');
    setHints(0);
  };

  if (done) return <GameResults title="You escaped the archive!" score={score} best={best}
    stats={[[ 'Rooms unlocked', '3 / 3' ], [ 'Points', score + ' / 30' ]]} onReplay={restart} onExit={onExit}/>;

  return <section className="ac-archive">
    <ArchiveScene room={room}/>
    {!started ? <div className="archive-desk">
      <span className="ac-label">The archive · Three locks</span>
      <h1>Digital Escape Rooms</h1>
      <p>Solve three puzzles to escape the archive. Each lock is worth ten points. Revealing a hint costs two.</p>
      <button onClick={restart}>Start game</button>
    </div> : <div className="archive-desk">
      <header className="ac-row">
        <span>Room {room+1} of {escapeRooms.length}</span>
        <span aria-hidden="true">{escapeRooms.map((r,i) =>
          <b key={r.room} className={i === room ? 'active' : ''}>{i < room ? '✓' : i+1}</b>)}</span>
        <span>Score {score}</span>
      </header>
      <h1>{stage.room}</h1>
      <p>{stage.story}</p>
      <strong className="archive-note">{stage.clue}</strong>
      <form onSubmit={submit}>
        <input aria-label="Your answer" placeholder="Enter code" inputMode="numeric" required
          value={answer} onChange={event => setAnswer(event.target.value)} autoComplete="off"/>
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

export function MatchingPairs({ onExit = () => {} }) {
  const [pack, setPack] = useState('Science');
  const [cards, setCards] = useState([]);
  const [selected, setSelected] = useState([]);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [started, setStarted] = useState(false);
  const [best, setBest] = useState(() => readBest('matching-pairs'));
  const matched = cards.filter(card => card.matched).length / 2;
  const done = started && cards.length > 0 && matched === cards.length / 2;
  useEffect(() => { if (!started || done) return undefined; const timer = window.setInterval(() => setSeconds(value => value + 1), 1000); return () => window.clearInterval(timer); }, [started, done]);
  useEffect(() => { if (done) setBest(saveBest('matching-pairs', Math.max(1, 1000 - moves * 25 - seconds))); }, [done, moves, seconds]);
  const start = () => {
    const shuffled = packs[pack].flatMap(([term, definition], pair) => [{ id: `${pair}-a`, pair, text: term }, { id: `${pair}-b`, pair, text: definition }]).sort(() => Math.random() - .5);
    setCards(shuffled);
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
    Find six terms and their definitions. Each move costs 25 points and each second costs one.
  </PackSetup>;
  if (done) return <GameResults title="All six pairs found!" score={Math.max(1, 1000 - moves * 25 - seconds)}
    stats={[[pack, '6 pairs'], ['Moves', moves], ['Time', seconds + 's']]} best={best} onReplay={start} onExit={onExit}/>;

  return <section className="ac-panel ac-table">
    <header className="ac-row"><h1>Matching Pairs</h1><strong>{moves} moves · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</strong></header>
    <p role="status">{pack} · {matched} / 6 pairs · {selected.length === 2 ? 'Try another pair' : selected.length ? 'Find its match' : 'Choose a card'}</p>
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
    setItems([...pack.cards].sort(() => Math.random() - .5));
    setAnswers([]);
    setDragged(null);
  };
  const classify = bin => {
    setDragged(null);
    setAnswers(previous => previous.length === index ? [...previous, bin] : previous);
  };
  if (!items.length) return <PackSetup id="categorization-sort" title="Categorization Sorting"
    packs={sortPacks} pack={topic} onChange={setTopic} onStart={start}>
    Drag each concept into its category or choose a bin with a tap, click or keyboard. Each correct choice earns one point.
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
    <div className="ac-bins">{pack.bins.map((bin,i) =>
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
