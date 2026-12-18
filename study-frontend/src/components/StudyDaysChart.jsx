import { useMemo } from 'react';
import { toLocalDateString } from '../streak';

const WEEKS = 12;

function startOfWeek(date) {
  const copy = new Date(date);
  copy.setHours(12, 0, 0, 0);
  copy.setDate(copy.getDate() - copy.getDay());
  return copy;
}

/**
 * Bar chart of study days per week for the last 12 weeks. Built only from recorded study dates;
 * weeks with no activity show as empty bars, not as invented values.
 */
export default function StudyDaysChart({ studyDates, today }) {
  const weeks = useMemo(() => {
    const anchor = today ? new Date(`${today}T12:00:00`) : new Date();
    const current = startOfWeek(anchor);
    const dates = new Set(studyDates || []);
    return Array.from({ length: WEEKS }, (_, index) => {
      const start = new Date(current);
      start.setDate(current.getDate() - (WEEKS - 1 - index) * 7);
      let count = 0;
      for (let day = 0; day < 7; day += 1) {
        const d = new Date(start);
        d.setDate(start.getDate() + day);
        if (d > anchor) break;
        if (dates.has(toLocalDateString(d))) count += 1;
      }
      return { start: toLocalDateString(start), count };
    });
  }, [studyDates, today]);

  const total = weeks.reduce((sum, week) => sum + week.count, 0);

  if (total === 0) {
    return <p className="profile-empty">No study days recorded in the last {WEEKS} weeks yet. Completed sessions and generated study material will appear here.</p>;
  }

  return <figure>
    <ol className="desk-bars" role="img" aria-label={`Study days per week. ${total} study days in total. ${weeks.map(w => w.start + ' · ' + w.count).join(', ')}`}>{weeks.map(week => (
      <li key={week.start} aria-label={`Week of ${week.start}, ${week.count} study days`} title={week.start}>
        <b>{week.count}</b>
        <span style={{height:week.count * 11 + 'px'}}/>

      </li>
    ))}</ol>
    <div className="desk-axis" aria-hidden="true">
      {weeks.filter((_,index) => index % 3 === 0).map(week => <small key={week.start}>{week.start.slice(5)}</small>)}
    </div>
    <figcaption>{total} study {total === 1 ? 'day' : 'days'} in the last {WEEKS} weeks. Weeks start on Sunday.</figcaption>
  </figure>;
}
