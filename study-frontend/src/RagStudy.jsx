import { useRef, useState } from 'react';
import { api, errorMessage, LONG_AI_TIMEOUT_MS } from './api/client';
import { toLocalDateString } from './streak';
import { PdfPicker, ResultHeading, StudyError, StudyFeedback, StudyHeader, StudyPanel, useResultFocus, validatePdf } from './components/StudyWorkspace';
import CuriosityIllustration from './components/CuriosityIllustration';
import PdfStudyResults from './components/PdfStudyResults';

const MODES = [
  { id: 'quiz', label: 'Quiz', description: 'Check your understanding', key: 'quiz', path: 'quiz' },
  { id: 'summary', label: 'Summary', description: 'Find the key ideas', key: 'summary', path: 'summarize' },
  { id: 'flashcards', label: 'Flashcards', description: 'Practice active recall', key: 'flashcards', path: 'flashcards' },
  { id: 'planner', label: 'Study plan', description: 'Organize your revision', key: 'study_plan', path: 'plan' },
];

function fileSize(bytes) {
  return bytes >= 1024 * 1024 ? (bytes / (1024 * 1024)).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB';
}

export default function RagStudy() {
  const [file, setFile] = useState(null);
  const [document, setDocument] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [mode, setMode] = useState('quiz');
  const [numQ, setNumQ] = useState(5);
  const [numCards, setNumCards] = useState(10);
  const [examDate, setExamDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const busy = useRef(false);
  const output = useRef(null);
  useResultFocus(result, output);

  function selectFile(next) {
    if (busy.current) return;
    const invalid = validatePdf(next);
    setUploadError(invalid);
    if (invalid) {
      setFile(null); setDocument(null); setResult(null); setError('');
      return;
    }
    setFile(next); setDocument(null); setResult(null); setError('');
  }

  function clearFile() {
    if (busy.current) return;
    setFile(null); setDocument(null); setResult(null); setError(''); setUploadError('');
  }

  async function upload() {
    if (busy.current || !file) return;
    busy.current = true; setUploading(true); setUploadError(''); setResult(null); setError('');
    try {
      const data = new FormData(); data.append('file', file);
      const response = await api.post('/rag/upload', data, { timeout: LONG_AI_TIMEOUT_MS });
      if (!response.data?.session_id) throw new Error('Missing document session');
      setDocument(response.data);
    } catch (err) { setUploadError(errorMessage(err, 'The PDF could not be indexed. Check the file and try again.')); }
    finally { busy.current = false; setUploading(false); }
  }

  async function generate(event) {
    event.preventDefault();
    if (busy.current || !document?.session_id || (mode === 'planner' && !examDate)) return;
    const selected = MODES.find(item => item.id === mode);
    const body = { session_id: document.session_id };
    if (mode === 'quiz') body.num_questions = numQ;
    if (mode === 'flashcards') body.num_cards = numCards;
    if (mode === 'planner') { body.start_date = toLocalDateString(); body.exam_date = examDate; }
    busy.current = true; setLoading(true); setError(''); setResult(null);
    try {
      const { data } = await api.post('/rag/' + selected.path, body, { timeout: LONG_AI_TIMEOUT_MS });
      const raw = mode === 'planner' ? data?.schedule ?? data?.study_plan : data?.[selected.key];
      if (raw == null || raw === '' || (Array.isArray(raw) && !raw.length)) throw new Error('Empty result');
      setResult({ mode, raw, label: selected.label, examDate });
    } catch (err) { setError(errorMessage(err, 'The study material could not be generated. Please try again.')); }
    finally { busy.current = false; setLoading(false); }
  }

  return <div className="study-workspace">
    <StudyHeader name="PDF Study" title="Beyond the textbook." description="Turn one document into study materials grounded in your PDF."/>
    {!document ? <StudyPanel title="Your document" eyebrow="01 · Upload" className="sw-upload-zone">
      <CuriosityIllustration kind="rag" className="sw-file-art"/>
      <p className="sw-help">Choose a PDF to index its contents for this study session.</p>
      {file && <div className="sw-document"><strong>{file.name}</strong><p className="sw-help">{fileSize(file.size)} · Ready to upload</p></div>}
      <PdfPicker onFile={selectFile} disabled={uploading} label={file ? 'Choose another PDF' : 'Choose PDF'} error={uploadError}/>
      {file && <div className="sw-result-actions">
        <button type="button" className="sw-primary" onClick={upload} disabled={uploading}>{uploading ? 'Indexing PDF…' : 'Upload & index PDF'}</button>
        <button type="button" className="sw-secondary" onClick={clearFile} disabled={uploading}>Clear</button>
      </div>}
      {uploading && <StudyFeedback state="loading" title="Reading and indexing your PDF…">This can take a little while for longer documents.</StudyFeedback>}
    </StudyPanel> : <>
      <div className="sw-columns sw-pdf-columns">
        <StudyPanel title="Your document" eyebrow="01 · Document" className="sw-document">
          <CuriosityIllustration kind="rag" className="sw-file-art"/>
          <strong>{file?.name || document.filename}</strong>
          <p className="sw-help">{file && fileSize(file.size)}{document.pages > 0 ? ' · ' + document.pages + ' pages' : ''}</p>
          <p className="sw-ready">● Document ready</p>
          <PdfPicker onFile={selectFile} disabled={loading} label="Replace document" error={uploadError}/>
          <button type="button" className="sw-secondary" onClick={clearFile} disabled={loading}>Remove document</button>
        </StudyPanel>
        <StudyPanel title="What would you like to study?" eyebrow="02 · Resources">
          <form onSubmit={generate}>
            <div className="sw-choices" role="group" aria-label="Study resource">
              {MODES.map(item => <button type="button" key={item.id} className="sw-choice" data-mode={item.id}
                aria-pressed={mode === item.id} disabled={loading} onClick={() => { setMode(item.id); setResult(null); setError(''); }}>
                <CuriosityIllustration kind={item.id === 'summary' ? 'summarizer' : item.id === 'planner' ? 'planner' : item.id}/>
                <span>{item.label}<small>{item.description}</small></span>
              </button>)}
            </div>
            {mode === 'quiz' && <div className="sw-setting"><label className="sw-label" htmlFor="rag-questions">Number of questions</label>
              <input id="rag-questions" type="number" min="1" max="20" value={numQ} disabled={loading}
                onChange={e => setNumQ(Math.min(20, Math.max(1, parseInt(e.target.value, 10) || 1)))}/></div>}
            {mode === 'flashcards' && <div className="sw-setting"><label className="sw-label" htmlFor="rag-cards">Number of cards</label>
              <input id="rag-cards" type="number" min="1" max="30" value={numCards} disabled={loading}
                onChange={e => setNumCards(Math.min(30, Math.max(1, parseInt(e.target.value, 10) || 1)))}/></div>}
            {mode === 'planner' && <div className="sw-setting"><label className="sw-label" htmlFor="rag-date">Exam date</label>
              <input id="rag-date" type="date" value={examDate} min={toLocalDateString()} disabled={loading} required onChange={e => setExamDate(e.target.value)}/></div>}
            <StudyError>{error}</StudyError>
            <button type="submit" className="sw-primary" disabled={loading || (mode === 'planner' && !examDate)}>
              {loading ? 'Generating…' : 'Generate ' + MODES.find(item => item.id === mode).label}
            </button>
            <p className="sw-help">Grounded in your uploaded document.</p>
          </form>
        </StudyPanel>
      </div>
    {loading && <StudyFeedback state="loading" title={{ quiz: 'Writing your PDF quiz…', summary: 'Summarizing your PDF…', flashcards: 'Creating PDF flashcards…', planner: 'Building your PDF study plan…' }[mode]}>Using the indexed document.</StudyFeedback>}
      {result && <StudyPanel className="sw-output sw-rag-output">
        <ResultHeading title={result.label + ' results'} resultRef={output}>
          <button type="button" className="sw-secondary" onClick={() => setResult(null)}>Close results</button>
        </ResultHeading>
        <PdfStudyResults mode={result.mode} raw={result.raw}/>
      </StudyPanel>}
    </>}
  </div>;
}
