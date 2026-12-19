/**
 * Pure rules and the curated question bank for Logic Duel.
 * Every answer below was checked by hand (and the arithmetic by script). `answer` is the index into `options`.
 * `explain` is the short reasoning shown after each question.
 */
let slot = 0;
const SLOTS = [2, 0, 3, 1];
const numeric = options => options.every(o => !/[A-Za-z]{3,}/.test(o.replace(/cents|hours?|minutes?|km|days?|kg/g, '')) && !o.includes('/') && /\d/.test(o));
const value = o => parseFloat(o.replace(/[^\d.-]/g, ''));

/** Builds a question; numeric options are listed in ascending order, others get a varied answer position. */
function item(difficulty, prompt, correct, wrong, explain) {
  let options = [correct, ...wrong];
  if (numeric(options)) {
    options = [...options].sort((a, b) => value(a) - value(b));
  } else {
    const target = SLOTS[slot % SLOTS.length] % options.length;
    slot += 1;
    options = [...wrong.slice(0, target), correct, ...wrong.slice(target)];
  }
  return { difficulty, prompt, options, answer: options.indexOf(correct), explain };
}

const ORIGINAL = [
  { difficulty: 'easy', prompt: 'What comes next? 2, 4, 8, 16, ?', options: ['24', '30', '32', '36'], answer: 2, explain: 'Each number doubles, so 16 × 2 = 32.' },
  { difficulty: 'easy', prompt: 'What comes next? 3, 6, 9, 12, ?', options: ['13', '14', '15', '16'], answer: 2, explain: 'Add 3 each time, so 12 + 3 = 15.' },
  { difficulty: 'easy', prompt: 'Which one does not belong? Apple, Carrot, Grape, Banana', options: ['Apple', 'Carrot', 'Grape', 'Banana'], answer: 1, explain: 'Apple, grape and banana are fruits. A carrot is a vegetable.' },
  { difficulty: 'easy', prompt: 'All cats are animals. Tom is a cat. Is Tom an animal?', options: ['Yes', 'No', 'Cannot tell'], answer: 0, explain: 'Tom belongs to the group of cats, and every cat is an animal.' },
  { difficulty: 'easy', prompt: 'What comes next? 5, 10, 20, 40, ?', options: ['60', '70', '80', '90'], answer: 2, explain: 'Each number doubles, so 40 × 2 = 80.' },
  { difficulty: 'easy', prompt: 'Hot is to cold as up is to ?', options: ['left', 'down', 'high', 'under'], answer: 1, explain: 'Hot and cold are opposites, and the opposite of up is down.' },
  { difficulty: 'medium', prompt: 'What comes next? 1, 1, 2, 3, 5, 8, ?', options: ['11', '12', '13', '14'], answer: 2, explain: 'Each number is the sum of the two before it: 5 + 8 = 13.' },
  { difficulty: 'medium', prompt: 'What comes next? 100, 90, 81, 73, ?', options: ['64', '65', '66', '67'], answer: 2, explain: 'The gaps shrink by one each time: −10, −9, −8, then −7, so 73 − 7 = 66.' },
  { difficulty: 'medium', prompt: 'A is taller than B. B is taller than C. Who is the shortest?', options: ['A', 'B', 'C'], answer: 2, explain: 'A > B > C, so C is the shortest.' },
  { difficulty: 'medium', prompt: '3 workers paint 3 walls in 3 hours. How long do 6 workers take to paint 6 walls?', options: ['1 hour', '2 hours', '3 hours', '6 hours'], answer: 2, explain: 'Each worker paints one wall in 3 hours, so 6 workers paint 6 walls in the same 3 hours.' },
  { difficulty: 'medium', prompt: 'What is the angle between the hour and minute hands at 3:00?', options: ['30°', '60°', '90°', '120°'], answer: 2, explain: 'The hands point at 12 and 3, a quarter of a full circle: 90°.' },
  { difficulty: 'medium', prompt: 'You have 12 apples. You give away 5, then buy 3. How many do you have?', options: ['8', '9', '10', '12'], answer: 2, explain: '12 − 5 = 7, and 7 + 3 = 10.' },
  { difficulty: 'hard', prompt: 'What comes next? 2, 6, 12, 20, 30, ?', options: ['38', '40', '42', '44'], answer: 2, explain: 'The gaps grow by 2: +4, +6, +8, +10, then +12, so 30 + 12 = 42.' },
  { difficulty: 'hard', prompt: 'What comes next? A1, C3, E5, G7, ?', options: ['H8', 'I9', 'J9', 'K11'], answer: 1, explain: 'Skip a letter and add 2 to the number: G7 is followed by I9.' },
  { difficulty: 'hard', prompt: 'A family has 4 boys and 3 girls. How many brothers does each boy have?', options: ['2', '3', '4', '5'], answer: 1, explain: 'A boy does not count himself, so each boy has 4 − 1 = 3 brothers.' },
  { difficulty: 'hard', prompt: 'Which number is NOT prime? 2, 3, 9, 11', options: ['2', '3', '9', '11'], answer: 2, explain: '9 = 3 × 3, so it has a divisor other than 1 and itself.' },
  { difficulty: 'hard', prompt: 'What comes next? 1, 4, 9, 16, 25, ?', options: ['30', '35', '36', '49'], answer: 2, explain: 'These are square numbers: 1², 2², 3², 4², 5², then 6² = 36.' },
  { difficulty: 'hard', prompt: 'A fair coin is flipped twice. What is the chance of two heads?', options: ['1/2', '1/4', '1/3', '1/8'], answer: 1, explain: 'Each flip is heads half the time, so ½ × ½ = ¼.' },
];

const MORE = [
  // Easy
  item('easy', 'What comes next? 7, 14, 21, 28, ?', '35', ['32', '36', '42'], 'Add 7 each time, so 28 + 7 = 35.'),
  item('easy', 'What comes next? 1, 3, 5, 7, ?', '9', ['8', '10', '11'], 'These are the odd numbers, and the next odd number is 9.'),
  item('easy', 'What comes next? 100, 90, 80, 70, ?', '60', ['50', '65', '75'], 'Subtract 10 each time.'),
  item('easy', 'What comes next? 4, 8, 12, 16, ?', '20', ['18', '22', '24'], 'Add 4 each time, so 16 + 4 = 20.'),
  item('easy', 'Which one does not belong? Square, Triangle, Circle, Cube', 'Cube', ['Square', 'Triangle', 'Circle'], 'Square, triangle and circle are flat shapes. A cube is solid, or three-dimensional.'),
  item('easy', 'Which one does not belong? Mercury, Venus, Moon, Mars', 'Moon', ['Mercury', 'Venus', 'Mars'], 'Mercury, Venus and Mars are planets. The Moon orbits Earth.'),
  item('easy', 'Book is to reading as fork is to ?', 'eating', ['cooking', 'writing', 'drinking'], 'A book is used for reading, and a fork is used for eating.'),
  item('easy', 'Finger is to hand as toe is to ?', 'foot', ['leg', 'shoe', 'nail'], 'A finger is part of a hand, and a toe is part of a foot.'),
  item('easy', 'If today is Monday, what day will it be 3 days from now?', 'Thursday', ['Wednesday', 'Friday', 'Tuesday'], 'Count forward: Tuesday, Wednesday, Thursday.'),
  item('easy', 'Tom has 5 marbles, wins 7 more, then loses 4. How many does he have?', '8', ['7', '9', '12'], '5 + 7 = 12, and 12 − 4 = 8.'),
  item('easy', 'All birds have feathers. A sparrow is a bird. Does a sparrow have feathers?', 'Yes', ['No', 'Cannot tell'], 'A sparrow is in the group of birds, and every bird has feathers.'),
  item('easy', 'Which is heavier: 1 kg of cotton or 1 kg of iron?', 'They weigh the same', ['Cotton', 'Iron', 'Cannot tell'], 'Both are exactly 1 kg. Iron is only denser, so it takes up less space.'),
  item('easy', 'How many minutes are there in 2.5 hours?', '150', ['120', '130', '250'], '2 × 60 = 120, and half an hour adds 30, giving 150.'),
  item('easy', 'Which number is the odd one out? 4, 9, 16, 20', '20', ['4', '9', '16'], '4, 9 and 16 are perfect squares (2², 3², 4²). 20 is not.'),
  // Medium
  item('medium', 'What comes next? 2, 3, 5, 7, 11, ?', '13', ['12', '14', '15'], 'These are the prime numbers in order, and the next prime after 11 is 13.'),
  item('medium', 'What comes next? 1, 2, 4, 7, 11, ?', '16', ['15', '17', '18'], 'The gaps grow by one: +1, +2, +3, +4, then +5, so 11 + 5 = 16.'),
  item('medium', 'What comes next? 3, 9, 27, 81, ?', '243', ['162', '189', '324'], 'Multiply by 3 each time, so 81 × 3 = 243.'),
  item('medium', 'What comes next? 5, 6, 8, 11, 15, ?', '20', ['19', '21', '22'], 'The gaps grow by one: +1, +2, +3, +4, then +5, so 15 + 5 = 20.'),
  item('medium', 'What comes next? Z, X, V, T, ?', 'R', ['S', 'Q', 'P'], 'Move back two letters each time: Z, X, V, T, then R.'),
  item('medium', 'A bat and a ball cost 110 cents together. The bat costs 100 cents more than the ball. How much is the ball?', '5 cents', ['1 cent', '10 cents', '15 cents'], 'If the ball is 5, the bat is 105, and together that is 110. A 10-cent ball would make the total 120.'),
  item('medium', 'A train travels 60 km in 45 minutes. At that speed, how far does it go in 2 hours?', '160 km', ['120 km', '140 km', '180 km'], '60 km in 45 minutes is 80 km every hour, so 2 hours gives 160 km.'),
  item('medium', '5 machines make 5 gadgets in 5 minutes. How long do 100 machines take to make 100 gadgets?', '5 minutes', ['1 minute', '20 minutes', '100 minutes'], 'Each machine makes one gadget in 5 minutes, so 100 machines make 100 gadgets in 5 minutes.'),
  item('medium', 'Ravi is 4 years older than Asha. In 6 years the sum of their ages will be 36. How old is Asha now?', '10', ['8', '12', '14'], 'Let Asha be a. Then (a + 6) + (a + 10) = 36, so 2a = 20 and a = 10.'),
  item('medium', 'In a code, CAT is written as DBU. How is DOG written?', 'EPH', ['DPH', 'EOH', 'FPI'], 'Every letter moves one place forward: D→E, O→P, G→H.'),
  item('medium', 'A is the sister of B. B is the father of C. How is A related to C?', 'Aunt', ['Mother', 'Grandmother', 'Cousin'], 'B is C’s father, so B’s sister A is C’s aunt.'),
  item('medium', 'What comes next? 3, 8, 15, 24, ?', '35', ['32', '34', '36'], 'These are n² − 1 for n = 2, 3, 4, 5, so the next is 6² − 1 = 35.'),
  item('medium', 'A shirt costs ₹800. What is its price after a 25% discount?', '₹600', ['₹550', '₹650', '₹700'], '25% of 800 is 200, and 800 − 200 = 600.'),
  item('medium', 'Arun walks 3 km north, then 4 km east. How far is he from his start in a straight line?', '5 km', ['4 km', '6 km', '7 km'], 'The two legs form a right triangle: 3² + 4² = 25, and √25 = 5.'),
  item('medium', 'If the day before yesterday was Friday, what day is it today?', 'Sunday', ['Saturday', 'Monday', 'Thursday'], 'Two days after Friday is Sunday.'),
  item('medium', 'Five people stand in a line. Maya is ahead of Leo, Leo ahead of Ken, Ken ahead of Pia, and Pia ahead of Zoe. Who is in the middle?', 'Ken', ['Maya', 'Leo', 'Pia'], 'The order is Maya, Leo, Ken, Pia, Zoe, so Ken is third of five.'),
  item('medium', 'Both diagonals are drawn inside a square. How many triangles of any size can you find?', '8', ['4', '6', '10'], 'There are 4 small triangles, plus 4 larger ones, each made of two small triangles.'),
  item('medium', 'What is the angle between the hour and minute hands at 6:00?', '180°', ['90°', '120°', '150°'], 'The hands point in opposite directions, which is half a turn: 180°.'),
  // Hard
  item('hard', 'What comes next? 2, 12, 36, 80, 150, ?', '252', ['240', '256', '300'], 'The terms are n² × (n + 1): 1·2, 4·3, 9·4, 16·5, 25·6, then 36·7 = 252.'),
  item('hard', 'What comes next? 1, 8, 27, 64, ?', '125', ['100', '120', '216'], 'These are cubes: 1³, 2³, 3³, 4³, then 5³ = 125.'),
  item('hard', 'What comes next? 2, 5, 10, 17, 26, ?', '37', ['35', '36', '38'], 'The terms are n² + 1, so the next is 6² + 1 = 37.'),
  item('hard', 'What comes next? 3, 4, 6, 9, 13, 18, ?', '24', ['23', '25', '27'], 'The gaps grow by one: +1, +2, +3, +4, +5, then +6, so 18 + 6 = 24.'),
  item('hard', 'What comes next? 1, 2, 6, 24, 120, ?', '720', ['480', '600', '840'], 'These are factorials. The multipliers are 2, 3, 4, 5, then 6, so 120 × 6 = 720.'),
  item('hard', 'Some doctors are teachers. All teachers are readers. Which conclusion must be true?', 'Some doctors are readers', ['All doctors are readers', 'No doctor is a reader', 'All readers are teachers'], 'The doctors who are teachers are also readers, so at least some doctors are readers. Nothing forces the other statements.'),
  item('hard', 'Two fair dice are rolled. What is the probability that the total is 7?', '1/6', ['1/12', '5/36', '7/36'], 'Six of the 36 equally likely outcomes add to 7 (1+6, 2+5, 3+4 and their reverses), and 6/36 = 1/6.'),
  item('hard', 'How many different 3-letter arrangements can you make from A, B and C, using each letter once?', '6', ['3', '9', '27'], '3 choices for the first letter, 2 for the second and 1 for the third: 3 × 2 × 1 = 6.'),
  item('hard', 'The mean of five numbers is 12. Four of them are 8, 10, 14 and 16. What is the fifth?', '12', ['10', '14', '16'], 'The total must be 5 × 12 = 60. The four known numbers add to 48, leaving 12.'),
  item('hard', 'Pipe A fills a tank in 6 hours and pipe B fills it in 3 hours. How long do both take together?', '2 hours', ['1 hour', '3 hours', '4.5 hours'], 'Per hour they fill 1/6 + 1/3 = 1/2 of the tank, so the tank is full in 2 hours.'),
  item('hard', 'A and B together finish a job in 12 days. A alone takes 20 days. How long does B alone take?', '30 days', ['24 days', '32 days', '36 days'], 'B’s daily share is 1/12 − 1/20 = 1/30 of the job, so B takes 30 days.'),
  item('hard', 'In a class of 40, 25 play cricket, 20 play football and 10 play both. How many play neither?', '5', ['0', '10', '15'], 'Players of at least one sport = 25 + 20 − 10 = 35, so 40 − 35 = 5 play neither.'),
  item('hard', 'A farmer has 17 sheep. All but 9 run away. How many are left?', '9', ['0', '8', '17'], '“All but 9” means 9 stay, and the rest run away.'),
  item('hard', 'What is the last digit of 7 raised to the power 2026?', '9', ['1', '3', '7'], 'The last digits of powers of 7 repeat 7, 9, 3, 1. Since 2026 leaves remainder 2 when divided by 4, the digit is 9.'),
  item('hard', 'Two numbers add up to 20 and multiply to 96. What is the larger number?', '12', ['10', '14', '16'], '12 + 8 = 20 and 12 × 8 = 96, so the larger number is 12.'),
  item('hard', 'A rectangle’s length rises by 20% and its width falls by 20%. What happens to its area?', 'It falls by 4%', ['It does not change', 'It rises by 4%', 'It falls by 2%'], '1.2 × 0.8 = 0.96, so the area is 96% of the original: a 4% fall.'),
  item('hard', 'A shopkeeper marks an item 40% above cost, then gives a 25% discount. What is his profit?', '5%', ['0%', '10%', '15%'], 'With a cost of 100, the marked price is 140 and the sale price is 140 × 0.75 = 105: a 5% profit.'),
  item('hard', 'Eight people each shake hands once with every other person. How many handshakes happen?', '28', ['16', '24', '56'], 'Choose 2 people from 8: 8 × 7 ÷ 2 = 28.'),
];

export const QUESTIONS = [...ORIGINAL, ...MORE];

/** Questions per run by difficulty, in the order the run is played. Harder questions get more time. */
export const RUN_PLAN = [
  { difficulty: 'easy', count: 3, seconds: 20 },
  { difficulty: 'medium', count: 5, seconds: 30 },
  { difficulty: 'hard', count: 4, seconds: 40 },
];

export const BASE_POINTS = 100;
export const SPEED_BONUS_MAX = 50;
export const STREAK_BONUS_STEP = 25;
export const STREAK_BONUS_CAP = 150;
export const WRONG_PENALTY = 50;

/** Picks a shuffled run: no repeats, difficulty rising through the run. */
export function buildRun(rng = Math.random) {
  const run = [];
  for (const tier of RUN_PLAN) {
    const pool = QUESTIONS.filter(q => q.difficulty === tier.difficulty);
    const shuffled = [...pool].sort(() => rng() - 0.5);
    for (let i = 0; i < tier.count; i += 1) {
      run.push({ ...shuffled[i], seconds: tier.seconds });
    }
  }
  return run;
}

/**
 * Scores one answer. `timedOut` counts as wrong. A correct answer earns points for speed and for streak;
 * a wrong one costs points (never below zero overall) and resets the streak.
 */
export function scoreAnswer({ correct, remainingMs, limitMs, streak }) {
  if (!correct) {
    return { delta: -WRONG_PENALTY, streak: 0 };
  }
  const nextStreak = streak + 1;
  const speed = Math.round(SPEED_BONUS_MAX * Math.max(0, Math.min(1, remainingMs / limitMs)));
  const streakBonus = Math.min(STREAK_BONUS_CAP, STREAK_BONUS_STEP * (nextStreak - 1));
  return { delta: BASE_POINTS + speed + streakBonus, streak: nextStreak };
}
