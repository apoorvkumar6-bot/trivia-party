// Built-in Geography questions (fallback when live APIs are unreachable).
// Each entry: { q, a (correct answer), w: [3 wrong answers], src? }

module.exports = [
  { q: 'What is the longest river in South America?', a: 'Amazon', w: ['Paraná', 'Orinoco', 'São Francisco'] },
  { q: 'What is the highest mountain above sea level?', a: 'Mount Everest', w: ['K2', 'Kangchenjunga', 'Mont Blanc'] },
  { q: 'Which is the largest hot desert in the world?', a: 'Sahara', w: ['Gobi', 'Kalahari', 'Arabian Desert'] },
  { q: 'Which country has the largest land area?', a: 'Russia', w: ['Canada', 'China', 'United States'] },
  { q: 'Which is the smallest country in the world by area?', a: 'Vatican City', w: ['Monaco', 'San Marino', 'Liechtenstein'] },
  { q: 'On which continent is Egypt located?', a: 'Africa', w: ['Asia', 'Europe', 'Oceania'] },
  { q: 'Which river flows through Paris?', a: 'Seine', w: ['Loire', 'Rhône', 'Thames'] },
  { q: 'What is the largest island in the world?', a: 'Greenland', w: ['New Guinea', 'Borneo', 'Madagascar'] },
  { q: 'Which mountain range separates Europe from Asia in Russia?', a: 'Ural Mountains', w: ['Caucasus', 'Alps', 'Carpathians'] },
  { q: 'Which country is home to the Great Barrier Reef?', a: 'Australia', w: ['Indonesia', 'Philippines', 'Fiji'] },
  { q: 'Which US state is the largest by area?', a: 'Alaska', w: ['Texas', 'California', 'Montana'] },
  { q: 'Which strait separates Spain from Morocco?', a: 'Strait of Gibraltar', w: ['Bosporus', 'Strait of Hormuz', 'Strait of Dover'] },
  { q: 'What is the deepest known point in Earth\'s oceans?', a: 'Challenger Deep', w: ['Puerto Rico Trench', 'Java Trench', 'Tonga Deep'] },
  { q: 'Which country has the most people, according to the UN since 2023?', a: 'India', w: ['China', 'United States', 'Indonesia'] },
  { q: 'Which lake is the largest freshwater lake by surface area?', a: 'Lake Superior', w: ['Lake Victoria', 'Lake Baikal', 'Lake Michigan'] },
  { q: 'The Andes mountain range is on which continent?', a: 'South America', w: ['North America', 'Asia', 'Africa'] },
  { q: 'Which two countries share the longest international border?', a: 'Canada and USA', w: ['Russia and China', 'Argentina and Chile', 'India and Bangladesh'] },
  { q: 'Which river is considered holy in Hinduism and flows into the Bay of Bengal?', a: 'Ganges', w: ['Indus', 'Narmada', 'Godavari'] },
  { q: 'Mount Kilimanjaro is in which country?', a: 'Tanzania', w: ['Kenya', 'Uganda', 'Ethiopia'] },
  { q: 'Which sea is so salty that people easily float in it?', a: 'Dead Sea', w: ['Red Sea', 'Black Sea', 'Caspian Sea'] },
];
