/**
 * Digital Escape Rooms: 55 puzzles in three levels. Each run unlocks five rooms (levels 1, 1, 2, 2, 3) picked at random.
 * `answer` is compared after normalising case, spaces and punctuation; `alt` lists other accepted spellings.
 */
export const ROOM_STORIES = {
  'The Observatory': ['A storm has locked the dome. Read the star chart to open the shutters.', 'The telescope will not turn until you crack its logbook.'],
  'The Clockwork Hall': ['A brass clock guards the passage. Its gears wait for the right number.', 'The pendulum has stopped. Solve the timekeeper’s riddle to restart it.'],
  'The Archive': ['The archive door is sealed by an old riddle carved in the stone.', 'A librarian’s note is pinned to the lock. Answer it to pass.'],
  'The Laboratory': ['A safety lock holds the lab shut. The keypad wants a scientific answer.', 'The fume hood has jammed. Solve the experiment card to release it.'],
  'The Map Room': ['The explorers’ map table hides a latch. Name the place to open it.', 'A faded atlas page covers the keyhole. Read it carefully.'],
  'The Vault': ['A heavy vault door shows a coded plate. Crack it to turn the wheel.', 'The vault’s display flickers with a cipher. Decode it to continue.'],
  'The Engine Room': ['A control panel blinks red. Enter the right value to restart the engine.', 'Steam hisses from a stuck valve. The panel needs a calculation.'],
  'The Greenhouse': ['Vines have tangled the exit. A plant label holds the secret.', 'The greenhouse sprinklers are locked. Answer the gardener’s question.'],
};

export const ROOM_OPENINGS = [
  'The lock clicks open.', 'A hidden panel slides aside.', 'Gears whir and the passage opens.',
  'The door swings wide.', 'A key card drops into your hand.',
];

const p = (level, room, clue, answer, hint, alt = []) => ({ level, room, clue, answer, hint, alt });

export const ESCAPE_PUZZLES = [
  // Level 1
  p(1, 'The Observatory', 'Multiply the number of sides on a hexagon by 2.', '12', 'A hexagon has six sides.'),
  p(1, 'The Map Room', 'Name the largest ocean on Earth.', 'pacific', 'It lies between Asia and the Americas.', ['pacific ocean']),
  p(1, 'The Laboratory', 'How many hydrogen atoms are in one molecule of water, H₂O?', '2', 'Look at the small number after the H.'),
  p(1, 'The Clockwork Hall', 'How many minutes are there in three hours?', '180', 'One hour has 60 minutes.'),
  p(1, 'The Archive', 'I have keys but no locks, and space but no room. You can enter, but you can never leave. What am I?', 'keyboard', 'You are probably typing on one.'),
  p(1, 'The Vault', 'Write the binary number 101 as an ordinary number.', '5', 'From the right, the places are worth 1, 2 and 4.'),
  p(1, 'The Greenhouse', 'Which gas do plants release during photosynthesis?', 'oxygen', 'We breathe it in.'),
  p(1, 'The Observatory', 'How many planets orbit our Sun?', '8', 'Pluto is now called a dwarf planet.', ['eight']),
  p(1, 'The Map Room', 'On which continent is the Sahara desert?', 'africa', 'It is the second-largest continent.'),
  p(1, 'The Engine Room', 'What is the name of the force that slows a sliding object?', 'friction', 'Rubbing surfaces create it.'),
  p(1, 'The Clockwork Hall', 'What is 9 × 7?', '63', 'Nine sevens: 70 minus 7.'),
  p(1, 'The Archive', 'I have hands but I cannot clap. What am I?', 'clock', 'You read me to tell the time.', ['a clock']),
  p(1, 'The Laboratory', 'Which state of matter has a fixed volume but no fixed shape?', 'liquid', 'Water is one example.'),
  p(1, 'The Vault', 'The Roman numeral XIV stands for which number?', '14', 'X is ten, and IV is four.'),
  p(1, 'The Map Room', 'What is the capital city of France?', 'paris', 'The Eiffel Tower stands there.'),
  p(1, 'The Observatory', 'What is the name of the galaxy that contains our Solar System?', 'milky way', 'It shares its name with a chocolate bar.', ['the milky way']),
  // Level 2
  p(2, 'The Archive', 'What is the only even prime number?', '2', 'It is the smallest prime.'),
  p(2, 'The Clockwork Hall', 'Find the missing number: 2, 6, 12, 20, 30, ?', '42', 'The gaps grow by two each time.'),
  p(2, 'The Vault', 'Each letter below was moved one step forward in the alphabet. Decode: BDDFTT', 'access', 'Move every letter one step back: B becomes A.'),
  p(2, 'The Vault', 'Convert the binary number 1101 to an ordinary number.', '13', 'The places are worth 8, 4, 2 and 1.'),
  p(2, 'The Laboratory', 'Add the atomic number of carbon to the atomic number of oxygen.', '14', 'Carbon is 6. Oxygen is 8.'),
  p(2, 'The Observatory', 'Counting outward from the Sun, which planet is sixth?', 'saturn', 'It is famous for its rings.'),
  p(2, 'The Map Room', 'Which river flows through London?', 'thames', 'It starts with the letters TH.', ['river thames']),
  p(2, 'The Greenhouse', 'After pollination, which part of a flower develops into the fruit?', 'ovary', 'It sits at the base of the flower’s pistil.'),
  p(2, 'The Clockwork Hall', 'Find the next number: 2, 4, 7, 11, 16, ?', '22', 'The gaps are 2, 3, 4, 5, then…'),
  p(2, 'The Engine Room', 'A train moves at 60 km/h for 2.5 hours. How many kilometres does it travel?', '150', 'Distance equals speed times time.'),
  p(2, 'The Archive', 'What word becomes shorter when you add two letters to it?', 'short', 'Add “er”.'),
  p(2, 'The Vault', 'The code is the sum of the first five prime numbers.', '28', 'Start with 2, 3, 5.'),
  p(2, 'The Laboratory', 'What is the pH of pure water?', '7', 'It is exactly neutral.'),
  p(2, 'The Engine Room', 'A 12 volt battery drives current through a 4 ohm resistor. How many amperes flow?', '3', 'Current equals voltage divided by resistance.'),
  p(2, 'The Archive', 'Which five-letter word sounds the same when you remove its last four letters?', 'queue', 'It also means a line of waiting people.'),
  p(2, 'The Clockwork Hall', 'How many seconds are there in two hours?', '7200', 'Seconds in an hour: 60 × 60.'),
  p(2, 'The Greenhouse', 'What is the name of the green pigment that captures sunlight in leaves?', 'chlorophyll', 'Its name begins with “chloro”.'),
  p(2, 'The Archive', 'Rearrange the letters of LISTEN to spell a word meaning “quiet”.', 'silent', 'The same six letters, a different order.'),
  p(2, 'The Laboratory', 'Write the chemical formula of common table salt.', 'nacl', 'Sodium and chlorine.'),
  p(2, 'The Engine Room', 'What number comes after 111 in binary? Give the answer in binary.', '1000', 'Seven plus one is eight.'),
  p(2, 'The Archive', 'What can travel around the world while staying in one corner?', 'stamp', 'Look at an envelope.', ['a stamp', 'postage stamp']),
  p(2, 'The Archive', 'Which word is spelled wrongly in every dictionary?', 'wrong', 'Read the question again.', ['wrongly']),
  p(2, 'The Map Room', 'Is the Tropic of Cancer north or south of the Equator?', 'north', 'Cancer is the northern tropic.', ['northern']),
  // Level 3
  p(3, 'The Observatory', 'A telescope log reads 3, 6, 11, 18, 27. What is the next reading?', '38', 'The gaps are 3, 5, 7, 9…'),
  p(3, 'The Vault', 'Each letter below was moved three steps forward. Decode: KHOOR', 'hello', 'Move each letter three steps back: K becomes H.'),
  p(3, 'The Clockwork Hall', 'A clock gains 5 minutes every hour. After a full day, how many minutes ahead is it?', '120', 'There are 24 hours in a day.'),
  p(3, 'The Laboratory', 'A solution holds 20 g of salt dissolved in 180 g of water. What is the percentage of salt by mass?', '10', 'The solution weighs 200 g in total.'),
  p(3, 'The Engine Room', 'A cyclist rides 18 km in 45 minutes. What is the average speed in km/h?', '24', '45 minutes is three quarters of an hour.'),
  p(3, 'The Vault', 'Three consecutive numbers add up to 72. What is the largest?', '25', 'The middle number is 72 ÷ 3.'),
  p(3, 'The Clockwork Hall', 'How many degrees does a clock’s minute hand turn in 25 minutes?', '150', 'It turns 6 degrees each minute.'),
  p(3, 'The Vault', 'Convert the binary number 101101 to an ordinary number.', '45', 'The places are 32, 16, 8, 4, 2 and 1.'),
  p(3, 'The Laboratory', 'Glucose is C₆H₁₂O₆. How many atoms are in one molecule altogether?', '24', 'Add the three small numbers.'),
  p(3, 'The Map Room', 'A map scale is 1 cm : 50 km. Two cities are 7.5 cm apart on the map. How many kilometres apart are they?', '375', 'Multiply 7.5 by 50.'),
  p(3, 'The Clockwork Hall', 'Two bells ring together at noon. One rings every 6 minutes and the other every 8 minutes. After how many minutes do they next ring together?', '24', 'Find the lowest common multiple.'),
  p(3, 'The Engine Room', 'A drive holds 500 GB and each film takes 4 GB. How many whole films fit?', '125', 'Divide 500 by 4.'),
  p(3, 'The Vault', 'In the Fibonacci sequence 1, 1, 2, 3, 5, 8, … which number is the 8th term?', '21', 'Each term is the sum of the two before it.'),
  p(3, 'The Greenhouse', 'A seedling is 2 cm tall and doubles its height every week. How tall is it, in cm, after four weeks?', '32', 'It goes 4, 8, 16, then…'),
  p(3, 'The Archive', 'I am a number. If you double me and add 6, you get 30. What am I?', '12', 'Work backwards: 30 − 6, then halve.'),
  p(3, 'The Vault', 'The Roman numeral MCMXC stands for which number?', '1990', 'M is 1000, CM is 900 and XC is 90.'),
];

export const normalizeAnswer = text => String(text).toLowerCase().trim().replace(/^the\s+/, '').replace(/[\s,.’'"-]+/g, '');

export function isCorrect(puzzle, text) {
  const given = normalizeAnswer(text);
  return given !== '' && [puzzle.answer, ...puzzle.alt].some(option => normalizeAnswer(option) === given);
}

/** Five rooms with rising difficulty: two easy, two medium, one hard. Never repeats a puzzle inside a run. */
export function buildEscapeRun(rng = Math.random) {
  const pick = (level, count) => ESCAPE_PUZZLES.filter(item => item.level === level)
    .map(item => [rng(), item]).sort((a, b) => a[0] - b[0]).slice(0, count).map(entry => entry[1]);
  return [...pick(1, 2), ...pick(2, 2), ...pick(3, 1)];
}
