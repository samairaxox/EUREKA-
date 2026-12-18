import { formatScheduleDate } from '../scheduleUtils';
import StudyProse from './StudyProse';

// Group only rows with real dates. Undated rows remain in their original order.
export function agendaGroups(rows) {
  const groups = [];
  rows.forEach(row => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(row.date || '');
    let key = 'Undated';
    if (match) {
      const date = new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]));
      if (date.toISOString().slice(0, 10) === row.date) {
        date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
        key = date.toISOString().slice(0, 10);
      }
    }
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) { group = { key, rows: [] }; groups.push(group); }
    group.rows.push(row);
  });
  return groups;
}

export function planText(plan) {
  if (typeof plan === 'string') return plan;
  return plan.map(row => [row.day, row.date, row.task, row.duration,
    row.topics?.length ? 'Topics: ' + row.topics.join(', ') : '',
    row.pages?.length ? 'Pages: ' + row.pages.join(', ') : ''].filter(Boolean).join(' · ')).join('\n');
}

export default function PlanningAgenda({ plan }) {
  if (typeof plan === 'string') return <StudyProse text={plan}/>;
  return <div className="pd-agenda">{agendaGroups(plan).map((group, index) => <section className="pd-week" key={group.key + index}>
    <h3>{group.key === 'Undated' ? 'Undated activities' : 'Week of ' + formatScheduleDate(group.key)}</h3>
    <div className="pd-days">{group.rows.map((row, i) => <article className="pd-day" key={i}>
      <div className="pd-day-date"><strong>{row.day}</strong><span>{row.date ? formatScheduleDate(row.date) : 'Date unavailable'}</span></div>
      <div className="pd-day-task"><p>{row.task}</p>
        {row.topics?.length > 0 && <small>Topics · {row.topics.join(', ')}</small>}
        {row.pages?.length > 0 && <small>Pages · {row.pages.join(', ')}</small>}</div>
      {row.duration && <span className="pd-duration">{row.duration}</span>}
    </article>)}</div>
  </section>)}</div>;
}
