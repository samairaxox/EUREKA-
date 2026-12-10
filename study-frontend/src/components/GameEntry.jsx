import ProgressTransition from './ProgressTransition';

export default function GameEntry({ gameName, onDone }) {
  return (
    <div className="game-entry">
      <div className="game-entry-bg" aria-hidden="true"><span /><span /><span /></div>
      <div className="game-entry-copy">
        <p className="eyebrow">A QUICK MENTAL RESET</p>
        <h2 className="game-entry-title">Ready to challenge your mind?</h2>
        <ProgressTransition label={`Opening ${gameName}…`} duration={10000} onDone={onDone} onSkip={onDone} />
      </div>
    </div>
  );
}
