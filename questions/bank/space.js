// Built-in Space & Astronomy questions (fallback when live APIs are unreachable).
// Each entry: { q, a (correct answer), w: [3 wrong answers], src? }

module.exports = [
  { q: 'Which is the largest planet in our Solar System?', a: 'Jupiter', w: ['Saturn', 'Neptune', 'Uranus'] },
  { q: 'Which planet is closest to the Sun?', a: 'Mercury', w: ['Venus', 'Mars', 'Earth'] },
  { q: 'Which planet is the hottest in the Solar System?', a: 'Venus', w: ['Mercury', 'Mars', 'Jupiter'] },
  { q: 'Who was the first human to travel into space?', a: 'Yuri Gagarin', w: ['Alan Shepard', 'Neil Armstrong', 'John Glenn'] },
  { q: 'What is the name of the galaxy that contains our Solar System?', a: 'Milky Way', w: ['Andromeda', 'Triangulum', 'Sombrero'] },
  { q: 'Which planet is famous for its prominent ring system?', a: 'Saturn', w: ['Mars', 'Mercury', 'Venus'] },
  { q: 'In what year was Pluto reclassified as a dwarf planet?', a: '2006', w: ['1999', '2010', '2001'] },
  { q: 'What is the largest moon of Saturn?', a: 'Titan', w: ['Enceladus', 'Ganymede', 'Europa'] },
  { q: 'Which Apollo mission first landed humans on the Moon?', a: 'Apollo 11', w: ['Apollo 13', 'Apollo 8', 'Apollo 12'] },
  { q: 'What is the name of the first artificial satellite, launched in 1957?', a: 'Sputnik 1', w: ['Explorer 1', 'Vostok 1', 'Telstar'] },
  { q: 'What is the closest star to Earth after the Sun?', a: 'Proxima Centauri', w: ['Sirius', 'Betelgeuse', 'Polaris'] },
  { q: 'Which space telescope launched in 2021 observes mainly in infrared?', a: 'James Webb', w: ['Hubble', 'Kepler', 'Spitzer'] },
  { q: 'What is the Great Red Spot on Jupiter?', a: 'A giant storm', w: ['A volcano', 'A crater', 'An ocean'] },
  { q: 'Roughly how long does sunlight take to reach Earth?', a: 'About 8 minutes', w: ['About 8 seconds', 'About 1 hour', 'About 1 day'] },
  { q: 'Which planet rotates on its side, with an extreme axial tilt?', a: 'Uranus', w: ['Neptune', 'Saturn', 'Mars'] },
  { q: 'What is the largest volcano known in the Solar System?', a: 'Olympus Mons', w: ['Mauna Kea', 'Mount Etna', 'Maxwell Montes'] },
  { q: 'How many planets are in our Solar System?', a: '8', w: ['9', '7', '10'] },
  { q: 'What do we call a star that suddenly explodes and becomes very bright?', a: 'Supernova', w: ['Pulsar', 'Quasar', 'Red giant'] },
  { q: 'Which planet has the moons Phobos and Deimos?', a: 'Mars', w: ['Jupiter', 'Neptune', 'Venus'] },
  { q: 'Which Indian mission landed near the Moon\'s south pole in 2023?', a: 'Chandrayaan-3', w: ['Mangalyaan', 'Chandrayaan-1', 'Aditya-L1'] },
];
