// Built-in Movies & TV questions (fallback when live APIs are unreachable).
// Each entry: { q, a (correct answer), w: [3 wrong answers], src? }

module.exports = [
  { q: 'Who directed "Jurassic Park" (1993)?', a: 'Steven Spielberg', w: ['James Cameron', 'George Lucas', 'Ridley Scott'] },
  { q: 'Which film won the first Academy Award for Best Animated Feature?', a: 'Shrek', w: ['Toy Story', 'Monsters, Inc.', 'Finding Nemo'] },
  { q: 'What is the name of the wizarding school in Harry Potter?', a: 'Hogwarts', w: ['Durmstrang', 'Beauxbatons', 'Ilvermorny'] },
  { q: 'Which TV series features the families Stark and Lannister?', a: 'Game of Thrones', w: ['The Witcher', 'Vikings', 'The Last Kingdom'] },
  { q: 'In "The Lion King", what is the name of Simba\'s father?', a: 'Mufasa', w: ['Scar', 'Rafiki', 'Zazu'] },
  { q: 'Who played Jack Dawson in "Titanic" (1997)?', a: 'Leonardo DiCaprio', w: ['Brad Pitt', 'Matt Damon', 'Johnny Depp'] },
  { q: 'Walter White is the main character of which TV series?', a: 'Breaking Bad', w: ['Better Call Saul', 'Ozark', 'The Wire'] },
  { q: 'Which studio made "Toy Story", the first fully computer-animated feature?', a: 'Pixar', w: ['DreamWorks', 'Blue Sky', 'Illumination'] },
  { q: 'Who directed "Inception" (2010)?', a: 'Christopher Nolan', w: ['Denis Villeneuve', 'David Fincher', 'Quentin Tarantino'] },
  { q: 'Which 1939 film features Dorothy, Toto and the Yellow Brick Road?', a: 'The Wizard of Oz', w: ['Gone with the Wind', 'Peter Pan', 'Alice in Wonderland'] },
  { q: 'In "The Office" (US), which company does Michael Scott work for?', a: 'Dunder Mifflin', w: ['Initech', 'Sterling Cooper', 'Wernham Hogg'] },
  { q: 'Which actor plays Iron Man in the Marvel Cinematic Universe?', a: 'Robert Downey Jr.', w: ['Chris Evans', 'Chris Hemsworth', 'Mark Ruffalo'] },
  { q: 'Which Netflix series is set in the town of Hawkins, Indiana?', a: 'Stranger Things', w: ['Dark', 'The OA', 'Wednesday'] },
  { q: 'Which film features the line "May the Force be with you"?', a: 'Star Wars', w: ['Star Trek', 'Dune', 'Avatar'] },
  { q: 'What is the name of the cowboy toy in "Toy Story"?', a: 'Woody', w: ['Buzz', 'Jessie', 'Bullseye'] },
  { q: 'Who directed "Pulp Fiction" (1994)?', a: 'Quentin Tarantino', w: ['Martin Scorsese', 'Guy Ritchie', 'Coen brothers'] },
  { q: 'Which animated family lives at 742 Evergreen Terrace?', a: 'The Simpsons', w: ['The Griffins', 'The Belchers', 'The Smiths'] },
  { q: 'Which film won the Best Picture Oscar for 2019, the first non-English winner?', a: 'Parasite', w: ['Roma', '1917', 'Joker'] },
  { q: 'Who plays Hermione Granger in the Harry Potter films?', a: 'Emma Watson', w: ['Emma Stone', 'Bonnie Wright', 'Evanna Lynch'] },
  { q: 'Which series follows the British Crawley family and their servants?', a: 'Downton Abbey', w: ['Bridgerton', 'The Crown', 'Peaky Blinders'] },
];
