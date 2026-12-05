/* Trivia Party client */
(() => {
  const $ = (id) => document.getElementById(id);
  const socket = io({ reconnectionDelay: 500, reconnectionDelayMax: 3000 });

  const KEYS = ['A', 'B', 'C', 'D'];
  const screens = ['home', 'lobby', 'loading', 'question', 'final'];

  let session = null; // { code, token, playerId }
  let state = null;
  let clockOffset = 0; // serverNow - Date.now()
  let renderedKey = '';
  let lastTickSecond = null;
  let rafId = null;
  let prevRanks = new Map();
  let soundKey = '';
  let pendingChoice = null;

  // ---------- utils ----------
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const iconEl = (name) => {
    const t = document.createElement('template');
    t.innerHTML = window.icon(name).trim();
    return t.content.firstChild;
  };
  const now = () => Date.now() + clockOffset;
  const tokenKey = (code) => `trivia:token:${code}`;

  document.querySelectorAll('[data-icon]').forEach((n) => n.prepend(iconEl(n.dataset.icon)));

  function toast(msg, ms = 2200) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.add('hidden'), ms);
  }

  function show(name) {
    for (const s of screens) $(`screen-${s}`).classList.toggle('hidden', s !== name);
  }

  const inviteUrl = (code) => `${location.origin}/?room=${code}`;
  const setUrlRoom = (code) => history.replaceState(null, '', code ? `/?room=${code}` : '/');

  // ---------- home ----------
  const params = new URLSearchParams(location.search);
  const urlRoom = (params.get('room') || '').toUpperCase().slice(0, 4);
  $('nameInput').value = localStorage.getItem('trivia:name') || '';
  if (urlRoom) $('codeInput').value = urlRoom;

  function getName() {
    const name = $('nameInput').value.trim();
    if (!name) {
      $('homeError').textContent = 'Pick a nickname first.';
      $('nameInput').focus();
      return null;
    }
    localStorage.setItem('trivia:name', name);
    return name;
  }

  function onEntered(res) {
    session = { code: res.code, token: res.token, playerId: res.playerId };
    localStorage.setItem(tokenKey(res.code), res.token);
    setUrlRoom(res.code);
    $('homeError').textContent = '';
  }

  $('createBtn').addEventListener('click', () => {
    Sound.unlock();
    const name = getName();
    if (!name) return;
    $('createBtn').disabled = true;
    socket.emit('create', { name }, (res) => {
      $('createBtn').disabled = false;
      if (!res || !res.ok) return ($('homeError').textContent = (res && res.error) || 'Could not create a room.');
      onEntered(res);
      Sound.play('join');
    });
  });

  const join = (code, name, token) => new Promise((resolve) => socket.emit('join', { code, name, token }, resolve));

  $('joinBtn').addEventListener('click', async () => {
    Sound.unlock();
    const code = $('codeInput').value.trim().toUpperCase();
    if (code.length !== 4) return ($('homeError').textContent = 'Room codes are 4 letters.');
    const name = getName();
    if (!name) return;
    $('joinBtn').disabled = true;
    const res = await join(code, name, localStorage.getItem(tokenKey(code)));
    $('joinBtn').disabled = false;
    if (!res || !res.ok) return ($('homeError').textContent = (res && res.error) || 'Could not join.');
    onEntered(res);
    Sound.play('join');
  });

  $('codeInput').addEventListener('input', (e) => {
    e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '');
  });
  $('codeInput').addEventListener('keydown', (e) => e.key === 'Enter' && $('joinBtn').click());
  $('nameInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') ($('codeInput').value.length === 4 ? $('joinBtn') : $('createBtn')).click();
  });

  // ---------- connection / rejoin ----------
  socket.on('connect', async () => {
    $('conn').classList.add('hidden');
    const code = session ? session.code : urlRoom;
    const token = session ? session.token : code && localStorage.getItem(tokenKey(code));
    if (code && token) {
      const res = await join(code, null, token);
      if (res && res.ok) {
        onEntered(res);
        if (res.rejoined && state) toast('Reconnected');
      } else {
        localStorage.removeItem(tokenKey(code));
        if (session) {
          session = null;
          state = null;
          setUrlRoom(null);
          show('home');
          $('homeError').textContent = (res && res.error) || 'That room has ended.';
        }
      }
    }
  });
  socket.on('disconnect', () => { if (session) $('conn').classList.remove('hidden'); });

  socket.on('joined', ({ name }) => {
    if (state && state.you && name !== state.you.name) {
      Sound.play('join');
      toast(`${name} joined`);
    }
  });

  socket.on('state', (s) => {
    clockOffset = s.serverNow - Date.now();
    state = s;
    render();
  });

  // ---------- render ----------
  function render() {
    if (!state || !session) return show('home');
    const s = state;
    $('roomBadge').textContent = s.code;
    $('roomBadge').classList.remove('hidden');
    switch (s.phase) {
      case 'lobby': return renderLobby(s);
      case 'loading': return renderLoading(s);
      case 'question':
      case 'reveal': return renderQuestion(s);
      case 'final': return renderFinal(s);
    }
  }

  const catById = (s, id) => s.categories.find((c) => c.id === id) || { id, name: id, icon: 'sparkle' };

  function topicChip(c) {
    const chip = el('span', 'tchip');
    chip.append(iconEl(c.icon), el('span', null, c.name));
    return chip;
  }

  function renderLobby(s) {
    show('lobby');
    renderedKey = '';
    stopTimer();
    $('lobbyCode').textContent = s.code;
    const isHost = s.you && s.you.isHost;
    $('hostControls').classList.toggle('hidden', !isHost);
    $('guestInfo').classList.toggle('hidden', isHost);
    const selected = new Set(s.settings.categories);
    const n = selected.size;
    const summary = `${n} topic${n === 1 ? '' : 's'} · ${s.settings.count} questions`;

    if (isHost) {
      const groups = [];
      for (const c of s.categories) {
        let g = groups.find((x) => x.name === c.group);
        if (!g) groups.push((g = { name: c.group, items: [] }));
        g.items.push(c);
      }
      $('topicGroups').replaceChildren(
        ...groups.flatMap((g) => {
          const grid = el('div', 'topic-grid');
          grid.append(
            ...g.items.map((c) => {
              const b = el('button', 'tile' + (selected.has(c.id) ? ' on' : ''));
              b.setAttribute('aria-pressed', selected.has(c.id));
              b.append(iconEl(c.icon), el('span', 'nm', c.name));
              b.addEventListener('click', () => { Sound.play('tap'); socket.emit('settings', { toggle: c.id }); });
              return b;
            })
          );
          return [el('div', 'group-label', g.name), grid];
        })
      );
      $('countRow').replaceChildren(
        ...s.counts.map((num) => {
          const b = el('button', 'count' + (num === s.settings.count ? ' on' : ''), String(num));
          b.addEventListener('click', () => { Sound.play('tap'); socket.emit('settings', { count: num }); });
          return b;
        })
      );
      $('startBtn').textContent = `Start game · ${summary}`;
    } else {
      $('guestCount').textContent = summary;
      $('guestTopics').replaceChildren(...s.settings.categories.map((id) => topicChip(catById(s, id))));
    }

    $('playerCount').textContent = s.players.length;
    $('playerChips').replaceChildren(
      ...s.players
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((p) => {
          const c = el('span', 'chip' + (p.connected ? '' : ' off') + (s.you && p.id === s.you.id ? ' me' : ''));
          if (p.id === s.hostId) c.append(iconEl('crown'));
          c.append(el('span', null, p.name));
          return c;
        })
    );
  }

  $('allBtn').addEventListener('click', () => { Sound.play('tap'); socket.emit('settings', { categories: state.categories.map((c) => c.id) }); });
  $('clearBtn').addEventListener('click', () => { Sound.play('tap'); socket.emit('settings', { categories: [state.settings.categories[0]] }); });

  function renderLoading(s) {
    show('loading');
    stopTimer();
    $('loadingTopics').replaceChildren(...s.settings.categories.map((id) => topicChip(catById(s, id))));
    $('loadingCount').textContent = `${s.settings.count} questions`;
    if (soundKey !== `load:${s.gameId}`) { soundKey = `load:${s.gameId}`; Sound.play('whoosh'); }
    prevRanks = new Map();
  }

  function renderQuestion(s) {
    show('question');
    const key = `${s.gameId}:${s.index}`;
    if (key !== renderedKey) {
      renderedKey = key;
      pendingChoice = null;
      lastTickSecond = null;
      const cat = catById(s, s.question.category);
      $('qTopic').replaceChildren(iconEl(cat.icon), el('span', null, cat.name));
      const qt = $('qText');
      qt.textContent = s.question.text;
      const len = s.question.text.length;
      qt.className = 'q-text' + (len > 200 ? ' xlong' : len > 120 ? ' long' : '');
      $('qProgress').textContent = `${s.index + 1} / ${s.total}`;
      $('answers').classList.remove('revealed');
      $('answers').replaceChildren(
        ...s.question.choices.map((c, i) => {
          const b = el('button', 'ans');
          b.append(el('span', 'bar'), el('span', 'key', KEYS[i]), el('span', 'txt', c));
          b.addEventListener('click', () => pick(i));
          return b;
        })
      );
      $('feedback').classList.add('hidden');
      $('explain').classList.add('hidden');
      $('miniBoard').classList.add('hidden');
      window.scrollTo({ top: 0 });
    }

    const answered = s.players.filter((p) => p.answered).length;
    const online = s.players.filter((p) => p.connected).length;
    const mine = s.yourAnswer != null ? s.yourAnswer : pendingChoice;
    const buttons = [...$('answers').children];

    if (s.phase === 'question') {
      $('answeredPill').textContent = `${answered}/${online} answered`;
      buttons.forEach((b, i) => {
        b.disabled = mine != null;
        b.classList.toggle('picked', mine === i);
        b.classList.toggle('dim', mine != null && mine !== i);
      });
      if (mine != null) {
        const fb = $('feedback');
        fb.className = 'feedback wait';
        fb.replaceChildren(iconEl('lock'), el('span', null, 'Answer locked in. Waiting for the others…'));
      }
      startTimer(s.question.deadline);
    } else {
      renderReveal(s, buttons, mine);
    }
  }

  function pick(i) {
    if (!state || state.phase !== 'question' || pendingChoice != null || state.yourAnswer != null) return;
    if (now() > state.question.deadline) return;
    pendingChoice = i;
    Sound.play('tap');
    socket.emit('answer', { index: state.index, choice: i });
    renderQuestion(state);
  }

  function renderReveal(s, buttons, mine) {
    stopTimer();
    $('timerNum').textContent = '0';
    $('timerRing').style.strokeDashoffset = 119.4;
    const r = s.reveal;
    const firstPaint = !$('answers').classList.contains('revealed');
    $('answers').classList.add('revealed');
    const totalVotes = r.counts.reduce((a, b) => a + b, 0) || 1;
    buttons.forEach((b, i) => {
      b.disabled = true;
      b.classList.remove('picked');
      b.classList.toggle('right', i === r.correct);
      b.classList.toggle('dim', i !== r.correct && i !== mine);
      b.classList.toggle('wrong-pick', i === mine && i !== r.correct);
      let cnt = b.querySelector('.cnt');
      if (!cnt) { cnt = el('span', 'cnt'); b.append(cnt); }
      cnt.replaceChildren(document.createTextNode(String(r.counts[i])));
      if (i === r.correct) cnt.append(iconEl('check'));
      requestAnimationFrame(() => { b.querySelector('.bar').style.width = `${(r.counts[i] / totalVotes) * 100}%`; });
    });

    const fb = $('feedback');
    fb.classList.remove('hidden');
    const k = `reveal:${s.gameId}:${s.index}`;
    fb.replaceChildren();
    if (r.you.correct) {
      fb.className = 'feedback good';
      fb.append('Correct ', el('span', 'pts', `+${r.you.gain}`));
      const me = s.players.find((p) => p.id === s.you.id);
      if (me && me.streak >= 2) fb.append(el('small', null, `${me.streak} in a row`));
      if (soundKey !== k) Sound.play('correct');
    } else {
      fb.className = 'feedback bad';
      fb.append(r.you.missed ? "Time's up" : 'Not quite');
      fb.append(el('small', null, `Answer: ${s.question.choices[r.correct]}`));
      if (soundKey !== k) Sound.play(r.you.missed ? 'timeUp' : 'wrong');
    }
    soundKey = k;

    const ex = $('explain');
    if (r.explanation || (r.source && r.source !== 'Built-in')) {
      ex.replaceChildren();
      if (r.explanation) ex.append(document.createTextNode(r.explanation));
      if (r.source) {
        const src = el('span', 'src');
        if (/^https?:\/\//.test(r.source)) {
          src.append('Source: ');
          const a = el('a', null, decodeURIComponent(r.source.replace(/^https?:\/\/(en\.)?/, '')));
          a.href = r.source; a.target = '_blank'; a.rel = 'noopener';
          src.append(a);
        } else src.textContent = `Source: ${r.source}`;
        ex.append(src);
      }
      ex.classList.remove('hidden');
    } else ex.classList.add('hidden');

    $('miniBoard').classList.remove('hidden');
    $('nextBtn').classList.toggle('hidden', !(s.you && s.you.isHost));
    renderBoard($('boardList'), s, true);
    startRevealCountdown(r.revealUntil, s.index + 1 >= s.total);
    if (firstPaint) requestAnimationFrame(() => $('feedback').scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }

  // FLIP-animated leaderboard
  function renderBoard(list, s, animate) {
    const before = new Map();
    for (const li of list.children) before.set(li.dataset.id, li.getBoundingClientRect().top);

    list.replaceChildren(
      ...s.players.map((p) => {
        const li = el('li', (s.you && p.id === s.you.id ? 'me' : '') + (p.connected ? '' : ' off'));
        li.dataset.id = p.id;
        li.append(el('span', 'rank', String(p.rank)));
        const nm = el('span', 'nm');
        nm.append(el('b', null, p.name));
        const prev = prevRanks.get(p.id);
        if (prev && prev > p.rank) nm.append(el('span', 'up', `▲${prev - p.rank}`));
        if (p.streak >= 3) nm.append(el('span', 'streak', `${p.streak}×`));
        li.append(nm);
        const sc = el('span', 'sc');
        if (p.lastGain > 0 && s.phase === 'reveal') sc.append(el('span', 'gain', `+${p.lastGain}`));
        sc.append(document.createTextNode(p.score.toLocaleString()));
        li.append(sc);
        return li;
      })
    );

    if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const li of list.children) {
        const old = before.get(li.dataset.id);
        if (old == null) continue;
        const dy = old - li.getBoundingClientRect().top;
        if (dy) li.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 550, easing: 'cubic-bezier(.3,1.2,.6,1)' });
      }
    }
    const k = `${s.gameId}:${s.index}`;
    if (renderBoard._k !== k) {
      renderBoard._k = k;
      setTimeout(() => { prevRanks = new Map(s.players.map((p) => [p.id, p.rank])); }, 0);
    }
  }

  $('nextBtn').addEventListener('click', () => { Sound.play('tap'); socket.emit('next'); });

  // ---------- timers ----------
  function startTimer(deadline) {
    stopTimer();
    const total = state.questionMs;
    const loop = () => {
      const left = Math.max(0, deadline - now());
      const secs = Math.ceil(left / 1000);
      $('timerNum').textContent = secs;
      $('timerRing').style.strokeDashoffset = 119.4 * (1 - left / total);
      $('timer').classList.toggle('urgent', secs <= 5 && left > 0);
      if (secs <= 5 && secs > 0 && secs !== lastTickSecond && state.yourAnswer == null && pendingChoice == null) {
        lastTickSecond = secs;
        Sound.play('tick');
      }
      if (left > 0) rafId = requestAnimationFrame(loop);
      else [...$('answers').children].forEach((b) => (b.disabled = true));
    };
    loop();
  }
  function stopTimer() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    clearInterval(startRevealCountdown._i);
    $('timer').classList.remove('urgent');
  }
  function startRevealCountdown(until, isLast) {
    clearInterval(startRevealCountdown._i);
    const tick = () => {
      const secs = Math.max(0, Math.ceil((until - now()) / 1000));
      $('nextIn').textContent = isLast ? `Final results in ${secs}s` : `Next question in ${secs}s`;
    };
    tick();
    startRevealCountdown._i = setInterval(tick, 250);
  }

  // ---------- final ----------
  function renderFinal(s) {
    show('final');
    stopTimer();
    renderedKey = '';
    const k = `final:${s.gameId}`;
    if (soundKey !== k) {
      soundKey = k;
      $('podium').replaceChildren(
        ...s.podium.map((p, i) => {
          const spot = el('div', `spot p${i + 1}`);
          spot.append(el('div', 'who', p.name), el('div', 'pts', `${p.score.toLocaleString()} pts`), el('div', 'block', String(i + 1)));
          return spot;
        })
      );
      Sound.play('fanfare');
      confetti();
    }
    renderBoard($('finalList'), s, false);
    const isHost = s.you && s.you.isHost;
    $('againBtn').classList.toggle('hidden', !isHost);
    $('againWait').classList.toggle('hidden', isHost);
  }
  $('againBtn').addEventListener('click', () => { Sound.play('tap'); socket.emit('playAgain'); });

  // ---------- lobby actions ----------
  $('startBtn').addEventListener('click', () => {
    Sound.unlock();
    $('startBtn').disabled = true;
    socket.emit('start', {}, (res) => {
      $('startBtn').disabled = false;
      if (res && !res.ok) toast(res.error);
    });
  });

  $('shareBtn').addEventListener('click', async () => {
    const url = inviteUrl(state.code);
    const text = `Join my Trivia Party. Room code ${state.code}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Trivia Party', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(url);
      $('shareMsg').textContent = `Link copied: ${url}`;
    } catch {
      $('shareMsg').textContent = url;
    }
  });

  function leave() {
    socket.emit('leave');
    if (session) localStorage.removeItem(tokenKey(session.code));
    session = null;
    state = null;
    setUrlRoom(null);
    $('roomBadge').classList.add('hidden');
    $('codeInput').value = '';
    stopTimer();
    show('home');
  }
  $('leaveBtn').addEventListener('click', leave);
  $('leaveBtn2').addEventListener('click', leave);

  // ---------- mute ----------
  const muteBtn = $('muteBtn');
  const syncMute = () => {
    muteBtn.replaceChildren(iconEl(Sound.isMuted() ? 'mute' : 'volume'));
    muteBtn.setAttribute('aria-label', Sound.isMuted() ? 'Unmute sounds' : 'Mute sounds');
  };
  muteBtn.addEventListener('click', () => { Sound.unlock(); Sound.toggle(); syncMute(); });
  syncMute();
  document.addEventListener('pointerdown', () => Sound.unlock(), { once: true });

  // ---------- confetti (white / grey / gold) ----------
  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = $('confetti');
    const ctx = cv.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    cv.width = innerWidth * dpr;
    cv.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ['#e8c36a', '#e8c36a', '#fafafa', '#a3a3a3', '#c9a24a'];
    const parts = Array.from({ length: 130 }, () => ({
      x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.5,
      w: 4 + Math.random() * 5, h: 7 + Math.random() * 8,
      vy: 1.8 + Math.random() * 2.6, vx: -1.2 + Math.random() * 2.4,
      r: Math.random() * Math.PI, vr: -0.15 + Math.random() * 0.3,
      c: colors[(Math.random() * colors.length) | 0],
    }));
    const end = performance.now() + 4500;
    const frame = (t) => {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (t < end) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, innerWidth, innerHeight);
    };
    requestAnimationFrame(frame);
  }

  show('home');
  if (!urlRoom) $('nameInput').focus();
})();
