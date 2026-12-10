import { AGENTS } from '../landing/agentData';
import ToolPreview from './ToolPreview';

/** Study Tools overview. Each card opens the real tool; no tool is duplicated or renamed. */
export default function StudyToolsHub({ onOpenGame }) {
  return (
    <section className="tools-hub" aria-labelledby="tools-hub-title">
      <h2 id="tools-hub-title" className="visually-hidden">Study tools</h2>
      <p className="panel-desc">Six tools, each built for one kind of study task.</p>
      <div className="tools-hub-grid">
        {AGENTS.map(agent => (
          <article key={agent.id} className="tools-hub-card">
            <ToolPreview kind={agent.id} className="tools-hub-preview" />
            <h3>{agent.name}</h3>
            <p>{agent.description}</p>
            <button type="button" className="submit-btn" onClick={() => onOpenGame?.(agent.id)}>Open {agent.name}</button>
          </article>
        ))}
        <article className="tools-hub-card podcast-tool-card">
          <div className="podcast-tool-preview" aria-hidden="true">
            <span className="podcast-tool-avatar">A</span><span className="podcast-tool-wave">〰 〰 〰</span><span className="podcast-tool-avatar podcast-tool-avatar--second">J</span>
            <div className="podcast-tool-caption">TWO HOSTS · YOUR NOTES</div>
          </div>
          <h3>Podcast Mode</h3>
          <p>Listen to your study material as a natural two-host conversation.</p>
          <button type="button" className="submit-btn" onClick={() => onOpenGame?.('podcast')}>Open Podcast Mode</button>
        </article>
      </div>
    </section>
  );
}
