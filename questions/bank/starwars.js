// Built-in Star Wars questions.
// Written only from facts stated in the Wikipedia articles listed in `src` (text CC BY-SA 4.0).
// Each entry: { q, a (correct answer), w: [3 wrong answers], src }

const WP = 'https://en.wikipedia.org/wiki/Star_Wars';
const WP_CHARS = 'https://en.wikipedia.org/wiki/Lists_of_Star_Wars_characters';

module.exports = [
  { q: 'Who created the Star Wars franchise?', a: 'George Lucas', w: ['Steven Spielberg', 'Gene Roddenberry', 'J. J. Abrams'], src: WP },
  { q: 'In what year was the first Star Wars film released?', a: '1977', w: ['1975', '1980', '1979'], src: WP },
  { q: 'The original 1977 Star Wars film was later retitled Episode IV:…', a: 'A New Hope', w: ['The Phantom Menace', 'Return of the Jedi', 'The Force Awakens'], src: WP },
  { q: 'Which company owns the Star Wars franchise?', a: 'Lucasfilm', w: ['Pixar', 'Paramount', 'Amblin'], src: WP },
  { q: 'In what year did George Lucas sell Lucasfilm to Disney?', a: '2012', w: ['2009', '2015', '2006'], src: WP },
  { q: 'Which Star Wars film was released in 1980?', a: 'The Empire Strikes Back', w: ['Return of the Jedi', 'A New Hope', 'Attack of the Clones'], src: WP },
  { q: 'In what year was Return of the Jedi released?', a: '1983', w: ['1981', '1985', '1986'], src: WP },
  { q: 'Which film began the prequel trilogy in 1999?', a: 'The Phantom Menace', w: ['Attack of the Clones', 'Revenge of the Sith', 'Rogue One'], src: WP },
  { q: 'Which is the final film of the prequel trilogy (2005)?', a: 'Revenge of the Sith', w: ['Attack of the Clones', 'The Last Jedi', 'Return of the Jedi'], src: WP },
  { q: 'Which film opened the sequel trilogy in 2015?', a: 'The Force Awakens', w: ['The Last Jedi', 'The Rise of Skywalker', 'Solo'], src: WP },
  { q: 'What is the final film of the nine-film Skywalker Saga?', a: 'The Rise of Skywalker', w: ['The Last Jedi', 'Return of the Jedi', 'Revenge of the Sith'], src: WP },
  { q: 'Which spin-off film was released in 2016?', a: 'Rogue One', w: ['Solo', 'The Clone Wars', 'Andor'], src: WP },
  { q: 'Who directed The Empire Strikes Back?', a: 'Irvin Kershner', w: ['Richard Marquand', 'George Lucas', 'Ron Howard'], src: WP },
  { q: 'Who directed The Last Jedi?', a: 'Rian Johnson', w: ['J. J. Abrams', 'Gareth Edwards', 'Jon Favreau'], src: WP },
  { q: 'Who composed the music for the nine episodic Star Wars films?', a: 'John Williams', w: ['Hans Zimmer', 'Michael Giacchino', 'Ludwig Göransson'], src: WP },
  { q: 'Which actor played Luke Skywalker in the original trilogy?', a: 'Mark Hamill', w: ['Harrison Ford', 'Hayden Christensen', 'Ewan McGregor'], src: WP },
  { q: 'Who provided the voice of Darth Vader in the original trilogy?', a: 'James Earl Jones', w: ['Morgan Freeman', 'Ian McDiarmid', 'Christopher Lee'], src: WP },
  { q: 'Which actor played Kylo Ren in the sequel trilogy?', a: 'Adam Driver', w: ['Oscar Isaac', 'John Boyega', 'Domhnall Gleeson'], src: WP },
  { q: 'Which character is also known as Darth Sidious?', a: 'Palpatine', w: ['Count Dooku', 'Darth Maul', 'Anakin Skywalker'], src: WP_CHARS },
  { q: 'Count Dooku goes by which Sith name?', a: 'Darth Tyranus', w: ['Darth Plagueis', 'Darth Bane', 'Darth Revan'], src: WP_CHARS },
  { q: 'What is the real name of Kylo Ren?', a: 'Ben Solo', w: ['Ben Skywalker', 'Jacen Solo', 'Kyle Organa'], src: WP_CHARS },
  { q: 'How many Sith Lords are there meant to be at one time?', a: 'Two', w: ['One', 'Three', 'Twelve'], src: WP },
  { q: 'What is a lightsaber\'s blade described as?', a: 'Retractable blade of plasma', w: ['Laser-sharpened steel', 'Crystal shard', 'Beam of pure light'], src: WP },
  { q: 'What are the Death Stars described as?', a: 'Moon-sized space stations', w: ['Planet-sized warships', 'Orbital shipyards', 'Asteroid fortresses'], src: WP },
  { q: 'Which crime syndicate dominates the outer reaches of the galaxy?', a: 'Hutt cartel', w: ['Black Sun', 'Crimson Dawn', 'Pyke Syndicate'], src: WP },
  { q: 'Which actor played Han Solo in the original trilogy?', a: 'Harrison Ford', w: ['Mark Hamill', 'Alden Ehrenreich', 'Billy Dee Williams'], src: WP },
  { q: 'Which actress played Princess Leia in the original trilogy?', a: 'Carrie Fisher', w: ['Natalie Portman', 'Daisy Ridley', 'Sigourney Weaver'], src: WP },
  { q: 'What name was given to the old Expanded Universe after it was declared non-canon?', a: 'Star Wars Legends', w: ['Star Wars Classic', 'Star Wars Infinities', 'Star Wars Archive'], src: WP_CHARS },
  { q: 'Which live-action series premiered on Disney+ in November 2019?', a: 'The Mandalorian', w: ['Andor', 'Ahsoka', 'The Book of Boba Fett'], src: WP },
  { q: 'Which Star Wars film series is the franchise\'s nine-film main saga?', a: 'The Skywalker Saga', w: ['The Jedi Chronicles', 'The Galactic Saga', 'The Solo Saga'], src: WP },
];
