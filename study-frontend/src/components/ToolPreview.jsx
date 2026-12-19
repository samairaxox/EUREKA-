const PREVIEWS = {
  summarizer: { kicker: 'NOTES → TAKEAWAYS', title: 'The important parts, made clear.', rows: ['Core ideas', 'Key details', 'Quick recap'], mark: 'S' },
  quiz: { kicker: 'QUICK KNOWLEDGE CHECK', title: 'Which idea fits best?', rows: ['Choose an answer', 'Check your reasoning', 'Keep your score'], mark: '?' },
  flashcards: { kicker: 'ACTIVE RECALL', title: 'Term on one side. Meaning on the other.', rows: ['Tap to reveal', 'Review at your pace', 'Remember more'], mark: 'A' },
  'practice-test': { kicker: 'TIMED PRACTICE', title: 'A little exam-day rehearsal.', rows: ['10 questions', 'Your pace, timed', 'Results at the end'], mark: '10' },
  planner: { kicker: 'YOUR STUDY PLAN', title: 'A steady path to exam day.', rows: ['Review one topic', 'Take a short break', 'Finish with recall'], mark: '→' },
  rag: { kicker: 'YOUR PDF, YOUR SOURCE', title: 'Study from material you trust.', rows: ['Upload your notes', 'Choose a study mode', 'Keep answers grounded'], mark: 'PDF' },
  focus: { kicker: 'A QUIET POCKET OF TIME', title: 'Make room for deep work.', rows: ['Choose a duration', 'Settle into one task', 'Take a break after'], mark: '25' },
  notes: { kicker: 'YOUR PERSONAL WORKSPACE', title: 'Keep the useful bits close.', rows: ['Save a note', 'Make a checklist', 'Pick up later'], mark: 'N' },
  'answer-rush': { kicker: 'QUICK-FIRE QUESTIONS', title: 'Trust your first answer.', rows: ['Watch the bubbles', 'Build a streak', 'Beat your best'], mark: '⚡' },
  'trivia-blast': { kicker: 'A DAILY BRAIN BREAK', title: 'Eight new things to know.', rows: ['One set each day', 'Surprising facts', 'Come back tomorrow'], mark: '8' },
};

export default function ToolPreview({ kind, className = '' }) {
  const preview = PREVIEWS[kind] || PREVIEWS.quiz;

  return (
    <div className={`tool-preview ${className}`} data-kind={kind} aria-hidden="true">
      <div className="tool-preview-topline"><span>{preview.kicker}</span><span className="tool-preview-mark">{preview.mark}</span></div>
      <p className="tool-preview-title">{preview.title}</p>
      <div className="tool-preview-rows">
        {preview.rows.map((row, index) => (
          <div className="tool-preview-row" key={row}>
            <span className="tool-preview-row-index">0{index + 1}</span><span>{row}</span><i />
          </div>
        ))}
      </div>
    </div>
  );
}
