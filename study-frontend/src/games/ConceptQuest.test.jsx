import { act, fireEvent, render, screen } from '@testing-library/react';
import ConceptQuest from './ConceptQuest';
import { CONCEPT_QUESTS } from './bank/concept';
import { MIXED, MAX_STARS, pickQuest, prepareQuest, questionPoints, starsFor } from './conceptQuestEngine';

jest.mock('../progress/ProgressContext', () => ({ useProgress: () => ({ refresh: jest.fn() }) }));

beforeEach(() => { jest.useFakeTimers(); localStorage.clear(); jest.spyOn(Math, 'random').mockReturnValue(0); });
afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });
const advance = ms => act(() => jest.advanceTimersByTime(ms));
const click = name => fireEvent.click(screen.getByRole('button', { name }));

function startSubject(subject) {
  render(<ConceptQuest onExit={() => {}} />);
  click('Start game');
  click(new RegExp('^' + subject + '$'));
  expect(screen.getByText(/Unrolling the treasure map/)).toBeInTheDocument();
  advance(800);
}

describe('Concept Quest rules', () => {
  test('points fall with each wrong try but never below the floor, and stars follow mistakes', () => {
    expect(questionPoints(100, 0)).toBe(100);
    expect(questionPoints(100, 2)).toBe(40);
    expect(questionPoints(100, 10)).toBe(20);
    expect(starsFor(0, 2)).toBe(3);
    expect(starsFor(2, 2)).toBe(2);
    expect(starsFor(3, 2)).toBe(1);
    expect(MAX_STARS).toBe(9);
  });

  test('a subject quest is picked from that subject, unseen quests come first, and answers are shuffled with a correct index', () => {
    const seen = CONCEPT_QUESTS.filter(q => q.subject === 'History').slice(0, 3).map(q => q.id);
    const quest = pickQuest('History', seen, () => 0);
    expect(quest.subject).toBe('History');
    expect(seen).not.toContain(quest.id);
    const prepared = prepareQuest(quest, () => 0.7);
    expect(prepared.levels.map(l => l.id)).toEqual(['decode', 'investigate', 'final']);
    expect(prepared.levels[2].steps).toHaveLength(2);
    prepared.levels.forEach(l => l.steps.forEach(step => expect(step.options[step.answerIndex]).toBeTruthy()));
    expect(pickQuest(MIXED, [], () => 0.99).id).toBeTruthy();
    expect(() => pickQuest('Cooking')).toThrow();
  });
});

describe('Concept Quest game', () => {
  test('opens on an entry page, then lets the player pick a subject and shows a loading state', () => {
    render(<ConceptQuest onExit={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Concept Quest' })).toBeInTheDocument();
    expect(screen.getByText(/How to play/)).toBeInTheDocument();
    click('Start game');
    ['Science', 'Mathematics', 'Geography', 'Computer Science', 'History', MIXED].forEach(name =>
      expect(screen.getByRole('button', { name: new RegExp('^' + name + '$') })).toBeInTheDocument());
    click(/^Mixed adventure$/);
    expect(screen.getByRole('status')).toHaveTextContent(/Unrolling the treasure map/);
    advance(800);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  test('a flawless run earns every star and the treasure, and saves the best score', () => {
    startSubject('Science');
    const quest = CONCEPT_QUESTS.find(q => q.subject === 'Science');
    expect(screen.getByRole('heading', { name: quest.title, level: 1 })).toBeInTheDocument();
    const steps = [quest.decode, quest.investigate, ...quest.final];
    steps.forEach((step, index) => {
      expect(screen.getByText(step.question)).toBeInTheDocument();
      click(step.answer);
      expect(screen.getByText(step.explain)).toBeInTheDocument();
      const last = index === steps.length - 1;
      click(last ? 'Claim the treasure' : index === 0 ? 'Finish Decode' : index === 1 ? 'Finish Investigate' : 'Next step');
      if (index === 0 || index === 1) {
        expect(screen.getByText(/Level \d unlocked/)).toBeInTheDocument();
        click(/Start level/);
      }
    });
    expect(screen.getByText('Treasure unlocked!')).toBeInTheDocument();
    expect(screen.getByText(quest.reward)).toBeInTheDocument();
    expect(screen.getByText('9 / 9')).toBeInTheDocument();
    expect(screen.getByText('775')).toBeInTheDocument();
    expect(localStorage.getItem('eureka.best.concept-quest')).toBe('775');
    click('Play again');
    expect(screen.getByRole('heading', { name: 'Choose your quest' })).toBeInTheDocument();
  });

  test('a wrong answer is marked, gives a hint, costs points, and the right answer still moves on', () => {
    startSubject('Mathematics');
    const quest = CONCEPT_QUESTS.find(q => q.subject === 'Mathematics');
    const wrong = quest.decode.options.find(option => option !== quest.decode.answer);
    click(wrong);
    expect(screen.getByRole('button', { name: wrong })).toBeDisabled();
    expect(screen.getByText(/Hint:/)).toBeInTheDocument();
    expect(screen.getByText('Score 0')).toBeInTheDocument();
    click(quest.decode.answer);
    expect(screen.getByText(/Correct! \+70 points/)).toBeInTheDocument();
    expect(screen.getByText('Score 70')).toBeInTheDocument();
  });

  test('number keys choose an answer, and a solved question ignores further clicks', () => {
    startSubject('Geography');
    const quest = CONCEPT_QUESTS.find(q => q.subject === 'Geography');
    fireEvent.keyDown(window, { key: String(quest.decode.options.indexOf(quest.decode.answer) + 1) });
    expect(screen.getByText('Score 100')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: '1' });
    expect(screen.getByText('Score 100')).toBeInTheDocument();
  });

  test('quests already played are skipped next time, so the game keeps changing', () => {
    startSubject('History');
    const firstTitle = CONCEPT_QUESTS.filter(q => q.subject === 'History')[0].title;
    expect(screen.getByRole('heading', { name: firstTitle, level: 1 })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('eureka.conceptquest.seen'))).toContain('his-indus');
    click('Leave quest');
    cleanupAndRestart();
  });

  function cleanupAndRestart() {
    // A second visit with the same random source must pick the next unseen History quest.
    const { unmount } = render(<ConceptQuest onExit={() => {}} />);
    unmount();
    const quest = pickQuest('History', JSON.parse(localStorage.getItem('eureka.conceptquest.seen')), () => 0);
    expect(quest.id).not.toBe('his-indus');
  }
});
