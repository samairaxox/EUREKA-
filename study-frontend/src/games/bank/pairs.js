/** Matching Pairs: 8 packs x 10 term/definition pairs. Each round draws 8 random pairs, so rounds keep changing. */
export const PAIR_PACKS = {
  Science: [
    ['Photosynthesis', 'Plants convert light into chemical energy'], ['Mitosis', 'Cell division producing two matching cells'],
    ['Evaporation', 'Liquid changes into gas'], ['Molecule', 'Two or more atoms bonded together'],
    ['Gravity', 'Attraction between objects with mass'], ['Ecosystem', 'Organisms interacting with their environment'],
    ['Friction', 'Force that resists motion between surfaces'], ['Condensation', 'Gas changes into liquid'],
    ['Habitat', 'The natural home of an organism'], ['Atom', 'The smallest unit of an element'],
  ],
  Geography: [
    ['Peninsula', 'Land surrounded by water on three sides'], ['Equator', 'Line at zero degrees latitude'],
    ['Delta', 'Landform at a river mouth'], ['Archipelago', 'A chain or group of islands'],
    ['Glacier', 'A slow-moving mass of ice'], ['Isthmus', 'Narrow land joining two larger land areas'],
    ['Plateau', 'Flat-topped area of high land'], ['Tributary', 'River that flows into a larger river'],
    ['Monsoon', 'Seasonal wind that brings heavy rain'], ['Latitude', 'Distance north or south of the Equator'],
  ],
  Biology: [
    ['Chlorophyll', 'Green pigment that captures light'], ['Enzyme', 'Protein that speeds up reactions'],
    ['Osmosis', 'Movement of water across a membrane'], ['Nucleus', 'Control centre of a cell'],
    ['Ribosome', 'Cell part that builds proteins'], ['Chromosome', 'Structure that carries genes'],
    ['Herbivore', 'Animal that eats only plants'], ['Predator', 'Animal that hunts other animals'],
    ['Pollination', 'Transfer of pollen between flowers'], ['Mitochondria', 'Cell parts that release energy'],
  ],
  Chemistry: [
    ['Element', 'Substance made of one type of atom'], ['Compound', 'Substance of different elements bonded together'],
    ['Acid', 'Substance with a pH below 7'], ['Alkali', 'A base that dissolves in water'],
    ['Catalyst', 'Speeds up a reaction without being used up'], ['Isotope', 'Atoms of one element with different neutron counts'],
    ['Ion', 'An atom or group of atoms with an electric charge'], ['Solvent', 'Liquid that dissolves another substance'],
    ['Oxidation', 'Loss of electrons in a reaction'], ['Mixture', 'Substances together but not chemically bonded'],
  ],
  Physics: [
    ['Velocity', 'Speed in a given direction'], ['Acceleration', 'Rate at which velocity changes'],
    ['Inertia', 'Resistance to a change in motion'], ['Momentum', 'Mass multiplied by velocity'],
    ['Voltage', 'The electrical push that drives current'], ['Current', 'Flow of electric charge'],
    ['Resistance', 'Opposition to the flow of current'], ['Refraction', 'Bending of light between materials'],
    ['Frequency', 'Number of waves passing per second'], ['Kinetic energy', 'Energy an object has because it moves'],
  ],
  Mathematics: [
    ['Prime number', 'Has exactly two factors: 1 and itself'], ['Hypotenuse', 'Longest side of a right triangle'],
    ['Median', 'Middle value of an ordered list'], ['Perimeter', 'Distance around a shape'],
    ['Diameter', 'Line across a circle through its centre'], ['Integer', 'A whole number, positive, negative or zero'],
    ['Ratio', 'Comparison of two quantities'], ['Parallel lines', 'Lines that never meet'],
    ['Factor', 'A number that divides another exactly'], ['Mean', 'Sum of values divided by how many there are'],
  ],
  'Computer Science': [
    ['Algorithm', 'Step-by-step instructions to solve a problem'], ['Variable', 'Named place that stores a value'],
    ['Loop', 'Repeats a block of code'], ['Compiler', 'Translates code into machine language'],
    ['Database', 'Organised collection of data'], ['Bug', 'An error in a program'],
    ['Browser', 'Program used to view websites'], ['Encryption', 'Scrambling data to keep it private'],
    ['Function', 'Reusable block of code'], ['Bandwidth', 'Amount of data sent per second'],
  ],
  History: [
    ['Renaissance', 'European revival of art and learning'], ['Democracy', 'Government by the people'],
    ['Empire', 'Many lands ruled by one authority'], ['Revolution', 'Sudden major change in government or society'],
    ['Archaeology', 'Study of the past through physical remains'], ['Colony', 'Territory ruled by a distant country'],
    ['Treaty', 'Formal agreement between nations'], ['Dynasty', 'Family that rules for generations'],
    ['Feudalism', 'Land held in exchange for service'], ['Industrial Revolution', 'Shift to machine-based factory production'],
  ],
};

export const PAIRS_PER_ROUND = 8;

/** Draws `count` random pairs from a pack. */
export function drawPairs(pack, count = PAIRS_PER_ROUND, rng = Math.random) {
  return [...pack].map(pair => [rng(), pair]).sort((a, b) => a[0] - b[0]).slice(0, count).map(entry => entry[1]);
}

/** Categorization Sorting: each pack has 2 or 3 bins. A card is [label, binIndex]. Each round draws 12 cards across the bins. */
export const SORT_PACKS = {
  'Living things': { bins: ['Mammal', 'Not a mammal'], cards: [
    ['Dolphin', 0], ['Bat', 0], ['Whale', 0], ['Elephant', 0], ['Kangaroo', 0], ['Platypus', 0], ['Seal', 0], ['Giraffe', 0],
    ['Penguin', 1], ['Frog', 1], ['Lizard', 1], ['Salmon', 1], ['Shark', 1], ['Ostrich', 1], ['Crocodile', 1], ['Octopus', 1]] },
  'Technology': { bins: ['Hardware', 'Software'], cards: [
    ['Keyboard', 0], ['Graphics card', 0], ['SSD', 0], ['Microphone', 0], ['Monitor', 0], ['Router', 0], ['Motherboard', 0], ['Webcam', 0],
    ['Operating system', 1], ['Web browser', 1], ['Spreadsheet app', 1], ['Video editor', 1], ['Antivirus', 1], ['Compiler', 1], ['Video game', 1], ['Text editor', 1]] },
  'Energy': { bins: ['Renewable', 'Non-renewable'], cards: [
    ['Wind', 0], ['Solar', 0], ['Hydropower', 0], ['Geothermal', 0], ['Tidal', 0], ['Biomass', 0], ['Wave power', 0], ['Biogas', 0],
    ['Coal', 1], ['Natural gas', 1], ['Oil', 1], ['Uranium', 1], ['Peat', 1], ['Lignite', 1], ['Petrol', 1], ['Kerosene', 1]] },
  'States of matter': { bins: ['Solid', 'Liquid', 'Gas'], cards: [
    ['Ice', 0], ['Iron', 0], ['Wood', 0], ['Rock', 0], ['Diamond', 0],
    ['Milk', 1], ['Mercury', 1], ['Cooking oil', 1], ['Water', 1], ['Juice', 1],
    ['Steam', 2], ['Oxygen', 2], ['Helium', 2], ['Carbon dioxide', 2], ['Neon', 2]] },
  'Prime or composite': { bins: ['Prime', 'Composite'], cards: [
    [2, 0], [3, 0], [5, 0], [7, 0], [11, 0], [13, 0], [17, 0], [19, 0],
    [4, 1], [6, 1], [8, 1], [9, 1], [10, 1], [12, 1], [15, 1], [21, 1]].map(([n, bin]) => [String(n), bin]) },
  'Shapes': { bins: ['2D shape', '3D shape'], cards: [
    ['Square', 0], ['Circle', 0], ['Triangle', 0], ['Rectangle', 0], ['Hexagon', 0], ['Pentagon', 0], ['Oval', 0], ['Rhombus', 0],
    ['Cube', 1], ['Sphere', 1], ['Cone', 1], ['Cylinder', 1], ['Pyramid', 1], ['Prism', 1], ['Cuboid', 1], ['Hemisphere', 1]] },
  'Earth features': { bins: ['Landform', 'Water body'], cards: [
    ['Mountain', 0], ['Valley', 0], ['Plateau', 0], ['Island', 0], ['Desert', 0], ['Peninsula', 0], ['Canyon', 0], ['Volcano', 0],
    ['Ocean', 1], ['River', 1], ['Lake', 1], ['Bay', 1], ['Gulf', 1], ['Strait', 1], ['Sea', 1], ['Lagoon', 1]] },
  'Vitamins and minerals': { bins: ['Vitamin', 'Mineral'], cards: [
    ['Ascorbic acid', 0], ['Retinol', 0], ['Tocopherol', 0], ['Thiamine', 0], ['Riboflavin', 0], ['Niacin', 0], ['Folic acid', 0], ['Cobalamin', 0],
    ['Calcium', 1], ['Iron', 1], ['Zinc', 1], ['Potassium', 1], ['Magnesium', 1], ['Iodine', 1], ['Sodium', 1], ['Phosphorus', 1]] },
  'Elements and compounds': { bins: ['Element', 'Compound'], cards: [
    ['Oxygen', 0], ['Gold', 0], ['Iron', 0], ['Carbon', 0], ['Hydrogen', 0], ['Helium', 0], ['Silver', 0], ['Sulfur', 0],
    ['Water', 1], ['Table salt', 1], ['Carbon dioxide', 1], ['Sugar', 1], ['Methane', 1], ['Ammonia', 1], ['Baking soda', 1], ['Hydrogen peroxide', 1]] },
};

export const SORT_CARDS_PER_ROUND = 12;

/** Draws cards spread evenly across the bins, then shuffles them. */
export function drawSortCards(pack, total = SORT_CARDS_PER_ROUND, rng = Math.random) {
  const shuffle = list => list.map(item => [rng(), item]).sort((a, b) => a[0] - b[0]).map(entry => entry[1]);
  const perBin = Math.ceil(total / pack.bins.length);
  const chosen = pack.bins.flatMap((_, bin) => shuffle(pack.cards.filter(card => card[1] === bin)).slice(0, perBin));
  return shuffle(chosen).slice(0, total);
}
