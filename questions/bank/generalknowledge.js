// Built-in General Knowledge questions (fallback when live APIs are unreachable).
// Each entry: { q, a (correct answer), w: [3 wrong answers], src? }

module.exports = [
  { q: 'How many days are there in a leap year?', a: '366', w: ['365', '364', '367'] },
  { q: 'How many sides does a hexagon have?', a: '6', w: ['5', '7', '8'] },
  { q: 'What is the largest mammal on Earth?', a: 'Blue whale', w: ['African elephant', 'Giraffe', 'Sperm whale'] },
  { q: 'Which planet is known as the Red Planet?', a: 'Mars', w: ['Venus', 'Jupiter', 'Mercury'] },
  { q: 'Who painted the Mona Lisa?', a: 'Leonardo da Vinci', w: ['Michelangelo', 'Raphael', 'Vincent van Gogh'] },
  { q: 'What is the hardest natural substance?', a: 'Diamond', w: ['Quartz', 'Granite', 'Iron'] },
  { q: 'How many players are on the field for one side in a soccer match?', a: '11', w: ['10', '9', '12'] },
  { q: 'Who wrote "Romeo and Juliet"?', a: 'William Shakespeare', w: ['Charles Dickens', 'Christopher Marlowe', 'Jane Austen'] },
  { q: 'What is the main language spoken in Brazil?', a: 'Portuguese', w: ['Spanish', 'French', 'Italian'] },
  { q: 'How many continents are there on Earth?', a: '7', w: ['5', '6', '8'] },
  { q: 'What is the freezing point of water in degrees Fahrenheit?', a: '32°F', w: ['0°F', '100°F', '212°F'] },
  { q: 'Which instrument has 88 keys on a standard model?', a: 'Piano', w: ['Organ', 'Harpsichord', 'Accordion'] },
  { q: 'What colour do you get by mixing blue and yellow paint?', a: 'Green', w: ['Purple', 'Orange', 'Brown'] },
  { q: 'Which is the longest bone in the human body?', a: 'Femur', w: ['Tibia', 'Humerus', 'Spine'] },
  { q: 'In which country did the Olympic Games originate?', a: 'Greece', w: ['Italy', 'Egypt', 'France'] },
  { q: 'What is the currency of Japan?', a: 'Yen', w: ['Won', 'Yuan', 'Ringgit'] },
  { q: 'Who is the author of the Harry Potter books?', a: 'J. K. Rowling', w: ['J. R. R. Tolkien', 'Roald Dahl', 'C. S. Lewis'] },
  { q: 'How many minutes are there in a full day?', a: '1,440', w: ['1,200', '1,000', '3,600'] },
  { q: 'Which gas do plants absorb from the air for photosynthesis?', a: 'Carbon dioxide', w: ['Oxygen', 'Nitrogen', 'Hydrogen'] },
  { q: 'What is the tallest animal in the world?', a: 'Giraffe', w: ['Elephant', 'Ostrich', 'Moose'] },
  { q: 'Which ocean is the largest?', a: 'Pacific Ocean', w: ['Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean'] },
  { q: 'How many strings does a standard guitar have?', a: '6', w: ['4', '5', '7'] },
];
