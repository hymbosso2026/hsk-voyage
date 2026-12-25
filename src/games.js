/* ============ HSK VOYAGE — Jeux (Robot & Cartes mémoire) ============ */

/* ================= JEU 1 : LE ROBOT ================= */
function openRobotGame() {
  const day = dayWords(state.level, state.day);
  const prev = prevDaysWords(state.level, state.day);
  const ROUNDS = Math.min(8, Math.max(5, day.length));
  const targets = pick(day, ROUNDS);
  const distractors = shuffle(day.concat(prev)).filter(w => !targets.includes(w));

  openExScreen('🤖 Jeu · Le Robot', 'Le robot prononce un mot en pinyin. Trouvez le bon caractère en moins de 10 secondes !', `
    <div class="tac" id="robot-start" style="padding-top:30px">
      <div class="robot">🤖</div>
      <h2 class="t2" style="margin-top:16px">Prêt à jouer ?</h2>
      <p class="muted" style="margin-top:8px;max-width:460px;margin-left:auto;margin-right:auto;line-height:1.6">
        ${ROUNDS} manches. Le robot prononce un mot (ou cliquez 🔊 pour réécouter). Vous avez <b>10 secondes</b> pour cliquer le bon caractère parmi 6. Sans réponse, le jeu continue automatiquement.</p>
      <button class="btn gold" id="robot-go" style="margin-top:22px;font-size:16px;padding:15px 34px">▶️ Démarrer le jeu</button>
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
    // distracteurs : autres mots du jour + mots des jours précédents, sans doublons
    const pool = [];
    shuffle(day.concat(prev)).forEach(x => {
      if (x.h !== w.h && !pool.some(p => p.h === x.h) && pool.length < 5) pool.push(x);
    });
    const options = shuffle([w].concat(pool));
    setRoundBadge(`Manche ${ri + 1}/${ROUNDS} · Score : ${ok}/${ri}`);
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="tac">
        <div class="robot" id="robot-anim">🤖</div>
        <p class="muted" style="margin-top:8px" id="robot-say">Le robot parle… 🔊</p>
        <div class="countdown"><i id="cd-bar" style="width:100%"></i></div>
        <div class="small muted" id="cd-txt">10 s</div>
        <div class="answer-grid" id="answer-grid">
          ${options.map(o => `<button class="answer-card hanzi-font" data-h="${esc(o.h)}">${esc(o.h)}</button>`).join('')}
        </div>
        <button class="btn ghost sm" style="margin-top:18px" id="robot-replay">🔊 Réécouter</button>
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
        $('#robot-say').innerHTML = `C'était <b class="hanzi-font">${esc(w.h)}</b> (${esc(w.p)}) — ${esc(tr(w))}`;
      }
      ri++;
      setTimeout(nextRound, isOk ? 700 : 2000);
    }
  }
  function finish() {
    clearInterval(timer);
    const score = Math.round(ok / ROUNDS * 100);
    recordScore(state.level, state.day, 'robot', 'best', score);
    scoreScreen('🤖 Jeu · Le Robot', score, `${ok}/${ROUNDS} réponses correctes à temps.`, () => openRobotGame());
  }
}

/* ================= JEU 2 : CARTES MÉMOIRE ================= */
function openCardsGame() {
  const day = dayWords(state.level, state.day);
  const MODES = [
    { id: 'h2t', name: 'Caractère → Sens', front: w => w.h, back: w => `${w.p} · ${tr(w)}` },
    { id: 't2h', name: 'Sens → Caractère', front: w => tr(w), back: w => `${w.h} · ${w.p}` },
    { id: 'p2h', name: 'Pinyin → Caractère', front: w => w.p, back: w => `${w.h} · ${tr(w)}` },
  ];
  let mode = MODES[0];
  let deck = shuffle(day.slice());
  let idx = 0, knownFirst = 0, revised = 0;
  const PASSES = new Map(); // nb de passages par mot (max 3)

  openExScreen('🃏 Jeu · Cartes mémoire', 'Retournez la carte, puis dites honnêtement si vous connaissiez le mot. Les cartes ratées reviennent jusqu\'à la maîtrise.', `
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
      <button class="btn" style="background:linear-gradient(135deg,#d33,#e63946)" id="fc-no">😕 À revoir</button>
      <button class="btn" style="background:linear-gradient(135deg,#2fae7a,var(--jade))" id="fc-yes">😃 Je le savais</button>`;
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
        deck.splice(idx, 1); // 3e échec : on abandonne le mot ce tour (il reviendra au prochain jeu)
      }
    }
    if (deck.length === 0) return finish();
    idx = Math.min(idx, deck.length - 1);
    renderCard();
  }
  function renderCard() {
    const w = deck[idx];
    fc.classList.remove('flipped');
    $('#fc-actions').innerHTML = '<button class="btn ghost sm" id="fc-speak2">🔊 Prononcer</button>';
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
      <div class="flex" style="justify-content:space-between"><span class="small muted">Cartes restantes : ${deck.length}</span><span class="small muted">À revoir : ${revised}</span></div>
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
    scoreScreen('🃏 Jeu · Cartes mémoire', score, `${knownFirst}/${day.length} connus du premier coup · ${revised} révisions.`, () => openCardsGame());
  }
  resetDeck();
}
