/** 50 extra Trivia Blast questions. Same shape as the questions in TriviaBlast.jsx. */
const RAW_TRIVIA_EXTRA = [
  { question: 'Which gas do plants absorb from the air to make food?', options: ['Oxygen', 'Carbon dioxide', 'Helium', 'Methane'], answer: 'Carbon dioxide', fact: 'Plants take in carbon dioxide and release oxygen as a by-product of photosynthesis.' },
  { question: 'What is the chemical symbol for gold?', options: ['Au', 'Ag', 'Gd', 'Go'], answer: 'Au', fact: 'Au comes from the Latin word aurum, meaning gold.' },
  { question: 'Which organ filters waste from the blood to make urine?', options: ['Liver', 'Lungs', 'Kidney', 'Pancreas'], answer: 'Kidney', fact: 'Each kidney contains about a million tiny filters called nephrons.' },
  { question: 'Roughly how long does sunlight take to reach Earth?', options: ['8 seconds', '8 minutes', '8 hours', '8 days'], answer: '8 minutes', fact: 'The Sun is about 150 million kilometres away, and light needs about 8 minutes and 20 seconds to cover it.' },
  { question: 'What is the hardest naturally occurring substance?', options: ['Quartz', 'Steel', 'Diamond', 'Granite'], answer: 'Diamond', fact: 'Diamond is the hardest natural material on the Mohs scale, rated 10.' },
  { question: 'Which vitamin does your skin make when exposed to sunlight?', options: ['Vitamin D', 'Vitamin C', 'Vitamin A', 'Vitamin K'], answer: 'Vitamin D', fact: 'Sunlight triggers the skin to produce vitamin D, which helps the body absorb calcium.' },
  { question: 'Which part of a cell contains its DNA in animals and plants?', options: ['Ribosome', 'Nucleus', 'Cell wall', 'Vacuole'], answer: 'Nucleus', fact: 'The nucleus stores the cell’s genetic material and controls its activities.' },
  { question: 'Which element has the atomic number 1?', options: ['Helium', 'Oxygen', 'Hydrogen', 'Carbon'], answer: 'Hydrogen', fact: 'Hydrogen has one proton and is the lightest and most abundant element in the universe.' },
  { question: 'What is the SI unit of force?', options: ['Joule', 'Newton', 'Watt', 'Pascal'], answer: 'Newton', fact: 'One newton is the force needed to accelerate one kilogram by one metre per second squared.' },
  { question: 'Which planet has the longest year?', options: ['Saturn', 'Uranus', 'Neptune', 'Jupiter'], answer: 'Neptune', fact: 'Neptune takes about 165 Earth years to orbit the Sun once.' },
  { question: 'Which planet has the most confirmed moons?', options: ['Jupiter', 'Saturn', 'Uranus', 'Neptune'], answer: 'Saturn', fact: 'Saturn has well over a hundred confirmed moons, more than any other planet.' },
  { question: 'What makes up most of the Sun?', options: ['Hydrogen', 'Oxygen', 'Iron', 'Carbon dioxide'], answer: 'Hydrogen', fact: 'About three quarters of the Sun’s mass is hydrogen, which it fuses into helium.' },
  { question: 'What is the capital city of Australia?', options: ['Sydney', 'Melbourne', 'Canberra', 'Perth'], answer: 'Canberra', fact: 'Canberra was purpose-built as the capital as a compromise between Sydney and Melbourne.' },
  { question: 'Which country has the most time zones when its overseas territories are counted?', options: ['Russia', 'United States', 'France', 'China'], answer: 'France', fact: 'France spans 12 time zones, or 13 if its Antarctic claim is counted, thanks to its overseas territories.' },
  { question: 'Which is the deepest lake in the world?', options: ['Lake Victoria', 'Lake Superior', 'Lake Baikal', 'Lake Titicaca'], answer: 'Lake Baikal', fact: 'Siberia’s Lake Baikal is more than 1,600 metres deep and holds about a fifth of the world’s unfrozen fresh water.' },
  { question: 'Which river flows through Cairo?', options: ['Congo', 'Niger', 'Zambezi', 'Nile'], answer: 'Nile', fact: 'The Nile flows north through Egypt and empties into the Mediterranean Sea.' },
  { question: 'Which country in Africa has the largest population?', options: ['Ethiopia', 'Egypt', 'Nigeria', 'South Africa'], answer: 'Nigeria', fact: 'Nigeria has over 200 million people, the most of any African country.' },
  { question: 'Which narrow strait separates Spain from Morocco?', options: ['Strait of Hormuz', 'Strait of Gibraltar', 'Bosphorus', 'Strait of Malacca'], answer: 'Strait of Gibraltar', fact: 'At its narrowest, the Strait of Gibraltar is only about 14 kilometres wide.' },
  { question: 'In which country is most of the Amazon rainforest found?', options: ['Brazil', 'Peru', 'Colombia', 'Bolivia'], answer: 'Brazil', fact: 'Roughly 60 percent of the Amazon rainforest lies inside Brazil.' },
  { question: 'Which is the largest country in the world by area?', options: ['Canada', 'Russia', 'China', 'Brazil'], answer: 'Russia', fact: 'Russia covers more than 17 million square kilometres across Europe and Asia.' },
  { question: 'Who wrote the Indian national anthem, “Jana Gana Mana”?', options: ['Rabindranath Tagore', 'Bankim Chandra Chatterjee', 'Sarojini Naidu', 'Subramania Bharati'], answer: 'Rabindranath Tagore', fact: 'Tagore wrote it in Bengali; the Constituent Assembly adopted it as the national anthem in 1950.' },
  { question: 'In which year did the Constitution of India come into effect?', options: ['1947', '1948', '1950', '1952'], answer: '1950', fact: 'It came into force on 26 January 1950, which India celebrates as Republic Day.' },
  { question: 'Which civilization built Machu Picchu?', options: ['Aztec', 'Maya', 'Inca', 'Olmec'], answer: 'Inca', fact: 'The Inca built Machu Picchu in the Andes around the 15th century.' },
  { question: 'In which year did the Second World War end?', options: ['1943', '1945', '1948', '1950'], answer: '1945', fact: 'The war ended in 1945, in Europe in May and in Asia in September.' },
  { question: 'Which ancient wonder of the world is still standing today?', options: ['Colossus of Rhodes', 'Hanging Gardens of Babylon', 'Great Pyramid of Giza', 'Lighthouse of Alexandria'], answer: 'Great Pyramid of Giza', fact: 'Built around 2560 BCE, the Great Pyramid is the only one of the Seven Wonders that survives.' },
  { question: 'Who painted the Mona Lisa?', options: ['Michelangelo', 'Raphael', 'Leonardo da Vinci', 'Botticelli'], answer: 'Leonardo da Vinci', fact: 'Leonardo painted it in the early 1500s, and it now hangs in the Louvre in Paris.' },
  { question: 'Who is often credited as the first computer programmer?', options: ['Ada Lovelace', 'Alan Turing', 'Grace Hopper', 'Charles Babbage'], answer: 'Ada Lovelace', fact: 'In the 1840s Lovelace wrote an algorithm for Babbage’s Analytical Engine, which was never completed.' },
  { question: 'Who is credited with inventing the World Wide Web?', options: ['Bill Gates', 'Tim Berners-Lee', 'Steve Jobs', 'Vint Cerf'], answer: 'Tim Berners-Lee', fact: 'Berners-Lee proposed the Web in 1989 while working at CERN.' },
  { question: 'What does CPU stand for?', options: ['Central Processing Unit', 'Computer Power Unit', 'Core Program Utility', 'Central Program Usage'], answer: 'Central Processing Unit', fact: 'The CPU carries out the instructions of a program and is often called the brain of a computer.' },
  { question: 'Which number system do computers use at the lowest level?', options: ['Decimal', 'Octal', 'Binary', 'Roman'], answer: 'Binary', fact: 'Binary uses only 0 and 1, which map neatly onto the off and on states of electronic switches.' },
  { question: 'What does HTTP stand for?', options: ['HyperText Transfer Protocol', 'High Transfer Text Process', 'Hyperlink Text Transport Program', 'Host Terminal Transfer Path'], answer: 'HyperText Transfer Protocol', fact: 'HTTP is the set of rules browsers and servers use to exchange web pages.' },
  { question: 'Zero is an even number. True or false?', options: ['True', 'False'], answer: 'True', fact: 'Even numbers are whole numbers divisible by 2, and 0 ÷ 2 = 0 with no remainder.' },
  { question: 'What is the sum of the interior angles of a triangle?', options: ['90°', '180°', '270°', '360°'], answer: '180°', fact: 'In flat geometry the three angles of any triangle always add up to 180 degrees.' },
  { question: 'What is the next prime number after 7?', options: ['8', '9', '11', '13'], answer: '11', fact: '8, 9 and 10 each have extra divisors, so 11 is the next number divisible only by 1 and itself.' },
  { question: 'Spiders are insects. True or false?', options: ['True', 'False'], answer: 'False', fact: 'Spiders are arachnids with eight legs and two body segments, while insects have six legs and three.' },
  { question: 'How many chambers does the human heart have?', options: ['Two', 'Three', 'Four', 'Five'], answer: 'Four', fact: 'The heart has two upper atria and two lower ventricles.' },
  { question: 'Which blood cells carry oxygen around the body?', options: ['White blood cells', 'Platelets', 'Red blood cells', 'Plasma cells'], answer: 'Red blood cells', fact: 'Red blood cells use a protein called haemoglobin to carry oxygen.' },
  { question: 'What is the largest animal that has ever been known to live on Earth?', options: ['African elephant', 'Blue whale', 'Megalodon', 'Giraffe'], answer: 'Blue whale', fact: 'A blue whale can reach about 30 metres in length and weigh over 150 tonnes.' },
  { question: 'Which is the fastest land animal over short distances?', options: ['Lion', 'Greyhound', 'Cheetah', 'Pronghorn'], answer: 'Cheetah', fact: 'A cheetah can reach about 100 kilometres per hour in short bursts.' },
  { question: 'Which part of the eye changes size to control how much light gets in?', options: ['Cornea', 'Retina', 'Lens', 'Iris'], answer: 'Iris', fact: 'The iris is the coloured muscle that widens or narrows the pupil.' },
  { question: 'What do bees collect from flowers to make honey?', options: ['Pollen only', 'Nectar', 'Sap', 'Petals'], answer: 'Nectar', fact: 'Bees turn nectar into honey by adding enzymes and evaporating its water.' },
  { question: 'What is the national animal of India?', options: ['Asiatic lion', 'Indian elephant', 'Bengal tiger', 'Snow leopard'], answer: 'Bengal tiger', fact: 'The Bengal tiger was named India’s national animal in 1973 when Project Tiger began.' },
  { question: 'Which festival is known as the Festival of Lights in India?', options: ['Holi', 'Diwali', 'Pongal', 'Navratri'], answer: 'Diwali', fact: 'Diwali is celebrated with oil lamps and lights to mark the triumph of light over darkness.' },
  { question: 'Which writing system is written from right to left?', options: ['Devanagari', 'Latin', 'Arabic', 'Greek'], answer: 'Arabic', fact: 'Arabic script runs right to left, although numbers inside it are read left to right.' },
  { question: 'How many strings does a standard violin have?', options: ['Four', 'Five', 'Six', 'Eight'], answer: 'Four', fact: 'A violin’s strings are tuned to G, D, A and E.' },
  { question: 'How many players from one team are on the field in a football (soccer) match?', options: ['9', '10', '11', '12'], answer: '11', fact: 'Each side fields eleven players, including the goalkeeper.' },
  { question: 'Which ship sank in 1912 after hitting an iceberg on its first voyage?', options: ['Lusitania', 'Titanic', 'Britannic', 'Mary Rose'], answer: 'Titanic', fact: 'The RMS Titanic sank in the North Atlantic on 15 April 1912.' },
  { question: 'Which scientist developed the theory of general relativity?', options: ['Isaac Newton', 'Niels Bohr', 'Albert Einstein', 'Galileo Galilei'], answer: 'Albert Einstein', fact: 'Einstein published general relativity in 1915, describing gravity as the bending of space and time.' },
  { question: 'Water is made of which two elements?', options: ['Hydrogen and oxygen', 'Hydrogen and carbon', 'Oxygen and nitrogen', 'Helium and oxygen'], answer: 'Hydrogen and oxygen', fact: 'Each water molecule, H₂O, has two hydrogen atoms bonded to one oxygen atom.' },
  { question: 'The Great Wall of China is easily visible to the naked eye from the Moon. True or false?', options: ['True', 'False'], answer: 'False', fact: 'The wall is long but very narrow, and astronauts say it cannot be seen from the Moon.' },
  { question: 'Which instrument measures earthquakes?', options: ['Barometer', 'Seismograph', 'Anemometer', 'Thermometer'], answer: 'Seismograph', fact: 'A seismograph records the vibrations that earthquakes send through the ground.' },
  { question: 'How many bits are in one byte?', options: ['4', '8', '16', '32'], answer: '8', fact: 'A byte is a group of eight bits and can hold 256 different values.' },
];

const looksOrdered = options => options.some(option => /\d/.test(option)) || options.includes('Four');

/** Spreads the correct answer across all four slots (rotation keeps the order of numbered options readable). */
function balance(question, index) {
  const { options, answer } = question;
  if (options.length !== 4 || looksOrdered(options)) return question;
  const target = [3, 1, 2, 0][index % 4];
  const shift = (options.indexOf(answer) - target + 4) % 4;
  return { ...question, options: options.map((_, i) => options[(i + shift) % 4]) };
}

export const TRIVIA_EXTRA = RAW_TRIVIA_EXTRA.map(balance);
