import { useEffect, useRef } from 'react';
import { StudyFeedback } from './StudyWorkspace';
import '../styles/study-interaction.css';

export function StudyProgress({ current, total, label = 'Question' }) {
  return <div className="si-progress">
    <div><span>{label} {current} of {total}</span><span>{Math.round(current / total * 100)}%</span></div>
    <progress value={current} max={total} aria-label={label + ' progress'}/>
  </div>;
}

export function AnswerOptions({ options, selected, onSelect, revealed = false, answer }) {
  return <div className="si-options" role="group" aria-label="Answer options">
    {options.map((option, index) => {
      const correct = revealed && option === answer;
      const wrong = revealed && option === selected && !correct;
      return <button type="button" key={index} className={'si-option' + (correct ? ' is-correct' : wrong ? ' is-wrong' : selected === option ? ' is-selected' : '')}
        aria-pressed={selected === option} disabled={revealed} onClick={() => onSelect(option)}>
        <span className="si-letter" aria-hidden="true">{String.fromCharCode(65 + index)}</span>
        <span className="si-option-text">{option}</span>
        {correct && <span className="si-option-tag">✓ Correct</span>}{wrong && <span className="si-option-tag">× Your answer</span>}
      </button>;
    })}
  </div>;
}

export function QuestionNavigator({ count, current, answered, onGo }) {
  return <nav className="si-navigator" aria-label="Question navigator">
    <h3>Question navigator</h3><p>Jump to any question.</p>
    <div className="si-number-grid">{Array.from({ length: count }, (_, index) => {
      const status = index === current ? 'current' : answered[index] !== undefined ? 'answered' : 'unanswered';
      return <button key={index} type="button" className={'si-number ' + status} aria-current={index === current ? 'step' : undefined}
        aria-label={'Question ' + (index + 1) + ', ' + status + (index === current && answered[index] !== undefined ? ', answered' : '')}
        onClick={() => onGo(index)}>{index + 1}</button>;
    })}</div>
    <div className="si-legend"><span>● Current</span><span>✓ Answered</span><span>○ Unanswered</span></div>
  </nav>;
}

export function ResultMetrics({ items }) {
  return <div className="si-metrics">{items.map(({ label, value }) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div>;
}

export function StudyComplete({ title, children }) {
  return <StudyFeedback state="success" title={title}>{children}</StudyFeedback>;
}

// Move focus only when the question changes, preserving keyboard orientation.
export function useQuestionFocus(index, active) {
  const heading = useRef(null);
  useEffect(() => { if (active) heading.current?.focus({ preventScroll: true }); }, [index, active]);
  return heading;
}
