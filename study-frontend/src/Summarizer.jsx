import { useRef, useState } from 'react';
import { api, errorMessage, LONG_AI_TIMEOUT_MS } from './api/client';
import { PdfPicker, ResultHeading, StudyError, StudyFeedback, StudyHeader, StudyPanel, useResultFocus, validatePdf } from './components/StudyWorkspace';
import StudyProse from './components/StudyProse';

export function summaryText(result) {
  return [result?.summary || '', '', ...(result?.key_points || []).map(point => `- ${point}`)].join('\n').trim();
}

export default function Summarizer() {
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState('');
  const [pdfError, setPdfError] = useState('');
  const [notice, setNotice] = useState('');
  const busy = useRef(false);
  const output = useRef(null);
  useResultFocus(result, output);

  async function extract(file) {
    if (busy.current) return;
    const invalid = validatePdf(file);
    setPdfError(invalid);
    if (invalid) return;
    busy.current = true; setExtracting(true); setNotice('');
    try {
      const data = new FormData(); data.append('file', file);
      const response = await api.post('/extract-pdf', data, { timeout: LONG_AI_TIMEOUT_MS });
      if (response.data?.error || typeof response.data?.text !== 'string' || !response.data.text.trim()) {
        setPdfError(response.data?.error || 'No readable text was found in this PDF.');
      } else {
        setText(response.data.text); setResult(null); setError('');
        setNotice('PDF text is ready to review in your notes.');
      }
    } catch (err) { setPdfError(errorMessage(err, 'The PDF could not be read. Try another file.')); }
    finally { busy.current = false; setExtracting(false); }
  }

  async function generate(event) {
    event?.preventDefault();
    if (busy.current || !text.trim()) return;
    busy.current = true; setLoading(true); setError(''); setNotice(''); setResult(null);
    try {
      const { data } = await api.post('/summarize', { text }, { timeout: LONG_AI_TIMEOUT_MS });
      if (typeof data?.summary !== 'string' || !Array.isArray(data.key_points)) {
        setError('The server returned an incomplete summary. Please try again.');
      } else setResult(data);
    } catch (err) { setError(errorMessage(err, 'The summary could not be created. Please try again.')); }
    finally { busy.current = false; setLoading(false); }
  }

  async function copy() {
    try { await navigator.clipboard.writeText(summaryText(result)); setNotice('Summary copied.'); }
    catch { setNotice('Copying is unavailable in this browser. You can select the summary text instead.'); }
  }

  return <div className="study-workspace">
    <StudyHeader name="AI Summarizer" title="Make it make sense." description="Turn your study notes into a clear summary and key points."/>
    <div className="sw-columns sw-summary-columns">
      <StudyPanel title="Your material" eyebrow="01 · Input">
        <form onSubmit={generate}>
          <label className="sw-label" htmlFor="summary-notes">Study notes</label>
          <p className="sw-help" id="summary-help">Paste your notes or extract text from a PDF, then review them here.</p>
          <textarea id="summary-notes" aria-describedby="summary-help" value={text} disabled={loading || extracting}
            placeholder="Paste your study notes here…" onChange={e => { setText(e.target.value); setResult(null); setNotice(''); setError(''); }} />
          <div className="sw-input-meta"><span>{text.length.toLocaleString()} characters</span></div>
          <PdfPicker onFile={extract} disabled={loading || extracting} label={extracting ? 'Extracting text…' : 'Import PDF text'} error={pdfError}/>
          <StudyError>{error}</StudyError>
          <button type="submit" className="sw-primary" disabled={!text.trim() || loading || extracting}>{loading ? 'Generating summary…' : 'Generate summary →'}</button>
        </form>
      </StudyPanel>
      <StudyPanel title={undefined} className="sw-output">
        {loading ? <StudyFeedback state="loading" title="Finding the key ideas…">Your notes are being summarized.</StudyFeedback>
          : result ? <>
            <ResultHeading title="Your summary" resultRef={output}>
              <button type="button" className="sw-secondary" onClick={copy}>Copy summary</button>
              <button type="button" className="sw-secondary" onClick={() => { setText(''); setResult(null); setError(''); setNotice(''); }}>Start over</button>
            </ResultHeading>
            <StudyProse text={result.summary}/>
            {result.key_points.length > 0 && <div className="sw-key-points"><h3>Key points</h3><ul>{result.key_points.map((point, i) => <li key={i}><StudyProse text={point}/></li>)}</ul></div>}
          </> : <StudyFeedback title="Your summary will appear here">Add your notes and generate a summary to review the main ideas.</StudyFeedback>}
      </StudyPanel>
    </div>
    {notice && <p className="sw-notice" role="status">{notice}</p>}
  </div>;
}
