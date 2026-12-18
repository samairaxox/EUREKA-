import { useState } from 'react';
import { formatScheduleDate } from '../scheduleUtils';
import StudyProse from './StudyProse';

// The RAG endpoints currently return text for quiz, cards and summary, and rows for plans.
export function splitRagItems(raw) {
  if (Array.isArray(raw)) return raw;
  return String(raw ?? '').split(/\n\s*(?=\d+\.\s)/).map(s => s.trim()).filter(Boolean);
}

function QuizItem({ item, index }) {
  const [revealed, setRevealed] = useState(false);
  if (typeof item !== 'string') return <StudyProse text={JSON.stringify(item, null, 2)}/>;
  const lines = item.split('\n');
  const question = lines.shift().replace(/^\d+\.\s*/, '');
  const options = lines.filter(s => /^[A-Z]\.\s/.test(s));
  const answer = lines.filter(s => /^(Answer|Explanation|Source):/i.test(s));
  return <div className="sw-resource-card"><h3>Question {index + 1}</h3><p>{question}</p>
    {options.length > 0 && <ul>{options.map(option => <li key={option}>{option}</li>)}</ul>}
    <button type="button" className="sw-secondary" aria-expanded={revealed} onClick={() => setRevealed(!revealed)}>{revealed ? 'Hide answer' : 'Reveal answer'}</button>
    {revealed && <StudyProse text={answer.join('\n\n')}/>}
    {lines.filter(s => !options.includes(s) && !answer.includes(s)).map((line, i) => <p key={i}>{line}</p>)}
  </div>;
}

function CardItem({ item, index }) {
  const [flipped, setFlipped] = useState(false);
  if (typeof item === 'object' && item) return <div className="sw-resource-card"><h3>Card {index + 1}</h3><p>{item.front}</p><p>{item.back}</p>{item.page && <small>Source: Page {item.page}</small>}</div>;
  const match = String(item).match(/(?:^|\n)(?:\d+\.\s*)?Front:\s*([\s\S]*?)\nBack:\s*([\s\S]*?)(?:\nSource:\s*([\s\S]*))?$/i);
  if (!match) return <div className="sw-resource-card"><StudyProse text={item}/></div>;
  return <div className="sw-resource-card"><h3>Card {index + 1} · {flipped ? 'Back' : 'Front'}</h3>
    <p>{flipped ? match[2] : match[1]}</p>
    <button className="sw-secondary" type="button" aria-pressed={flipped} onClick={() => setFlipped(!flipped)}>Flip card</button>
    {match[3] && <p className="sw-help">Source: {match[3]}</p>}
  </div>;
}

export default function PdfStudyResults({ mode, raw }) {
  if (mode === 'summary') return <StudyProse text={typeof raw === 'string' ? raw : JSON.stringify(raw, null, 2)}/>;
  if (mode === 'planner' && Array.isArray(raw)) return <div className="sw-schedule-wrap" tabIndex={0} aria-label="Study schedule">
    <table className="sw-schedule"><thead><tr>{['Day','Date','Task','Duration'].map(label => <th key={label}>{label}</th>)}</tr></thead>
      <tbody>{raw.map((row, i) => <tr key={i}><td>{row.day || 'Day ' + (i + 1)}</td><td>{formatScheduleDate(row.date)}</td>
        <td>{row.task || 'Task unavailable'}{row.topics?.length > 0 && <p>Topics: {row.topics.join(', ')}</p>}{row.pages?.length > 0 && <small>Pages: {row.pages.join(', ')}</small>}</td><td>{row.duration}</td></tr>)}</tbody>
    </table></div>;
  if (mode === 'planner') return <StudyProse text={String(raw ?? '')}/>;
  return <div className="sw-resource-list">{splitRagItems(raw).map((item, index) => mode === 'quiz'
    ? <QuizItem key={index} item={item} index={index}/> : <CardItem key={index} item={item} index={index}/>)}</div>;
}
