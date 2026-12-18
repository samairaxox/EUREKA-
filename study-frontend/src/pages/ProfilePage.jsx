import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { profileApi } from '../api/auth';
import { errorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useProgress } from '../progress/ProgressContext';
import ClubShell from '../components/ClubShell';
import Euki from '../components/Euki';
import { readBest } from '../games/highScores';
import '../workspace/desk.css';
import StudyDaysChart from '../components/StudyDaysChart';
import StreakTracker from '../StreakTracker';

const KIND_LABELS = {
  summary: 'Summary generated',
  quiz_generated: 'Quiz generated',
  quiz: 'Quiz result',
  flashcards: 'Flashcards generated',
  plan: 'Study plan created',
  focus: 'Focus session completed',
  rag_quiz: 'PDF quiz generated',
  rag_summary: 'PDF summary generated',
  rag_flashcards: 'PDF flashcards generated',
  rag_plan: 'PDF study plan created',
};

function hoursAndMinutes(total = 0) {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;

  if (!hours) return `${minutes} min`;
  if (!minutes) return `${hours} h`;
  return `${hours} h ${minutes} min`;
}

const games = [['sequence-sprint','Sequence Sprint'],['logic-duel','Logic Duel'],['digital-escape','Digital Escape Rooms'],['matching-pairs','Matching Pairs'],['categorization-sort','Categorization Sorting']];

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const signOut = async () => { await logout(); navigate('/', { replace:true }); };
  return <ClubShell page="profile" onSignOut={signOut} onOpen={id => navigate(id === 'home' ? '/app' : '/app?tool=' + id)}>
    <Profile key={user.id} signOut={signOut}/>
  </ClubShell>;
}

function Profile({ signOut }) {
  const { user, updateUser } = useAuth();
  const { progress, refresh, error } = useProgress();
  const [name, setName] = useState(user?.display_name || '');
  const [nameStatus, setNameStatus] = useState('');
  const [goalFocus, setGoalFocus] = useState(25);
  const [goalTarget, setGoalTarget] = useState(1);
  const [goalStatus, setGoalStatus] = useState('');

  useEffect(() => {
    setName(user?.display_name || '');
  }, [user?.display_name]);

  useEffect(() => {
    if (progress?.goal.default_focus_minutes) setGoalFocus(progress.goal.default_focus_minutes);
    if (progress?.goal.daily_session_target) setGoalTarget(progress.goal.daily_session_target);
  }, [progress?.goal.default_focus_minutes, progress?.goal.daily_session_target]);

  const saveName = async (event) => {
    event.preventDefault();
    setNameStatus('Saving…');

    try {
      const saved = await profileApi.updateProfile(name.trim());
      updateUser({ display_name: saved.display_name });
      setNameStatus('Your name has been updated.');
    } catch (err) {
      setNameStatus(errorMessage(err, 'Could not save your name.'));
    }
  };

  const saveGoals = async (event) => {
    event.preventDefault();
    setGoalStatus('Saving…');

    try {
      await profileApi.updateGoals({
        default_focus_minutes: Number(goalFocus),
        daily_session_target: Number(goalTarget),
      });

      await refresh();
      setGoalStatus('Your goals have been saved.');
    } catch (err) {
      setGoalStatus(errorMessage(err, 'Could not save your goals.'));
    }
  };

  if (!progress) return <div className="desk">
    {error ? <p role="alert">{error} <button onClick={refresh}>Try again</button></p> :
      <p role="status">Gathering your study progress…</p>}
  </div>;

  const { goal, totals, recent_activity: recent, recent_quizzes: quizzes } = progress;
  const providers = [user.has_password && 'Password', user.providers?.includes('google') && 'Google'].filter(Boolean);
  const bests = games.map(([id,label]) => [label,readBest(id)]).filter(([,score]) => score > 0);
  const savingName = nameStatus === 'Saving…';
  const savingGoal = goalStatus === 'Saving…';
  return <div className="desk desk-profile">
    <header className="desk-banner">
      <div><b>Profile &amp; progress</b><h1>{user.display_name || 'Your profile'}</h1></div>
      <Euki size={100}/>
    </header>
    {error && <p role="alert">{error} <button onClick={refresh}>Retry</button></p>}
    <div className="desk-metrics">
      <article>
        <h3>Today’s focus</h3>
        <strong>{goal.today_sessions} / {goal.daily_session_target} sessions</strong>
        <progress value={goal.today_percent} max={100} aria-label="Daily focus goal"/>
        <span>{hoursAndMinutes(goal.today_focus_minutes)} today</span>
        <Link to="/focus">Start a focus session →</Link>
      </article>
      <article>
        <h3>Lifetime focus</h3>
        <strong>{hoursAndMinutes(totals.focus_minutes)}</strong>
        <span>{totals.focus_sessions} completed {totals.focus_sessions === 1 ? 'session' : 'sessions'}</span>
      </article>
      <article>
        <h3>Lifetime quizzes</h3>
        <strong>{totals.quizzes} completed</strong>
        <span>{totals.quiz_average_percent == null ? 'Your first score will appear here.' : totals.quiz_average_percent + '% overall accuracy'}</span>
      </article>
    </div>
    <StreakTracker/>
    <section className="desk-card">
      <h2>Weekly study days</h2>
      <StudyDaysChart studyDates={progress.study_dates} today={progress.today.date}/>
    </section>
    <div className="desk-duo">
      <section className="desk-card">
        <h2>Recent activity</h2>
        {!recent.length && <p>Your study sessions will appear here. <Link to="/app">Explore your study space</Link></p>}
        <ol>{recent.map((item,i) => <li key={i}>
          <div><strong>{KIND_LABELS[item.kind] || 'Study activity'}</strong>{item.detail && <p>{item.detail}</p>}</div>
          <time dateTime={item.activity_date}>{item.activity_date}</time>
        </li>)}</ol>
      </section>
      <div className="desk-stack">
        <section className="desk-card"><h2>Latest quiz scores</h2>
          {!quizzes.length && <p>No quiz results yet.</p>}
          <ul>{quizzes.map((q,i) => <li key={i}><div><strong>{q.topic}</strong><p>{q.score} of {q.total} correct</p></div>
            <time dateTime={q.activity_date}>{q.activity_date}</time></li>)}</ul>
        </section>
        <section className="desk-card"><h2>Arcade bests</h2>
          <p>Saved in this browser and shared across accounts on this device.</p>
          {bests.length ? <ul>{bests.map(([label,score]) => <li key={label}>{label}<strong>{score} points</strong></li>)}</ul> :
            <Link to="/app?tool=game-zone">Visit the arcade →</Link>}
        </section>
      </div>
    </div>
    <div className="desk-duo">
      <form onSubmit={saveGoals} className="desk-card">
        <h2>Your goals</h2>
        <fieldset disabled={savingGoal}>
          <label>Default focus length<select value={goalFocus} onChange={e => {setGoalStatus(''); setGoalFocus(e.target.value);}}>
            {[25,45,60].map(n => <option key={n} value={n}>{n} minutes</option>)}
          </select></label>
          <label>Focus sessions per day<input type="number" min="1" max="10" required value={goalTarget}
            onChange={e => {setGoalStatus(''); setGoalTarget(e.target.value);}}/></label>
          <button className="desk-primary">Save goals</button>
        </fieldset>
        <p role="status">{goalStatus}</p>
      </form>
      <form className="desk-card" onSubmit={saveName}>
        <h2>Personal details</h2>
        <div><p>{user.email}</p>{providers.length > 0 && <small>Sign-in methods · {providers.join(' and ')}</small>}</div>
        <label>Display name<input value={name} maxLength={80} required disabled={savingName}
          onChange={e => {setNameStatus(''); setName(e.target.value);}}/></label>
        <div className="desk-row"><button disabled={savingName || !name.trim()} className="desk-primary">Save name</button>
          <button type="button" onClick={signOut}>Sign out</button></div>
        <p role="status">{nameStatus}</p>
      </form>
    </div>
    <Link to="/app">← Study space</Link>
  </div>;
}
