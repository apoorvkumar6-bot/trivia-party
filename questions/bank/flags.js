// Built-in Flags & Capitals questions (fallback when live APIs are unreachable).
// Flag questions describe the flag in words; nothing relies on images.
// Each entry: { q, a (correct answer), w: [3 wrong answers], src? }

module.exports = [
  { q: 'What is the capital of Australia?', a: 'Canberra', w: ['Sydney', 'Melbourne', 'Perth'] },
  { q: 'What is the capital of Canada?', a: 'Ottawa', w: ['Toronto', 'Montreal', 'Vancouver'] },
  { q: 'What is the capital of Japan?', a: 'Tokyo', w: ['Kyoto', 'Osaka', 'Yokohama'] },
  { q: 'What is the capital of Brazil?', a: 'Brasília', w: ['Rio de Janeiro', 'São Paulo', 'Salvador'] },
  { q: 'What is the capital of Turkey?', a: 'Ankara', w: ['Istanbul', 'Izmir', 'Bursa'] },
  { q: 'What is the capital of Egypt?', a: 'Cairo', w: ['Alexandria', 'Giza', 'Luxor'] },
  { q: 'What is the capital of South Korea?', a: 'Seoul', w: ['Busan', 'Pyongyang', 'Incheon'] },
  { q: 'What is the capital of Kenya?', a: 'Nairobi', w: ['Mombasa', 'Kampala', 'Addis Ababa'] },
  { q: 'What is the capital of Argentina?', a: 'Buenos Aires', w: ['Santiago', 'Montevideo', 'Córdoba'] },
  { q: 'What is the capital of New Zealand?', a: 'Wellington', w: ['Auckland', 'Christchurch', 'Hamilton'] },
  { q: 'What is the capital of Switzerland?', a: 'Bern', w: ['Zurich', 'Geneva', 'Basel'] },
  { q: 'What is the capital of Nigeria?', a: 'Abuja', w: ['Lagos', 'Kano', 'Ibadan'] },
  { q: 'Which country\'s flag is a red circle on a white background?', a: 'Japan', w: ['Bangladesh', 'South Korea', 'Palau'] },
  { q: 'Which country\'s flag features a red maple leaf?', a: 'Canada', w: ['Switzerland', 'Austria', 'Peru'] },
  { q: 'Which country\'s flag has a blue wheel called the Ashoka Chakra?', a: 'India', w: ['Sri Lanka', 'Nepal', 'Bangladesh'] },
  { q: 'Which country\'s flag is a white cross on a red background?', a: 'Switzerland', w: ['Denmark', 'Norway', 'England'] },
  { q: 'Which country has the only national flag that is not a rectangle?', a: 'Nepal', w: ['Bhutan', 'Switzerland', 'Vatican City'] },
  { q: 'Which country\'s flag shows a cedar tree?', a: 'Lebanon', w: ['Cyprus', 'Canada', 'Israel'] },
  { q: 'The Union Jack appears on the flag of which of these countries?', a: 'Australia', w: ['Canada', 'South Africa', 'Ireland'] },
  { q: 'What is the capital of Vietnam?', a: 'Hanoi', w: ['Ho Chi Minh City', 'Da Nang', 'Hue'] },
];
