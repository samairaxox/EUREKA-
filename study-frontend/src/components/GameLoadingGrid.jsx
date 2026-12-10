export default function GameLoadingGrid({ active, label = 'Getting your questions…' }) {
  if (!active) return null;
  return <div className="game-loading" role="status" aria-live="polite" aria-busy="true"><span className="eureka-spinner" aria-hidden="true" /><span className="game-loading-label">{label}</span></div>;
}
