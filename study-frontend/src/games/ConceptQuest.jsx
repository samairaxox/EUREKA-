import { useEffect, useReducer, useState } from 'react';
import { useQuestionFocus } from '../components/StudyInteraction';
import { usePrefersReducedMotion } from '../lib/motion';
import ArcadeArt from './ArcadeArt';
import { GameIntro, GameResults } from './GameShell';
import { readBest, saveBest } from './highScores';
import { MAX_STARS, MIXED, STAR_BONUS, SUBJECTS, markSeen, pickQuest, prepareQuest, questionPoints, readSeen, starsFor } from './conceptQuestEngine';
import './arcade-extra.css';

const GAME_ID = 'concept-quest';
const ICONS = { Science: '🔬', Mathematics: '➗', Geography: '🧭', 'Computer Science': '💻', History: '🏺', [MIXED]: '🗺️' };

const initial = {
  phase: 'intro', subject: MIXED, quest: null, level: 0, step: 0,
  wrong: [], solved: null, levelWrong: 0, levelPoints: 0, results: [], score: 0, firstTry: 0, error: '',
};

function reducer(state, action) {
  switch (action.type) {
    case 'subjects':
      return { ...initial, phase: 'subject' };
    case 'loading':
      return { ...initial, phase: 'loading', subject: action.subject };
    case 'ready':
      return { ...state, phase: 'play', quest: action.quest };
    case 'fail':
      return { ...state, phase: 'error', error: action.message };
    case 'choose': {
      if (state.phase !== 'play' || state.solved !== null || state.wrong.includes(action.index)) return state;
      const level = state.quest.levels[state.level];
      const question = level.steps[state.step];
      if (action.index !== question.answerIndex) return { ...state, wrong: [...state.wrong, action.index] };
      const points = questionPoints(level.base, state.wrong.length);
      return {
        ...state, solved: action.index, score: state.score + points,
        levelPoints: state.levelPoints + points, levelWrong: state.levelWrong + state.wrong.length,
        firstTry: state.firstTry + (state.wrong.length === 0 ? 1 : 0),
      };
    }
    case 'next': {
      if (state.phase !== 'play' || state.solved === null) return state;
      const level = state.quest.levels[state.level];
      if (state.step < level.steps.length - 1) return { ...state, step: state.step + 1, wrong: [], solved: null };
      const stars = starsFor(state.levelWrong, level.steps.length);
      const results = [...state.results, { stars, points: state.levelPoints + stars * STAR_BONUS }];
      const score = state.score + stars * STAR_BONUS;
      const base = { ...state, results, score, wrong: [], solved: null, levelWrong: 0, levelPoints: 0 };
      return state.level === state.quest.levels.length - 1 ? { ...base, phase: 'over' } : { ...base, phase: 'levelup' };
    }
    case 'continue':
      return state.phase === 'levelup' ? { ...state, phase: 'play', level: state.level + 1, step: 0 } : state;
    default:
      return state;
  }
}

const Stars = ({ count, total = 3 }) => (
  <span className="cq-bigstars" role="img" aria-label={`${count} of ${total} stars`}>
    {Array.from({ length: total }, (_, i) => <span key={i} className={i < count ? 'on' : ''} aria-hidden="true">★</span>)}
  </span>
);

export default function ConceptQuest({ onExit = () => {} }) {
  const reduced = usePrefersReducedMotion();
  const [state, dispatch] = useReducer(reducer, initial);
  const [best, setBest] = useState(() => readBest(GAME_ID));
  const [newBest, setNewBest] = useState(false);
  const focusTarget = useQuestionFocus(state.level * 10 + state.step, state.phase === 'play');

  // Build the quest after a short "unrolling the map" pause. A subject with no quests shows the error screen.
  useEffect(() => {
    if (state.phase !== 'loading') return undefined;
    const timer = window.setTimeout(() => {
      try {
        const quest = prepareQuest(pickQuest(state.subject, readSeen()));
        markSeen(quest.id);
        dispatch({ type: 'ready', quest });
      } catch (error) {
        dispatch({ type: 'fail', message: 'We could not set up this quest. Try another subject.' });
      }
    }, reduced ? 0 : 700);
    return () => window.clearTimeout(timer);
  }, [state.phase, state.subject, reduced]);

  // Save the best score once, when the quest is complete.
  useEffect(() => {
    if (state.phase !== 'over') return;
    setNewBest(state.score > best);
    setBest(saveBest(GAME_ID, state.score));
    // Only the move into 'over' should save.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.phase]);

  const level = state.quest?.levels[state.level];
  const question = level?.steps[state.step];

  // Keys 1 to 4 choose an answer while a question is open.
  useEffect(() => {
    if (state.phase !== 'play' || !question || state.solved !== null) return undefined;
    const onKey = event => {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      const n = Number(event.key);
      if (n >= 1 && n <= question.options.length) dispatch({ type: 'choose', index: n - 1 });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [state.phase, question, state.solved]);

  const stars = state.results.reduce((sum, item) => sum + item.stars, 0);

  if (state.phase === 'intro') {
    return <GameIntro
      title="Concept Quest" id={GAME_ID}
      description="A three-level adventure. Decode a clue, investigate a real-world case, then take on a final challenge that combines what you learned."
      instructions={[
        'Pick a subject, or choose a mixed adventure.',
        'Level 1, Decode: solve a clue. Level 2, Investigate: explain a real-world scenario.',
        'Level 3, Final Challenge: two linked questions. Finish them to unlock the treasure.',
        'Choose an answer by clicking it, or press the number key beside it. A wrong answer gives you a hint, and you can try again.',
      ]}
      scoring={[
        'Decode is worth 100 points, and Investigate and each final step are worth 150.',
        'Each wrong try on a question costs 30 points (a question is never worth less than 20).',
        `Every level earns up to 3 stars, worth ${STAR_BONUS} points each. A clean level earns 3 stars.`,
        'There is no timer, so take your time and read each clue.',
      ]}
      best={best}
      onStart={() => dispatch({ type: 'subjects' })}
      onExit={onExit}
    />;
  }

  if (state.phase === 'subject') {
    return <section className="ac-panel ac-pack cq-setup" aria-labelledby="cq-setup-title">
      <ArcadeArt id={GAME_ID}/>
      <h1 id="cq-setup-title">Choose your quest</h1>
      <p>Pick a subject for your adventure. Each run gives you a different quest.</p>
      <div className="cq-subjects">
        {SUBJECTS.map(subject => <button key={subject} type="button" className="cq-subject" onClick={() => dispatch({ type: 'loading', subject })}>
          <span aria-hidden="true">{ICONS[subject]}</span>{subject}
        </button>)}
      </div>
      <button type="button" className="ghost-btn" onClick={onExit}>Back to Game Zone</button>
    </section>;
  }

  if (state.phase === 'loading') {
    return <section className="ac-panel cq-status" role="status" aria-live="polite">
      <span className="spin" aria-hidden="true"/>
      <h1>Unrolling the treasure map…</h1>
      <p>Preparing a {state.subject === MIXED ? 'mixed' : state.subject} quest.</p>
    </section>;
  }

  if (state.phase === 'error') {
    return <section className="ac-panel cq-status" role="alert">
      <h1>The map is missing</h1>
      <p>{state.error}</p>
      <div className="ac-actions">
        <button type="button" className="ac-primary" onClick={() => dispatch({ type: 'subjects' })}>Choose a subject</button>
        <button type="button" className="ghost-btn" onClick={onExit}>Back to Game Zone</button>
      </div>
    </section>;
  }

  if (state.phase === 'over') {
    return <GameResults
      title="Treasure unlocked!" score={state.score} best={best} newBest={newBest}
      stats={[
        ['Reward', state.quest.reward],
        ['Quest', state.quest.title],
        ['Stars', `${stars} / ${MAX_STARS}`],
        ['Solved first try', `${state.firstTry} / ${state.quest.levels.reduce((sum, item) => sum + item.steps.length, 0)}`],
      ]}
      onReplay={() => dispatch({ type: 'subjects' })}
      onExit={onExit}
    />;
  }

  if (state.phase === 'levelup') {
    const done = state.results[state.results.length - 1];
    const next = state.quest.levels[state.level + 1];
    return <section className="ac-panel cq cq-levelup" role="status" aria-live="polite">
      <p className="ac-label">Level {state.level + 1} complete</p>
      <h1>{level.label} cleared!</h1>
      <Stars count={done.stars}/>
      <p>+{done.points} points · Score {state.score}</p>
      <p className="cq-unlock"><span aria-hidden="true">🔓</span> Level {state.level + 2} unlocked: <strong>{next.label}</strong> · {next.task}</p>
      <div className="ac-actions">
        <button type="button" className="ac-primary" onClick={() => dispatch({ type: 'continue' })}>Start level {state.level + 2}</button>
      </div>
    </section>;
  }

  const lastStep = state.step === level.steps.length - 1;
  const answered = state.quest.levels.slice(0, state.level).reduce((sum, item) => sum + item.steps.length, 0) + state.step + (state.solved !== null ? 1 : 0);
  const totalSteps = state.quest.levels.reduce((sum, item) => sum + item.steps.length, 0);
  const tried = state.wrong.length > 0;

  return <section className="ac-panel cq" aria-labelledby="cq-title">
    <div className="cq-hud">
      <span className="cq-chip">{state.quest.subject}</span>
      <span aria-label={`${stars} stars earned`}>★ {stars} / {MAX_STARS}</span>
      <span>Score {state.score}</span>
    </div>
    <h1 id="cq-title" className="cq-title">{state.quest.title}</h1>
    <ol className="cq-trail" aria-label="Quest levels">
      {state.quest.levels.map((item, index) => {
        const status = index < state.level ? 'is-done' : index === state.level ? 'is-active' : 'is-locked';
        return <li key={item.id} className={status} aria-current={index === state.level ? 'step' : undefined}>
          <span className="cq-node" aria-hidden="true">{index < state.level ? '✓' : index === state.level ? index + 1 : '🔒'}</span>
          <span className="cq-node-label">{item.label}<span className="sr-only">{index < state.level ? ' (complete)' : index === state.level ? ' (current)' : ' (locked)'}</span></span>
        </li>;
      })}
    </ol>
    <progress aria-label="Quest progress" value={answered} max={totalSteps}/>
    {state.level === 0 && state.step === 0 && !tried && state.solved === null && <p className="cq-intro">{state.quest.intro}</p>}
    <div className="cq-story" tabIndex={-1} ref={focusTarget}>
      <p className="ac-label">Level {state.level + 1} · {level.label}{level.steps.length > 1 ? ` · Step ${state.step + 1} of ${level.steps.length}` : ''}</p>
      <p className="cq-text">{question.story}</p>
      <h2 className="cq-question">{question.question}</h2>
    </div>
    <div className="puzzle-options" role="group" aria-label="Answers">
      {question.options.map((option, i) => {
        const right = state.solved === i;
        const wrong = state.wrong.includes(i);
        return <button key={option} type="button" className={`puzzle-option${right ? ' is-right' : ''}${wrong ? ' is-wrong' : ''}`}
          disabled={state.solved !== null || wrong} onClick={() => dispatch({ type: 'choose', index: i })}>
          <span className="puzzle-option-key" aria-hidden="true">{i + 1}</span><span>{option}</span>
        </button>;
      })}
    </div>
    <div className={`cq-feedback${state.solved !== null ? ' is-good' : tried ? ' is-try' : ''}`} role="status" aria-live="polite">
      {state.solved !== null
        ? <><strong>Correct! +{questionPoints(level.base, state.wrong.length)} points.</strong> {question.explain}</>
        : tried ? <><strong>Not quite.</strong> Hint: {question.hint} Try another answer.</>
          : 'Read the clue, then choose an answer.'}
    </div>
    <div className="ac-actions">
      {state.solved !== null && <button type="button" className="ac-primary" onClick={() => dispatch({ type: 'next' })}>
        {!lastStep ? 'Next step' : state.level === state.quest.levels.length - 1 ? 'Claim the treasure' : `Finish ${level.label}`}
      </button>}
      <button type="button" className="ghost-btn small" onClick={onExit}>Leave quest</button>
    </div>
  </section>;
}
