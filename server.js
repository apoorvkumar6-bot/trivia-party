// Trivia Party — real-time multiplayer trivia server (Express + Socket.IO, in-memory state)
const path = require('path');
const crypto = require('crypto');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const { CATEGORIES, CATEGORY_IDS, getMixedQuestions, shuffle, warmUp } = require('./questions/sources');

const PORT = Number(process.env.PORT || 3000);
const QUESTION_MS = Number(process.env.QUESTION_MS || 15000);
const REVEAL_MS = Number(process.env.REVEAL_MS || 8000);
const MIN_LOADING_MS = Number(process.env.MIN_LOADING_MS || 3000);
const HOST_GRACE_MS = Number(process.env.HOST_GRACE_MS || 20000);
const EMPTY_ROOM_TTL_MS = Number(process.env.EMPTY_ROOM_TTL_MS || 5 * 60 * 1000);
const IDLE_ROOM_TTL_MS = Number(process.env.IDLE_ROOM_TTL_MS || 2 * 60 * 60 * 1000);
const SWEEP_MS = Number(process.env.SWEEP_MS || 60 * 1000);
const MAX_PLAYERS = 30;
const COUNTS = [5, 10, 15];
const BASE_POINTS = 500;
const SPEED_POINTS = 500;

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: false } });

app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
app.get('/health', (_req, res) => res.json({ ok: true, rooms: rooms.size }));

/** @type {Map<string, any>} */
const rooms = new Map();

// ---------- helpers ----------
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I or O
function newCode() {
  for (let tries = 0; tries < 1000; tries++) {
    let c = '';
    for (let i = 0; i < 4; i++) c += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
    if (!rooms.has(c)) return c;
  }
  throw new Error('No room codes left');
}
const newId = () => crypto.randomBytes(6).toString('hex');
const newToken = () => crypto.randomBytes(16).toString('hex');

function cleanName(name) {
  return String(name || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
}
function uniqueName(room, name, exceptId) {
  const taken = new Set([...room.players.values()].filter((p) => p.id !== exceptId).map((p) => p.name.toLowerCase()));
  if (!taken.has(name.toLowerCase())) return name;
  for (let i = 2; ; i++) {
    const n = `${name.slice(0, 13)} ${i}`;
    if (!taken.has(n.toLowerCase())) return n;
  }
}
const connectedPlayers = (room) => [...room.players.values()].filter((p) => p.connected);
const touch = (room) => { room.lastActivity = Date.now(); };

function makePlayer(name) {
  return { id: newId(), token: newToken(), name, score: 0, streak: 0, correctCount: 0, connected: true, socketId: null, lastGain: 0, joinedAt: Date.now() };
}

function createRoom() {
  const room = {
    code: newCode(),
    hostId: null,
    players: new Map(),
    phase: 'lobby', // lobby | loading | question | reveal | final
    settings: { categories: [CATEGORIES[0].id], count: 10 },
    questions: [],
    qIndex: -1,
    questionStart: 0,
    deadline: 0,
    revealUntil: 0,
    answers: new Map(), // playerId -> { choice, at, gain, correct }
    timer: null,
    hostTimer: null,
    usedKeys: new Set(),
    lastActivity: Date.now(),
    emptySince: null,
    gameId: 0,
    sourceNote: '',
  };
  rooms.set(room.code, room);
  return room;
}

function clearTimer(room) {
  if (room.timer) clearTimeout(room.timer);
  room.timer = null;
}

function leaderboard(room) {
  return [...room.players.values()]
    .sort((a, b) => b.score - a.score || b.correctCount - a.correctCount || a.joinedAt - b.joinedAt)
    .map((p, i) => ({ id: p.id, name: p.name, score: p.score, rank: i + 1, connected: p.connected, lastGain: p.lastGain, streak: p.streak }));
}

// ---------- state broadcast ----------
function publicState(room, forPlayer) {
  const q = room.questions[room.qIndex];
  const state = {
    code: room.code,
    phase: room.phase,
    hostId: room.hostId,
    you: forPlayer ? { id: forPlayer.id, name: forPlayer.name, isHost: forPlayer.id === room.hostId } : null,
    settings: room.settings,
    categories: CATEGORIES,
    counts: COUNTS,
    serverNow: Date.now(),
    questionMs: QUESTION_MS,
    players: leaderboard(room).map((p) => ({ ...p, answered: room.phase === 'question' && room.answers.has(p.id) })),
    total: room.questions.length,
    index: room.qIndex,
    gameId: room.gameId,
  };
  if ((room.phase === 'question' || room.phase === 'reveal') && q) {
    state.question = { text: q.q, choices: q.choices, deadline: room.deadline, category: q.category };
    const mine = forPlayer && room.answers.get(forPlayer.id);
    state.yourAnswer = mine ? mine.choice : null;
  }
  if (room.phase === 'reveal' && q) {
    const counts = [0, 0, 0, 0];
    for (const a of room.answers.values()) if (a.choice >= 0 && a.choice < 4) counts[a.choice]++;
    const mine = forPlayer && room.answers.get(forPlayer.id);
    state.reveal = {
      correct: q.answer,
      counts,
      explanation: q.exp || null,
      source: q.src || null,
      revealUntil: room.revealUntil,
      you: mine ? { correct: mine.correct, gain: mine.gain } : { correct: false, gain: 0, missed: true },
    };
  }
  if (room.phase === 'final') {
    state.podium = leaderboard(room).slice(0, 3);
  }
  if (room.phase === 'loading') state.sourceNote = room.sourceNote;
  return state;
}

function broadcast(room) {
  for (const p of room.players.values()) {
    if (p.connected && p.socketId) io.to(p.socketId).emit('state', publicState(room, p));
  }
}

// ---------- game flow ----------
async function startGame(room) {
  clearTimer(room);
  room.gameId++;
  const gameId = room.gameId;
  room.phase = 'loading';
  room.qIndex = -1;
  room.questions = [];
  room.sourceNote = '';
  for (const p of room.players.values()) { p.score = 0; p.streak = 0; p.correctCount = 0; p.lastGain = 0; }
  broadcast(room);

  const started = Date.now();
  const { questions, onlineUsed, onlineError } = await getMixedQuestions(room.settings.categories, room.settings.count, room.usedKeys);
  if (onlineError) console.warn(`[room ${room.code}] online source failed (${onlineError}); using built-in questions`);
  if (!rooms.has(room.code) || room.gameId !== gameId) return; // room gone or restarted meanwhile

  room.questions = questions.map((item) => {
    const choices = shuffle([item.a, ...item.w]);
    room.usedKeys.add(item.key);
    return { q: item.q, choices, answer: choices.indexOf(item.a), exp: item.exp, src: item.src, category: item.category };
  });
  room.sourceNote = onlineUsed ? `${onlineUsed} live questions` : 'built-in questions';
  const wait = Math.max(0, MIN_LOADING_MS - (Date.now() - started));
  room.timer = setTimeout(() => nextQuestion(room), wait);
}

function nextQuestion(room) {
  clearTimer(room);
  room.qIndex++;
  if (room.qIndex >= room.questions.length) return finishGame(room);
  room.phase = 'question';
  room.answers = new Map();
  for (const p of room.players.values()) p.lastGain = 0;
  room.questionStart = Date.now();
  room.deadline = room.questionStart + QUESTION_MS;
  room.timer = setTimeout(() => revealAnswer(room), QUESTION_MS + 250); // small grace for latency
  touch(room);
  broadcast(room);
}

function revealAnswer(room) {
  if (room.phase !== 'question') return;
  clearTimer(room);
  for (const p of room.players.values()) {
    const a = room.answers.get(p.id);
    if (!a || !a.correct) p.streak = 0;
  }
  room.phase = 'reveal';
  room.revealUntil = Date.now() + REVEAL_MS;
  room.timer = setTimeout(() => nextQuestion(room), REVEAL_MS);
  broadcast(room);
}

function finishGame(room) {
  clearTimer(room);
  room.phase = 'final';
  touch(room);
  broadcast(room);
}

function maybeEndEarly(room) {
  if (room.phase !== 'question') return;
  const active = connectedPlayers(room);
  if (active.length > 0 && active.every((p) => room.answers.has(p.id))) {
    clearTimer(room);
    room.timer = setTimeout(() => revealAnswer(room), 700);
  }
}

function assignHost(room) {
  const current = room.players.get(room.hostId);
  if (current && current.connected) return;
  const next = connectedPlayers(room).sort((a, b) => a.joinedAt - b.joinedAt)[0];
  if (next) {
    room.hostId = next.id;
    broadcast(room);
  }
}

function deleteRoom(room, why) {
  clearTimer(room);
  if (room.hostTimer) clearTimeout(room.hostTimer);
  rooms.delete(room.code);
  console.log(`[room ${room.code}] deleted (${why}). Rooms open: ${rooms.size}`);
}

// ---------- sockets ----------
io.on('connection', (socket) => {
  let room = null;
  let player = null;

  const attach = (r, p) => {
    room = r;
    player = p;
    p.connected = true;
    p.socketId = socket.id;
    r.emptySince = null;
    socket.join(r.code);
    touch(r);
    if (r.hostId === p.id && r.hostTimer) { clearTimeout(r.hostTimer); r.hostTimer = null; }
    if (!r.players.get(r.hostId) || !r.players.get(r.hostId).connected) assignHost(r);
  };

  const fail = (ack, error) => typeof ack === 'function' && ack({ ok: false, error });

  socket.on('create', (data, ack) => {
    const name = cleanName(data && data.name);
    if (!name) return fail(ack, 'Please enter a nickname.');
    if (room) return fail(ack, 'Already in a room.');
    const r = createRoom();
    const p = makePlayer(name);
    r.players.set(p.id, p);
    r.hostId = p.id;
    attach(r, p);
    console.log(`[room ${r.code}] created by ${name}. Rooms open: ${rooms.size}`);
    ack && ack({ ok: true, code: r.code, token: p.token, playerId: p.id });
    broadcast(r);
  });

  socket.on('join', (data, ack) => {
    const code = String((data && data.code) || '').toUpperCase().trim();
    const r = rooms.get(code);
    if (!r) return fail(ack, 'Room not found. Check the code?');
    if (room && room !== r) return fail(ack, 'Already in another room.');

    // Rejoin with a stored token: same player, same score.
    const token = data && data.token;
    let p = token ? [...r.players.values()].find((x) => x.token === token) : null;
    if (p) {
      if (p.socketId && p.socketId !== socket.id) {
        const old = io.sockets.sockets.get(p.socketId);
        if (old) old.disconnect(true); // the same player opened a second tab
      }
      attach(r, p);
      ack && ack({ ok: true, code: r.code, token: p.token, playerId: p.id, rejoined: true });
      broadcast(r);
      maybeEndEarly(r);
      return;
    }

    const name = cleanName(data && data.name);
    if (!name) return fail(ack, 'Please enter a nickname.');
    if (r.players.size >= MAX_PLAYERS) return fail(ack, 'This room is full.');
    p = makePlayer(uniqueName(r, name));
    r.players.set(p.id, p);
    attach(r, p);
    ack && ack({ ok: true, code: r.code, token: p.token, playerId: p.id });
    io.to(r.code).emit('joined', { name: p.name });
    broadcast(r);
  });

  const isHost = () => room && player && room.hostId === player.id;

  socket.on('settings', (data) => {
    if (!isHost() || room.phase !== 'lobby' || !data) return;
    // { categories: [...] } replaces the selection; { toggle: id } adds/removes one topic.
    if (Array.isArray(data.categories)) {
      const next = [...new Set(data.categories.filter((id) => CATEGORY_IDS.has(id)))];
      if (next.length) room.settings.categories = next;
    }
    if (data.toggle && CATEGORY_IDS.has(data.toggle)) {
      const cur = room.settings.categories;
      if (cur.includes(data.toggle)) {
        if (cur.length > 1) room.settings.categories = cur.filter((id) => id !== data.toggle); // keep at least one
      } else {
        room.settings.categories = CATEGORIES.map((c) => c.id).filter((id) => id === data.toggle || cur.includes(id));
      }
    }
    const count = Number(data.count);
    if (COUNTS.includes(count)) room.settings.count = count;
    touch(room);
    broadcast(room);
  });

  socket.on('start', (_data, ack) => {
    if (!isHost()) return fail(ack, 'Only the host can start.');
    if (room.phase !== 'lobby') return fail(ack, 'Game already running.');
    ack && ack({ ok: true });
    startGame(room).catch((err) => {
      console.error(`[room ${room && room.code}] failed to start:`, err);
      if (room) { room.phase = 'lobby'; broadcast(room); }
    });
  });

  socket.on('answer', (data) => {
    if (!room || !player || room.phase !== 'question') return;
    if (Number(data && data.index) !== room.qIndex) return; // stale answer from a previous question
    if (room.answers.has(player.id)) return; // one answer per question
    const choice = Number(data && data.choice);
    if (!(choice >= 0 && choice <= 3)) return;
    const now = Date.now();
    if (now > room.deadline + 250) return;
    const q = room.questions[room.qIndex];
    const correct = choice === q.answer;
    const remaining = Math.max(0, Math.min(1, (room.deadline - now) / QUESTION_MS));
    const gain = correct ? BASE_POINTS + Math.round(SPEED_POINTS * remaining) : 0;
    room.answers.set(player.id, { choice, at: now, correct, gain });
    player.score += gain;
    player.lastGain = gain;
    if (correct) { player.streak++; player.correctCount++; }
    touch(room);
    broadcast(room);
    maybeEndEarly(room);
  });

  socket.on('next', () => {
    if (!isHost() || room.phase !== 'reveal') return;
    nextQuestion(room);
  });

  socket.on('playAgain', () => {
    if (!isHost() || room.phase !== 'final') return;
    clearTimer(room);
    room.phase = 'lobby';
    room.qIndex = -1;
    room.questions = [];
    for (const p of room.players.values()) { p.score = 0; p.streak = 0; p.correctCount = 0; p.lastGain = 0; }
    // Drop players who left for good before the next game.
    for (const [id, p] of room.players) if (!p.connected && id !== room.hostId) room.players.delete(id);
    touch(room);
    broadcast(room);
  });

  socket.on('leave', () => {
    if (!room || !player) return;
    const r = room;
    r.players.delete(player.id);
    socket.leave(r.code);
    room = null;
    player = null;
    if (r.players.size === 0) return deleteRoom(r, 'everyone left');
    assignHost(r);
    broadcast(r);
    maybeEndEarly(r);
  });

  socket.on('disconnect', () => {
    if (!room || !player || player.socketId !== socket.id) return;
    const r = room;
    const p = player;
    p.connected = false;
    p.socketId = null;
    if (connectedPlayers(r).length === 0) r.emptySince = Date.now();
    if (r.hostId === p.id) {
      if (r.hostTimer) clearTimeout(r.hostTimer);
      r.hostTimer = setTimeout(() => { r.hostTimer = null; assignHost(r); }, HOST_GRACE_MS);
    }
    broadcast(r);
    maybeEndEarly(r);
  });
});

// ---------- cleanup ----------
setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    if (room.emptySince && now - room.emptySince > EMPTY_ROOM_TTL_MS) deleteRoom(room, 'empty');
    else if (now - room.lastActivity > IDLE_ROOM_TTL_MS) deleteRoom(room, 'idle');
  }
}, SWEEP_MS).unref();

server.listen(PORT, () => {
  console.log(`Trivia Party running at http://localhost:${PORT}`);
  warmUp();
});

module.exports = { server, rooms };
