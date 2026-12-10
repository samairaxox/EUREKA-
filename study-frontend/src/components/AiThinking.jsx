export default function AiThinking({ active, label = 'Working…' }) {
  if (!active) return null;
  return <div className="ai-thinking" role="status" aria-live="polite"><span className="eureka-spinner" aria-hidden="true" /><span>{label}</span><span className="ai-thinking-dots" aria-hidden="true"><i /><i /><i /></span></div>;
}
