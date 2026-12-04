// Fetches questions from online sources and falls back to the built-in bank.
// Every question is normalized to: { key, q, a, w: [3], exp?, src? }

const bank = require('./bank');

const TIMEOUT_MS = Number(process.env.FETCH_TIMEOUT_MS || 4000);
const OFFLINE = process.env.TRIVIA_OFFLINE === '1'; // force built-in bank (tests)

const CATEGORIES = [
  { id: 'mcu', name: 'Marvel Cinematic Universe', emoji: '🦸' },
  { id: 'harrypotter', name: 'Harry Potter', emoji: '⚡' },
  { id: 'demonslayer', name: 'Demon Slayer', emoji: '🗡️' },
  { id: 'aot', name: 'Attack on Titan', emoji: '🧱' },
  { id: 'ophthalmology', name: 'Ophthalmology', emoji: '👁️' },
  { id: 'food', name: 'Food', emoji: '🍕' },
];

async function getJson(url) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { 'User-Agent': 'trivia-party-game/1.0' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const keyOf = (q) => clean(q).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80);

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function valid(item) {
  if (!item || !item.q || !item.a || !Array.isArray(item.w) || item.w.length !== 3) return false;
  const all = [item.a, ...item.w].map((x) => clean(x).toLowerCase());
  if (all.some((x) => !x) || new Set(all).size !== 4) return false;
  return true;
}

// ---------- The Trivia API (MCU, Harry Potter, Food) ----------
async function fromTheTriviaApi(params, limit) {
  const url = `https://the-trivia-api.com/v2/questions?limit=${Math.min(limit, 50)}&${params}`;
  const data = await getJson(url);
  return (Array.isArray(data) ? data : [])
    .filter((d) => (d.type || 'text_choice') === 'text_choice')
    .map((d) => ({
      q: clean(d.question && d.question.text),
      a: clean(d.correctAnswer),
      w: (d.incorrectAnswers || []).slice(0, 3).map(clean),
      src: 'The Trivia API',
    }));
}

// ---------- Open Trivia DB (Attack on Titan matches from Anime & Manga) ----------
async function fromOpenTdbAot() {
  const data = await getJson('https://opentdb.com/api.php?amount=50&category=31&type=multiple&encode=url3986');
  if (data.response_code !== 0) return [];
  const dec = (s) => decodeURIComponent(s);
  return data.results
    .map((r) => ({ q: dec(r.question), a: dec(r.correct_answer), w: r.incorrect_answers.map(dec), src: 'Open Trivia DB' }))
    .filter((r) => /attack on titan|shingeki|titan/i.test(r.q));
}

// ---------- MedMCQA via Hugging Face datasets-server (Ophthalmology) ----------
const MEDMCQA_BASE = 'https://datasets-server.huggingface.co/filter?dataset=openlifescienceai/medmcqa&config=default&split=train';
const MEDMCQA_WHERE = encodeURIComponent(`"subject_name"='Ophthalmology' AND "choice_type"='single'`);
let medTotal = null; // cached row count

// MedMCQA lost the letters "rt" in many words (e.g. "aery" for "artery", "sho" for "short").
const RT_FIXES = {
  aery: 'artery', aeries: 'arteries', aerial: 'arterial', aeriole: 'arteriole', aerioles: 'arterioles', aeritis: 'arteritis',
  sho: 'short', shoer: 'shorter', shoest: 'shortest', shoening: 'shortening', coex: 'cortex', coical: 'cortical',
  impoant: 'important', impoance: 'importance', suppo: 'support', suppoive: 'supportive', repoed: 'reported',
  ceain: 'certain', conveing: 'converting', conveed: 'converted', poion: 'portion', distoion: 'distortion',
  aificial: 'artificial', viually: 'virtually', veical: 'vertical', veebral: 'vertebral', hea: 'heart',
  pa: 'part', paial: 'partial', paially: 'partially', paicles: 'particles', paicular: 'particular', paicularly: 'particularly',
  staing: 'starting', foh: 'forth', bih: 'birth', hypeension: 'hypertension', hypeensive: 'hypertensive',
  ahritis: 'arthritis', osteoahritis: 'osteoarthritis', ahropathy: 'arthropathy', ahralgia: 'arthralgia', ahroplasty: 'arthroplasty',
  pupillary_: 'pupillary', hyperophy: 'hypertrophy', veicillata: 'verticillata', voex: 'vortex', fouh: 'fourth', fifh: 'fifth', hypeonic: 'hypertonic', hypeopia: 'hypertropia', noh: 'north', inseion: 'insertion',
  inveed: 'inverted', aeriosclerosis: 'arteriosclerosis', aicle: 'article', ove: 'overt', exe: 'exert', aifact: 'artifact',
};
function fixMedText(s) {
  return clean(s).replace(/[A-Za-z_]+/g, (w) => {
    const fix = RT_FIXES[w.toLowerCase()];
    if (!fix || (w.toLowerCase() === 'pa' && !/^pa$/.test(w))) return w;
    return w[0] === w[0].toUpperCase() ? fix[0].toUpperCase() + fix.slice(1) : fix;
  });
}

// Strip exam tags like ": March 2007", "(AIIMS Nov 2010)", "- PGI 2012" from question ends.
function stripExamTag(q) {
  const months = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?';
  const exams = '(?:aiims|pgi|ai|aipg|aippg|aipgmee|jipmer|neet|dnb|upsc|mahe|comed[k]?|karnataka|kerala|bihar|tn|ap|delhi|manipal|fmge|nimhans|ug|pg)';
  return q
    .replace(new RegExp(`\\s*[(\\[]\\s*(?:${exams}|${months})[^)\\]]*[)\\]]\\s*$`, 'i'), '')
    .replace(new RegExp(`[\\s:;,\\-–]*(?:${exams}\\s*)?(?:${months}\\s*)?['’]?\\d{2,4}\\s*$`, 'i'), (m) => (/[a-z]/i.test(m) || /\d{4}/.test(m) ? '' : m))
    .replace(/[\s:;,\-–]+$/, '')
    .trim();
}

function cleanExplanation(exp, answer) {
  let e = fixMedText(exp);
  if (!e) return undefined;
  // Strip leading "Ans. is 'b' i.e., ..." style prefixes — they refer to letters we shuffle.
  e = e.replace(/^\s*(ans(wer)?\.?\s*(is)?\s*[:\-]?\s*)?\(?['"‘’]?[a-d]['"‘’]?\)?\s*(i\.?\s?e\.?,?|-|:)?\s*/i, (m) => (/ans|i\.?\s?e/i.test(m) ? '' : m));
  e = e.replace(/^[\s.:;,\-–*]+/, '').replace(/^ans(wer)?\s*(is)?\s*[.:\-]?\s*/i, '').replace(/^\(?[A-D][.)]\s+/, '');
  e = e.replace(/\s*\bRef(er|erence)?\s*[.:\-].*$/i, '').replace(/\s*\(?\b(?:Khurana|Parsons?|Kanski|Yanoff|Duane)\b.*$/i, '').trim();
  e = e.replace(/^[o•*]\s+/, '').replace(/\s+Q\b/g, '');
  if (answer) {
    const al = answer.toLowerCase();
    if (e.toLowerCase().startsWith(al)) {
      const rest = e.slice(answer.length).replace(/^[\s.:;,\-–)]+/, '');
      if (/^[A-Z]/.test(rest)) e = rest; // only strip a leading answer echo if a new sentence follows
    }
    // Explanation that is just (part of) the answer adds nothing.
    if (e.length < answer.length + 25 && al.includes(e.toLowerCase().slice(1, 16))) return undefined;
  }
  e = e.replace(/[\s(\[]+$/, '').replace(/\\+$/, '').trim();
  if (/\b(option|ans(wer)?)\s*[\('"]?[a-d]\b/i.test(e)) return undefined;
  if (/^ref\b/i.test(e) || e.length < 25) return undefined;
  if (e.length > 260) e = e.slice(0, 257).replace(/\s+\S*$/, '') + '…';
  return e;
}

function medRowToQuestion(r) {
  const balance = (s) => ((s.match(/\(/g) || []).length > (s.match(/\)/g) || []).length ? s + ')' : s);
  const opts = [r.opa, r.opb, r.opc, r.opd].map((o) => balance(fixMedText(o)));
  const cop = Number(r.cop);
  const q = stripExamTag(fixMedText(r.question)).replace(/^[\s.:;,\-–*]+/, '');
  if (!(cop >= 0 && cop <= 3)) return null;
  // Questions that refer to a missing case vignette ("responsible for this?").
  if (/\bthis\b/i.test(q) && q.length < 110) return null;
  // Combined-answer formats ("a) … b) …" with options like "abc") don't survive shuffling.
  if (/(^|\s)\(?[a-d]\)\s/i.test(q) || opts.some((o) => /^\(?[a-d]\)?(\s*[,&]?\s*(and\s*)?\(?[a-d]\)?)+$/i.test(o) || /^[a-d]{2,4}$/i.test(o))) return null;
  if (q.length < 12 || q.length > 240) return null;
  if (opts.some((o) => !o || o.length > 90)) return null;
  if (/(image|picture|figure|shown|photo|diagram|following\s+(fundus|slit))/i.test(q)) return null;
  if (opts.some((o) => /(all of the|none of the|both|above|a and b|a & b|\b[a-d] and [a-d]\b)/i.test(o))) return null;
  // Sanity check: if the raw explanation mentions a wrong option but never the keyed
  // answer, the row is likely mismatched (a known MedMCQA data-quality issue).
  // Rows without an explanation that names the keyed answer are dropped: the dataset has
  // some wrong keys, and the explanation is the best available cross-check.
  const rawExp = fixMedText(r.exp).toLowerCase();
  if (rawExp.length < 20) return null;
  const score = (o) => {
    const low = o.toLowerCase();
    if (rawExp.includes(low)) return 10;
    return low.split(/[^a-z0-9]+/).filter((t) => t.length >= 4 && rawExp.includes(t)).length;
  };
  const scores = opts.map(score);
  if (scores[cop] === 0) return null;
  if (scores.some((s, i) => i !== cop && s > scores[cop])) return null;
  const correct = opts[cop];
  const exp = cleanExplanation(r.exp, correct);
  return {
    q,
    a: correct,
    w: opts.filter((_, i) => i !== cop),
    exp,
    src: 'MedMCQA (Pal et al., PMLR 2022)',
  };
}

// The datasets-server filter endpoint takes 2–6 s per page, so we keep a warm pool of
// filtered questions in memory and top it up in the background.
const MED_TIMEOUT_MS = Number(process.env.MED_TIMEOUT_MS || 15000);
const MED_POOL_LOW = 40;
let medPool = [];
let medRefill = null;

function refillMed() {
  if (medRefill) return medRefill;
  medRefill = (async () => {
    const total = medTotal || 4600;
    const results = await Promise.allSettled(
      [0, 1].map(async () => {
        const offset = Math.floor(Math.random() * Math.max(1, total - 100));
        const res = await fetch(`${MEDMCQA_BASE}&where=${MEDMCQA_WHERE}&offset=${offset}&length=100`, {
          signal: AbortSignal.timeout(MED_TIMEOUT_MS),
        });
        if (!res.ok) throw new Error(`MedMCQA HTTP ${res.status}`);
        return res.json();
      })
    );
    let added = 0;
    for (const r of results) {
      if (r.status !== 'fulfilled') continue;
      if (r.value.num_rows_total) medTotal = r.value.num_rows_total;
      for (const x of r.value.rows || []) {
        const q = medRowToQuestion(x.row);
        if (q) { medPool.push(q); added++; }
      }
    }
    medPool = shuffle(medPool).slice(0, 400);
    if (!added) {
      const err = results.find((r) => r.status === 'rejected');
      throw new Error(err ? err.reason.message : 'MedMCQA returned no usable rows');
    }
    return added;
  })().finally(() => { medRefill = null; });
  return medRefill;
}

async function fromMedMcqa(want) {
  if (medPool.length < want) await refillMed();
  const take = medPool.splice(0, want + 3);
  if (medPool.length < MED_POOL_LOW) refillMed().catch(() => {});
  return take;
}

function warmUp() {
  if (OFFLINE) return;
  refillMed().catch((e) => console.warn('[questions] MedMCQA warm-up failed:', e.message));
}

// ---------- Public API ----------
async function fetchOnline(category, count) {
  switch (category) {
    case 'mcu': return fromTheTriviaApi('tags=work:marvel-cinematic-universe', count + 5);
    case 'harrypotter': return fromTheTriviaApi('tags=work:harry-potter', count + 5);
    case 'food': return fromTheTriviaApi('categories=food_and_drink', count + 5);
    case 'ophthalmology': return fromMedMcqa(count);
    case 'aot': return fromOpenTdbAot();
    default: return []; // demonslayer: built-in, web-researched bank only
  }
}

/**
 * Returns `count` questions for a category, preferring unseen ones.
 * @param {string} category
 * @param {number} count
 * @param {Set<string>} used keys already used in this room
 */
async function getQuestions(category, count, used = new Set()) {
  let online = [];
  let onlineError = null;
  if (!OFFLINE) {
    try {
      online = await fetchOnline(category, count);
    } catch (err) {
      onlineError = err.message;
    }
  }
  const builtIn = (bank[category] || []).map((b) => ({ ...b, src: b.src || 'Built-in' }));

  const seen = new Set();
  const pick = [];
  const add = (list, allowUsed) => {
    for (const item of list) {
      if (pick.length >= count) return;
      if (!valid(item)) continue;
      const key = keyOf(item.q);
      if (seen.has(key) || (!allowUsed && used.has(key))) continue;
      seen.add(key);
      pick.push({ ...item, key });
    }
  };
  add(shuffle(online), false);
  add(shuffle(builtIn), false);
  // Room has played everything already: allow repeats rather than a short game.
  add(shuffle(online), true);
  add(shuffle(builtIn), true);

  const onlineUsed = pick.filter((p) => online.some((o) => keyOf(o.q) === p.key)).length;
  return { questions: shuffle(pick), onlineUsed, onlineError };
}

module.exports = { CATEGORIES, getQuestions, shuffle, warmUp, _internal: { medRowToQuestion, cleanExplanation } };
