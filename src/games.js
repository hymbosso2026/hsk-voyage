/* ============ HSK VOYAGE — Jeux (Robot & Cartes mémoire) ============ */

/* ================= JEU 1 : LE ROBOT ================= */
function openRobotGame() {
  const day = dayWords(state.level, state.day);
  const prev = prevDaysWords(state.level, state.day);
  const ROUNDS = Math.min(8, Math.max(5, day.length));
  const targets = pick(day, ROUNDS);
  const distractors = shuffle(day.concat(prev)).filter(w => !targets.includes(w));

  openExScreen(t('robot.title'), t('robot.sub'), `
    <div class="tac" id="robot-start" style="padding-top:30px">
      <div class="robot">🤖</div>
      <h2 class="t2" style="margin-top:16px">${t('robot.ready')}</h2>
      <p class="muted" style="margin-top:8px;max-width:460px;margin-left:auto;margin-right:auto;line-height:1.6">${t('robot.desc', { n: ROUNDS })}</p>
      <button class="btn gold" id="robot-go" style="margin-top:22px;font-size:16px;padding:15px 34px">${t('robot.start')}</button>
    </div>`, () => { });
  let ri = 0, ok = 0, t0 = 0;
  let timer = null;

  $('#robot-go').addEventListener('click', () => {
    try { const c = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); c.resume(); audioCtx = audioCtx || c; } catch (e) { }
    nextRound();
  });

  function nextRound() {
    if (ri >= ROUNDS) return finish();
    const w = targets[ri];
    const pool = [];
    shuffle(day.concat(prev)).forEach(x => {
      if (x.h !== w.h && !pool.some(p => p.h === x.h) && pool.length < 5) pool.push(x);
    });
    const options = shuffle([w].concat(pool));
    setRoundBadge(t('robot.score', { r: ri + 1, n: ROUNDS, ok, total: ri }));
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="tac">
        <div class="robot" id="robot-anim">🤖</div>
        <p class="muted" style="margin-top:8px" id="robot-say">${t('robot.speaking')}</p>
        <div class="countdown"><i id="cd-bar" style="width:100%"></i></div>
        <div class="small muted" id="cd-txt">10 s</div>
        <div class="answer-grid" id="answer-grid">
          ${options.map(o => `<button class="answer-card hanzi-font" data-h="${esc(o.h)}">${esc(o.h)}</button>`).join('')}
        </div>
        <button class="btn ghost sm" style="margin-top:18px" id="robot-replay">${t('robot.relisten')}</button>
      </div>`;
    const anim = $('#robot-anim');
    anim.classList.add('talking');
    speak(w.h, 0.95);
    t0 = Date.now();
    let remain = 10;
    let done = false;
    const bar = $('#cd-bar'), txt = $('#cd-txt');
    timer = setInterval(() => {
      remain = 10 - (Date.now() - t0) / 1000;
      if (remain <= 0) { clearInterval(timer); if (!done) { done = true; answer(null); } return; }
      bar.style.width = (remain / 10 * 100) + '%';
      txt.textContent = remain.toFixed(1) + ' s';
    }, 100);
    $('#robot-replay').addEventListener('click', () => speak(w.h, 0.95));
    $$('#answer-grid .answer-card').forEach(b => b.addEventListener('click', () => {
      if (done) return;
      done = true;
      clearInterval(timer);
      answer(b.dataset.h === w.h ? b : null);
    }));
    function answer(correctBtn) {
      anim.classList.remove('talking');
      const isOk = !!correctBtn;
      if (isOk) { ok++; correctBtn.classList.add('good'); soundOk(); }
      else {
        soundBad();
        $$('#answer-grid .answer-card').forEach(b => { if (b.dataset.h === w.h) b.classList.add('good'); });
        $('#robot-say').innerHTML = t('robot.was', { h: esc(w.h), p: esc(w.p), t: esc(tr(w)) });
      }
      ri++;
      setTimeout(nextRound, isOk ? 700 : 2000);
    }
  }
  function finish() {
    clearInterval(timer);
    const score = Math.round(ok / ROUNDS * 100);
    recordScore(state.level, state.day, 'robot', 'best', score);
    scoreScreen(t('robot.title'), score, t('ex.answersOk', { a: ok, b: ROUNDS }), () => openRobotGame());
  }
}

/* ================= JEU 2 : CARTES MÉMOIRE ================= */
function openCardsGame() {
  const day = dayWords(state.level, state.day);
  const MODES = [
    { id: 'h2t', name: t('cards.h2t'), front: w => w.h, back: w => `${w.p} · ${tr(w)}` },
    { id: 't2h', name: t('cards.t2h'), front: w => tr(w), back: w => `${w.h} · ${w.p}` },
    { id: 'p2h', name: t('cards.p2h'), front: w => w.p, back: w => `${w.h} · ${tr(w)}` },
  ];
  let mode = MODES[0];
  let deck = shuffle(day.slice());
  let idx = 0, knownFirst = 0, revised = 0;
  const PASSES = new Map(); // nb de passages par mot (max 3)

  openExScreen(t('cards.title'), t('cards.sub'), `
    <div class="fc-mode" id="fc-modes">
      ${MODES.map(m => `<button class="btn ghost sm ${m === mode ? 'on' : ''}" data-fcm="${m.id}">${m.name}</button>`).join('')}
    </div>
    <div class="fc-wrap" id="fc-wrap">
      <div class="flashcard" id="fc">
        <div class="fc-face fc-front" id="fc-front"><div class="fc-hz hanzi-font" id="fc-front-txt">…</div></div>
        <div class="fc-face fc-back" id="fc-back"><div class="fc-hz hanzi-font" id="fc-back-txt" style="font-size:30px">…</div><div class="fc-tr muted small" id="fc-back-sub"></div></div>
      </div>
    </div>
    <div class="fc-actions" id="fc-actions" style="justify-content:center">
      <button class="btn ghost sm" id="fc-speak">🔊</button>
    </div>
    <div class="fc-progress" id="fc-progress"></div>`, () => { });

  const fc = $('#fc'), frontTxt = $('#fc-front-txt'), backTxt = $('#fc-back-txt'), backSub = $('#fc-back-sub');
  $$('#fc-modes button').forEach(b => b.addEventListener('click', () => {
    mode = MODES.find(m => m.id === b.dataset.fcm);
    $$('#fc-modes button').forEach(x => x.classList.toggle('on', x === b));
    resetDeck();
  }));
  $('#fc-speak').addEventListener('click', () => { const w = deck[idx]; if (w) speak(w.h); });
  fc.addEventListener('click', () => {
    if (fc.classList.contains('flipped')) return;
    fc.classList.add('flipped');
    $('#fc-actions').innerHTML = `
      <button class="btn" style="background:linear-gradient(135deg,#d33,#e63946)" id="fc-no">${t('cards.review')}</button>
      <button class="btn" style="background:linear-gradient(135deg,#2fae7a,var(--jade))" id="fc-yes">${t('cards.knew')}</button>`;
    $('#fc-no').addEventListener('click', () => handleRate(false));
    $('#fc-yes').addEventListener('click', () => handleRate(true));
  });
  function handleRate(knew) {
    const w = deck[idx];
    const passes = PASSES.get(w) || 0;
    if (knew && !PASSES.has(w)) knownFirst++;
    if (knew) { soundOk(); deck.splice(idx, 1); }
    else {
      soundBad(); revised++;
      if (passes < 2) {
        const [moved] = deck.splice(idx, 1);
        deck.push(moved);
        PASSES.set(w, passes + 1);
      } else {
        deck.splice(idx, 1);
      }
    }
    if (deck.length === 0) return finish();
    idx = Math.min(idx, deck.length - 1);
    renderCard();
  }
  function renderCard() {
    const w = deck[idx];
    fc.classList.remove('flipped');
    $('#fc-actions').innerHTML = `<button class="btn ghost sm" id="fc-speak2">${t('cards.pronounce')}</button>`;
    $('#fc-speak2').addEventListener('click', () => speak(w.h));
    const isHanzi = mode.front(w) === w.h;
    frontTxt.textContent = mode.front(w);
    frontTxt.style.fontSize = isHanzi ? '54px' : (mode.front(w).length > 18 ? '20px' : '26px');
    const backIsHanzi = mode.back(w).startsWith(w.h);
    const parts = mode.back(w).split(' · ');
    backTxt.textContent = parts[0];
    backSub.textContent = parts.slice(1).join(' · ');
    backTxt.style.fontSize = backIsHanzi ? '54px' : '30px';
    updateProgress();
  }
  function updateProgress() {
    $('#fc-progress').innerHTML = `
      <div class="flex" style="justify-content:space-between"><span class="small muted">${t('cards.remaining', { n: deck.length })}</span><span class="small muted">${t('cards.reviewCount', { n: revised })}</span></div>
      <div class="progress-bar" style="margin-top:8px"><i style="width:${Math.round((day.length - deck.length) / day.length * 100)}%"></i></div>`;
  }
  function resetDeck() {
    deck = shuffle(day.slice()); idx = 0; knownFirst = 0; revised = 0;
    PASSES.clear();
    renderCard();
  }
  function finish() {
    const score = Math.round(knownFirst / day.length * 100);
    recordScore(state.level, state.day, 'cards', 'best', score);
    fc.remove();
    $('#fc-actions').innerHTML = '';
    scoreScreen(t('cards.title'), score, t('ex.knownFirst', { a: knownFirst, b: day.length, r: revised }), () => openCardsGame());
  }
  resetDeck();
}

/* ================= JEU 3 : RÉVISION CUMULATIVE (Robot, 5 s, tous les mots étudiés) ================= */
function openReviewGame(tier) {
  const day = dayWords(state.level, state.day);
  const cfg = {
    t1: { daysBack: 1, opts: 4, rounds: 8 },
    t2: { daysBack: 6, opts: 5, rounds: 10 },
    t3: { daysBack: 30, opts: 6, rounds: 12 },
  }[tier];

  // Regroupe les mots du jour actuel + les jours précédents (selon le niveau).
  let pool;
  if (cfg.daysBack >= 30) {
    pool = prevDaysWords(state.level, state.day).concat(day);
  } else {
    const words = WORDS[state.level] || [];
    const days = chunkWords(words, TOTAL_DAYS);
    const from = Math.max(0, state.day - 1 - cfg.daysBack);
    pool = [];
    for (let d = from; d <= state.day - 1; d++) pool = pool.concat(days[d] || []);
  }
  pool = shuffle(pool);
  const rounds = Math.min(cfg.rounds, pool.length);
  const targets = shuffle(pool).slice(0, rounds);
  let ri = 0, ok = 0, timer = null;

  openExScreen(t('act12.title'), t('act12.sub'), `
    <div class="tac" id="review-start" style="padding-top:30px">
      <div class="robot">🤖</div>
      <h2 class="t2" style="margin-top:16px">${t('review.ready')}</h2>
      <p class="muted" style="margin-top:8px;max-width:460px;margin-left:auto;margin-right:auto;line-height:1.6">${t('review.desc', { n: rounds })}</p>
      <button class="btn gold" id="review-go" style="margin-top:22px;font-size:16px;padding:15px 34px">${t('robot.start')}</button>
    </div>`, () => { });

  $('#review-go').addEventListener('click', () => {
    try { const c = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); c.resume(); audioCtx = audioCtx || c; } catch (e) { }
    nextRound();
  });

  function nextRound() {
    if (ri >= targets.length) return finish();
    const w = targets[ri];
    const distractors = shuffle(pool.filter(x => x.h !== w.h)).slice(0, cfg.opts - 1);
    const options = shuffle([w].concat(distractors));
    setRoundBadge(t('robot.score', { r: ri + 1, n: targets.length, ok, total: ri }));
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="tac">
        <div class="robot" id="robot-anim">🤖</div>
        <p class="muted" style="margin-top:8px" id="robot-say">${t('robot.speaking')}</p>
        <div class="countdown"><i id="cd-bar" style="width:100%"></i></div>
        <div class="small muted" id="cd-txt">5 s</div>
        <div class="answer-grid" id="answer-grid">
          ${options.map(o => `<button class="answer-card hanzi-font" data-h="${esc(o.h)}">${esc(o.h)}</button>`).join('')}
        </div>
        <button class="btn ghost sm" style="margin-top:18px" id="robot-replay">${t('robot.relisten')}</button>
      </div>`;
    const anim = $('#robot-anim');
    anim.classList.add('talking');
    speak(w.h, 0.95);
    const t0 = Date.now();
    let remain = 5;
    let done = false;
    const bar = $('#cd-bar'), txt = $('#cd-txt');
    clearInterval(timer);
    timer = setInterval(() => {
      remain = 5 - (Date.now() - t0) / 1000;
      if (remain <= 0) { clearInterval(timer); if (!done) { done = true; answer(null); } return; }
      bar.style.width = (remain / 5 * 100) + '%';
      txt.textContent = remain.toFixed(1) + ' s';
    }, 100);
    $('#robot-replay').addEventListener('click', () => speak(w.h, 0.95));
    $$('#answer-grid .answer-card').forEach(b => b.addEventListener('click', () => {
      if (done) return;
      done = true;
      clearInterval(timer);
      answer(b.dataset.h === w.h ? b : null);
    }));
    function answer(correctBtn) {
      anim.classList.remove('talking');
      const isOk = !!correctBtn;
      if (isOk) { ok++; correctBtn.classList.add('good'); soundOk(); }
      else {
        soundBad();
        $$('#answer-grid .answer-card').forEach(b => { if (b.dataset.h === w.h) b.classList.add('good'); });
        $('#robot-say').innerHTML = t('robot.was', { h: esc(w.h), p: esc(w.p), t: esc(tr(w)) });
      }
      ri++;
      setTimeout(nextRound, isOk ? 600 : 1800);
    }
  }
  function finish() {
    clearInterval(timer);
    const score = targets.length ? Math.round(ok / targets.length * 100) : 0;
    recordScore(state.level, state.day, 'review', tier, score);
    scoreScreen(t('act12.title'), score, t('ex.answersOk', { a: ok, b: targets.length }), () => openReviewGame(tier));
  }
}

/* ================= JEU 4 : MÉMOIRE / CONCENTRATION (tous les mots déjà étudiés) ================= */
function openMemoryGame(tier) {
  const day = dayWords(state.level, state.day);
  const cfg = {
    t1: { daysBack: 1, pairs: 6, pairType: 'pinyin' },
    t2: { daysBack: 6, pairs: 8, pairType: 'trad' },
    t3: { daysBack: 30, pairs: 10, pairType: 'trad' },
  }[tier];
  let pool;
  if (cfg.daysBack >= 30) {
    pool = prevDaysWords(state.level, state.day).concat(day);
  } else {
    const words = WORDS[state.level] || [];
    const days = chunkWords(words, TOTAL_DAYS);
    const from = Math.max(0, state.day - 1 - cfg.daysBack);
    pool = [];
    for (let d = from; d <= state.day - 1; d++) pool = pool.concat(days[d] || []);
  }
  const pairs = shuffle(pool).slice(0, Math.min(cfg.pairs, pool.length));
  let moves = 0, found = 0;

  openExScreen(t('act14.title'), t('act14.sub'), `
    <div class="tac" id="mem-start" style="padding-top:30px">
      <div style="font-size:72px">🧠</div>
      <h2 class="t2" style="margin-top:16px">${t('memory.ready')}</h2>
      <p class="muted" style="margin-top:8px;max-width:460px;margin-left:auto;margin-right:auto;line-height:1.6">${t('act14.desc')}</p>
      <button class="btn gold" id="mem-go" style="margin-top:22px;font-size:16px;padding:15px 34px">${t('robot.start')}</button>
    </div>`, () => { });

  $('#mem-go').addEventListener('click', renderBoard);

  function renderBoard() {
    const cards = shuffle(
      pairs.map((w, i) => ({ id: i, type: 'h', txt: w.h, big: true }))
        .concat(pairs.map((w, i) => ({ id: i, type: cfg.pairType === 'pinyin' ? 'p' : 't', txt: cfg.pairType === 'pinyin' ? w.p : tr(w), big: false })))
    );
    setRoundBadge(t('memory.pairs', { a: found, b: pairs.length }));
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <p class="muted tac">${t('memory.inst')}</p>
      <div class="mem-grid" id="mem-grid">
        ${cards.map(c => `
          <div class="mem-card" data-idx="0" data-id="${c.id}" data-type="${c.type}">
            <div class="mem-inner">
              <div class="mem-face mem-back">旅</div>
              <div class="mem-face mem-front ${c.type === 'h' ? 'hanzi-font' : ''}" style="${c.big ? 'font-size:22px' : 'font-size:13px'}">${esc(c.txt)}</div>
            </div>
          </div>`).join('')}
      </div>
      <div class="flex" style="justify-content:center;margin-top:20px">
        <div class="small muted" id="mem-progress">${t('memory.moves', { n: moves })}</div>
      </div>`;
    let first = null, locked = false;
    const els = $$('#mem-grid .mem-card');
    els.forEach(el => el.addEventListener('click', () => {
      if (locked || el.classList.contains('flipped') || el.classList.contains('matched')) return;
      el.classList.add('flipped');
      soundClick();
      if (!first) { first = el; return; }
      moves++;
      $('#mem-progress').textContent = t('memory.moves', { n: moves });
      const ok = first.dataset.id === el.dataset.id && first.dataset.type !== el.dataset.type;
      if (ok) {
        first.classList.add('matched'); el.classList.add('matched');
        soundOk();
        found++;
        setRoundBadge(t('memory.pairs', { a: found, b: pairs.length }));
        first = null;
        if (found === pairs.length) {
          setTimeout(() => {
            const score = Math.round(pairs.length / Math.max(moves, pairs.length) * 100);
            recordScore(state.level, state.day, 'memory', tier, score);
            scoreScreen(t('act14.title'), score, t('memory.moves', { n: moves }), () => openMemoryGame(tier));
          }, 700);
        }
      } else {
        locked = true;
        soundBad();
        const a = first, b = el;
        setTimeout(() => {
          a.classList.remove('flipped'); b.classList.remove('flipped');
          first = null; locked = false;
        }, 750);
      }
    }));
  }
}
