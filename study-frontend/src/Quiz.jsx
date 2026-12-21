import { useEffect, useRef, useState } from 'react';
import { api, errorMessage, LONG_AI_TIMEOUT_MS } from './api/client';
import { profileApi } from './api/auth';
import { PdfPicker, StudyError, StudyFeedback, StudyHeader, StudyPanel, useResultFocus, validatePdf } from './components/StudyWorkspace';
import { AnswerOptions, ResultMetrics, StudyComplete, StudyProgress, useQuestionFocus } from './components/StudyInteraction';

const MAX_QUIZ_TOPIC_LENGTH = 10000;

export default function Quiz() {
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState('5');
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [view, setView] = useState('setup');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const busy = useRef(false);
  const recorded = useRef(false);
  const resultRef = useRef(null);
  const feedbackRef = useRef(null);
  const heading = useQuestionFocus(index, view === 'quiz');
  useResultFocus(view === 'results', resultRef);
  const score = questions.filter((q, i) => answers[i] === q.answer).length;
  useEffect(() => { if (revealed && view === 'quiz') feedbackRef.current?.focus(); }, [revealed, view]);

  async function importPdf(file) {
    if (busy.current) return;
    const invalid = validatePdf(file);
    setPdfError(invalid);
    if (invalid) return;
    busy.current = true; setExtracting(true);
    try {
      const form = new FormData(); form.append('file', file);
      const { data } = await api.post('/extract-pdf', form, { timeout: LONG_AI_TIMEOUT_MS });
      if (!data?.text?.trim()) setPdfError(data?.error || 'No readable text was found in this PDF.');
      else if (data.text.length > MAX_QUIZ_TOPIC_LENGTH) setPdfError('This PDF exceeds the 10,000-character topic limit. Paste a shorter excerpt instead.');
      else { setTopic(data.text); setError(''); }
    } catch (err) { setPdfError(errorMessage(err, 'The PDF could not be read.')); }
    finally { busy.current = false; setExtracting(false); }
  }

  async function generate(event) {
    event?.preventDefault();
    const n = Number(count);
    if (busy.current) return;
    if (!topic.trim() || topic.trim().length > MAX_QUIZ_TOPIC_LENGTH || !Number.isInteger(n) || n < 1 || n > 20) {
      setError('Enter a topic and a whole number of questions between 1 and 20.'); return;
    }
    busy.current = true; setLoading(true); setError('');
    try {
      const { data } = await api.post('/quiz', { topic: topic.trim(), num_questions: n }, { timeout: LONG_AI_TIMEOUT_MS });
      if (!Array.isArray(data?.questions) || !data.questions.length ||
          data.questions.some(q => !q?.question || !Array.isArray(q.options) || !q.options.includes(q.answer))) {
        setError('The server returned an incomplete quiz. Please try again.'); return;
      }
      recorded.current = false; setQuestions(data.questions); setAnswers({}); setIndex(0); setRevealed(false); setView('quiz');
    } catch (err) { setError(errorMessage(err, 'The quiz could not be generated. Please try again.')); }
    finally { busy.current = false; setLoading(false); }
  }
  function next() {
    if (!revealed) return;
    if (index < questions.length - 1) { setIndex(index + 1); setRevealed(false); }
    else setView('results');
  }
  useEffect(() => {
    if (!(view === 'results' || (view === 'quiz' && revealed && index === questions.length - 1)) || recorded.current) return;
    recorded.current = true;
    profileApi.recordQuizResult({ topic: topic.trim().slice(0, 200) || 'Quiz', score, total: questions.length }).catch(() => {});
  }, [view, revealed, index, topic, score, questions.length]);

  const question = questions[index];
  return <div className="study-workspace">
    <StudyHeader name="Quiz" title="Check your understanding." description="Create a focused quiz and learn from each answer."/>
    {view === 'setup' && <div className="sw-columns">
      <StudyPanel title="Build a quiz" eyebrow="01 · Setup"><form onSubmit={generate} noValidate>
        <label className="sw-label" htmlFor="quiz-topic">Topic or notes</label>
        <textarea id="quiz-topic" value={topic} maxLength={MAX_QUIZ_TOPIC_LENGTH} disabled={loading || extracting} onChange={e => setTopic(e.target.value)} placeholder="Enter a topic or paste notes…"/>
        <p className="sw-help">Use text from your notes or PDF to guide the questions.</p>
        <PdfPicker onFile={importPdf} disabled={loading || extracting} label={extracting ? 'Extracting text…' : 'Import PDF text'} error={pdfError}/>
        <label className="sw-label" htmlFor="quiz-count">Number of questions</label>
        <input id="quiz-count" type="number" min="1" max="20" step="1" value={count} disabled={loading} onChange={e => setCount(e.target.value)}/>
        <p className="sw-help">Choose 1–20 questions.</p><StudyError>{error}</StudyError>
        <button className="sw-primary" disabled={loading || extracting || !topic.trim()}>{loading ? 'Generating quiz…' : 'Generate quiz →'}</button>
      </form></StudyPanel>
      <StudyPanel>{loading ? <StudyFeedback state="loading" title="Writing your questions for the quiz…"/> :
        <StudyFeedback title="Ready when you are">Your questions will appear one at a time after generation.</StudyFeedback>}</StudyPanel>
    </div>}
    {view === 'quiz' && question && <StudyPanel className="si-quiz-panel">
      <StudyProgress current={index + 1} total={questions.length}/>
      <h2 className="si-question" tabIndex={-1} ref={heading}>{question.question}</h2>
      <AnswerOptions options={question.options} selected={answers[index]} revealed={revealed} answer={question.answer}
        onSelect={option => { if (!revealed) setAnswers(old => ({ ...old, [index]: option })); }}/>
      {revealed && <div className={'si-feedback' + (answers[index] === question.answer ? '' : ' incorrect')} role="status" tabIndex={-1} ref={feedbackRef}>
        <strong>{answers[index] === question.answer ? '✓ Correct' : '× Incorrect'}</strong>
        {answers[index] !== question.answer && <p>Correct answer: {question.answer}</p>}
        {question.explanation && <p>{question.explanation}</p>}
      </div>}
      <div className="si-actions"><button className="sw-secondary" onClick={() => setView('setup')}>Exit quiz</button>
        {revealed ? <button className="sw-primary" onClick={next}>{index === questions.length - 1 ? 'View results' : 'Next question →'}</button>
          : <button className="sw-primary" disabled={answers[index] === undefined} onClick={() => setRevealed(true)}>Reveal answer</button>}</div>
    </StudyPanel>}
    {view === 'results' && <StudyPanel>
      <div ref={resultRef} tabIndex={-1}><StudyComplete title="Quiz complete">Review your answers and keep practicing.</StudyComplete></div>
      <ResultMetrics items={[{ label: 'Score', value: score + ' / ' + questions.length }, { label: 'Correct', value: score },
        { label: 'Incorrect', value: questions.length - score }, { label: 'Accuracy', value: Math.round(score / questions.length * 100) + '%' }]}/>
      <div className="si-actions"><button className="sw-secondary" onClick={() => { setIndex(0); setAnswers({}); setRevealed(false); setView('quiz'); }}>Retry this quiz</button>
        <button className="sw-primary" onClick={() => setView('setup')}>Generate another quiz</button></div>
      <h2>Question review</h2>
      {questions.map((q, i) => <article className="si-review" key={i}><h3>{i + 1}. {q.question}</h3>
        <p><strong>{answers[i] === q.answer ? '✓ Correct' : '× Incorrect'}</strong></p><p>Your answer: {answers[i]}</p>
        <p>Correct answer: {q.answer}</p>{q.explanation && <p>{q.explanation}</p>}</article>)}
    </StudyPanel>}
  </div>;
}
