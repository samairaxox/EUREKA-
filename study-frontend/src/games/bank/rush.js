/**
 * Answer Rush question bank: 6 subjects x 12 questions, all offline.
 * Shape: { subject, question, options: [4], answer } where `answer` is the text of the correct option.
 */
export const RUSH_SUBJECTS = ['Science', 'Mathematics', 'Geography', 'History', 'Technology', 'General Knowledge'];

const q = (subject, question, answer, wrong) => ({ subject, question, answer, options: [answer, ...wrong] });

const RAW = [
  // Science
  q('Science', 'What is the chemical formula of table salt?', 'NaCl', ['KCl', 'NaOH', 'CaCO₃']),
  q('Science', 'Which organ pumps blood around the body?', 'Heart', ['Liver', 'Lungs', 'Stomach']),
  q('Science', 'At sea level, water boils at how many °C?', '100', ['90', '110', '212']),
  q('Science', 'Which particle carries a negative charge?', 'Electron', ['Proton', 'Neutron', 'Photon']),
  q('Science', 'Which planet is closest to the Sun?', 'Mercury', ['Venus', 'Mars', 'Earth']),
  q('Science', 'Plants lose water vapour through their leaves by which process?', 'Transpiration', ['Respiration', 'Digestion', 'Germination']),
  q('Science', 'Which blood group is the universal donor for red blood cells?', 'O negative', ['A positive', 'B negative', 'AB positive']),
  q('Science', 'What energy does a stretched spring store?', 'Elastic potential energy', ['Kinetic energy', 'Thermal energy', 'Nuclear energy']),
  q('Science', 'What is the SI unit of electrical resistance?', 'Ohm', ['Volt', 'Ampere', 'Watt']),
  q('Science', 'Which part of a plant absorbs water from the soil?', 'Roots', ['Leaves', 'Flowers', 'Stem']),
  q('Science', 'Which vitamin prevents scurvy?', 'Vitamin C', ['Vitamin A', 'Vitamin D', 'Vitamin B12']),
  q('Science', 'About how fast does light travel in a vacuum?', '3 × 10⁸ m/s', ['3 × 10⁶ m/s', '3 × 10⁵ m/s', '3 × 10¹⁰ m/s']),
  // Mathematics
  q('Mathematics', 'What is 12 × 12?', '144', ['124', '132', '154']),
  q('Mathematics', 'What is the square root of 169?', '13', ['11', '14', '17']),
  q('Mathematics', 'What is 15% of 200?', '30', ['15', '25', '35']),
  q('Mathematics', 'Which of these numbers is prime?', '29', ['21', '27', '33']),
  q('Mathematics', 'How many sides does a decagon have?', '10', ['8', '9', '12']),
  q('Mathematics', 'What is 2⁵?', '32', ['10', '16', '64']),
  q('Mathematics', 'What is the perimeter of a square with sides of 7 cm?', '28 cm', ['14 cm', '49 cm', '21 cm']),
  q('Mathematics', 'If 3x + 5 = 20, what is x?', '5', ['4', '6', '15']),
  q('Mathematics', 'What is the area of a triangle with base 10 and height 6?', '30', ['60', '16', '36']),
  q('Mathematics', 'Which fraction is the largest?', '3/4', ['2/3', '5/8', '7/10']),
  q('Mathematics', 'What is 7 × 8?', '56', ['54', '49', '63']),
  q('Mathematics', 'What comes next? 1, 4, 9, 16, ?', '25', ['20', '24', '36']),
  // Geography
  q('Geography', 'What is the capital of Japan?', 'Tokyo', ['Kyoto', 'Osaka', 'Seoul']),
  q('Geography', 'Which ocean lies between Africa and Australia?', 'Indian Ocean', ['Atlantic Ocean', 'Pacific Ocean', 'Arctic Ocean']),
  q('Geography', 'Which is the longest river in South America?', 'Amazon', ['Orinoco', 'Paraná', 'Magdalena']),
  q('Geography', 'Which country is shaped like a boot?', 'Italy', ['Greece', 'Portugal', 'Spain']),
  q('Geography', 'Mount Kilimanjaro is in which country?', 'Tanzania', ['Kenya', 'Uganda', 'Ethiopia']),
  q('Geography', 'Which Indian state is the largest by area?', 'Rajasthan', ['Maharashtra', 'Madhya Pradesh', 'Uttar Pradesh']),
  q('Geography', 'Into which water body does the Ganges empty?', 'Bay of Bengal', ['Arabian Sea', 'Gulf of Khambhat', 'Gulf of Mannar']),
  q('Geography', 'The city of Marrakesh is in which country?', 'Morocco', ['Tunisia', 'Egypt', 'Algeria']),
  q('Geography', 'What is the smallest country in the world by area?', 'Vatican City', ['Monaco', 'San Marino', 'Liechtenstein']),
  q('Geography', 'The shore of which sea is the lowest point on dry land?', 'Dead Sea', ['Red Sea', 'Caspian Sea', 'Black Sea']),
  q('Geography', 'What is the capital of Canada?', 'Ottawa', ['Toronto', 'Vancouver', 'Montreal']),
  q('Geography', 'Which is the largest hot desert in the world?', 'Sahara', ['Arabian', 'Kalahari', 'Thar']),
  // History
  q('History', 'Who was the first Prime Minister of India?', 'Jawaharlal Nehru', ['Sardar Patel', 'Rajendra Prasad', 'Lal Bahadur Shastri']),
  q('History', 'In which year did India gain independence?', '1947', ['1942', '1950', '1930']),
  q('History', 'Who led the Salt March of 1930?', 'Mahatma Gandhi', ['Subhas Chandra Bose', 'Bal Gangadhar Tilak', 'Bhagat Singh']),
  q('History', 'Which people invented cuneiform writing?', 'Sumerians', ['Egyptians', 'Romans', 'Greeks']),
  q('History', 'Who was the first President of the United States?', 'George Washington', ['Abraham Lincoln', 'Thomas Jefferson', 'John Adams']),
  q('History', 'In which year did the French Revolution begin?', '1789', ['1776', '1804', '1815']),
  q('History', 'Who reached India by sea from Europe in 1498?', 'Vasco da Gama', ['Christopher Columbus', 'Ferdinand Magellan', 'James Cook']),
  q('History', 'Which empire did Ashoka rule?', 'Maurya', ['Gupta', 'Mughal', 'Chola']),
  q('History', 'In which year did the Berlin Wall fall?', '1989', ['1961', '1991', '1975']),
  q('History', 'Which Roman city was buried by Mount Vesuvius in 79 CE?', 'Pompeii', ['Athens', 'Carthage', 'Alexandria']),
  q('History', 'Who introduced the movable-type printing press to Europe around 1440?', 'Johannes Gutenberg', ['Leonardo da Vinci', 'Martin Luther', 'Galileo Galilei']),
  q('History', 'Which 1757 battle began British rule in Bengal?', 'Battle of Plassey', ['Battle of Panipat', 'Battle of Buxar', 'Battle of Haldighati']),
  // Technology
  q('Technology', 'What does RAM stand for?', 'Random Access Memory', ['Read Active Memory', 'Rapid App Module', 'Run All Memory']),
  q('Technology', 'Which language is mainly used to style web pages?', 'CSS', ['SQL', 'C++', 'Java']),
  q('Technology', 'What does URL stand for?', 'Uniform Resource Locator', ['Universal Reference Link', 'Unified Route Locator', 'User Resource List']),
  q('Technology', 'Which company develops the Android operating system?', 'Google', ['Apple', 'Microsoft', 'Samsung']),
  q('Technology', 'What is the binary number 101 in decimal?', '5', ['3', '6', '101']),
  q('Technology', 'Which of these is an input device?', 'Keyboard', ['Monitor', 'Speaker', 'Printer']),
  q('Technology', 'Which data structure works on “last in, first out”?', 'Stack', ['Queue', 'Array', 'Tree']),
  q('Technology', 'What does HTML stand for?', 'HyperText Markup Language', ['High Text Machine Language', 'Hyperlink and Text Management Logic', 'Home Tool Markup Language']),
  q('Technology', 'Which symbol starts a single-line comment in Python?', '#', ['//', '--', '/*']),
  q('Technology', 'In HTTPS, what does the S stand for?', 'Secure', ['Server', 'Standard', 'Simple']),
  q('Technology', 'Which company created the iPhone?', 'Apple', ['Google', 'Nokia', 'Samsung']),
  q('Technology', 'Which of these is a web browser?', 'Firefox', ['Photoshop', 'Excel', 'Linux']),
  // General Knowledge
  q('General Knowledge', 'How many days are in a leap year?', '366', ['365', '364', '367']),
  q('General Knowledge', 'What is the national flower of India?', 'Lotus', ['Rose', 'Marigold', 'Jasmine']),
  q('General Knowledge', 'How many colours are in a rainbow?', '7', ['5', '6', '8']),
  q('General Knowledge', 'Which is the largest planet in our solar system?', 'Jupiter', ['Saturn', 'Neptune', 'Earth']),
  q('General Knowledge', 'What is the currency of Japan?', 'Yen', ['Won', 'Yuan', 'Ringgit']),
  q('General Knowledge', 'Who wrote “Romeo and Juliet”?', 'William Shakespeare', ['Charles Dickens', 'Jane Austen', 'Mark Twain']),
  q('General Knowledge', 'How many players does one cricket team field?', '11', ['9', '10', '12']),
  q('General Knowledge', 'The “lead” in a pencil is made of what?', 'Graphite', ['Lead', 'Charcoal', 'Iron']),
  q('General Knowledge', 'Which animal is called the “ship of the desert”?', 'Camel', ['Horse', 'Elephant', 'Donkey']),
  q('General Knowledge', 'Which is the smallest continent by area?', 'Australia', ['Europe', 'Antarctica', 'South America']),
  q('General Knowledge', 'How many continents are there, by the usual convention?', '7', ['5', '6', '8']),
  q('General Knowledge', 'Which festival marks the end of Ramadan?', 'Eid al-Fitr', ['Eid al-Adha', 'Diwali', 'Baisakhi']),
];

/** Moves the correct answer into a different slot for each question so the pattern is never predictable. */
function spread(question, index) {
  const target = [2, 0, 3, 1, 3, 1, 0, 2][index % 8];
  const wrong = question.options.slice(1);
  const options = [...wrong.slice(0, target), question.answer, ...wrong.slice(target)];
  return { ...question, options };
}

export const RUSH_BANK = RAW.map(spread);
