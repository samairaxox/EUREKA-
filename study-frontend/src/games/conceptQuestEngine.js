/** Pure rules for Concept Quest: picking a quest, shuffling its answers, and scoring. No state, no network. */
import { CONCEPT_QUESTS, CONCEPT_SUBJECTS } from './bank/concept';

export const MIXED = 'Mixed adventure';
export const SUBJECTS = [...CONCEPT_SUBJECTS, MIXED];

/** The three levels in play order. `base` is the points for answering a question in that level first time. */
export const LEVELS = [
  { id: 'decode', label: 'Decode', task: 'Solve the clue', base: 100 },
  { id: 'investigate', label: 'Investigate', task: 'Crack the case', base: 150 },
  { id: 'final', label: 'Final Challenge', task: 'Combine what you learned', base: 150 },
];
export const MAX_STARS = LEVELS.length * 3;
export const WRONG_COST = 30;
export const MIN_POINTS = 20;
export const STAR_BONUS = 25;

const SEEN_KEY = 'eureka.conceptquest.seen';

export function readSeen() {
  try {
    const value = JSON.parse(window.localStorage.getItem(SEEN_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function markSeen(id) {
  try {
    window.localStorage.setItem(SEEN_KEY, JSON.stringify([...readSeen().filter(item => item !== id), id].slice(-40)));
  } catch {
    // Private browsing or full storage: the quest still plays, it just may repeat sooner.
  }
}

export function shuffle(list, rng = Math.random) {
  return list.map(item => [rng(), item]).sort((a, b) => a[0] - b[0]).map(entry => entry[1]);
}

/** Picks a quest for the subject, preferring ones the player has not seen. Throws if the subject has none. */
export function pickQuest(subject, seen = [], rng = Math.random, quests = CONCEPT_QUESTS) {
  const pool = subject === MIXED ? quests : quests.filter(quest => quest.subject === subject);
  if (!pool.length) throw new Error(`No quests are available for ${subject}.`);
  const fresh = pool.filter(quest => !seen.includes(quest.id));
  const choices = fresh.length ? fresh : pool;
  return choices[Math.min(choices.length - 1, Math.floor(rng() * choices.length))];
}

function prepareQuestion(question, rng) {
  const options = shuffle(question.options, rng);
  const answerIndex = options.indexOf(question.answer);
  if (answerIndex < 0) throw new Error('A question is missing its correct answer.');
  return { story: question.story, question: question.question, options, answerIndex, hint: question.hint, explain: question.explain };
}

/** Turns a bank entry into three playable levels with shuffled answer order, so a replay never looks the same. */
export function prepareQuest(quest, rng = Math.random) {
  return {
    id: quest.id, subject: quest.subject, title: quest.title, intro: quest.intro, reward: quest.reward,
    levels: [
      { ...LEVELS[0], steps: [prepareQuestion(quest.decode, rng)] },
      { ...LEVELS[1], steps: [prepareQuestion(quest.investigate, rng)] },
      { ...LEVELS[2], steps: quest.final.map(step => prepareQuestion(step, rng)) },
    ],
  };
}

export const questionPoints = (base, wrongAttempts) => Math.max(MIN_POINTS, base - WRONG_COST * wrongAttempts);

/** 3 stars for a clean level, 2 if the mistakes stay within the number of steps, otherwise 1. */
export function starsFor(wrongAttempts, stepCount) {
  if (wrongAttempts === 0) return 3;
  return wrongAttempts <= stepCount ? 2 : 1;
}
