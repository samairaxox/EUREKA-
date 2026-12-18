import { useRef, useState } from 'react';
import { api, errorMessage, LONG_AI_TIMEOUT_MS } from './api/client';
import { StudyError, StudyFeedback, StudyHeader, StudyPanel } from './components/StudyWorkspace';
import { StudyProgress, useQuestionFocus } from './components/StudyInteraction';

export default function Flashcards() {
  const [mode, setMode] = useState('ai');
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState('10');
  const [manual, setManual] = useState([{ id: 1, front: '', back: '' }]);
  const nextId = useRef(2);
  const [cards, setCards] = useState([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [studying, setStudying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const heading = useQuestionFocus(index, studying);

  function start(deck) {
    setCards(deck); setIndex(0); setFlipped(false); setStudying(true); setError('');
  }
  async function generate(event) {
    event.preventDefault();
    const n = Number(count);
    if (busy.current) return;
    if (!topic.trim() || topic.trim().length > 2000 || !Number.isInteger(n) || n < 1 || n > 30) {
      setError('Enter a topic and a whole number of cards between 1 and 30.'); return;
    }
    busy.current = true; setLoading(true); setError('');
    try {
      const { data } = await api.post('/flashcards', { topic: topic.trim(), num_cards: n }, { timeout: LONG_AI_TIMEOUT_MS });
      if (!Array.isArray(data?.cards) || !data.cards.length ||
          data.cards.some(card => typeof card?.front !== 'string' || typeof card?.back !== 'string')) {
        setError('The server returned an incomplete deck. Please try again.');
      } else start(data.cards);
    } catch (err) { setError(errorMessage(err, 'The deck could not be generated. Please try again.')); }
    finally { busy.current = false; setLoading(false); }
  }
  function update(id, field, value) {
    setManual(old => old.map(card => card.id === id ? { ...card, [field]: value } : card)); setError('');
  }
  function startManual(event) {
    event.preventDefault();
    if (manual.some(card => !card.front.trim() || !card.back.trim())) {
      setError('Add a term and definition to every card.'); return;
    }
    start(manual.map(({ front, back }) => ({ front: front.trim(), back: back.trim() })));
  }
  function go(next) { setIndex(next); setFlipped(false); }
  const card = cards[index];

  return <div className="study-workspace">
    <StudyHeader name="Flashcards" title="Review, one card at a time." description="Build a deck and practice recalling each answer."/>
    {studying && card ? <StudyPanel className="si-deck-stage">
      <StudyProgress current={index + 1} total={cards.length} label="Card"/>
      <h2 className="si-card-heading" tabIndex={-1} ref={heading}>Flashcard study</h2>
      <div className="si-deck-stack">
        <button type="button" className={'si-flashcard' + (flipped ? ' is-back' : '') + ((flipped ? card.back : card.front).length > 320 ? ' has-long-text' : '')} onClick={() => setFlipped(value => !value)}
          aria-label={(flipped ? 'Show term. Definition: ' + card.back : 'Reveal definition. Term: ' + card.front)} aria-pressed={flipped}>
          <span className="si-card-label">{flipped ? 'Definition' : 'Term'}</span>
          <span className="si-card-text">{flipped ? card.back : card.front}</span>
          <small>{flipped ? 'Select to show term' : 'Select to reveal definition'}</small>
        </button>
      </div>
      <div className="si-actions">
        <button className="sw-secondary" type="button" disabled={index === 0} onClick={() => go(index - 1)}>← Previous</button>
        <button className="sw-secondary" type="button" onClick={() => go(0)} disabled={index === 0 && !flipped}>Restart</button>
        <button className="sw-primary" type="button" disabled={index === cards.length - 1} onClick={() => go(index + 1)}>Next →</button>
      </div>
      <div className="si-actions"><button className="sw-secondary" type="button" onClick={() => setStudying(false)}>← Exit study</button></div>
    </StudyPanel> : <StudyPanel title="Create a deck" eyebrow="Deck setup">
      <div className="si-deck-tabs" role="group" aria-label="Deck creation mode">
        <button className="sw-secondary" type="button" aria-pressed={mode === 'ai'} onClick={() => { setMode('ai'); setError(''); }} disabled={loading}>AI Generate</button>
        <button className="sw-secondary" type="button" aria-pressed={mode === 'manual'} onClick={() => { setMode('manual'); setError(''); }} disabled={loading}>Create Your Own</button>
      </div>
      {mode === 'ai' ? <form onSubmit={generate} noValidate>
        <label className="sw-label" htmlFor="fc-topic">Topic</label>
        <input id="fc-topic" value={topic} maxLength={2000} disabled={loading} onChange={e => setTopic(e.target.value)} placeholder="e.g. Organic chemistry"/>
        <label className="sw-label si-field-label" htmlFor="fc-count">Number of cards</label>
        <input id="fc-count" type="number" min="1" max="30" step="1" value={count} disabled={loading} onChange={e => setCount(e.target.value)}/>
        <p className="sw-help">Choose 1–30 cards.</p><StudyError>{error}</StudyError>
        <button className="sw-primary" disabled={loading || !topic.trim()}>{loading ? 'Generating deck…' : 'Generate flashcards →'}</button>
        {loading && <StudyFeedback state="loading" title="Writing your flashcards…"/>}
      </form> : <form onSubmit={startManual}>
        <p className="sw-help">Add a term and definition for each card.</p>
        <div className="si-manual-list">{manual.map((item, i) => <section className="si-manual-card" key={item.id}>
          <header><strong>Card {i + 1}</strong><button className="sw-secondary" type="button" aria-label={'Remove card ' + (i + 1)}
            onClick={() => { setManual(old => old.length === 1 ? [{ ...old[0], front: '', back: '' }] : old.filter(c => c.id !== item.id)); setError(''); }}>Remove</button></header>
          <label className="sw-label" htmlFor={'fc-front-' + item.id}>Front · Term</label>
          <textarea id={'fc-front-' + item.id} rows="2" value={item.front} onChange={e => update(item.id, 'front', e.target.value)}/>
          <label className="sw-label" htmlFor={'fc-back-' + item.id}>Back · Definition</label>
          <textarea id={'fc-back-' + item.id} rows="2" value={item.back} onChange={e => update(item.id, 'back', e.target.value)}/>
        </section>)}</div>
        <StudyError>{error}</StudyError>
        <div className="si-actions"><button className="sw-secondary" type="button" onClick={() => {
          const id = nextId.current++; setManual(old => [...old, { id, front: '', back: '' }]); setError('');
        }}>＋ Add another card</button><button className="sw-primary">Start study →</button></div>
      </form>}
    </StudyPanel>}
  </div>;
}
