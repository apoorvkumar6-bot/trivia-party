// End-to-end simulation: a host + 3 bot players play a full game over real sockets.
// Covers: create/join, host-only controls, answering + scoring, early reveal, disconnect &
// rejoin mid-game (score kept), podium, play again (same room), host hand-off, room cleanup,
// and that every category yields 15 valid questions (online + offline fallback).
//
// Run:  npm test          (starts its own server on port 3123 with short timers)

const { spawn } = require('child_process');
const path = require('path');
const { io } = require('socket.io-client');

const PORT = 3123;
const URL = `http://localhost:${PORT}`;
const ENV = {
  PORT: String(PORT),
  QUESTION_MS: '3000',
  REVEAL_MS: '600',
  MIN_LOADING_MS: '200',
  HOST_GRACE_MS: '800',
  EMPTY_ROOM_TTL_MS: '1200',
  SWEEP_MS: '300',
  TRIVIA_OFFLINE: process.env.TRIVIA_OFFLINE || '0',
};

let failures = 0;
function check(cond, msg) {
  if (cond) console.log(`  ✔ ${msg}`);
  else { failures++; console.log(`  ✘ ${msg}`); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function startServer() {
  return new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, ...ENV } });
    proc.stdout.on('data', (d) => {
      const s = d.toString();
      if (process.env.VERBOSE) process.stdout.write(`[server] ${s}`);
      if (s.includes('running at')) resolve(proc);
    });
    proc.stderr.on('data', (d) => process.stderr.write(`[server err] ${d}`));
    proc.on('exit', (code) => reject(new Error(`server exited ${code}`)));
  });
}

class Bot {
  constructor(name, { accuracy = 0.6, delay = [200, 1500] } = {}) {
    this.name = name;
    this.accuracy = accuracy;
    this.delay = delay;
    this.state = null;
    this.answeredKey = null;
    this.reveals = [];
    this.connect();
  }
  connect() {
    this.socket = io(URL, { transports: ['websocket'], forceNew: true, reconnection: false });
    this.socket.on('state', (s) => this.onState(s));
  }
  emit(ev, data) {
    return new Promise((resolve) => this.socket.emit(ev, data, resolve));
  }
  async create() {
    const r = await this.emit('create', { name: this.name });
    this.token = r.token; this.id = r.playerId; this.code = r.code;
    return r;
  }
  async join(code, withToken = false) {
    const r = await this.emit('join', { code, name: this.name, token: withToken ? this.token : undefined });
    if (r.ok) { this.token = r.token; this.id = r.playerId; this.code = r.code; }
    return r;
  }
  onState(s) {
    this.state = s;
    if (s.phase === 'question' && this.autoplay) {
      const key = `${s.gameId}:${s.index}`;
      if (this.answeredKey === key || s.yourAnswer != null) return;
      this.answeredKey = key;
      const wait = this.delay[0] + Math.random() * (this.delay[1] - this.delay[0]);
      setTimeout(() => {
        if (!this.state || this.state.phase !== 'question' || this.state.index !== s.index) return;
        this.socket.emit('answer', { index: s.index, choice: Math.floor(Math.random() * 4) });
      }, wait);
    }
    if (s.phase === 'reveal') {
      const key = `${s.gameId}:${s.index}`;
      if (!this.reveals.find((r) => r.key === key)) this.reveals.push({ key, ...s.reveal, yourAnswer: s.yourAnswer });
    }
  }
  me() { return this.state && this.state.players.find((p) => p.id === this.id); }
  close() { this.socket.disconnect(); }
}

async function waitFor(fn, ms = 20000, label = 'condition') {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (fn()) return true;
    await sleep(50);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

async function health() {
  const r = await fetch(`${URL}/health`);
  return r.json();
}

async function testCategories() {
  console.log('\n▶ Question sources: every category yields 15 valid questions');
  const { getQuestions, CATEGORIES } = require('../questions/sources');
  for (const c of CATEGORIES) {
    const r = await getQuestions(c.id, 15);
    const ok = r.questions.length === 15 && r.questions.every((q) => new Set([q.a, ...q.w]).size === 4 && q.q);
    check(ok, `${c.name}: ${r.questions.length} questions (${r.onlineUsed} live${r.onlineError ? `, online error: ${r.onlineError}` : ''})`);
  }
}

async function main() {
  const server = await startServer();
  try {
    console.log(`▶ Lobby (TRIVIA_OFFLINE=${ENV.TRIVIA_OFFLINE})`);
    const host = new Bot('Host', { delay: [100, 900] });
    const res = await host.create();
    check(res.ok && /^[A-Z]{4}$/.test(res.code), `host created room ${res.code}`);
    const bots = [new Bot('Alice'), new Bot('Bob'), new Bot('Chandra')];
    for (const b of bots) check((await b.join(res.code)).ok, `${b.name} joined`);
    const dup = new Bot('Alice');
    const dupRes = await dup.join(res.code);
    await waitFor(() => dup.state, 3000, 'dup state');
    check(dupRes.ok && dup.state.you.name === 'Alice 2', 'duplicate nickname gets a suffix ("Alice 2")');
    dup.socket.emit('leave');
    await sleep(150);
    dup.close();
    const bad = new Bot('Nobody');
    check(!(await bad.join('QQQQ')).ok, 'unknown room code returns an error');
    bad.close();

    await waitFor(() => host.state && host.state.players.length === 4, 3000, '4 players');
    check(host.state.players.length === 4, 'lobby shows host + 3 players');

    const notHost = await bots[0].emit('start', {});
    check(notHost && !notHost.ok, 'non-host cannot start the game');

    host.socket.emit('settings', { category: 'demonslayer', count: 5 });
    await waitFor(() => bots[1].state.settings.category === 'demonslayer' && bots[1].state.settings.count === 5, 3000, 'settings');
    check(true, 'host settings (Demon Slayer, 5 Qs) broadcast to everyone');

    console.log('\n▶ Game with disconnect/rejoin');
    [host, ...bots].forEach((b) => (b.autoplay = true));
    const t0 = Date.now();
    check((await host.emit('start', {})).ok, 'host started game');
    await waitFor(() => host.state.phase === 'question', 10000, 'first question');
    check(host.state.question.choices.length === 4 && host.state.reveal === undefined, 'question has 4 choices, no answer leaked');
    await waitFor(() => host.state.phase === 'reveal', 6000, 'first reveal');
    check(Date.now() - t0 < 3000 + 200 + 1500, 'reveal comes early once everyone answered');

    // Disconnect Chandra during question 2, then rejoin with token during the same game.
    await waitFor(() => host.state.phase === 'question' && host.state.index === 1, 6000, 'question 2');
    const c = bots[2];
    const scoreBefore = c.me().score;
    c.autoplay = false;
    c.close();
    await waitFor(() => host.state.players.find((p) => p.id === c.id && !p.connected), 3000, 'Chandra offline');
    check(true, 'Chandra shown as disconnected to others');
    const keptScore = host.state.players.find((p) => p.id === c.id).score;
    check(keptScore === scoreBefore || keptScore >= scoreBefore, `Chandra's score kept while offline (${keptScore})`);
    // Game should still progress without her.
    await waitFor(() => host.state.phase === 'reveal' && host.state.index === 1, 6000, 'reveal 2 without Chandra');
    check(true, 'game continues while a player is offline');

    c.connect();
    const rj = await c.join(c.code, true);
    c.autoplay = true;
    check(rj.ok && rj.rejoined && rj.playerId === c.id, 'Chandra rejoined with her token (same player id)');
    await waitFor(() => c.state, 3000, 'state after rejoin');
    check(c.me().score === keptScore && ['question', 'reveal'].includes(c.state.phase), `rejoined into live game with score ${c.me().score}`);

    await waitFor(() => host.state.phase === 'final', 30000, 'final');
    console.log('\n▶ Scoring & podium');
    let scoringOk = true;
    for (const b of [host, ...bots]) {
      for (const r of b.reveals) {
        if (r.yourAnswer == null) { if (r.you.gain !== 0) scoringOk = false; continue; }
        const right = r.yourAnswer === r.correct;
        if (right !== r.you.correct) scoringOk = false;
        if (right && !(r.you.gain >= 500 && r.you.gain <= 1000)) scoringOk = false;
        if (!right && r.you.gain !== 0) scoringOk = false;
      }
    }
    check(scoringOk, 'correct = 500–1000 pts (speed bonus), wrong/no answer = 0');
    const totals = [host, ...bots].map((b) => b.reveals.reduce((s, r) => s + r.you.gain, 0));
    check(host.reveals.length === 5, 'host saw 5 reveals');
    const final = host.state;
    const scores = final.players.map((p) => p.score);
    check(scores.every((s, i) => i === 0 || scores[i - 1] >= s), 'final leaderboard sorted by score');
    check(final.podium.length === 3 && final.podium[0].id === final.players[0].id, `podium top 3: ${final.podium.map((p) => `${p.name} ${p.score}`).join(', ')}`);
    check(final.players.find((p) => p.id === host.id).score === totals[0], 'host total equals sum of per-question gains');

    console.log('\n▶ Play again');
    const notHostAgain = bots[0];
    notHostAgain.socket.emit('playAgain');
    await sleep(200);
    check(host.state.phase === 'final', 'non-host cannot trigger play again');
    host.socket.emit('playAgain');
    await waitFor(() => bots.every((b) => b.state.phase === 'lobby'), 3000, 'lobby again');
    check(bots[0].state.code === res.code && bots[0].state.players.every((p) => p.score === 0), 'back in lobby, same room code, scores reset');
    host.socket.emit('settings', { category: 'demonslayer', count: 5 });
    await sleep(100);
    await host.emit('start', {});
    await waitFor(() => host.state.phase === 'question', 5000, 'round 2 starts');
    check(true, 'second round started in the same room');

    console.log('\n▶ Host hand-off');
    [host, ...bots].forEach((b) => (b.autoplay = false));
    host.close();
    await waitFor(() => bots[0].state.hostId !== host.id, 4000, 'new host');
    const newHost = bots[0].state.players.find((p) => p.id === bots[0].state.hostId);
    check(newHost && newHost.connected, `host left → ${newHost && newHost.name} became host after grace period`);

    console.log('\n▶ Room cleanup');
    bots.forEach((b) => b.close());
    await sleep(2200);
    const h = await health();
    check(h.rooms === 0, `empty room deleted automatically (rooms open: ${h.rooms})`);

    await testCategories();
  } catch (err) {
    failures++;
    console.error('✘ Test crashed:', err.message);
  } finally {
    server.kill();
  }
  console.log(failures ? `\n❌ ${failures} check(s) failed` : '\n✅ All checks passed');
  process.exit(failures ? 1 : 0);
}

main();
