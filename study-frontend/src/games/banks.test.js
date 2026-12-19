import { TRIVIA_EXTRA } from './bank/trivia';
import { RUSH_BANK, RUSH_SUBJECTS } from './bank/rush';
import { ESCAPE_PUZZLES, ROOM_STORIES, buildEscapeRun, isCorrect } from './bank/escape';
import { PAIR_PACKS, SORT_PACKS, drawPairs, drawSortCards } from './bank/pairs';
import { CONCEPT_QUESTS, CONCEPT_SUBJECTS } from './bank/concept';
import { QUESTIONS } from './logicEngine';

const unique = list => new Set(list).size === list.length;

describe('question banks are large, well-formed and free of duplicates', () => {
  test('Trivia Blast has at least 50 new questions whose answers are among the options', () => {
    expect(TRIVIA_EXTRA.length).toBeGreaterThanOrEqual(50);
    TRIVIA_EXTRA.forEach(q => { expect(q.options).toContain(q.answer); expect(unique(q.options)).toBe(true); expect(q.fact.length).toBeGreaterThan(10); });
    expect(unique(TRIVIA_EXTRA.map(q => q.question))).toBe(true);
  });

  test('Answer Rush has 12 four-option questions in each of six subjects', () => {
    expect(RUSH_BANK.length).toBeGreaterThanOrEqual(50);
    RUSH_SUBJECTS.forEach(subject => expect(RUSH_BANK.filter(q => q.subject === subject)).toHaveLength(12));
    RUSH_BANK.forEach(q => { expect(q.options).toHaveLength(4); expect(q.options).toContain(q.answer); expect(unique(q.options)).toBe(true); });
    expect(unique(RUSH_BANK.map(q => q.question))).toBe(true);
  });

  test('Logic Duel has 50+ new questions with explanations and enough of each difficulty for a run', () => {
    expect(QUESTIONS.length).toBeGreaterThanOrEqual(68);
    QUESTIONS.forEach(q => { expect(q.explain.length).toBeGreaterThan(8); expect(q.options[q.answer]).toBeDefined(); });
    expect(unique(QUESTIONS.map(q => q.prompt))).toBe(true);
    ['easy', 'medium', 'hard'].forEach(level => expect(QUESTIONS.filter(q => q.difficulty === level).length).toBeGreaterThanOrEqual(20));
  });

  test('Escape Rooms has 50+ puzzles; every room has a story and every answer is accepted by the checker', () => {
    expect(ESCAPE_PUZZLES.length).toBeGreaterThanOrEqual(50);
    ESCAPE_PUZZLES.forEach(p => { expect(ROOM_STORIES[p.room]).toHaveLength(2); expect(isCorrect(p, p.answer)).toBe(true); expect(p.hint.length).toBeGreaterThan(5); });
    expect(unique(ESCAPE_PUZZLES.map(p => p.clue))).toBe(true);
    const run = buildEscapeRun();
    expect(run.map(p => p.level)).toEqual([1, 1, 2, 2, 3]);
    expect(unique(run.map(p => p.clue))).toBe(true);
  });

  test('answers ignore case, spaces, punctuation and a leading "the", but not wrong answers', () => {
    const thames = ESCAPE_PUZZLES.find(p => p.answer === 'thames');
    expect(isCorrect(thames, '  The  THAMES. ')).toBe(true);
    expect(isCorrect(thames, 'ames')).toBe(false);
    expect(isCorrect(thames, '')).toBe(false);
  });

  test('Matching Pairs has 8 packs of 10 distinct pairs and draws 8 per round', () => {
    const packs = Object.values(PAIR_PACKS);
    expect(packs).toHaveLength(8);
    packs.forEach(pack => { expect(pack).toHaveLength(10); expect(unique(pack.map(p => p[0]))).toBe(true); expect(unique(pack.map(p => p[1]))).toBe(true); });
    expect(drawPairs(PAIR_PACKS.Science)).toHaveLength(8);
    expect(drawPairs(PAIR_PACKS.Science, 8, () => 0.5)).toHaveLength(8);
  });

  test('Sorting has many packs, valid bins, unique cards and balanced rounds of 12', () => {
    const packs = Object.values(SORT_PACKS);
    expect(packs.length).toBeGreaterThanOrEqual(8);
    expect(packs.reduce((sum, pack) => sum + pack.cards.length, 0)).toBeGreaterThanOrEqual(100);
    packs.forEach(pack => {
      expect(pack.bins.length).toBeGreaterThanOrEqual(2);
      expect(unique(pack.cards.map(card => card[0]))).toBe(true);
      pack.cards.forEach(card => { expect(card[1]).toBeGreaterThanOrEqual(0); expect(card[1]).toBeLessThan(pack.bins.length); });
      const round = drawSortCards(pack);
      expect(round).toHaveLength(12);
      pack.bins.forEach((_, bin) => expect(round.filter(card => card[1] === bin).length).toBeGreaterThanOrEqual(3));
    });
  });

  test('Concept Quest has 4 quests for each of 5 subjects, each with 3 levels of valid questions', () => {
    CONCEPT_SUBJECTS.forEach(subject => expect(CONCEPT_QUESTS.filter(q => q.subject === subject)).toHaveLength(4));
    expect(unique(CONCEPT_QUESTS.map(q => q.id))).toBe(true);
    CONCEPT_QUESTS.forEach(quest => {
      expect(quest.final).toHaveLength(2);
      [quest.decode, quest.investigate, ...quest.final].forEach(step => {
        expect(step.options).toHaveLength(4);
        expect(step.options).toContain(step.answer);
        expect(unique(step.options)).toBe(true);
        ['story', 'question', 'hint', 'explain'].forEach(field => expect(step[field].length).toBeGreaterThan(5));
      });
    });
  });
});
