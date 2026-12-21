import { useEffect, useState } from 'react';
import Euki from './Euki';
import '../styles/loading-state.css';

// Elapsed time only changes the guidance. It never estimates completion.
export default function LoadingState({ title = 'Loading…', kind = 'inline', children, onRetry, delay = 8000 }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    const timer = window.setTimeout(() => setSlow(true), delay);
    return () => window.clearTimeout(timer);
  }, [title, delay]);

  return <div className={'eureka-loading eureka-loading--' + kind}>
    <div className="eureka-loading-visual" aria-hidden="true">
      {kind === 'inline' ? <span className="eureka-loading-orbit"/> : <>
        <span className="eureka-loading-halo"/><Euki size={kind === 'page' ? 92 : 62} expression="curious"/>
      </>}
    </div>
    <div className="eureka-loading-copy">
      <div role="status" aria-live="polite" className="eureka-loading-status">
        <strong>{title}</strong>{children && <div>{children}</div>}
      </div>
      {slow && <div className="eureka-loading-help">
        <p role="status">This is taking longer than usual. {onRetry ? 'You can try again.' : 'Please keep this page open while we finish.'}</p>
        {onRetry && <button type="button" onClick={onRetry}>Try again</button>}
      </div>}
    </div>
  </div>;
}
