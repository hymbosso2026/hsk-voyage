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
