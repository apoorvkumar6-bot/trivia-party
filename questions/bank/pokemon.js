// Built-in Pokémon questions.
// Written only from facts stated in the Wikipedia articles listed in `src` (text CC BY-SA 4.0).
// Each entry: { q, a (correct answer), w: [3 wrong answers], src }

const WP = 'https://en.wikipedia.org/wiki/Pok%C3%A9mon';
const WP_VG = 'https://en.wikipedia.org/wiki/Pok%C3%A9mon_(video_game_series)';
const WP_PIKA = 'https://en.wikipedia.org/wiki/Pikachu';

module.exports = [
  { q: 'Who conceived the main idea behind Pokémon?', a: 'Satoshi Tajiri', w: ['Shigeru Miyamoto', 'Masahiro Sakurai', 'Hideo Kojima'], src: WP },
  { q: 'What does "Pokémon" stand for, from its original Japanese title?', a: 'Pocket Monsters', w: ['Power Monsters', 'Portable Monsters', 'Poke Mons'], src: WP },
  { q: 'Which company developed the original Pokémon games?', a: 'Game Freak', w: ['HAL Laboratory', 'Intelligent Systems', 'Rare'], src: WP },
  { q: 'On which console were the first Pokémon games released in 1996?', a: 'Game Boy', w: ['Super Nintendo', 'Nintendo 64', 'Game Boy Advance'], src: WP },
  { q: 'What were the first Pokémon games called in Japan?', a: 'Red and Green', w: ['Red and Blue', 'Gold and Silver', 'Ruby and Sapphire'], src: WP },
  { q: 'What name was the game first going to have, but could not be trademarked?', a: 'Capsule Monsters', w: ['Pocket Beasts', 'Monster Hunters', 'Gacha Monsters'], src: WP },
  { q: 'How many Pokémon species featured in the original pair of games?', a: '151', w: ['100', '150', '251'], src: WP },
  { q: 'As of early 2026, how many Pokémon species had been introduced?', a: '1,025', w: ['898', '1,008', '1,151'], src: WP },
  { q: 'Which three companies jointly own The Pokémon Company?', a: 'Nintendo, Creatures, Game Freak', w: ['Nintendo, Sega, Bandai', 'Sony, Nintendo, Game Freak', 'Nintendo, Capcom, Creatures'], src: WP },
  { q: 'What was the worldwide Pokémon craze of 1998–2000 dubbed?', a: 'Pokémania', w: ['Pokéfever', 'Pikamania', 'Monster Boom'], src: WP },
  { q: 'Which company developed Pokémon Go, released in 2016?', a: 'Niantic', w: ['Game Freak', 'Supercell', 'Rovio'], src: WP },
  { q: 'What happens to Pokémon that lose a battle?', a: 'They faint', w: ['They die', 'They run away', 'They evolve'], src: WP },
  { q: 'Pokémon is estimated to be the world\'s highest-grossing what?', a: 'Media franchise', w: ['Toy line', 'Anime series', 'Card game'], src: WP },
  { q: 'Who helped Satoshi Tajiri create the Pokémon series?', a: 'Ken Sugimori', w: ['Junichi Masuda', 'Satoru Iwata', 'Koji Kondo'], src: WP_VG },
  { q: 'How many Pokémon types does the series use?', a: '18', w: ['15', '12', '20'], src: WP_VG },
  { q: 'What is the maximum number of Pokémon in a player\'s active party?', a: 'Six', w: ['Four', 'Five', 'Eight'], src: WP_VG },
  { q: 'What is the fictional encyclopedia of all Pokémon species called?', a: 'Pokédex', w: ['Pokégear', 'PokéNav', 'Pokétch'], src: WP_VG },
  { q: 'After earning eight Gym Badges, whom can a player challenge?', a: 'The Elite Four', w: ['Team Rocket', 'The Gym Masters', 'The Frontier Brains'], src: WP_VG },
  { q: 'Which Pokémon is the franchise\'s mascot?', a: 'Pikachu', w: ['Eevee', 'Charmander', 'Jigglypuff'], src: WP_PIKA },
  { q: 'Who created Pikachu?', a: 'Atsuko Nishida', w: ['Ken Sugimori', 'Satoshi Tajiri', 'Junichi Masuda'], src: WP_PIKA },
  { q: 'What type is Pikachu?', a: 'Electric', w: ['Normal', 'Fairy', 'Psychic'], src: WP_PIKA },
  { q: 'Which item makes Pikachu evolve into Raichu?', a: 'Thunder Stone', w: ['Moon Stone', 'Fire Stone', 'Shiny Stone'], src: WP_PIKA },
  { q: 'What is the name of Pikachu\'s pre-evolution, added in Gold and Silver?', a: 'Pichu', w: ['Plusle', 'Minun', 'Pachirisu'], src: WP_PIKA },
  { q: 'Which voice actress has voiced Pikachu in most appearances?', a: 'Ikue Otani', w: ['Rica Matsumoto', 'Megumi Hayashibara', 'Veronica Taylor'], src: WP_PIKA },
  { q: 'Pikachu was chosen as the anime\'s mascot over which Pokémon?', a: 'Clefairy', w: ['Jigglypuff', 'Meowth', 'Togepi'], src: WP_PIKA },
  { q: 'Pikachu\'s name combines "pika" (a sparkle) with "chu", which means…', a: 'A mouse\'s squeak', w: ['Lightning', 'Small', 'Yellow'], src: WP_PIKA },
  { q: 'Pikachu is often called the Japanese counterpart to which character?', a: 'Mickey Mouse', w: ['Bugs Bunny', 'Hello Kitty', 'Snoopy'], src: WP_PIKA },
];
