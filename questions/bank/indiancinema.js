// Built-in Indian Cinema questions.
// Written only from facts stated in the Wikipedia articles listed in `src` (text CC BY-SA 4.0).
// Box-office rankings reflect the list as fetched in December 2026 and may change.
// Each entry: { q, a (correct answer), w: [3 wrong answers], src }

const WP = 'https://en.wikipedia.org/wiki/Cinema_of_India';
const WP_HINDI = 'https://en.wikipedia.org/wiki/Hindi_cinema';
const WP_GROSS = 'https://en.wikipedia.org/wiki/List_of_highest-grossing_Indian_films';

module.exports = [
  { q: 'Which 1913 silent film is described as the first feature film made in India?', a: 'Raja Harishchandra', w: ['Alam Ara', 'Kisan Kanya', 'Kismet'], src: WP },
  { q: 'Who is considered the father of Indian cinema?', a: 'Dadasaheb Phalke', w: ['Satyajit Ray', 'Raj Kapoor', 'Ardeshir Irani'], src: WP_HINDI },
  { q: 'What was the first Indian sound film (1931)?', a: 'Alam Ara', w: ['Raja Harishchandra', 'Devdas', 'Achhut Kanya'], src: WP },
  { q: 'Who made Alam Ara, India\'s first sound film?', a: 'Ardeshir Irani', w: ['Dadasaheb Phalke', 'V. Shantaram', 'Himanshu Rai'], src: WP },
  { q: 'The word "Bollywood" blends Hollywood with which city name?', a: 'Bombay', w: ['Bangalore', 'Bhopal', 'Baroda'], src: WP_HINDI },
  { q: 'Bollywood refers specifically to films in which language?', a: 'Hindi', w: ['Marathi', 'Telugu', 'Punjabi'], src: WP_HINDI },
  { q: 'Which 1957 film was the first Indian nominee for the Best Foreign Language Film Oscar?', a: 'Mother India', w: ['Mughal-e-Azam', 'Pyaasa', 'Do Bigha Zamin'], src: WP_HINDI },
  { q: 'By how much did Mother India reportedly lose the Oscar?', a: 'A single vote', w: ['Ten votes', 'A tie-breaker', 'Half the votes'], src: WP_HINDI },
  { q: 'Mother India is a remake of which 1940 Mehboob Khan film?', a: 'Aurat', w: ['Andaz', 'Najma', 'Humayun'], src: WP_HINDI },
  { q: 'Which director made Pyaasa (1957) and Kaagaz Ke Phool (1959)?', a: 'Guru Dutt', w: ['Bimal Roy', 'Raj Kapoor', 'Mehboob Khan'], src: WP },
  { q: 'Who directed the Apu Trilogy (1955–1959)?', a: 'Satyajit Ray', w: ['Ritwik Ghatak', 'Mrinal Sen', 'Tapan Sinha'], src: WP },
  { q: 'Which 1943 film is called Indian cinema\'s first "blockbuster"?', a: 'Kismet', w: ['Mother India', 'Sholay', 'Awaara'], src: WP_HINDI },
  { q: 'Which K. Asif epic from 1960 is one of Hindi cinema\'s best-known films?', a: 'Mughal-e-Azam', w: ['Pakeezah', 'Umrao Jaan', 'Jodhaa Akbar'], src: WP_HINDI },
  { q: 'Satyajit Ray called which actor "the ultimate method actor"?', a: 'Dilip Kumar', w: ['Raj Kapoor', 'Dev Anand', 'Amitabh Bachchan'], src: WP_HINDI },
  { q: 'Which 1973 film is identified as the first masala film?', a: 'Yaadon Ki Baarat', w: ['Zanjeer', 'Sholay', 'Bobby'], src: WP },
  { q: 'Which screenwriting duo wrote the "angry young man" films Zanjeer and Deewaar?', a: 'Salim–Javed', w: ['Shankar–Jaikishan', 'Laxmikant–Pyarelal', 'Vishal–Shekhar'], src: WP },
  { q: 'Which three actors are known as the "Three Khans"?', a: 'Aamir, Shah Rukh and Salman', w: ['Saif, Shah Rukh and Salman', 'Aamir, Irrfan and Salman', 'Feroz, Sanjay and Aamir'], src: WP },
  { q: 'Who is regarded as the first female superstar of Indian cinema?', a: 'Sridevi', w: ['Madhubala', 'Hema Malini', 'Rekha'], src: WP },
  { q: 'In which city is Ramoji Film City, the largest film studio complex?', a: 'Hyderabad', w: ['Mumbai', 'Chennai', 'Kolkata'], src: WP },
  { q: 'Which industry became India\'s largest by box office in 2021?', a: 'Telugu cinema', w: ['Hindi cinema', 'Tamil cinema', 'Malayalam cinema'], src: WP },
  { q: 'The term "pan-Indian film" originated with which film industry?', a: 'Telugu cinema', w: ['Kannada cinema', 'Bengali cinema', 'Marathi cinema'], src: WP },
  { q: 'Malayalam cinema is referred to by some media outlets as…', a: 'Mollywood', w: ['Sandalwood', 'Dhollywood', 'Kollywood'], src: WP_GROSS },
  { q: 'Gujarati cinema is sometimes referred to as…', a: 'Dhollywood', w: ['Mollywood', 'Pollywood', 'Ollywood'], src: WP_GROSS },
  { q: 'In which state is Malayalam cinema based?', a: 'Kerala', w: ['Karnataka', 'Tamil Nadu', 'Goa'], src: WP_GROSS },
  { q: 'Which film tops the list of highest-grossing Indian films?', a: 'Dangal', w: ['Baahubali 2', 'RRR', 'Jawan'], src: WP_GROSS },
  { q: 'In which language was Baahubali 2: The Conclusion made?', a: 'Telugu', w: ['Tamil', 'Hindi', 'Kannada'], src: WP_GROSS },
  { q: 'KGF: Chapter 2 is a film from which language industry?', a: 'Kannada', w: ['Telugu', 'Tamil', 'Malayalam'], src: WP_GROSS },
  { q: 'Which 2024 Telugu film is titled "The Rule"?', a: 'Pushpa 2', w: ['Kalki 2898 AD', 'Devara', 'Salaar'], src: WP_GROSS },
  { q: 'Which 2009 Hindi comedy-drama is among the highest-grossing Indian films?', a: '3 Idiots', w: ['Munna Bhai M.B.B.S.', 'Lagaan', 'Taare Zameen Par'], src: WP_GROSS },
  { q: 'In 1986, India\'s annual output of 833 films made it the world\'s…', a: 'Largest film producer', w: ['Second-largest producer', 'Largest film exporter', 'Biggest box office'], src: WP },
];
