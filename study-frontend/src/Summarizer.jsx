import { useState } from "react";
import { api, errorMessage, LONG_AI_TIMEOUT_MS } from './api/client';
import PdfUpload from './PdfUpload';
import AiThinking from './components/AiThinking';

export default function Summarizer() {
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [source, setSource] = useState("paste");
  const [notice, setNotice] = useState("");

  const handleSubmit = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    setNotice("");
    try {
      const res = await api.post(`/summarize`, { text }, { timeout: LONG_AI_TIMEOUT_MS });
      setResult(res.data);
    } catch (err) {
      setError(errorMessage(err, "The summary could not be created. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const onMenuSelect = async value => {
    setNotice("");
    if (value === "paste" || value === "pdf") {
      setSource(value);
      const target = value === "pdf" ? document.getElementById("summarizer-upload") : document.getElementById("summarizer-text");
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (value === "paste") document.getElementById("summarizer-text")?.focus();
      return;
    }
    if (value === "copy") {
      if (!result) {
        setNotice("There is no summary to copy yet.");
        return;
      }
      const lines = [result.summary, "", ...(result.key_points || []).map(point => `- ${point}`)].join("\n");
      try {
        await navigator.clipboard.writeText(lines);
        setNotice("Summary copied.");
      } catch {
        setNotice("Copying is not available in this browser.");
      }
      return;
    }
    if (value === "clear") {
      setText("");
      setResult(null);
      setError("");
    }
  };

  return (
    <div>
      <div className="panel-desc">
        Paste your study notes, or upload a PDF to fill them in. The AI distils the content into a
        concise summary and extracts 5 key points.
      </div>

      <div className="summarizer-menu" aria-label="Choose a notes source">
        <span className="field-label">SOURCE</span>
        <div className="summarizer-source-tabs" role="group" aria-label="Notes source">
          <button type="button" className={source === 'paste' ? 'is-active' : ''} aria-pressed={source === 'paste'} onClick={() => onMenuSelect('paste')}>Paste notes</button>
          <button type="button" className={source === 'pdf' ? 'is-active' : ''} aria-pressed={source === 'pdf'} onClick={() => onMenuSelect('pdf')}>Upload a PDF</button>
        </div>
      </div>
      {notice && <p className="form-status" role="status">{notice}</p>}

      <div className="field" id="summarizer-upload">
        <PdfUpload onExtract={extracted => { setText(extracted); setSource("paste"); setNotice("Text extracted from your PDF. Review it, then summarize."); }} />
      </div>

      <div className="field">
        <label className="field-label" htmlFor="summarizer-text">Study Notes</label>
        <textarea
          id="summarizer-text"
          placeholder="Paste your study notes here..."
          value={text}
          onChange={e => setText(e.target.value)}
        />
        <div className="char-count">{text.length} characters</div>
      </div>

      {error && <p className="error-msg" role="alert">{error}</p>}

      <button className="submit-btn" onClick={handleSubmit} disabled={loading || !text.trim()}>
        {loading ? "Summarizing..." : "Summarize Notes"}
      </button>
      <AiThinking active={loading} label="Preparing your summary…" />

      {result && (
        <div className="result-box">
          <div className="summarizer-result-actions">
            <span className="field-label">YOUR SUMMARY</span>
            <div><button type="button" className="ghost-btn small" onClick={() => onMenuSelect('copy')}>Copy summary</button><button type="button" className="ghost-btn small" onClick={() => onMenuSelect('clear')}>Start over</button></div>
          </div>
          <div className="result-divider">
            <div className="result-divider-line" />
            <span className="result-divider-label">Results</span>
            <div className="result-divider-line" />
          </div>
          <div className="result-block">
            <div className="result-block-label">Summary</div>
            <p className="result-para">{result.summary}</p>
          </div>
          <div className="result-block">
            <div className="result-block-label">Key Points</div>
            <ul className="result-list">
              {(result.key_points || []).map((p, i) => <li key={i}>{p}</li>)}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
