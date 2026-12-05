// Built-in Friends (TV series) questions.
// Written only from facts stated in the Wikipedia articles listed in `src` (text CC BY-SA 4.0).
// Each entry: { q, a (correct answer), w: [3 wrong answers], src }

const WP = 'https://en.wikipedia.org/wiki/Friends';
const WP_CHARS = 'https://en.wikipedia.org/wiki/List_of_Friends_and_Joey_characters';

module.exports = [
  { q: 'Who created Friends?', a: 'David Crane and Marta Kauffman', w: ['Larry David and Jerry Seinfeld', 'Chuck Lorre and Bill Prady', 'Greg Daniels and Mike Schur'], src: WP },
  { q: 'On which network did Friends originally air?', a: 'NBC', w: ['CBS', 'ABC', 'Fox'], src: WP },
  { q: 'In what year did Friends premiere?', a: '1994', w: ['1992', '1996', '1990'], src: WP },
  { q: 'How many seasons did Friends run?', a: '10', w: ['8', '9', '12'], src: WP },
  { q: 'What was the working title of Friends during development?', a: 'Insomnia Cafe', w: ['Central Perk', 'Coffee Talk', 'Manhattan Nights'], src: WP },
  { q: 'In which city is Friends set?', a: 'New York City', w: ['Chicago', 'Boston', 'Los Angeles'], src: WP },
  { q: 'Who performs the Friends theme song "I\'ll Be There for You"?', a: 'The Rembrandts', w: ['Hootie & the Blowfish', 'The Goo Goo Dolls', 'Matchbox Twenty'], src: WP },
  { q: 'What is the name of the coffee house where Rachel first works as a waitress?', a: 'Central Perk', w: ['Java Joe\'s', 'The Daily Grind', 'Moondance Diner'], src: WP },
  { q: 'Which actor plays Chandler Bing?', a: 'Matthew Perry', w: ['Matt LeBlanc', 'David Schwimmer', 'Paul Rudd'], src: WP },
  { q: 'Which actress plays Phoebe Buffay?', a: 'Lisa Kudrow', w: ['Courteney Cox', 'Jennifer Aniston', 'Helen Hunt'], src: WP },
  { q: 'What is Ross Geller\'s profession?', a: 'Paleontologist', w: ['Archaeologist', 'Geologist', 'Biologist'], src: WP },
  { q: 'What is Monica Geller\'s profession?', a: 'Chef', w: ['Masseuse', 'Fashion buyer', 'Interior designer'], src: WP },
  { q: 'Which doctor does Joey play on "Days of Our Lives"?', a: 'Dr. Drake Ramoray', w: ['Dr. Doug Ross', 'Dr. Derek Shepherd', 'Dr. Gregory House'], src: WP },
  { q: 'What is Joey Tribbiani\'s famous catchphrase?', a: 'How you doin\'?', w: ['Could I BE any more…', 'We were on a break!', 'Oh. My. God.'], src: WP },
  { q: 'What is the name of Phoebe\'s identical twin sister?', a: 'Ursula', w: ['Ursella', 'Frances', 'Leslie'], src: WP },
  { q: 'Whom does Phoebe marry in season 10?', a: 'Mike Hannigan', w: ['David', 'Gary', 'Duncan'], src: WP },
  { q: 'Which actor plays Monica\'s older boyfriend Richard Burke?', a: 'Tom Selleck', w: ['Bruce Willis', 'Alec Baldwin', 'Burt Reynolds'], src: WP },
  { q: 'In which city do Monica and Chandler start dating, in the season 4 finale?', a: 'London', w: ['Las Vegas', 'Paris', 'Barbados'], src: WP },
  { q: 'What is the name of Ross and Rachel\'s daughter?', a: 'Emma', w: ['Erica', 'Emily', 'Ella'], src: WP },
  { q: 'To which city is Chandler transferred in season 9 before he quits his job?', a: 'Tulsa', w: ['Omaha', 'Wichita', 'Dallas'], src: WP },
  { q: 'Where does Ross become a tenured professor?', a: 'New York University', w: ['Columbia University', 'Yale University', 'Cornell University'], src: WP },
  { q: 'Whom does Rachel leave at the altar in the very first episode?', a: 'Barry Farber', w: ['Paolo', 'Joshua', 'Tag Jones'], src: WP_CHARS },
  { q: 'What are the names of the twins Monica and Chandler adopt?', a: 'Erica and Jack', w: ['Emma and Ben', 'Lily and Frank', 'Chloe and Sam'], src: WP_CHARS },
  { q: 'In season 10, Rachel is offered a job in Paris with which company?', a: 'Louis Vuitton', w: ['Chanel', 'Gucci', 'Prada'], src: WP_CHARS },
  { q: 'Which actor plays Gunther, the Central Perk manager?', a: 'James Michael Tyler', w: ['Paul Rudd', 'Elliott Gould', 'Hank Azaria'], src: WP_CHARS },
  { q: 'Which actress plays Chandler\'s on-off girlfriend Janice?', a: 'Maggie Wheeler', w: ['Jane Sibbett', 'Helen Baxendale', 'Christina Applegate'], src: WP_CHARS },
  { q: 'Which actress plays Rachel\'s sister Jill?', a: 'Reese Witherspoon', w: ['Christina Applegate', 'Brooke Shields', 'Winona Ryder'], src: WP_CHARS },
  { q: 'What was each main cast member paid per episode in seasons 9 and 10?', a: '$1 million', w: ['$500,000', '$750,000', '$2 million'], src: WP_CHARS },
  { q: 'What was the name of the Friends spin-off series that ran 2004–2006?', a: 'Joey', w: ['Chandler & Monica', 'Central Perk', 'Ross & Rachel'], src: WP },
  { q: 'About how many U.S. viewers watched the Friends finale in 2004?', a: '52.5 million', w: ['22 million', '35 million', '75 million'], src: WP },
];
