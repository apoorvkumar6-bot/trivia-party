// Fetches questions from online sources and falls back to the built-in bank.
// Every question is normalized to: { key, q, a, w: [3], exp?, src? }

const bank = require('./bank');

const TIMEOUT_MS = Number(process.env.FETCH_TIMEOUT_MS || 4000);
const OFFLINE = process.env.TRIVIA_OFFLINE === '1'; // force built-in bank (tests)

// Topic registry. `icon` names an SVG in public/icons.js; `group` is the lobby heading.
const CATEGORIES = [
  { id: 'generalknowledge', name: 'General Knowledge', icon: 'bulb', group: 'Knowledge' },
  { id: 'geography', name: 'Geography', icon: 'globe', group: 'Knowledge' },
  { id: 'flags', name: 'Flags & Capitals', icon: 'flag', group: 'Knowledge' },
  { id: 'history', name: 'History', icon: 'landmark', group: 'Knowledge' },
  { id: 'science', name: 'Science', icon: 'flask', group: 'Knowledge' },
  { id: 'space', name: 'Space & Astronomy', icon: 'planet', group: 'Knowledge' },
  { id: 'mythology', name: 'Mythology', icon: 'bolt', group: 'Knowledge' },
  { id: 'moviestv', name: 'Movies & TV', icon: 'film', group: 'Pop culture' },
  { id: 'indiancinema', name: 'Indian Cinema', icon: 'clapper', group: 'Pop culture' },
  { id: 'friends', name: 'Friends', icon: 'coffee', group: 'Pop culture' },
  { id: 'mcu', name: 'Marvel Cinematic Universe', icon: 'shield', group: 'Pop culture' },
  { id: 'starwars', name: 'Star Wars', icon: 'star', group: 'Pop culture' },
  { id: 'harrypotter', name: 'Harry Potter', icon: 'wand', group: 'Pop culture' },
  { id: 'pokemon', name: 'Pokémon', icon: 'pokeball', group: 'Pop culture' },
  { id: 'demonslayer', name: 'Demon Slayer', icon: 'sword', group: 'Pop culture' },
  { id: 'aot', name: 'Attack on Titan', icon: 'wall', group: 'Pop culture' },
  { id: 'videogames', name: 'Video Games', icon: 'gamepad', group: 'Pop culture' },
  { id: 'ophthalmology', name: 'Ophthalmology', icon: 'eye', group: 'Special' },
  { id: 'food', name: 'Food', icon: 'utensils', group: 'Special' },
];
const CATEGORY_IDS = new Set(CATEGORIES.map((c) => c.id));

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

// ---------- The Trivia API ----------
// `params` is e.g. "categories=geography" or "tags=work:star-wars". Comma-separated tags are
// OR'ed by the API but it also returns loosely related items, so for tag queries we keep only
// questions that actually carry one of the requested tags.
async function fromTheTriviaApi(params, limit) {
  const url = `https://the-trivia-api.com/v2/questions?limit=${Math.min(limit, 50)}&${params}`;
  const data = await getJson(url);
  const m = /(?:^|&)tags=([^&]+)/.exec(params);
  const wanted = m ? decodeURIComponent(m[1]).split(',') : null;
  return (Array.isArray(data) ? data : [])
    .filter((d) => (d.type || 'text_choice') === 'text_choice')
    .filter((d) => !wanted || (d.tags || []).some((t) => wanted.includes(t)))
    .map((d) => ({
      q: clean(d.question && d.question.text),
      a: clean(d.correctAnswer),
      w: (d.incorrectAnswers || []).slice(0, 3).map(clean),
      src: 'The Trivia API',
    }));
}

// ---------- Open Trivia DB ----------
// OpenTDB allows one request per 5 s per IP, so results are cached per category for
// 15 minutes and a request is skipped (→ built-in fallback) if one was made too recently.
const OTDB_TTL_MS = 15 * 60 * 1000;
const otdbCache = new Map(); // category -> { at, items }
let otdbLastAt = 0;
async function fromOpenTdb(category, keywordRe) {
  let entry = otdbCache.get(category);
  if (!entry || Date.now() - entry.at > OTDB_TTL_MS) {
    if (Date.now() - otdbLastAt < 5200) return entry ? filterOtdb(entry.items, keywordRe) : [];
    otdbLastAt = Date.now();
    const data = await getJson(`https://opentdb.com/api.php?amount=50&category=${category}&type=multiple&encode=url3986`);
    if (data.response_code !== 0) return entry ? filterOtdb(entry.items, keywordRe) : [];
    const dec = (s) => decodeURIComponent(s);
    entry = {
      at: Date.now(),
      items: data.results.map((r) => ({ q: dec(r.question), a: dec(r.correct_answer), w: r.incorrect_answers.map(dec), src: 'Open Trivia DB' })),
    };
    otdbCache.set(category, entry);
  }
  return filterOtdb(entry.items, keywordRe);
}
const filterOtdb = (items, re) => (re ? items.filter((r) => re.test(r.q) || re.test(r.a)) : items);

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

// ---------- Live sources per topic ----------
// Each entry returns a promise of questions; results from several sources are merged.
const tapi = (params) => (n) => fromTheTriviaApi(params, n + 8);
const otdb = (cat, re) => () => fromOpenTdb(cat, re);
const SOURCES = {
  generalknowledge: [tapi('categories=general_knowledge')],
  geography: [tapi('categories=geography')],
  flags: [tapi('tags=topic:flags,place:capital-cities')],
  history: [tapi('categories=history')],
  science: [tapi('categories=science')],
  space: [tapi('tags=science:astronomy,science:space-exploration')],
  mythology: [tapi('tags=topic:mythology,topic:greek-mythology,topic:norse-mythology,topic:egyptian-mythology'), otdb(20)],
  moviestv: [tapi('categories=film_and_tv')],
  indiancinema: [tapi('tags=topic:indian-cinema')],
  friends: [tapi('tags=work:friends'), otdb(14, /\bfriends\b|ross|rachel|chandler|monica|joey|phoebe/i)],
  mcu: [tapi('tags=work:marvel-cinematic-universe')],
  starwars: [tapi('tags=work:star-wars'), otdb(11, /star wars|jedi|sith|skywalker|vader|yoda/i)],
  harrypotter: [tapi('tags=work:harry-potter')],
  pokemon: [tapi('tags=work:pokemon'), otdb(15, /pok[eé]mon|pikachu/i)],
  demonslayer: [], // built-in, Wikipedia-researched bank only
  aot: [otdb(31, /attack on titan|shingeki|titan/i)],
  videogames: [tapi('tags=topic:video-games'), otdb(15)],
  ophthalmology: [(n) => fromMedMcqa(n)],
  food: [tapi('categories=food_and_drink')],
};

async function fetchOnline(category, count) {
  const fns = SOURCES[category] || [];
  const results = await Promise.allSettled(fns.map((fn) => fn(count)));
  const ok = results.filter((r) => r.status === 'fulfilled').flatMap((r) => r.value);
  if (!ok.length && results.some((r) => r.status === 'rejected')) {
    throw new Error(results.find((r) => r.status === 'rejected').reason.message);
  }
  return ok;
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

  const onlineKeys = new Set(online.map((o) => keyOf(o.q)));
  const onlineUsed = pick.filter((p) => onlineKeys.has(p.key)).length;
  return { questions: shuffle(pick.map((p) => ({ ...p, category }))), onlineUsed, onlineError };
}

/**
 * Questions for a multi-topic game: `count` split evenly across `categories`
 * (remainder to random topics), shortfalls topped up from the other topics, then shuffled.
 */
async function getMixedQuestions(categories, count, used = new Set()) {
  const cats = [...new Set(categories)].filter((c) => CATEGORY_IDS.has(c));
  if (!cats.length) cats.push(CATEGORIES[0].id);
  if (cats.length === 1) return getQuestions(cats[0], count, used);

  // With more topics than questions, pick `count` random topics (1 question each).
  const active = cats.length > count ? shuffle(cats).slice(0, count) : cats;
  const share = new Map(active.map((c) => [c, Math.floor(count / active.length)]));
  for (const c of shuffle(active).slice(0, count % active.length)) share.set(c, share.get(c) + 1);

  // Ask each topic for a few spares so shortfalls can be filled from the others.
  const spare = Math.ceil(count / active.length);
  const results = await Promise.all(active.map((c) => getQuestions(c, share.get(c) + spare, used)));

  const seen = new Set();
  const pick = [];
  const leftovers = [];
  results.forEach((r, i) => {
    let taken = 0;
    for (const q of r.questions) {
      if (seen.has(q.key)) continue;
      if (taken < share.get(active[i])) { seen.add(q.key); pick.push(q); taken++; } else leftovers.push(q);
    }
  });
  for (const q of shuffle(leftovers)) {
    if (pick.length >= count) break;
    if (!seen.has(q.key)) { seen.add(q.key); pick.push(q); }
  }
  const errors = results.map((r) => r.onlineError).filter(Boolean);
  const onlineUsed = results.reduce((s, r) => s + r.onlineUsed, 0);
  return {
    questions: shuffle(pick).slice(0, count),
    onlineUsed: Math.min(onlineUsed, count),
    onlineError: errors.length ? errors.join('; ') : null,
  };
}

module.exports = {
  CATEGORIES, CATEGORY_IDS, getQuestions, getMixedQuestions, shuffle, warmUp,
  _internal: { medRowToQuestion, cleanExplanation },
};
