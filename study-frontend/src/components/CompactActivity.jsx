import { toLocalDateString } from '../streak';

/** Compact view of recorded study days, with full detail available in Profile. */
export default function CompactActivity({ dates = [], today }) {
  const anchor = today ? new Date(today + 'T12:00:00') : new Date();
  const end = new Date(anchor);
  end.setDate(end.getDate() - end.getDay());
  const studied = new Set(dates);
  const weeks = Array.from({ length: 8 }, (_, index) => {
    const start = new Date(end);
    start.setDate(start.getDate() - (7 - index) * 7);
    let count = 0;
    for (let day = 0; day < 7; day++) {
      const date = new Date(start);
      date.setDate(date.getDate() + day);
      if (date <= anchor && studied.has(toLocalDateString(date))) count++;
    }
    return { start: toLocalDateString(start), count };
  });
  const total = weeks.reduce((sum, week) => sum + week.count, 0);
  const peak = Math.max(1, ...weeks.map(week => week.count));
  if (!total) return <p className="cc-activity-empty">No study days in the last 8 weeks yet.</p>;
  return <div className="cc-compact-activity" role="img" aria-label={total + ' study days over the last 8 weeks'}>
    <div className="cc-mini-bars" aria-hidden="true">{weeks.map(week => <i key={week.start} title={week.start + ': ' + week.count + ' study days'} style={{height: Math.max(3, week.count / peak * 100) + '%'}}/>)}</div>
    <small>{total} study {total === 1 ? 'day' : 'days'} · last 8 weeks</small>
  </div>;
}
