import { Link } from 'react-router-dom';
import CuriosityIllustration from './CuriosityIllustration';

export const CLUB_TOOLS = [
  ['summarizer', 'AI Summarizer', 'Turn notes into key points.'],
  ['quiz', 'Quiz Generator', 'Check your understanding.'],
  ['flashcards', 'Flashcards', 'Practice active recall.'],
  ['practice-test', 'Practice Tests', 'Rehearse under time pressure.'],
  ['planner', 'Study Planner', 'Build a revision schedule.'],
  ['rag', 'PDF Study', 'Create study materials from a PDF.'],
  ['podcast', 'AI Podcasts', 'Listen to a conversation about your notes.'],
];

export function ClubToolCard({ tool: [id, name, description] }) {
  return <Link to={'/app?tool='+id} className={'cc-tool-card cc-tone-'+id}>
    <div className="cc-tool-art"><CuriosityIllustration kind={id}/></div>
    <div className="cc-tool-copy"><h3>{name}</h3><p>{description}</p></div>
    <span className="cc-card-arrow" aria-hidden="true">↗</span>
  </Link>;
}

export default function ClubToolGrid() {
  return <div className="cc-tool-grid">{CLUB_TOOLS.map(tool => <ClubToolCard key={tool[0]} tool={tool}/>)}</div>;
}
