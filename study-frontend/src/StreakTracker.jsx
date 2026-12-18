import StickerBook from './workspace/StickerBook';
import { useMemo } from 'react';
import { useProgress } from './progress/ProgressContext';
import { toLocalDateString } from './streak';



function parseDate(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

function dateLabel(value) {
  return parseDate(value).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

/** A 365-day activity grid. Only real recorded study days are shaded. */
export function makeYearGrid(todayString) {
  const today = todayString ? parseDate(todayString) : new Date();
  today.setHours(12, 0, 0, 0);
  const firstDay = new Date(today);
  firstDay.setDate(today.getDate() - 364);
  const offset = firstDay.getDay();
  return [...Array(offset).fill(null), ...Array.from({ length: 365 }, (_, index) => {
    const day = new Date(today);
    day.setDate(today.getDate() - (364 - index));
    return toLocalDateString(day);
  })];
}

export default function StreakTracker() {
  const { progress, error, loading, refresh } = useProgress();
  const todayString = progress?.today?.date || toLocalDateString();
  const gridDates = useMemo(() => makeYearGrid(todayString), [todayString]);
  const studyDateSet = useMemo(() => new Set(progress?.study_dates || []), [progress]);

  if (!progress) {
    return (
      <section className="desk rhythm-tracker" aria-label="Study streak tracker">
        {error ? (
          <div className="progress-error" role="alert">
            <p>{error}</p>
            <button type="button" className="submit-btn" onClick={refresh}>Try again</button>
          </div>
        ) : (
          <p className="progress-loading" role="status">{loading ? 'Loading your progress…' : 'Preparing your progress…'}</p>
        )}
      </section>
    );
  }

  const currentStreak = progress.streak.current;
  const longestStreak = progress.streak.longest;

  return (
    <section className="desk rhythm-tracker" aria-label="Study streak tracker">
      <header className="rhythm-summary">
        <div className="rhythm-current-card">
          <span className="rhythm-eyebrow">CURRENT STREAK</span>
          <div className="rhythm-current-number"><span aria-hidden="true">🔥</span> {currentStreak}</div>
          <span className="rhythm-day-unit">{currentStreak === 1 ? 'day' : 'days'} in a row</span>
        </div>
        <div className="rhythm-record-card">
          <span className="rhythm-eyebrow">LONGEST STREAK</span>
          <strong>{longestStreak} <small>{longestStreak === 1 ? 'day' : 'days'}</small></strong>
          <span className="rhythm-record-note">All time</span>
        </div>
      </header>

      <section className="rhythm-calendar-section" aria-labelledby="rhythm-calendar-title">
        <div className="rhythm-section-heading">
          <div>
            <span className="rhythm-eyebrow">SHOWING THE LAST 365 DAYS</span>
            <h2 id="rhythm-calendar-title">Study calendar</h2>
          </div>
          <div className="rhythm-legend"><span className="rhythm-legend-studied" /> Studied <span className="rhythm-legend-empty" /> No activity</div>
        </div>
        {!studyDateSet.size && <p>Your first study day will light up here.</p>}
        <div className="rhythm-calendar-scroll" tabIndex={0} aria-label="Scroll study dates" role="region">
          <div className="rhythm-calendar" role="img" aria-label={studyDateSet.size + " recorded study days in the last 365 days"}>
            <div className="rhythm-weekday-labels" aria-hidden="true">
              <span /> <span>Mon</span> <span /> <span>Wed</span> <span /> <span>Fri</span> <span />
            </div>
            <div className="rhythm-grid">
              {gridDates.map((date, index) => {
                if (!date) return <span key={`calendar-offset-${index}`} className="rhythm-day-padding" aria-hidden="true" />;
                const studied = studyDateSet.has(date);
                return <span key={date} className={`rhythm-day${studied ? ' studied' : ''}`} title={`${dateLabel(date)}${studied ? ' · Studied' : ' · No study activity'}`} aria-label={`${dateLabel(date)}${studied ? ', studied' : ', no study activity'}`} />;
              })}
            </div>
          </div>
        </div>
      </section>

      <StickerBook longest={longestStreak}/>
    </section>
  );
}
