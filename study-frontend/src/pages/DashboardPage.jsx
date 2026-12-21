import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import ClubShell from '../components/ClubShell';
import '../styles/curiosity-tokens.css';
import '../styles/curiosity-club.css';
import GameEntry from '../components/GameEntry';
import AnswerRush from '../AnswerRush';
import TriviaBlast from '../TriviaBlast';
import StreakTracker from '../StreakTracker';
import LoadingState from '../components/LoadingState';
import Workspace from '../workspace/Workspace';
import DashboardHome from '../components/DashboardHome';
import SequenceSprint from '../games/SequenceSprint';
import LogicDuel from '../games/LogicDuel';
import { DigitalEscape, MatchingPairs, CategorizationSort } from '../games/NewGames';
import ConceptQuest from '../games/ConceptQuest';
import GameZoneHub from '../games/GameZoneHub';
import StudyToolsHub from '../components/StudyToolsHub';

const Summarizer = lazy(() => import('../Summarizer'));
const Planner = lazy(() => import('../Planner'));
const Quiz = lazy(() => import('../Quiz'));
const Flashcards = lazy(() => import('../Flashcards'));
const PracticeTest = lazy(() => import('../PracticeTest'));
const RagStudy = lazy(() => import('../RagStudy'));
const Podcast = lazy(() => import('../Podcast'));

const STUDY_MODES = [
  { id: 'summarizer', name: 'Summarizer', description: 'Distil your notes into key points', Component: Summarizer },
  { id: 'quiz', name: 'Quiz', description: 'Test your understanding', Component: Quiz },
  { id: 'flashcards', name: 'Flashcards', description: 'Review with flip cards', Component: Flashcards },
  { id: 'practice-test', name: 'Practice Test', description: 'Timed exam simulation', Component: PracticeTest },
  { id: 'planner', name: 'Study Planner', description: 'Build your revision schedule', Component: Planner },
  { id: 'rag', name: 'PDF Study', description: 'Generate from your own PDF', Component: RagStudy, badge: 'PDF' },
  { id: 'podcast', name: 'AI Podcasts', description: 'Listen to your notes as a two-host conversation', Component: Podcast },
];

const GAME_MODES = [
  { id: 'answer-rush', name: 'Answer Rush', Component: AnswerRush },
  { id: 'trivia-blast', name: 'Trivia Blast', Component: TriviaBlast },
  { id: 'sequence-sprint', name: 'Sequence Sprint', Component: SequenceSprint },
  { id: 'logic-duel', name: 'Logic Duel', Component: LogicDuel },
  { id: 'digital-escape', name: 'Digital Escape Rooms', Component: DigitalEscape },
  { id: 'matching-pairs', name: 'Matching Pairs', Component: MatchingPairs },
  { id: 'categorization-sort', name: 'Categorization Sorting', Component: CategorizationSort },
  { id: 'concept-quest', name: 'Concept Quest', Component: ConceptQuest },
];
const GAME_ZONE_MODE = { id: 'game-zone', name: 'Game Zone', Component: GameZoneHub };
const STUDY_TOOLS_MODE = { id: 'study-tools', name: 'Study Tools', Component: StudyToolsHub };

const sectionOf = id => GAME_MODES.some(m => m.id === id) || id === 'game-zone' ? 'games' : 'study';
const STREAK_MODE = { id: 'streak', name: 'My Streak', Component: StreakTracker };
const WORKSPACE_MODE = { id: 'workspace', name: 'Notes & checklists', Component: Workspace };
const HOME_MODE = { id: 'home', name: 'Overview', Component: DashboardHome };
const MODES = [HOME_MODE, STUDY_TOOLS_MODE, GAME_ZONE_MODE, ...STUDY_MODES, ...GAME_MODES, STREAK_MODE, WORKSPACE_MODE];

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const requested = params.get('tool');
  const isGame = id => GAME_MODES.some(mode => mode.id === id);
  const [currentPage, setCurrentPage] = useState(() => (MODES.some(m => m.id === requested && !isGame(requested)) ? requested : 'home'));
  // A game in the URL starts on its Radar entry in the first render, so the game never shows first.
  const [entering, setEntering] = useState(() => (requested && isGame(requested) ? requested : null));
  const pageRef = useRef(currentPage);
  pageRef.current = currentPage;
  const selectedMode = MODES.find(mode => mode.id === currentPage) || MODES[0];
  const ModeComponent = selectedMode.Component;
  const studyWorkspace = ['summarizer', 'rag', 'quiz', 'flashcards', 'practice-test', 'planner', 'podcast'].includes(currentPage);

  // A tool link or a game link selects that screen. A game link always goes through the Radar entry.
  useEffect(() => {
    if (!requested) { setCurrentPage('home'); return; }
    if (GAME_MODES.some(mode => mode.id === requested)) { if (pageRef.current !== requested) setEntering(requested); }
    else if (MODES.some(m => m.id === requested)) setCurrentPage(requested);
  }, [requested]);

  useEffect(() => {
    if (sectionOf(currentPage) === 'games') window.scrollTo?.(0, 0);
  }, [currentPage]);

  const open = id => {
    setCurrentPage(id);
    if (id === 'home') {
      if (params.get('tool')) setParams({}, { replace: true });
      return;
    }
    if (params.get('tool') !== id) setParams({ tool: id }, { replace: true });
  };

  // Games pass through the Radar entry first; study tools open directly.
  const choose = id => {
    if (isGame(id)) {
      setEntering(id);
      return;
    }
    open(id);
  };

  const onSignOut = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <ClubShell page={currentPage} onOpen={choose} onSignOut={onSignOut}>
      {entering && <GameEntry gameName={GAME_MODES.find(mode => mode.id === entering)?.name || 'game'}
        onDone={() => { const id = entering; setEntering(null); open(id); }} />}
      {currentPage === 'home' ? <ModeComponent key={user?.id} onOpenGame={choose} /> : currentPage === 'workspace' ? <Workspace/> : sectionOf(currentPage) === 'games' ? (
        <div key={currentPage} className="arcade" data-game={currentPage}>
          {isGame(currentPage) && <button className="ac-back" onClick={() => choose(GAME_ZONE_MODE.id)}>← Curiosity Arcade</button>}
          <ModeComponent onOpenGame={choose} onExit={() => choose(GAME_ZONE_MODE.id)} />
        </div>
      ) : studyWorkspace ? <>
        <button type="button" className="cc-text-button sw-back" onClick={() => choose('study-tools')}>← All study tools</button>
        <Suspense fallback={<LoadingState kind="resource" title={'Opening ' + selectedMode.name + '…'}/>}><ModeComponent /></Suspense>
      </> : <>
        <header className="cc-page-heading">
          <p>{sectionOf(currentPage) === 'games' ? 'Game zone' : currentPage === 'workspace' ? 'Workspace' : 'Study tools'}</p>
          <h1>{selectedMode.name}</h1>
          {STUDY_MODES.some(m => m.id === currentPage) && <button type="button" className="cc-text-button" onClick={() => choose('study-tools')}>← All study tools</button>}
        </header>
        <div className="eureka-content-card">
          <ModeComponent onOpenGame={choose} onExit={() => choose(GAME_ZONE_MODE.id)} />
        </div>
      </>}
    </ClubShell>
  );
}
