import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useProgress } from '../progress/ProgressContext';
import { useAuth } from '../auth/AuthContext';
import { NotesCard, ChecklistsCard, DailyThought } from './WorkspaceCards';
import { DAILY_QUESTION_COUNT, DAILY_TRIVIA_EVENT, getDailyTriviaStatus } from '../TriviaBlast';
import EukiScene from './EukiScene';
import CompactActivity from './CompactActivity';
import FocusRoomArt from './FocusRoomArt';
import CuriosityIllustration from './CuriosityIllustration';
import ClubToolGrid from './ClubToolGrid';

const games = [
  ['answer-rush', 'Answer Rush', 'Catch the right falling answer.'],
  ['matching-pairs', 'Matching Pairs', 'Match terms and definitions.'],
  ['sequence-sprint', 'Sequence Sprint', 'Remember the lit tile sequence.'],
];

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}

export default function DashboardHome({ onOpenGame }) {
  const { user } = useAuth();
  const { progress, error, loading, refresh } = useProgress();
  const [daily, setDaily] = useState(getDailyTriviaStatus);
  useEffect(() => {
    const update = () => setDaily(getDailyTriviaStatus());
    window.addEventListener(DAILY_TRIVIA_EVENT, update);
    window.addEventListener('storage', update);
    update();
    return () => {
      window.removeEventListener(DAILY_TRIVIA_EVENT, update);
      window.removeEventListener('storage', update);
    };
  }, []);
  const name = user?.display_name?.trim();
  return <div className="cc-dashboard">
    <section className="cc-welcome">
      <div className="cc-welcome-copy">
        <p className="cc-kicker">The Curiosity Club</p>
        <h1>{greeting()}{name ? ', '+name : ''}!</h1>
        <p>Your study space is ready. What will you discover today?</p>
        <Link className="cc-primary" to="/app?tool=study-tools">Explore study tools <span aria-hidden="true">→</span></Link>
      </div>
      <div className="cc-welcome-art"><EukiScene/></div>
    </section>


    <section className="cc-section cc-tools" aria-labelledby="cc-tools-title">
      <div className="cc-section-head"><div><p className="cc-kicker">Study tools</p><h2 id="cc-tools-title">Choose your tool</h2></div></div>
      <ClubToolGrid/>
    </section>

    <section className="cc-section cc-focus" aria-labelledby="cc-focus-title">
      <div className="cc-focus-preview">
        <div className="cc-focus-art"><FocusRoomArt/></div>
        <div className="cc-focus-copy"><p className="cc-kicker">Focus Mode</p><h2 id="cc-focus-title">Make time to focus</h2><p>Start a timed study session in your focus space.</p>
          <Link className="cc-primary" to="/focus">Open Focus Mode →</Link></div>
      </div>
    </section>

    <section className="cc-section cc-progress" aria-labelledby="cc-progress-title">
      <div className="cc-section-head"><div><p className="cc-kicker">Your learning</p><h2 id="cc-progress-title">Progress at a glance</h2></div>
        <Link className="cc-inline-link" to="/profile">View progress →</Link></div>
      {error && <div className="cc-panel" role="alert">{error} <button className="cc-text-button" onClick={refresh}>Try again</button></div>}
      {!progress && !error && <p role="status">Loading your progress…</p>}
      {progress && <div className="cc-stats">
        <div className="cc-stat"><span aria-hidden="true">🔥</span><div><strong>{progress.streak.current}</strong><small>Day streak</small></div></div>
        <div className="cc-stat"><span aria-hidden="true">◷</span><div><strong>{progress.totals.focus_sessions}</strong><small>Focus sessions</small></div></div>
        <div className="cc-stat"><span aria-hidden="true">▤</span><div><strong>{progress.totals.quizzes}</strong><small>Quizzes completed</small></div></div>
        <div className="cc-stat cc-goal"><div><strong>{progress.goal.today_sessions} / {progress.goal.daily_session_target}</strong><small>Today's focus goal</small>
          <div className="cc-meter" role="progressbar" aria-label="Today's focus goal" aria-valuenow={progress.goal.today_percent} aria-valuemin={0} aria-valuemax={100}><i style={{width: progress.goal.today_percent+'%'}}/></div></div></div>
      </div>}
      {progress && <div className="cc-activity-panel"><h3>Study activity</h3>
        <CompactActivity dates={progress.study_dates || []} today={progress.today?.date}/>
      </div>}
      {loading && progress && <span className="visually-hidden" role="status">Updating progress</span>}
    </section>


    <section className="cc-section cc-games-section" aria-labelledby="cc-games-title">
      <div className="cc-section-head"><div><p className="cc-kicker">Game Zone</p><h2 id="cc-games-title">Play to practice</h2></div>
        <Link className="cc-inline-link" to="/app?tool=game-zone">All seven games →</Link></div>
      <div className="cc-games">{games.map(([id, title, desc]) => <button type="button" className={'cc-game cc-tone-'+id} key={id} onClick={() => onOpenGame(id)}>
        <CuriosityIllustration kind={id}/><span><strong>{title}</strong><small>{desc}</small></span><span aria-hidden="true">→</span>
      </button>)}</div>
      <button type="button" className="cc-daily" onClick={() => onOpenGame('trivia-blast')}>
        <span aria-hidden="true">🧠</span><span><strong>{daily.playedToday ? 'Daily Trivia completed' : 'Daily Trivia'}</strong><small>{daily.playedToday ? 'Come back tomorrow' : `Play today's ${DAILY_QUESTION_COUNT} questions`}</small></span><span aria-hidden="true">→</span>
      </button>
    </section>

    <section className="cc-section cc-workspace-section" aria-labelledby="cc-workspace-title">
      <div className="cc-section-head"><div><p className="cc-kicker">Your workspace</p><h2 id="cc-workspace-title">Notes & checklists</h2></div>
        <Link className="cc-inline-link" to="/app?tool=workspace">Open workspace →</Link></div>
      <div className="cc-workspace"><NotesCard onOpen={onOpenGame}/><ChecklistsCard onOpen={onOpenGame}/><DailyThought/></div>
    </section>
  </div>;
}
