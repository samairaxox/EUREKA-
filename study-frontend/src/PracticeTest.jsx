import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorMessage, LONG_AI_TIMEOUT_MS } from './api/client';
import { profileApi } from './api/auth';
import { StudyError, StudyFeedback, StudyHeader, StudyPanel, useResultFocus } from './components/StudyWorkspace';
import { AnswerOptions, QuestionNavigator, ResultMetrics, StudyComplete, StudyProgress, useQuestionFocus } from './components/StudyInteraction';

export function formatTime(seconds) {
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
}

export default function PracticeTest() {
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState('10');
  const [minutes, setMinutes] = useState('15');
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [index, setIndex] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [expired, setExpired] = useState(false);
  const [view, setView] = useState('setup');
  const [navOpen, setNavOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const deadline = useRef(0);
  const started = useRef(0);
  const submitted = useRef(false);
  const recorded = useRef(false);
  const resultRef = useRef(null);
  const heading = useQuestionFocus(index, view === 'taking');
  useResultFocus(view === 'results', resultRef);

  const submit = useCallback(() => {
    if (submitted.current) return;
    submitted.current = true;
    const now = Date.now();
    const timedOut = now >= deadline.current;
    setExpired(timedOut);
    setElapsed(Math.max(0, Math.floor((Math.min(now, deadline.current) - started.current) / 1000)));
    setRemaining(Math.max(0, Math.ceil((deadline.current - now) / 1000)));
    setView('results');
  }, []);

  useEffect(() => {
    if (view !== 'taking') return undefined;
    function tick() {
      const left = Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) submit();
    }
    tick();
    const timer = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('focus', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('focus', tick);
    };
  }, [view, submit]);

  async function start(event) {
    event.preventDefault();
    if (busy.current) return;
    const n = Number(count), duration = Number(minutes);
    if (!topic.trim() || topic.trim().length > 2000 || !Number.isInteger(n) || n < 1 || n > 20 ||
        !Number.isInteger(duration) || duration < 1 || duration > 180) {
      setError('Enter a topic, 1–20 questions and a time limit of 1–180 minutes.'); return;
    }
    busy.current = true; setLoading(true); setError('');
    try {
      const { data } = await api.post('/quiz', { topic: topic.trim(), num_questions: n }, { timeout: LONG_AI_TIMEOUT_MS });
      if (!Array.isArray(data?.questions) || !data.questions.length ||
          data.questions.some(q => !q?.question || !Array.isArray(q.options) || !q.options.includes(q.answer))) {
        setError('The server returned an incomplete test. Please try again.'); return;
      }
      started.current = Date.now(); deadline.current = started.current + duration * 60000;
      submitted.current = false; recorded.current = false;
      setQuestions(data.questions); setAnswers({}); setIndex(0); setExpired(false);
      setRemaining(duration * 60); setElapsed(0); setView('taking');
    } catch (err) { setError(errorMessage(err, 'The test could not be generated. Please try again.')); }
    finally { busy.current = false; setLoading(false); }
  }
  function whileTaking(action) {
    if (submitted.current) return;
    if (Date.now() >= deadline.current) { submit(); return; }
    action();
  }
  const score = questions.filter((q, i) => answers[i] === q.answer).length;
  const answered = Object.keys(answers).length;
  useEffect(() => {
    if (view !== 'results' || recorded.current || !questions.length) return;
    recorded.current = true;
    profileApi.recordQuizResult({ topic: topic.trim().slice(0, 200) || 'Practice test', score, total: questions.length }).catch(() => {});
  }, [view, questions.length, score, topic]);

  const question = questions[index];
  const go = next => whileTaking(() => {
    setNavOpen(false);
    if (next === index) heading.current?.focus();
    else setIndex(next);
  });
  const navigator = <QuestionNavigator count={questions.length} current={index} answered={answers} onGo={go}/>;
  return <div className="study-workspace">
    <StudyHeader name="Practice Test" title="Your exam workspace." description="Work through a timed test and review your answers when you finish."/>
    {view === 'setup' && <div className="sw-columns">
      <StudyPanel title="Set up your test" eyebrow="Exam settings"><form onSubmit={start} noValidate>
        <label className="sw-label" htmlFor="practice-topic">Topic</label>
        <input id="practice-topic" value={topic} maxLength={2000} disabled={loading} onChange={e => setTopic(e.target.value)} placeholder="e.g. Cell biology"/>
        <div className="si-settings"><div><label className="sw-label" htmlFor="practice-count">Number of questions</label>
          <input id="practice-count" type="number" min="1" max="20" step="1" value={count} disabled={loading} onChange={e => setCount(e.target.value)}/></div>
          <div><label className="sw-label" htmlFor="practice-minutes">Time limit (minutes)</label>
            <input id="practice-minutes" type="number" min="1" max="180" step="1" value={minutes} disabled={loading} onChange={e => setMinutes(e.target.value)}/></div></div>
        <p className="sw-help">Choose 1–20 questions and 1–180 minutes.</p>
        <StudyError>{error}</StudyError>
        <button className="sw-primary" disabled={loading || !topic.trim()}>{loading ? 'Preparing test…' : 'Start practice test →'}</button>
      </form></StudyPanel>
      <StudyPanel>{loading ? <StudyFeedback state="loading" title="Preparing your practice test…"/> :
        <StudyFeedback title="Before you begin">The timer starts when your questions are ready. Answers stay hidden until you submit.</StudyFeedback>}</StudyPanel>
    </div>}
    {view === 'taking' && question && <div className="si-exam">
      <StudyPanel className="si-exam-main">
        <div className="si-exam-header"><strong>Practice in progress</strong>
          <span role="timer" aria-live="off" className={'si-timer' + (remaining < 60 ? ' urgent' : '')}>◷ {formatTime(remaining)}</span></div>
        <details className="si-mobile-nav" open={navOpen} onToggle={event => setNavOpen(event.currentTarget.open)}>
          <summary>Question navigator · {answered} answered</summary>{navigator}</details>
        <StudyProgress current={index + 1} total={questions.length}/>
        <h2 className="si-question" tabIndex={-1} ref={heading}>{question.question}</h2>
        <AnswerOptions options={question.options} selected={answers[index]}
          onSelect={option => whileTaking(() => setAnswers(old => ({ ...old, [index]: option })))}/>
        <div className="si-actions"><button className="sw-secondary" disabled={index === 0} onClick={() => go(index - 1)}>← Previous</button>
          {index < questions.length - 1 && <button className="sw-primary" onClick={() => go(index + 1)}>Next →</button>}</div>
        <div className="si-actions"><button className="sw-secondary" onClick={submit}>Submit test</button></div>
      </StudyPanel>
      <aside className="si-desktop-nav">{navigator}</aside>
    </div>}
    {view === 'results' && <StudyPanel>
      <div ref={resultRef} tabIndex={-1}><StudyComplete title="Practice test complete">{expired ? 'Time is up. Your answers were submitted automatically.' : 'Review your answers at your own pace.'}</StudyComplete></div>
      <ResultMetrics items={[{ label: 'Score', value: score + ' / ' + questions.length }, { label: 'Correct', value: score },
        { label: 'Incorrect', value: answered - score }, { label: 'Unanswered', value: questions.length - answered }, { label: 'Time taken', value: formatTime(elapsed) }]}/>
      <div className="si-actions"><button className="sw-primary" onClick={() => { setView('setup'); setError(''); }}>Start a new test</button></div>
      <h2>Question review</h2>
      {questions.map((q, i) => <article className="si-review" key={i}><h3>{i + 1}. {q.question}</h3>
        <p><strong>{answers[i] === undefined ? '○ Unanswered' : answers[i] === q.answer ? '✓ Correct' : '× Incorrect'}</strong></p>
        {answers[i] !== undefined && <p>Your answer: {answers[i]}</p>}<p>Correct answer: {q.answer}</p>
        {q.explanation && <p>{q.explanation}</p>}</article>)}
    </StudyPanel>}
  </div>;
}
