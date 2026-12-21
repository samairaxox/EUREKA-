import { useEffect, useRef } from 'react';
import Euki from './Euki';
import LoadingState from './LoadingState';
import '../styles/study-workspace.css';

export const PDF_MAX_BYTES = Math.max(1, Number(process.env.REACT_APP_MAX_PDF_BYTES) || 30 * 1024 * 1024);

export function validatePdf(file) {
  if (!file) return 'Choose a PDF first.';
  if (!file.name.toLowerCase().endsWith('.pdf') || (file.type && file.type !== 'application/pdf')) return 'Choose a PDF file.';
  if (!file.size) return 'This PDF is empty. Choose another file.';
  if (file.size > PDF_MAX_BYTES) return `Choose a PDF under ${Math.floor(PDF_MAX_BYTES / 1024 / 1024)} MB.`;
  return '';
}

export function StudyHeader({ name, title, description }) {
  return <header className="sw-header"><p className="sw-eyebrow">Study tools <span aria-hidden="true">/</span> {name}</p>
    <h1>{title}</h1><p className="sw-description">{description}</p></header>;
}

export function StudyPanel({ title, eyebrow, children, className = '' }) {
  return <section className={'sw-panel ' + className}>
    {eyebrow && <p className="sw-eyebrow">{eyebrow}</p>}{title && <h2>{title}</h2>}{children}
  </section>;
}

export function StudyFeedback({ state = 'empty', title, children, onRetry }) {
  if (state === 'loading') return <LoadingState kind="resource" title={title} onRetry={onRetry}>{children}</LoadingState>;
  return <div className={'sw-feedback sw-feedback-' + state} role={state === 'error' ? 'alert' : state === 'loading' ? 'status' : undefined}>
    <Euki size={62} expression={state === 'loading' || state === 'error' ? 'curious' : 'happy'}/>
    <div><strong>{title}</strong>{children && <p>{children}</p>}
      {onRetry && <button className="sw-secondary" type="button" onClick={onRetry}>Try again</button>}
    </div>
  </div>;
}

export function StudyError({ children }) {
  return children ? <div className="sw-error" role="alert"><Euki size={34} expression="curious"/><span>{children}</span></div> : null;
}

export function PdfPicker({ onFile, disabled = false, label = 'Choose PDF', error, id }) {
  const input = useRef(null);
  return <div className="sw-picker">
    <input ref={input} id={id} type="file" accept="application/pdf,.pdf" disabled={disabled}
      onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) onFile(file); }}/>
    <button type="button" className="sw-secondary" disabled={disabled} onClick={() => input.current?.click()}>{label}</button>
    <small>PDF only · up to {Math.floor(PDF_MAX_BYTES / 1024 / 1024)} MB</small>
    <StudyError>{error}</StudyError>
  </div>;
}

export function useResultFocus(result, ref) {
  useEffect(() => {
    if (result && ref.current) ref.current.focus({ preventScroll: true });
    if (result && ref.current && window.matchMedia?.('(max-width: 760px)').matches) {
      ref.current.scrollIntoView?.({ block: 'start', behavior: 'instant' });
    }
  }, [result, ref]);
}

export function ResultHeading({ title, children, resultRef }) {
  return <div className="sw-result-heading" ref={resultRef} tabIndex={-1}>
    <h2><Euki size={34}/>{title}</h2><div className="sw-result-actions">{children}</div>
  </div>;
}
