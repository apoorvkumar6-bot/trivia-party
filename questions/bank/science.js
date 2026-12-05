// Built-in Science questions (fallback when live APIs are unreachable).
// Each entry: { q, a (correct answer), w: [3 wrong answers], src? }

module.exports = [
  { q: 'What is the chemical symbol for gold?', a: 'Au', w: ['Ag', 'Go', 'Gd'] },
  { q: 'What is the chemical formula for water?', a: 'H2O', w: ['CO2', 'H2O2', 'O2'] },
  { q: 'Which part of the cell is known as its powerhouse?', a: 'Mitochondrion', w: ['Nucleus', 'Ribosome', 'Golgi apparatus'] },
  { q: 'What is the approximate speed of light in a vacuum?', a: '300,000 km/s', w: ['30,000 km/s', '3,000 km/s', '3 million km/s'] },
  { q: 'What gas makes up most of Earth\'s atmosphere?', a: 'Nitrogen', w: ['Oxygen', 'Carbon dioxide', 'Argon'] },
  { q: 'What is the atomic number of carbon?', a: '6', w: ['12', '8', '4'] },
  { q: 'How many bones are in the adult human body?', a: '206', w: ['212', '198', '220'] },
  { q: 'Who proposed the theory of general relativity?', a: 'Albert Einstein', w: ['Isaac Newton', 'Niels Bohr', 'Max Planck'] },
  { q: 'What is the SI unit of force?', a: 'Newton', w: ['Joule', 'Watt', 'Pascal'] },
  { q: 'Which blood cells carry oxygen around the body?', a: 'Red blood cells', w: ['White blood cells', 'Platelets', 'Plasma cells'] },
  { q: 'What is the pH of pure water at 25 °C?', a: '7', w: ['0', '5', '14'] },
  { q: 'Which element has the chemical symbol Fe?', a: 'Iron', w: ['Fluorine', 'Francium', 'Lead'] },
  { q: 'What is the most abundant element in the universe?', a: 'Hydrogen', w: ['Helium', 'Oxygen', 'Carbon'] },
  { q: 'Who is known for the theory of evolution by natural selection?', a: 'Charles Darwin', w: ['Gregor Mendel', 'Louis Pasteur', 'Alfred Nobel'] },
  { q: 'What is the boiling point of water at sea level in Celsius?', a: '100 °C', w: ['90 °C', '110 °C', '212 °C'] },
  { q: 'Which organ in the human body produces insulin?', a: 'Pancreas', w: ['Liver', 'Kidney', 'Spleen'] },
  { q: 'DNA has the shape of a…', a: 'Double helix', w: ['Single strand', 'Triple helix', 'Flat ring'] },
  { q: 'Which noble gas is used in bright red advertising signs?', a: 'Neon', w: ['Argon', 'Xenon', 'Krypton'] },
  { q: 'Who discovered penicillin in 1928?', a: 'Alexander Fleming', w: ['Louis Pasteur', 'Joseph Lister', 'Edward Jenner'] },
  { q: 'What is the largest organ of the human body?', a: 'Skin', w: ['Liver', 'Lungs', 'Brain'] },
];
