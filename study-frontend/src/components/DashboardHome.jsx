
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CircularProgress from './CircularProgress';
import StudyDaysChart from './StudyDaysChart';
import { useProgress } from '../progress/ProgressContext';
import { useAuth } from '../auth/AuthContext';
import { NotesCard, ChecklistsCard, DailyThought } from './WorkspaceCards';
import { DAILY_TRIVIA_EVENT, getDailyTriviaStatus } from '../TriviaBlast';
import ToolPreview from './ToolPreview';

const TOOL_CARDS = [
  {
    title: 'Summarizer',
    description: 'Turn notes or a PDF into a summary and key points',
    href: '/app?tool=summarizer',
    visual: 'summarizer',
  },
  {
    title: 'Quiz',
    description: 'Multiple-choice questions on any topic',
    href: '/app?tool=quiz',
    visual: 'quiz',
  },
  {
    title: 'Flashcards',
    description: 'Term and definition cards to review',
    href: '/app?tool=flashcards',
    visual: 'flashcards',
  },
  {
    title: 'Practice Test',
    description: 'A timed set of questions with a score',
    href: '/app?tool=practice-test',
    visual: 'practice-test',
  },
  {
    title: 'Study Planner',
    description: 'A dated schedule up to your exam',
    href: '/app?tool=planner',
    visual: 'planner',
  },
  {
    title: 'PDF Study',
    description: 'Quiz, summary, cards, or plan from your PDF',
    href: '/app?tool=rag',
    visual: 'rag',
  },
];

const ACTIVITY_CARDS = [
  {
    title: 'Focus Mode',
    description: 'Timed sessions of 25, 45 or 60 minutes',
    href: '/focus',
    visual: 'focus',
  },
  {
    title: 'Notes & checklists',
    description: 'Saved to your account on any device',
    href: '/app?tool=workspace',
    visual: 'notes',
  },
  {
    title: 'Answer Rush',
    description: 'Quick questions with a points score',
    href: '/app?tool=answer-rush',
    visual: 'answer-rush',
  },
  {
    title: 'Trivia Blast',
    description: 'Five questions a day',
    href: '/app?tool=trivia-blast',
    visual: 'trivia-blast',
  },
];

const plural = (n, word) =>
  `${n} ${n === 1 ? word : `${word}s`}`;

function hoursAndMinutes(total) {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;

  return hours
    ? `${hours} h ${minutes} min`
    : `${minutes} min`;
}

function ToolGrid({ items, className = '' }) {
  return (
    <div className={`dashboard-tool-grid ${className}`}>
      {items.map(item => (
        <Link to={item.href} className="dashboard-tool-card" key={item.title}>
          <ToolPreview kind={item.visual} className="dashboard-tool-preview" />
          <div className="dashboard-tool-copy"><div><h4>{item.title}</h4><p>{item.description}</p></div><span aria-hidden="true">↗</span></div>
        </Link>
      ))}
    </div>
  );
}

export default function DashboardHome({ onOpenGame }) {
  const { user } = useAuth();
  const { progress, error } = useProgress();
  const [dailyTrivia, setDailyTrivia] = useState(() => getDailyTriviaStatus());

  useEffect(() => {
    const refreshDailyTrivia = () => setDailyTrivia(getDailyTriviaStatus());
    window.addEventListener(DAILY_TRIVIA_EVENT, refreshDailyTrivia);
    window.addEventListener('storage', refreshDailyTrivia);
    refreshDailyTrivia();
    return () => {
      window.removeEventListener(DAILY_TRIVIA_EVENT, refreshDailyTrivia);
      window.removeEventListener('storage', refreshDailyTrivia);
    };
  }, []);

  const firstName = (user?.display_name || '').trim().split(' ')[0];

  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const statCards = progress
    ? [
        {
          title: 'Current streak',
          description: 'Consecutive study days',
          icon: '🔥',
          label: `${progress.streak.current} days`,
        },
        {
          title: 'Longest streak',
          description: 'Personal best',
          icon: '🏆',
          label: `${progress.streak.longest} days`,
        },
        {
          title: 'Focus today',
          description: 'Focus sessions completed',
          icon: '◎',
          label: `${progress.goal.today_sessions} / ${
            progress.goal.daily_session_target
          } ${
            progress.goal.daily_session_target === 1
              ? 'session'
              : 'sessions'
          }`,
          href: '/focus',
        },
        {
          title: 'Focus time',
          description: `${plural(
            progress.totals.focus_sessions,
            'session'
          )} completed`,
          icon: '◷',
          label: hoursAndMinutes(progress.totals.focus_minutes),
        },
        {
          title: 'Quiz average',
          description:
            progress.totals.quiz_average_percent === null
              ? 'No quizzes taken yet'
              : `Across ${plural(
                  progress.totals.quizzes,
                  'quiz'
                )}`,
          icon: '▥',
          label: progress.totals.quiz_average_percent === null ? '—' : `${progress.totals.quiz_average_percent}%`,
        },
      ]
    : [];

  return (
    <div className="dashboard-home">
      <header className="home-hero">
        <p className="eyebrow">{today}</p>

        <h2 className="home-title">
          {firstName
            ? `Good to see you, ${firstName}.`
            : 'Good to see you.'}
        </h2>

        <p className="home-lede">
          Pick up a tool below, or check where your study time stands.
        </p>
      </header>

      <section className="daily-trivia-home" aria-label="Daily Trivia">
        <button
          className={`daily-trivia-home-card${dailyTrivia.playedToday ? ' completed' : ''}`}
          type="button"
          onClick={() => onOpenGame?.('trivia-blast')}
        >
          <span className="daily-trivia-home-icon" aria-hidden="true">🧠</span>
          <span className="daily-trivia-home-copy">
            <strong>{dailyTrivia.playedToday ? 'Completed today! ✅' : 'Daily Trivia ✨'}</strong>
            <span>{dailyTrivia.playedToday ? 'Come back tomorrow' : 'Play today’s 5 questions!'}</span>
          </span>
          <span className="daily-trivia-home-action" aria-hidden="true">
            {dailyTrivia.playedToday ? 'DONE' : 'PLAY'} <span>→</span>
          </span>
        </button>
      </section>

      <section className="home-section home-workspace" aria-labelledby="home-workspace-title">
        <h3 id="home-workspace-title" className="home-section-title">From your workspace</h3>
        <div className="dash-grid">
          <NotesCard onOpen={onOpenGame} />
          <ChecklistsCard onOpen={onOpenGame} />
          <DailyThought />
        </div>
      </section>

      <section
        className="home-section"
        aria-labelledby="home-tools"
      >
        <h3 id="home-tools" className="home-section-title">
          Study tools
        </h3>

        <ToolGrid items={TOOL_CARDS} className="dashboard-study-tools" />
      </section>

      <section
        className="home-section"
        aria-labelledby="home-more"
      >
        <h3 id="home-more" className="home-section-title">
          Focus, notes and games
        </h3>

        <ToolGrid items={ACTIVITY_CARDS} className="dashboard-activity-tools" />
      </section>

      <section
        className="home-section"
        aria-labelledby="home-progress"
      >
        <h3 id="home-progress" className="home-section-title">
          Your progress
        </h3>

        {error && (
          <p className="progress-error" role="alert">
            {error}
          </p>
        )}

        {!progress && !error && (
          <p className="progress-loading" role="status">
            Loading your progress…
          </p>
        )}

        {progress && (
          <>
            <div className="dashboard-stats-grid">
              {statCards.map(card => {
                const content = <><span className="dashboard-stat-icon" aria-hidden="true">{card.icon}</span><span className="dashboard-stat-copy"><span>{card.title}</span><strong>{card.label}</strong><small>{card.description}</small></span>{card.href && <span className="dashboard-stat-arrow" aria-hidden="true">↗</span>}</>;
                return card.href
                  ? <Link className="dashboard-stat-card" to={card.href} key={card.title}>{content}</Link>
                  : <div className="dashboard-stat-card" key={card.title}>{content}</div>;
              })}
            </div>

            <div className="home-progress-row">
              <div className="home-card">
                <h4>Today's target</h4>

                <CircularProgress
                  percent={progress.goal.today_percent}
                  label="of today's target"
                  detail={`${progress.goal.today_sessions} of ${
                    progress.goal.daily_session_target
                  } focus ${
                    progress.goal.daily_session_target === 1
                      ? 'session'
                      : 'sessions'
                  }`}
                />
              </div>

              <div className="home-card home-card--wide">
                <h4>Study rhythm by week</h4>

                <StudyDaysChart
                  studyDates={progress.study_dates}
                  today={progress.today.date}
                />
              </div>

              <div className="home-card home-card--wide">
                <h4>Recent activity</h4>

                {progress.recent_activity.length === 0 ? (
                  <p className="profile-empty">
                    No study activity yet. Completed sessions,
                    quizzes and generated material appear here.
                  </p>
                ) : (
                  <ol className="activity-list">
                    {progress.recent_activity
                      .slice(0, 6)
                      .map((item, i) => (
                        <li key={`${item.kind}-${i}`}>
                          <span className="activity-kind">
                            {item.kind.replace(/_/g, ' ')}
                          </span>

                          {item.detail && (
                            <span className="activity-detail">
                              {item.detail}
                            </span>
                          )}

                          <time dateTime={item.activity_date}>
                            {item.activity_date}
                          </time>
                        </li>
                      ))}
                  </ol>
                )}
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
