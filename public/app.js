/* Trivia Party client */
(() => {
  const $ = (id) => document.getElementById(id);
  const socket = io({ reconnectionDelay: 500, reconnectionDelayMax: 3000 });

  const SHAPES = ['▲', '◆', '●', '■'];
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
  const now = () => Date.now() + clockOffset;
  const tokenKey = (code) => `trivia:token:${code}`;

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

  function inviteUrl(code) {
    return `${location.origin}/?room=${code}`;
  }

  function setUrlRoom(code) {
    const url = code ? `/?room=${code}` : '/';
    history.replaceState(null, '', url);
  }

  // ---------- home ----------
  const params = new URLSearchParams(location.search);
  const urlRoom = (params.get('room') || '').toUpperCase().slice(0, 4);
  $('nameInput').value = localStorage.getItem('trivia:name') || '';
  if (urlRoom) {
    $('codeInput').value = urlRoom;
    $('createBtn').parentElement && ($('joinBtn').textContent = `Join room ${urlRoom}`);
  }

  function getName() {
    const name = $('nameInput').value.trim();
    if (!name) {
      $('homeError').textContent = 'Pick a nickname first 🙂';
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

  function join(code, name, token) {
    return new Promise((resolve) => socket.emit('join', { code, name, token }, resolve));
  }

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
        if (res.rejoined && state) toast('Reconnected ✔');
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
  socket.on('disconnect', () => {
    if (session) $('conn').classList.remove('hidden');
  });

  socket.on('joined', ({ name }) => {
    if (state && state.you && name !== state.you.name) {
      Sound.play('join');
      toast(`${name} joined!`);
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

  function catById(s, id) {
    return s.categories.find((c) => c.id === id) || { name: id, emoji: '❓' };
  }

  function renderLobby(s) {
    show('lobby');
    renderedKey = '';
    $('lobbyCode').textContent = s.code;
    const isHost = s.you && s.you.isHost;
    $('hostControls').classList.toggle('hidden', !isHost);
    $('guestInfo').classList.toggle('hidden', isHost);
    const cat = catById(s, s.settings.category);

    if (isHost) {
      const grid = $('catGrid');
      grid.replaceChildren(
        ...s.categories.map((c) => {
          const b = el('button', 'cat' + (c.id === s.settings.category ? ' selected' : ''));
          b.append(el('span', 'emoji', c.emoji), document.createTextNode(c.name));
          b.addEventListener('click', () => { Sound.play('tap'); socket.emit('settings', { category: c.id }); });
          return b;
        })
      );
      $('countRow').replaceChildren(
        ...s.counts.map((n) => {
          const b = el('button', 'count' + (n === s.settings.count ? ' selected' : ''), String(n));
          b.addEventListener('click', () => { Sound.play('tap'); socket.emit('settings', { count: n }); });
          return b;
        })
      );
    } else {
      $('guestSettings').textContent = `${cat.emoji} ${cat.name} · ${s.settings.count} questions`;
    }

    $('playerCount').textContent = s.players.length;
    $('playerChips').replaceChildren(
      ...s.players
        .slice()
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((p) => {
          const c = el('span', 'chip' + (p.connected ? '' : ' off') + (s.you && p.id === s.you.id ? ' me' : ''));
          c.textContent = (p.id === s.hostId ? '👑 ' : '') + p.name;
          return c;
        })
    );
    stopTimer();
  }

  function renderLoading(s) {
    show('loading');
    const cat = catById(s, s.settings.category);
    $('loadingEmoji').textContent = cat.emoji;
    $('loadingCat').textContent = `${cat.name} · ${s.settings.count} questions`;
    if (soundKey !== `load:${s.gameId}`) { soundKey = `load:${s.gameId}`; Sound.play('whoosh'); }
    prevRanks = new Map();
    stopTimer();
  }

  function renderQuestion(s) {
    show('question');
    const key = `${s.gameId}:${s.index}`;
    const fresh = key !== renderedKey;
    if (fresh) {
      renderedKey = key;
      pendingChoice = null;
      lastTickSecond = null;
      $('qText').textContent = s.question.text;
      $('qProgress').textContent = `Q ${s.index + 1}/${s.total}`;
      $('answers').classList.remove('revealed');
      window.scrollTo({ top: 0 });
      $('answers').replaceChildren(
        ...s.question.choices.map((c, i) => {
          const b = el('button', `ans c${i}`);
          b.dataset.i = i;
          b.append(el('span', 'shape', SHAPES[i]), el('span', 'txt', c));
          b.addEventListener('click', () => pick(i));
          return b;
        })
      );
      $('feedback').classList.add('hidden');
      $('explain').classList.add('hidden');
      $('miniBoard').classList.add('hidden');
    }

    const answered = s.players.filter((p) => p.answered).length;
    const online = s.players.filter((p) => p.connected).length;
    const mine = s.yourAnswer != null ? s.yourAnswer : pendingChoice;
    const buttons = [...$('answers').children];

    if (s.phase === 'question') {
      $('answeredPill').textContent = `${answered}/${online} ✓`;
      buttons.forEach((b, i) => {
        b.disabled = mine != null;
        b.classList.toggle('picked', mine === i);
        b.classList.toggle('dim', mine != null && mine !== i);
      });
      if (mine != null) {
        const fb = $('feedback');
        fb.className = 'feedback wait';
        fb.textContent = 'Answer locked in! 🔒';
        fb.append(el('small', null, 'Waiting for the others…'));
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
    buttons.forEach((b, i) => {
      b.disabled = true;
      b.classList.remove('picked');
      b.classList.toggle('right', i === r.correct);
      b.classList.toggle('dim', i !== r.correct);
      b.classList.toggle('wrong-pick', i === mine && i !== r.correct);
      let badge = b.querySelector('.count-badge');
      if (!badge) { badge = el('span', 'count-badge'); b.append(badge); }
      badge.textContent = r.counts[i];
    });

    const fb = $('feedback');
    fb.classList.remove('hidden');
    const k = `reveal:${s.gameId}:${s.index}`;
    if (r.you.correct) {
      fb.className = 'feedback good';
      const me = s.players.find((p) => p.id === s.you.id);
      fb.textContent = `Correct! +${r.you.gain} 🎉`;
      if (me && me.streak >= 2) fb.append(el('small', null, `🔥 ${me.streak} in a row!`));
      if (soundKey !== k) Sound.play('correct');
    } else {
      fb.className = 'feedback bad';
      fb.textContent = r.you.missed ? "⏰ Time's up!" : 'Not quite! 😬';
      fb.append(el('small', null, `Answer: ${s.question.choices[r.correct]}`));
      if (soundKey !== k) Sound.play(r.you.missed ? 'timeUp' : 'wrong');
    }
    soundKey = k;

    const ex = $('explain');
    if (r.explanation || (r.source && !/^Built-in$/.test(r.source))) {
      ex.replaceChildren();
      if (r.explanation) ex.append(document.createTextNode(`💡 ${r.explanation}`));
      if (r.source) {
        const src = el('span', 'src');
        if (/^https?:\/\//.test(r.source)) {
          src.append('Source: ');
          const a = el('a', null, decodeURIComponent(r.source.replace(/^https?:\/\/(en\.)?/, '')));
          a.href = r.source; a.target = '_blank'; a.rel = 'noopener'; a.style.color = 'inherit';
          src.append(a);
        } else src.textContent = `Source: ${r.source}`;
        ex.append(src);
      }
      ex.classList.remove('hidden');
    } else ex.classList.add('hidden');

    $('miniBoard').classList.remove('hidden');
    $('nextBtn').classList.toggle('hidden', !(s.you && s.you.isHost));
    renderBoard($('boardList'), s, true);
    const isLast = s.index + 1 >= s.total;
    startRevealCountdown(r.revealUntil, isLast);
    if (firstPaint) {
      // On small phones make sure the result + leaderboard are on screen.
      requestAnimationFrame(() => $('feedback').scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }

  // FLIP-animated leaderboard
  function renderBoard(list, s, animate) {
    const before = new Map();
    for (const li of list.children) before.set(li.dataset.id, li.getBoundingClientRect().top);

    const items = s.players.map((p) => {
      const li = el('li', (s.you && p.id === s.you.id ? 'me' : '') + (p.connected ? '' : ' off'));
      li.dataset.id = p.id;
      li.append(el('span', 'rank', p.rank <= 3 ? ['🥇', '🥈', '🥉'][p.rank - 1] : String(p.rank)));
      const nm = el('span', 'nm', p.name);
      const prev = prevRanks.get(p.id);
      if (prev && prev > p.rank) nm.append(el('span', 'up', ` ▲${prev - p.rank}`));
      if (p.streak >= 3) nm.append(el('span', 'streak', ' 🔥'));
      li.append(nm);
      const sc = el('span', 'sc', String(p.score));
      if (p.lastGain > 0 && s.phase === 'reveal') sc.append(el('span', 'gain', `+${p.lastGain}`));
      li.append(sc);
      return li;
    });
    list.replaceChildren(...items);

    if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const li of list.children) {
        const old = before.get(li.dataset.id);
        if (old == null) continue;
        const dy = old - li.getBoundingClientRect().top;
        if (!dy) continue;
        li.animate([{ transform: `translateY(${dy}px)` }, { transform: 'translateY(0)' }], {
          duration: 600, easing: 'cubic-bezier(.3,1.3,.6,1)',
        });
      }
    }
    // remember ranks once per reveal so ▲ shows movement vs the previous question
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
      $('timerRing').parentElement.parentElement.classList.toggle('urgent', secs <= 5 && left > 0);
      if (secs <= 5 && secs > 0 && secs !== lastTickSecond && state.yourAnswer == null && pendingChoice == null) {
        lastTickSecond = secs;
        Sound.play('tick');
      }
      if (left > 0) rafId = requestAnimationFrame(loop);
      else {
        [...$('answers').children].forEach((b) => (b.disabled = true));
      }
    };
    loop();
  }
  function stopTimer() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    clearInterval(startRevealCountdown._i);
    document.querySelector('.timer').classList.remove('urgent');
  }
  function startRevealCountdown(until, isLast) {
    clearInterval(startRevealCountdown._i);
    const tick = () => {
      const secs = Math.max(0, Math.ceil((until - now()) / 1000));
      $('nextIn').textContent = isLast ? `Final results in ${secs}s…` : `Next question in ${secs}s…`;
    };
    tick();
    startRevealCountdown._i = setInterval(tick, 250);
  }

  // ---------- final ----------
  function renderFinal(s) {
    show('final');
    stopTimer();
    renderedKey = '';
    const podium = $('podium');
    const k = `final:${s.gameId}`;
    if (soundKey !== k) {
      soundKey = k;
      podium.replaceChildren(
        ...s.podium.map((p, i) => {
          const spot = el('div', `spot p${i + 1}`);
          spot.append(el('div', 'medal', ['🥇', '🥈', '🥉'][i]), el('div', 'who', p.name));
          const block = el('div', 'block', String(i + 1));
          block.append(el('div', 'pts', `${p.score} pts`));
          block.style.flexDirection = 'column';
          spot.append(block);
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
    const text = `Join my Trivia Party! Room code ${state.code}`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Trivia Party', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    try {
      await navigator.clipboard.writeText(url);
      $('shareMsg').textContent = `Link copied! ${url}`;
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
    $('joinBtn').textContent = 'Join game';
    stopTimer();
    show('home');
  }
  $('leaveBtn').addEventListener('click', leave);
  $('leaveBtn2').addEventListener('click', leave);

  // ---------- mute ----------
  const muteBtn = $('muteBtn');
  const syncMute = () => {
    muteBtn.textContent = Sound.isMuted() ? '🔇' : '🔊';
    muteBtn.setAttribute('aria-label', Sound.isMuted() ? 'Unmute sounds' : 'Mute sounds');
  };
  muteBtn.addEventListener('click', () => { Sound.unlock(); Sound.toggle(); syncMute(); });
  syncMute();
  document.addEventListener('pointerdown', () => Sound.unlock(), { once: true });

  // ---------- confetti ----------
  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = $('confetti');
    const ctx = cv.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    cv.width = innerWidth * dpr;
    cv.height = innerHeight * dpr;
    ctx.scale(dpr, dpr);
    const colors = ['#facc15', '#ef4444', '#3b82f6', '#22c55e', '#f472b6', '#ffffff'];
    const parts = Array.from({ length: 160 }, () => ({
      x: Math.random() * innerWidth,
      y: -20 - Math.random() * innerHeight * 0.5,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      vy: 2 + Math.random() * 3,
      vx: -1.5 + Math.random() * 3,
      r: Math.random() * Math.PI,
      vr: -0.2 + Math.random() * 0.4,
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
