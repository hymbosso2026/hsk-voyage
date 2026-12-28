/* ============ HSK VOYAGE — Exercices 1 à 5 ============ */

function openExScreen(title, subtitle, html, bind) {
  const old = $('#ex-screen'); if (old) old.remove();
  const scr = document.createElement('div');
  scr.className = 'ex-screen';
  scr.id = 'ex-screen';
  scr.innerHTML = `
    <div class="ex-top">
      <button class="btn ghost sm" data-ex-close>✕</button>
      <div><div style="font-weight:800;font-size:16px">${title}</div><div class="small muted">${subtitle}</div></div>
      <div class="spacer"></div>
      <div id="ex-round-badge"></div>
    </div>
    <div class="ex-body">${html}</div>`;
  document.body.appendChild(scr);
  scr.querySelector('[data-ex-close]').addEventListener('click', closeExScreen);
  document.addEventListener('keydown', escClose);
  if (bind) bind();
  window.scrollTo(0, 0);
}
function escClose(e) { if (e.key === 'Escape') closeExScreen(); }
function closeExScreen() {
  document.removeEventListener('keydown', escClose);
  const s = $('#ex-screen'); if (s) s.remove();
  speechSynthesis && speechSynthesis.cancel();
  render();
}
function setRoundBadge(txt) { const b = $('#ex-round-badge'); if (b) b.innerHTML = txt; }

function scoreScreen(title, score, extra, onReplay) {
  const stars = score >= 90 ? '⭐⭐⭐' : score >= 70 ? '⭐⭐' : score >= 50 ? '⭐' : '💪';
  const msg = score >= 90 ? t('ex.great') : score >= 70 ? t('ex.good') : score >= 50 ? t('ex.ok') : t('ex.retry');
  const body = $('#ex-screen .ex-body');
  body.innerHTML = `
    <div class="score-screen">
      <div class="score-big ${score >= 80 ? 'jade' : 'gold'}">${score}%</div>
      <div class="stars">${stars}</div>
      <p style="font-size:17px;font-weight:700">${msg}</p>
      ${extra ? `<p class="muted small" style="margin-top:10px">${extra}</p>` : ''}
      <div class="flex" style="justify-content:center;margin-top:26px;gap:12px">
        ${onReplay ? `<button class="btn gold" data-replay>${t('ex.replay')}</button>` : ''}
        <button class="btn" data-ex-close>${t('ex.finish')}</button>
      </div>
    </div>`;
  if (onReplay) body.querySelector('[data-replay]').addEventListener('click', onReplay);
  body.querySelector('[data-ex-close]').addEventListener('click', closeExScreen);
  if (score >= 80) confetti(70);
  else if (score >= 50) confetti(30);
}

/* ================= EXERCICES 1 & 2 : RELIER AVEC FLÈCHES ================= */
function openLinkExercise(mode, tier) {
  const tt = mode === 'pinyin'
    ? { title: t('ex1.title'), sub: t('ex1.sub') }
    : { title: t('ex2.title'), sub: t('ex2.sub') };
  const sizes = { t1: 5, t2: 0, t3: 0 };
  const day = dayWords(state.level, state.day);
  let base = [];
  if (tier === 't1') base = pick(day, Math.min(sizes.t1, day.length));
  else if (tier === 't2') base = day.slice();
  else base = day.slice().concat(pick(prevDaysWords(state.level, state.day), 4));
  base = shuffle(base);
  const ROUND = 12;
  const rounds = [];
  for (let i = 0; i < base.length; i += ROUND) rounds.push(base.slice(i, i + ROUND));
  const total = base.length;

  let ri = 0, cumScore = 0, cumCorrect = 0, answered = 0;

  openExScreen(tt.title, tt.sub + ` · ${tier.toUpperCase()}`, '', () => renderRound());

  function renderRound() {
    const words = rounds[ri];
    setRoundBadge(t('ex.manche') + ' ' + (ri + 1) + '/' + rounds.length + ' · ' + total + ' ' + t('ex.mots'));
    const rightItems = words.map((w, i) => ({ idx: i, txt: mode === 'pinyin' ? w.p : tr(w) }));
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="link-cols" id="link-cols">
        <div class="link-col" id="col-left">
          ${words.map((w, i) => `<button class="link-item hanzi-font" data-l="${i}">${esc(w.h)}</button>`).join('')}
        </div>
        <div class="link-col" id="col-right">
          ${shuffle(rightItems).map(r => `<button class="link-item" data-r="${r.idx}" style="font-size:15px">${esc(r.txt)}</button>`).join('')}
        </div>
        <svg class="svg-lines" id="svg-lines"></svg>
      </div>
      <div class="flex" style="justify-content:center;margin-top:22px;gap:12px">
        <button class="btn ghost" id="btn-undo">${t('ex.undo')}</button>
        <button class="btn ghost" id="btn-clear">${t('ex.clear')}</button>
        <button class="btn" id="btn-validate" disabled>${t('ex.validate')}</button>
      </div>`;
    const pairs = [];
    let selL = null;
    const leftBtns = $$('#col-left .link-item'), rightBtns = $$('#col-right .link-item');
    leftBtns.forEach(b => b.addEventListener('click', () => {
      if (b.classList.contains('locked')) return;
      leftBtns.forEach(x => x.classList.remove('sel'));
      selL = +b.dataset.l; b.classList.add('sel');
    }));
    rightBtns.forEach(b => b.addEventListener('click', () => {
      if (selL === null || b.classList.contains('locked')) return;
      const lBtn = leftBtns.find(x => +x.dataset.l === selL);
      pairs.push({ l: selL, r: +b.dataset.r, lBtn, rBtn: b });
      lBtn.classList.remove('sel'); lBtn.classList.add('locked');
      b.classList.add('locked');
      selL = null;
      drawArrows();
      $('#btn-validate').disabled = pairs.length < words.length;
    }));
    $('#btn-undo').addEventListener('click', () => {
      const last = pairs.pop();
      if (!last) return;
      last.lBtn.classList.remove('locked'); last.rBtn.classList.remove('locked');
      drawArrows(); $('#btn-validate').disabled = true;
    });
    $('#btn-clear').addEventListener('click', () => {
      pairs.length = 0;
      $$('#link-cols .link-item').forEach(x => x.classList.remove('locked', 'sel', 'wrong', 'good'));
      drawArrows(); $('#btn-validate').disabled = true;
    });
    function drawArrows() {
      const svg = $('#svg-lines'), c = $('#link-cols');
      if (!svg || !c) return;
      const cr = c.getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${cr.width} ${cr.height}`);
      svg.innerHTML = pairs.map(p => {
        const a = p.lBtn.getBoundingClientRect(), b = p.rBtn.getBoundingClientRect();
        const x1 = a.right - cr.left, y1 = a.top + a.height / 2 - cr.top;
        const x2 = b.left - cr.left, y2 = b.top + b.height / 2 - cr.top;
        const mx = (x1 + x2) / 2;
        const ok = p.l === p.r;
        const color = p.checked !== undefined ? (ok ? '#3ecf8e' : '#e63946') : '#f5c56b';
        return `<path d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" stroke="${color}" stroke-width="2.4" fill="none" stroke-dasharray="6 5" opacity=".95"/>`;
      }).join('');
    }
    window.addEventListener('resize', drawArrows);
    window.addEventListener('scroll', drawArrows);
    $('#btn-validate').addEventListener('click', () => {
      let correct = 0;
      pairs.forEach(p => {
        const ok = p.l === p.r;
        p.checked = true;
        if (ok) { correct++; p.lBtn.classList.add('good'); p.rBtn.classList.add('good'); }
        else { p.lBtn.classList.add('wrong'); p.rBtn.classList.add('wrong'); }
      });
      drawArrows();
      answered += words.length; cumCorrect += correct;
      const score = Math.round(correct / words.length * 100);
      cumScore = Math.round(cumCorrect / answered * 100);
      soundBad();
      setTimeout(() => {
        if (score >= PASS_SCORE) soundOk();
        showLinkScore(score, correct, words.length, () => {
          if (ri + 1 < rounds.length) { ri++; renderRound(); }
          else {
            recordScore(state.level, state.day, mode === 'pinyin' ? 'ex1' : 'ex2', tier, cumScore);
            scoreScreen(tt.title, cumScore, t('ex.correctLinks', { a: cumCorrect, b: answered }), () => { cumScore = 0; cumCorrect = 0; answered = 0; ri = 0; renderRound(); });
          }
        });
      }, 1100);
    });
  }
  function showLinkScore(score, correct, n, next) {
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="score-screen">
        <div class="score-big ${score >= PASS_SCORE ? 'jade' : 'gold'}">${score}%</div>
        <div class="stars">${score >= 90 ? '⭐⭐⭐' : score >= PASS_SCORE ? '⭐⭐' : score >= 50 ? '⭐' : '💪'}</div>
        <p style="font-weight:700;font-size:17px">${t('ex.correctLinks', { a: correct, b: n })}</p>
        <div class="flex" style="justify-content:center;margin-top:22px;gap:12px">
          <button class="btn" id="btn-next">${ri + 1 < rounds.length ? t('ex.nextRound') : t('ex.final')}</button>
        </div>
      </div>`;
    body.querySelector('#btn-next').addEventListener('click', next);
  }
}

/* ================= EXERCICE 3 : PAIRES MÉLANGÉES ================= */
function openPairsExercise() {
  const day = dayWords(state.level, state.day);
  const ROUND = 10;
  const rounds = [];
  for (let i = 0; i < day.length; i += ROUND) rounds.push(day.slice(i, i + ROUND));
  let ri = 0, mistakes = 0;

  openExScreen(t('ex3.title'), t('ex3.sub'), '', () => renderRound());

  function renderRound() {
    const words = shuffle(rounds[ri]);
    setRoundBadge(t('ex.manche') + ' ' + (ri + 1) + '/' + rounds.length + ' · ' + day.length + ' ' + t('ex.mots'));
    const cards = shuffle(
      words.map((w, i) => ({ key: i, txt: w.h, type: 'h', cls: 'hanzi-font', big: true }))
        .concat(words.map((w, i) => ({ key: i, txt: w.p, type: 'p', cls: '', big: false })))
    );
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <p class="muted tac">${t('ex.pairsToForm', { n: words.length })}</p>
      <div class="pair-grid" id="pair-grid">
        ${cards.map((c, i) => `<div class="pair-card ${c.cls}" data-idx="${i}" data-key="${c.key}" data-type="${c.type}" style="${c.big ? 'font-size:24px' : 'font-size:15px'}"><span class="badge">${c.type === 'h' ? '字' : '音'}</span>${esc(c.txt)}</div>`).join('')}
      </div>
      <div class="flex" style="justify-content:center;margin-top:20px;gap:12px">
        <div class="small muted" id="pair-progress"></div>
      </div>`;
    let sel = null, matched = 0, roundMistakes = 0;
    const grid = $('#pair-grid');
    const els = $$('.pair-card', grid);
    els.forEach(el => el.addEventListener('click', () => {
      if (el.classList.contains('matched')) return;
      if (!sel) { sel = el; el.classList.add('sel'); soundClick(); return; }
      if (sel === el) { el.classList.remove('sel'); sel = null; return; }
      if (sel.dataset.type === el.dataset.type) { sel.classList.remove('sel'); sel = el; el.classList.add('sel'); soundClick(); return; }
      const ok = sel.dataset.key === el.dataset.key;
      if (ok) {
        matched++;
        sel.classList.remove('sel'); sel.classList.add('matched');
        el.classList.add('matched');
        soundOk();
        sel = null;
        if (matched === words.length) {
          mistakes += roundMistakes;
          setTimeout(() => {
            if (ri + 1 < rounds.length) { ri++; renderRound(); }
            else {
              const totalScore = Math.max(0, Math.round((day.length - mistakes) / day.length * 100));
              recordScore(state.level, state.day, 'ex3', 'go', totalScore);
              scoreScreen(t('ex3.title'), totalScore, t('ex.pairsFirst', { a: Math.max(0, day.length - mistakes), b: day.length }), () => { ri = 0; mistakes = 0; renderRound(); });
            }
          }, 800);
        }
      } else {
        roundMistakes++;
        const s = sel; el.classList.add('wrong'); s.classList.add('wrong');
        soundBad();
        setTimeout(() => { el.classList.remove('wrong'); s.classList.remove('wrong', 'sel'); }, 420);
        sel = null;
      }
    }));
  }
}

/* ================= EXERCICE 4 : COMPOSER LES CARACTÈRES ================= */
function openBuilderExercise() {
  const day = dayWords(state.level, state.day);
  const poolWords = day.concat(pick(prevDaysWords(state.level, state.day), 10));
  const ROUNDS = 10;
  const targets = pick(day, Math.min(ROUNDS, day.length));
  let ri = 0, correct = 0;

  openExScreen(t('ex4.title'), t('ex4.sub'), '', () => renderRound());

  function renderRound() {
    const w = targets[ri];
    const chars = w.h.split('');
    const nd = Math.max(3, 8 - chars.length);
    const decoyChars = [];
    shuffle(poolWords.filter(x => x.h !== w.h)).some(x => {
      x.h.split('').forEach(c => { if (!chars.includes(c) && !decoyChars.includes(c) && decoyChars.length < nd) decoyChars.push(c); });
      return decoyChars.length >= nd;
    });
    const tiles = shuffle(chars.concat(decoyChars));
    setRoundBadge(t('ex.mot') + ' ' + (ri + 1) + '/' + targets.length);
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="builder-target">
        <div class="bpy">${esc(w.p)}</div>
        <div class="btr">${esc(tr(w))}</div>
        <div class="builder-slots" id="builder-slots">
          ${chars.map((c, i) => `<div class="builder-slot" data-slot="${i}"></div>`).join('')}
        </div>
      </div>
      <p class="muted tac">${t('ex.chooseChars', { n: chars.length })}</p>
      <div class="tile-pool" id="tile-pool">
        ${tiles.map(c => `<button class="tile hanzi-font" data-c="${esc(c)}">${esc(c)}</button>`).join('')}
      </div>
      <div class="flex" style="justify-content:center;margin-top:22px;gap:12px">
        <button class="btn ghost" id="btn-undo2">${t('ex.erase')}</button>
        <button class="btn" id="btn-check" disabled>${t('ex.verify')}</button>
      </div>`;
    const slots = $$('#builder-slots .builder-slot');
    let filled = [];
    function sync() {
      slots.forEach((s, i) => {
        s.textContent = filled[i] || '';
        s.classList.toggle('filled', !!filled[i]);
      });
      $('#btn-check').disabled = filled.length !== chars.length;
    }
    $$('#tile-pool .tile').forEach(t => t.addEventListener('click', () => {
      if (filled.length >= chars.length || t.classList.contains('used')) return;
      t.classList.add('used');
      filled.push(t.dataset.c);
      soundClick();
      sync();
    }));
    slots.forEach(s => s.addEventListener('click', () => {
      if (!s.classList.contains('filled')) return;
      const i = +s.dataset.slot;
      const c = filled[i];
      filled.splice(i, 1);
      const t = $$('#tile-pool .tile').find(x => x.dataset.c === c && x.classList.contains('used'));
      if (t) t.classList.remove('used');
      sync();
    }));
    $('#btn-undo2').addEventListener('click', () => {
      filled.length = 0;
      $$('#tile-pool .tile').forEach(x => x.classList.remove('used'));
      sync();
    });
    $('#btn-check').addEventListener('click', () => {
      const ok = filled.join('') === w.h;
      if (ok) { correct++; soundOk(); }
      else { soundBad(); }
      const body2 = $('#ex-screen .ex-body');
      body2.innerHTML = `
        <div class="score-screen">
          <div style="font-size:52px">${ok ? '✅' : '❌'}</div>
          <p style="margin-top:12px;font-weight:700;font-size:17px">${ok ? t('ex.goodWord') : t('ex.rightWas')}</p>
          <p class="hanzi-font" style="font-size:34px;margin-top:8px">${esc(w.h)}</p>
          <p class="muted" style="margin-top:6px">${esc(w.p)} — ${esc(tr(w))}</p>
          <button class="btn" style="margin-top:22px" id="btn-nextw">${ri + 1 < targets.length ? t('ex.next') : t('ex.final')}</button>
        </div>`;
      $('#btn-nextw').addEventListener('click', () => {
        if (ri + 1 < targets.length) { ri++; renderRound(); }
        else {
          const score = Math.round(correct / targets.length * 100);
          recordScore(state.level, state.day, 'ex4', 'go', score);
          scoreScreen(t('ex4.title'), score, t('ex.wordsOk', { a: correct, b: targets.length }), () => { ri = 0; correct = 0; renderRound(); });
        }
      });
    });
  }
}

/* ================= EXERCICE 5 : TEXTE À TROUS ================= */
function openClozeExercise() {
  const day = dayWords(state.level, state.day);
  const N = 10;
  const words = pick(day, Math.min(N, day.length));
  const decoys = pick(day.filter(w => !words.includes(w)).concat(prevDaysWords(state.level, state.day)), 5);
  const pool = shuffle(words.concat(decoys));
  const frames = [
    w => `今天学的新词：<span class="cloze-slot empty" data-i="${words.indexOf(w)}">····</span>（<span class="cloze-hint">${esc(w.p)}</span>）。`,
    w => `请写出《${esc(tr(w))}》的汉字：<span class="cloze-slot empty" data-i="${words.indexOf(w)}">····</span>（<span class="cloze-hint">${esc(w.p)}</span>）。`,
    w => `汉字的写法：<span class="cloze-slot empty" data-i="${words.indexOf(w)}">····</span>（<span class="cloze-hint">${esc(w.p)}</span>），意思是《${esc(tr(w))}》。`,
  ];

  openExScreen(t('ex5.title'), t('ex5.sub'), '', () => {
    setRoundBadge(t('ex.trous', { n: words.length }));
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="cloze-text hanzi-font" id="cloze-text">
        ${words.map((w, i) => `<p style="margin-bottom:10px">${i + 1}. ${frames[i % frames.length](w)}</p>`).join('')}
      </div>
      <p class="muted tac" style="margin-top:16px">${t('ex.clickHole')}</p>
      <div class="cloze-pool" id="cloze-pool">
        ${pool.map(w => `<button class="cloze-chip hanzi-font" data-w="${esc(w.h)}">${esc(w.h)}</button>`).join('')}
      </div>
      <div class="flex" style="justify-content:center;margin-top:22px;gap:12px">
        <button class="btn ghost" id="btn-clr">${t('ex.clear')}</button>
        <button class="btn" id="btn-ver" disabled>${t('ex.verify')}</button>
      </div>`;
    let active = null;
    const slots = $$('#cloze-text .cloze-slot');
    function sync() { $('#btn-ver').disabled = slots.some(s => s.classList.contains('empty')); }
    slots.forEach(s => s.addEventListener('click', () => {
      slots.forEach(x => x.style.outline = 'none');
      active = s;
      s.style.outline = '2px solid var(--gold)';
    }));
    $$('#cloze-pool .cloze-chip').forEach(c => c.addEventListener('click', () => {
      if (!active || c.classList.contains('used')) return;
      active.textContent = c.dataset.w;
      active.classList.remove('empty');
      active.dataset.ans = c.dataset.w;
      c.classList.add('used');
      soundClick();
      active = null;
      slots.forEach(x => x.style.outline = 'none');
      sync();
    }));
    slots.forEach(s => s.addEventListener('dblclick', () => {
      if (s.classList.contains('empty')) return;
      const w = s.dataset.ans;
      const chip = $$('#cloze-pool .cloze-chip').find(c => c.dataset.w === w && c.classList.contains('used'));
      if (chip) chip.classList.remove('used');
      s.textContent = '····'; s.classList.add('empty'); delete s.dataset.ans;
      sync();
    }));
    $('#btn-clr').addEventListener('click', () => {
      slots.forEach(s => { s.textContent = '····'; s.classList.add('empty'); s.classList.remove('wrong'); delete s.dataset.ans; });
      $$('#cloze-pool .cloze-chip').forEach(c => c.classList.remove('used'));
      sync();
    });
    $('#btn-ver').addEventListener('click', () => {
      let ok = 0;
      slots.forEach(s => {
        const i = +s.dataset.i;
        const good = s.dataset.ans === words[i].h;
        if (good) { ok++; s.classList.add('good'); }
        else { s.classList.add('wrong'); s.textContent = words[i].h; }
      });
      const score = Math.round(ok / words.length * 100);
      if (score >= PASS_SCORE) soundOk(); else soundBad();
      setTimeout(() => {
        recordScore(state.level, state.day, 'ex5', 'go', score);
        scoreScreen(t('ex5.title'), score, t('ex.holesOk', { a: ok, b: words.length }), () => { openClozeExercise(); });
      }, 1200);
    });
  });
}

/* ================= EXERCICE 6 : QCM (pinyin → caractères) ================= */
function openQcmExercise() {
  const day = dayWords(state.level, state.day);
  const prev = prevDaysWords(state.level, state.day);
  const bank = day.concat(prev);
  const targets = shuffle(day.slice()).slice(0, Math.min(12, day.length));
  let qi = 0, correct = 0;

  openExScreen(t('act8.title'), t('act8.sub'), '', () => renderQ());

  function renderQ() {
    const w = targets[qi];
    const distractors = shuffle(bank.filter(x => x.h !== w.h)).slice(0, 4);
    const opts = shuffle([w].concat(distractors));
    setRoundBadge(t('ex.mot') + ' ' + (qi + 1) + '/' + targets.length);
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="tac" style="margin-top:10px">
        <p class="muted">${t('qcm.choose')}</p>
        <div class="fc-hz hanzi-font" style="font-size:46px;color:var(--gold);margin:20px 0 10px">${esc(w.p)}</div>
        <div class="answer-grid" id="qcm-grid" style="max-width:640px;margin:18px auto 0">
          ${opts.map(o => `<button class="answer-card hanzi-font" data-h="${esc(o.h)}">${esc(o.h)}</button>`).join('')}
        </div>
      </div>`;
    $$('#qcm-grid .answer-card').forEach(b => b.addEventListener('click', () => {
      if (b.classList.contains('good') || b.classList.contains('bad')) return;
      const ok = b.dataset.h === w.h;
      if (ok) { correct++; b.classList.add('good'); soundOk(); }
      else {
        b.classList.add('bad'); soundBad();
        $$('#qcm-grid .answer-card').forEach(x => { if (x.dataset.h === w.h) x.classList.add('good'); });
      }
      qi++;
      setTimeout(() => {
        if (qi < targets.length) renderQ();
        else {
          const score = Math.round(correct / targets.length * 100);
          recordScore(state.level, state.day, 'qcm', 'go', score);
          scoreScreen(t('act8.title'), score, t('ex.answersOk', { a: correct, b: targets.length }), () => openQcmExercise());
        }
      }, ok ? 700 : 1500);
    }));
  }
}

/* ================= EXERCICE 7 : RAPIDITÉ 10 s (caractère → traduction) ================= */
function openRapidExercise() {
  const day = dayWords(state.level, state.day);
  const targets = pick(day, Math.min(10, day.length));
  let qi = 0, knew = 0, missed = 0, timer = null, done = false;

  openExScreen(t('act9.title'), t('act9.sub'), '', () => renderR());

  function renderR() {
    const w = targets[qi];
    done = false;
    setRoundBadge(t('ex.mot') + ' ' + (qi + 1) + '/' + targets.length);
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="tac">
        <p class="muted">${t('rapid.inst')}</p>
        <div class="fc-wrap" style="max-width:340px;margin-top:20px">
          <div class="flashcard" style="height:200px;cursor:default">
            <div class="fc-face fc-front"><div class="fc-hz hanzi-font">${esc(w.h)}</div><div class="fc-py">${esc(w.p)}</div></div>
          </div>
        </div>
        <div class="countdown" style="max-width:340px;margin:20px auto 0"><i id="cd-bar" style="width:100%"></i></div>
        <div class="small muted" id="cd-txt">10 s</div>
        <button class="btn ghost sm" style="margin-top:16px" id="rapid-show">${t('rapid.reveal')}</button>
      </div>`;
    const t0 = Date.now(); let remain = 10;
    const bar = $('#cd-bar'), txt = $('#cd-txt');
    clearInterval(timer);
    timer = setInterval(() => {
      remain = 10 - (Date.now() - t0) / 1000;
      if (remain <= 0) { clearInterval(timer); if (!done) { done = true; reveal(); } return; }
      bar.style.width = (remain / 10 * 100) + '%';
      txt.textContent = remain.toFixed(1) + ' s';
    }, 100);
    $('#rapid-show').addEventListener('click', () => { if (!done) { done = true; reveal(); } });

    function reveal() {
      clearInterval(timer);
      const body2 = $('#ex-screen .ex-body');
      body2.innerHTML = `
        <div class="tac">
          <div class="fc-wrap" style="max-width:340px;margin-top:10px">
            <div class="flashcard" style="height:200px;cursor:default">
              <div class="fc-face fc-front"><div class="fc-hz hanzi-font">${esc(w.h)}</div><div class="fc-py">${esc(w.p)}</div></div>
            </div>
          </div>
          <div class="t2" style="margin-top:16px">${esc(tr(w))}</div>
          <div class="flex" style="justify-content:center;gap:12px;margin-top:22px">
            <button class="btn" style="background:linear-gradient(135deg,#d33,#e63946)" id="rp-no">${t('cards.review')}</button>
            <button class="btn" style="background:linear-gradient(135deg,#2fae7a,var(--jade))" id="rp-yes">${t('cards.knew')}</button>
          </div>
        </div>`;
      $('#rp-yes').addEventListener('click', () => { knew++; soundOk(); next(); });
      $('#rp-no').addEventListener('click', () => { missed++; soundBad(); next(); });
    }
    function next() {
      qi++;
      if (qi < targets.length) renderR();
      else {
        const score = Math.round(knew / targets.length * 100);
        recordScore(state.level, state.day, 'rapid', 'go', score);
        scoreScreen(t('act9.title'), score, t('ex.knownFirst', { a: knew, b: targets.length, r: missed }), () => openRapidExercise());
      }
    }
  }
}

/* ================= EXERCICE 8 : ÉCRITURE 10 s (traduction → caractères) ================= */
function openWriteExercise() {
  const day = dayWords(state.level, state.day);
  const poolWords = day.concat(prevDaysWords(state.level, state.day));
  const targets = pick(day, Math.min(8, day.length));
  let qi = 0, correct = 0, timer = null, done = false;

  openExScreen(t('act10.title'), t('act10.sub'), '', () => renderW());

  function renderW() {
    const w = targets[qi];
    const chars = w.h.split('');
    const nd = Math.max(3, 8 - chars.length);
    const decoyChars = [];
    shuffle(poolWords.filter(x => x.h !== w.h)).some(x => {
      x.h.split('').forEach(c => { if (!chars.includes(c) && !decoyChars.includes(c) && decoyChars.length < nd) decoyChars.push(c); });
      return decoyChars.length >= nd;
    });
    const tiles = shuffle(chars.concat(decoyChars));
    done = false;
    setRoundBadge(t('ex.mot') + ' ' + (qi + 1) + '/' + targets.length);
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="tac">
        <p class="muted">${t('write.inst')}</p>
        <div class="builder-target" style="margin-top:16px">
          <div class="btr" style="font-size:24px;color:var(--txt);font-weight:700">${esc(tr(w))}</div>
          <div class="builder-slots" id="builder-slots">${chars.map((c, i) => `<div class="builder-slot" data-slot="${i}"></div>`).join('')}</div>
        </div>
        <div class="countdown" style="max-width:420px;margin:8px auto 0"><i id="cd-bar" style="width:100%"></i></div>
        <div class="small muted" id="cd-txt">10 s</div>
        <div class="tile-pool" id="tile-pool">${tiles.map(c => `<button class="tile hanzi-font" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
        <div class="flex" style="justify-content:center;margin-top:16px;gap:12px">
          <button class="btn ghost" id="btn-undo2">${t('ex.erase')}</button>
          <button class="btn" id="btn-check" disabled>${t('ex.verify')}</button>
        </div>
      </div>`;
    const slots = $$('#builder-slots .builder-slot');
    let filled = [];
    function sync() {
      slots.forEach((s, i) => { s.textContent = filled[i] || ''; s.classList.toggle('filled', !!filled[i]); });
      $('#btn-check').disabled = filled.length !== chars.length;
    }
    $$('#tile-pool .tile').forEach(t => t.addEventListener('click', () => {
      if (done || filled.length >= chars.length || t.classList.contains('used')) return;
      t.classList.add('used'); filled.push(t.dataset.c); soundClick(); sync();
    }));
    slots.forEach(s => s.addEventListener('click', () => {
      if (done || !s.classList.contains('filled')) return;
      const i = +s.dataset.slot; const c = filled[i]; filled.splice(i, 1);
      const t = $$('#tile-pool .tile').find(x => x.dataset.c === c && x.classList.contains('used'));
      if (t) t.classList.remove('used');
      sync();
    }));
    $('#btn-undo2').addEventListener('click', () => {
      if (done) return;
      filled.length = 0; $$('#tile-pool .tile').forEach(x => x.classList.remove('used')); sync();
    });
    const t0 = Date.now(); let remain = 10;
    const bar = $('#cd-bar'), txt = $('#cd-txt');
    clearInterval(timer);
    timer = setInterval(() => {
      remain = 10 - (Date.now() - t0) / 1000;
      if (remain <= 0) { clearInterval(timer); if (!done) { done = true; answer(false); } return; }
      bar.style.width = (remain / 10 * 100) + '%';
      txt.textContent = remain.toFixed(1) + ' s';
    }, 100);
    function answer(good) {
      clearInterval(timer);
      if (good) { correct++; soundOk(); } else soundBad();
      const body2 = $('#ex-screen .ex-body');
      body2.innerHTML = `
        <div class="score-screen">
          <div style="font-size:52px">${good ? '✅' : '⏰'}</div>
          <p style="margin-top:12px;font-weight:700;font-size:17px">${good ? t('ex.goodWord') : t('write.timeout')}</p>
          <p class="hanzi-font" style="font-size:34px;margin-top:8px">${esc(w.h)}</p>
          <p class="muted" style="margin-top:6px">${esc(w.p)} — ${esc(tr(w))}</p>
          <button class="btn" style="margin-top:22px" id="btn-nextw">${qi + 1 < targets.length ? t('ex.next') : t('ex.final')}</button>
        </div>`;
      $('#btn-nextw').addEventListener('click', () => {
        if (qi + 1 < targets.length) { qi++; renderW(); }
        else {
          const score = Math.round(correct / targets.length * 100);
          recordScore(state.level, state.day, 'write', 'go', score);
          scoreScreen(t('act10.title'), score, t('ex.wordsOk', { a: correct, b: targets.length }), () => openWriteExercise());
        }
      });
    }
    $('#btn-check').addEventListener('click', () => {
      if (done) return;
      const ok = filled.join('') === w.h;
      done = true;
      answer(ok);
    });
  }
}

/* ================= EXERCICE 9 : PHRASES À COMPLÉTER (4 niveaux) ================= */
function openPhraseExercise(tier) {
  const day = dayWords(state.level, state.day);
  const prev = prevDaysWords(state.level, state.day);
  const cfg = {
    t1: { n: 4, dist: 4, hint: 'both', prev: false },
    t2: { n: 6, dist: 5, hint: 'pinyin', prev: false },
    t3: { n: 6, dist: 6, hint: 'trad', prev: false },
    t4: { n: 8, dist: 8, hint: 'trad', prev: true },
  }[tier];
  const n = Math.min(cfg.n, day.length);
  const words = pick(day, n);
  const decoyBank = shuffle(day.filter(w => !words.includes(w)).concat(cfg.prev ? prev : []));
  const decoys = decoyBank.slice(0, Math.min(cfg.dist, decoyBank.length));
  const pool = shuffle(words.concat(decoys));
  const frames = [
    () => `请在句中用这个词：<slot>。`,
    () => `请写出这个词：<slot>。`,
    () => `老师写了：<slot>。`,
    () => `这个词是：<slot>。`,
    () => `请记住：<slot>。`,
    () => `今天学的词：<slot>。`,
  ];
  function hintOf(w) {
    if (cfg.hint === 'both') return `（${esc(w.p)} · ${esc(tr(w))}）`;
    if (cfg.hint === 'pinyin') return `（${esc(w.p)}）`;
    return `（${esc(tr(w))}）`;
  }

  openExScreen(t('act11.title'), t('act11.sub') + ' · ' + tier.toUpperCase(), '', () => {
    setRoundBadge(t('ex.trous', { n: words.length }));
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="cloze-text hanzi-font" id="cloze-text">
        ${words.map((w, i) => `<p style="margin-bottom:12px">${i + 1}. ${frames[i % frames.length]().replace('<slot>', `<span class="cloze-slot empty" data-i="${i}">····</span>`)}${hintOf(w)}</p>`).join('')}
      </div>
      <p class="muted tac" style="margin-top:16px">${t('ex.clickHole')}</p>
      <div class="cloze-pool" id="cloze-pool">
        ${pool.map(w => `<button class="cloze-chip hanzi-font" data-w="${esc(w.h)}">${esc(w.h)}</button>`).join('')}
      </div>
      <div class="flex" style="justify-content:center;margin-top:22px;gap:12px">
        <button class="btn ghost" id="btn-clr">${t('ex.clear')}</button>
        <button class="btn" id="btn-ver" disabled>${t('ex.verify')}</button>
      </div>`;
    let active = null;
    const slots = $$('#cloze-text .cloze-slot');
    function sync() { $('#btn-ver').disabled = slots.some(s => s.classList.contains('empty')); }
    slots.forEach(s => s.addEventListener('click', () => {
      slots.forEach(x => x.style.outline = 'none');
      active = s;
      s.style.outline = '2px solid var(--gold)';
    }));
    $$('#cloze-pool .cloze-chip').forEach(c => c.addEventListener('click', () => {
      if (!active || c.classList.contains('used')) return;
      active.textContent = c.dataset.w;
      active.classList.remove('empty');
      active.dataset.ans = c.dataset.w;
      c.classList.add('used');
      soundClick();
      active = null;
      slots.forEach(x => x.style.outline = 'none');
      sync();
    }));
    slots.forEach(s => s.addEventListener('dblclick', () => {
      if (s.classList.contains('empty')) return;
      const w = s.dataset.ans;
      const chip = $$('#cloze-pool .cloze-chip').find(c => c.dataset.w === w && c.classList.contains('used'));
      if (chip) chip.classList.remove('used');
      s.textContent = '····'; s.classList.add('empty'); delete s.dataset.ans;
      sync();
    }));
    $('#btn-clr').addEventListener('click', () => {
      slots.forEach(s => { s.textContent = '····'; s.classList.add('empty'); s.classList.remove('wrong'); delete s.dataset.ans; });
      $$('#cloze-pool .cloze-chip').forEach(c => c.classList.remove('used'));
      sync();
    });
    $('#btn-ver').addEventListener('click', () => {
      let ok = 0;
      slots.forEach(s => {
        const i = +s.dataset.i;
        const good = s.dataset.ans === words[i].h;
        if (good) { ok++; s.classList.add('good'); }
        else { s.classList.add('wrong'); s.textContent = words[i].h; }
      });
      const score = Math.round(ok / words.length * 100);
      if (score >= PASS_SCORE) soundOk(); else soundBad();
      setTimeout(() => {
        recordScore(state.level, state.day, 'phrase', tier, score);
        scoreScreen(t('act11.title'), score, t('ex.holesOk', { a: ok, b: words.length }), () => openPhraseExercise(tier));
      }, 1200);
    });
  });
}

/* ================= GRAND TEST DE NIVEAU (tous les mots déjà étudiés) ================= */
function openExamTest(tier) {
  const day = dayWords(state.level, state.day);
  const cfg = {
    t1: { daysBack: 1, rounds: 12, minutes: 3 },
    t2: { daysBack: 6, rounds: 18, minutes: 4 },
    t3: { daysBack: 30, rounds: 24, minutes: 5 },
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
  pool = shuffle(pool);
  const total = Math.min(cfg.rounds, pool.length);
  const wordsList = shuffle(pool).slice(0, total);
  const TYPES = ['py2h', 'h2t', 'listen', 'compose', 'p2t', 'h2p'];
  let qi = 0, correct = 0, missed = [], timer = null, finished = false, deadline = null, gTimer = null;

  openExScreen(t('act13.title'), t('act13.sub'), `
    <div class="tac" id="exam-start" style="padding-top:30px">
      <div style="font-size:72px">📋</div>
      <h2 class="t2" style="margin-top:16px">${t('exam.ready')}</h2>
      <p class="muted" style="margin-top:8px;max-width:480px;margin-left:auto;margin-right:auto;line-height:1.6">${t('exam.desc', { n: total })}</p>
      <button class="btn gold" id="exam-go" style="margin-top:22px;font-size:16px;padding:15px 34px">${t('robot.start')}</button>
    </div>`, () => { });

  // Chronomètre global + nettoyage à la fermeture
  const badge = $('#ex-round-badge');
  if (badge) badge.insertAdjacentHTML('beforebegin', '<div id="exam-time" class="ex-round-badge" style="color:var(--gold)"></div>');
  const closeBtn = $('#ex-screen [data-ex-close]');
  if (closeBtn) closeBtn.addEventListener('click', () => { clearInterval(gTimer); });

  $('#exam-go').addEventListener('click', () => {
    try { const c = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); c.resume(); audioCtx = audioCtx || c; } catch (e) { }
    startClock();
    nextQ();
  });

  function startClock() {
    deadline = Date.now() + cfg.minutes * 60000;
    updateClock();
    gTimer = setInterval(() => {
      const rem = deadline - Date.now();
      if (rem <= 0) { clearInterval(gTimer); finish(); return; }
      updateClock();
    }, 500);
  }
  function updateClock() {
    const el = $('#exam-time');
    if (!el) { clearInterval(gTimer); return; }
    const rem = Math.max(0, deadline - Date.now());
    const m = Math.floor(rem / 60000), s = Math.floor((rem % 60000) / 1000);
    el.textContent = '⏱ ' + m + ':' + String(s).padStart(2, '0');
  }

  function nextQ() {
    if (finished) return;
    if (qi >= wordsList.length) return finish();
    const w = wordsList[qi];
    const type = TYPES[qi % TYPES.length];
    setRoundBadge(t('ex.mot') + ' ' + (qi + 1) + '/' + wordsList.length + ' · ' + type.toUpperCase());
    if (type === 'py2h') renderPy2h(w);
    else if (type === 'h2t') renderH2t(w);
    else if (type === 'listen') renderListen(w);
    else if (type === 'p2t') renderP2t(w);
    else if (type === 'h2p') renderH2p(w);
    else renderCompose(w);
  }

  function after(ok) {
    if (finished) return;
    if (ok) { correct++; soundOk(); }
    else {
      soundBad();
      const cur = wordsList[qi];
      if (cur && !missed.some(m => m.h === cur.h)) missed.push({ h: cur.h, p: cur.p, t: tr(cur) });
    }
    qi++;
    setTimeout(nextQ, ok ? 700 : 1600);
  }

  function renderPy2h(w) {
    const opts = shuffle([w].concat(shuffle(pool.filter(x => x.h !== w.h && x.p !== w.p)).slice(0, 3)));
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="tac" style="margin-top:10px">
        <p class="muted">${t('qcm.choose')}</p>
        <div class="fc-hz hanzi-font" style="font-size:46px;color:var(--gold);margin:20px 0 10px">${esc(w.p)}</div>
        <div class="answer-grid" id="exam-grid" style="max-width:640px;margin:18px auto 0">
          ${opts.map(o => `<button class="answer-card hanzi-font" data-h="${esc(o.h)}">${esc(o.h)}</button>`).join('')}
        </div>
      </div>`;
    $$('#exam-grid .answer-card').forEach(b => b.addEventListener('click', () => {
      if (b.classList.contains('good') || b.classList.contains('bad')) return;
      const ok = b.dataset.h === w.h;
      if (ok) b.classList.add('good');
      else {
        b.classList.add('bad');
        $$('#exam-grid .answer-card').forEach(x => { if (x.dataset.h === w.h) x.classList.add('good'); });
      }
      after(ok);
    }));
  }

  function renderH2t(w) {
    const opts = shuffle([w].concat(shuffle(pool.filter(x => x.h !== w.h && tr(x) !== tr(w))).slice(0, 3)));
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="tac" style="margin-top:10px">
        <p class="muted">${t('rapid.inst')}</p>
        <div class="fc-hz hanzi-font" style="font-size:46px;margin:20px 0 10px">${esc(w.h)}</div>
        <div class="answer-grid" id="exam-grid" style="max-width:640px;margin:18px auto 0">
          ${opts.map(o => `<button class="answer-card" data-h="${esc(o.h)}" style="font-size:15px">${esc(tr(o))}</button>`).join('')}
        </div>
      </div>`;
    $$('#exam-grid .answer-card').forEach(b => b.addEventListener('click', () => {
      if (b.classList.contains('good') || b.classList.contains('bad')) return;
      const ok = b.dataset.h === w.h;
      if (ok) b.classList.add('good');
      else {
        b.classList.add('bad');
        $$('#exam-grid .answer-card').forEach(x => { if (x.dataset.h === w.h) x.classList.add('good'); });
      }
      after(ok);
    }));
  }

  function renderListen(w) {
    const opts = shuffle([w].concat(shuffle(pool.filter(x => x.h !== w.h)).slice(0, 3)));
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="tac">
        <div class="robot" id="robot-anim">🤖</div>
        <p class="muted" style="margin-top:8px" id="robot-say">${t('robot.speaking')}</p>
        <div class="countdown"><i id="cd-bar" style="width:100%"></i></div>
        <div class="small muted" id="cd-txt">5 s</div>
        <div class="answer-grid" id="exam-grid">
          ${opts.map(o => `<button class="answer-card hanzi-font" data-h="${esc(o.h)}">${esc(o.h)}</button>`).join('')}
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
      if (remain <= 0) { clearInterval(timer); if (!done) { done = true; answerL(null); } return; }
      bar.style.width = (remain / 5 * 100) + '%';
      txt.textContent = remain.toFixed(1) + ' s';
    }, 100);
    $('#robot-replay').addEventListener('click', () => speak(w.h, 0.95));
    $$('#exam-grid .answer-card').forEach(b => b.addEventListener('click', () => {
      if (done) return;
      done = true;
      clearInterval(timer);
      answerL(b.dataset.h === w.h ? b : null);
    }));
    function answerL(goodBtn) {
      anim.classList.remove('talking');
      if (goodBtn) { goodBtn.classList.add('good'); after(true); }
      else {
        $$('#exam-grid .answer-card').forEach(b => { if (b.dataset.h === w.h) b.classList.add('good'); });
        $('#robot-say').innerHTML = t('robot.was', { h: esc(w.h), p: esc(w.p), t: esc(tr(w)) });
        after(false);
      }
    }
  }

  function renderP2t(w) {
    const opts = shuffle([w].concat(shuffle(pool.filter(x => x.h !== w.h && tr(x) !== tr(w))).slice(0, 3)));
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="tac" style="margin-top:10px">
        <p class="muted">${t('rapid.inst')}</p>
        <div class="fc-hz hanzi-font" style="font-size:46px;color:var(--gold);margin:20px 0 10px">${esc(w.p)}</div>
        <div class="answer-grid" id="exam-grid" style="max-width:640px;margin:18px auto 0">
          ${opts.map(o => `<button class="answer-card" data-h="${esc(o.h)}" style="font-size:15px">${esc(tr(o))}</button>`).join('')}
        </div>
      </div>`;
    $$('#exam-grid .answer-card').forEach(b => b.addEventListener('click', () => {
      if (b.classList.contains('good') || b.classList.contains('bad')) return;
      const ok = b.dataset.h === w.h;
      if (ok) b.classList.add('good');
      else {
        b.classList.add('bad');
        $$('#exam-grid .answer-card').forEach(x => { if (x.dataset.h === w.h) x.classList.add('good'); });
      }
      after(ok);
    }));
  }

  function renderH2p(w) {
    const opts = shuffle([w].concat(shuffle(pool.filter(x => x.h !== w.h && x.p !== w.p)).slice(0, 3)));
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="tac" style="margin-top:10px">
        <p class="muted">${t('qcm.choose')}</p>
        <div class="fc-hz hanzi-font" style="font-size:46px;margin:20px 0 10px">${esc(w.h)}</div>
        <div class="answer-grid" id="exam-grid" style="max-width:640px;margin:18px auto 0">
          ${opts.map(o => `<button class="answer-card" data-p="${esc(o.p)}" style="font-size:15px;color:var(--gold)">${esc(o.p)}</button>`).join('')}
        </div>
      </div>`;
    $$('#exam-grid .answer-card').forEach(b => b.addEventListener('click', () => {
      if (b.classList.contains('good') || b.classList.contains('bad')) return;
      const ok = b.dataset.p === w.p;
      if (ok) b.classList.add('good');
      else {
        b.classList.add('bad');
        $$('#exam-grid .answer-card').forEach(x => { if (x.dataset.p === w.p) x.classList.add('good'); });
      }
      after(ok);
    }));
  }

  function renderCompose(w) {
    const chars = w.h.split('');
    const nd = Math.max(3, 8 - chars.length);
    const decoyChars = [];
    shuffle(pool.filter(x => x.h !== w.h)).some(x => {
      x.h.split('').forEach(c => { if (!chars.includes(c) && !decoyChars.includes(c) && decoyChars.length < nd) decoyChars.push(c); });
      return decoyChars.length >= nd;
    });
    const tiles = shuffle(chars.concat(decoyChars));
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="tac">
        <p class="muted">${t('write.inst')}</p>
        <div class="builder-target" style="margin-top:16px">
          <div class="btr" style="font-size:24px;color:var(--txt);font-weight:700">${esc(tr(w))}</div>
          <div class="builder-slots" id="builder-slots">${chars.map((c, i) => `<div class="builder-slot" data-slot="${i}"></div>`).join('')}</div>
        </div>
        <div class="tile-pool" id="tile-pool">${tiles.map(c => `<button class="tile hanzi-font" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
        <div class="flex" style="justify-content:center;margin-top:16px;gap:12px">
          <button class="btn ghost" id="btn-undo2">${t('ex.erase')}</button>
          <button class="btn" id="btn-check" disabled>${t('ex.verify')}</button>
        </div>
      </div>`;
    const slots = $$('#builder-slots .builder-slot');
    let filled = [];
    function sync() {
      slots.forEach((s, i) => { s.textContent = filled[i] || ''; s.classList.toggle('filled', !!filled[i]); });
      $('#btn-check').disabled = filled.length !== chars.length;
    }
    $$('#tile-pool .tile').forEach(t => t.addEventListener('click', () => {
      if (filled.length >= chars.length || t.classList.contains('used')) return;
      t.classList.add('used'); filled.push(t.dataset.c); soundClick(); sync();
    }));
    slots.forEach(s => s.addEventListener('click', () => {
      if (!s.classList.contains('filled')) return;
      const i = +s.dataset.slot; const c = filled[i]; filled.splice(i, 1);
      const t = $$('#tile-pool .tile').find(x => x.dataset.c === c && x.classList.contains('used'));
      if (t) t.classList.remove('used');
      sync();
    }));
    $('#btn-undo2').addEventListener('click', () => {
      filled.length = 0; $$('#tile-pool .tile').forEach(x => x.classList.remove('used')); sync();
    });
    $('#btn-check').addEventListener('click', () => {
      const ok = filled.join('') === w.h;
      const body2 = $('#ex-screen .ex-body');
      body2.innerHTML = `
        <div class="score-screen">
          <div style="font-size:52px">${ok ? '✅' : '❌'}</div>
          <p style="margin-top:12px;font-weight:700;font-size:17px">${ok ? t('ex.goodWord') : t('ex.rightWas')}</p>
          <p class="hanzi-font" style="font-size:34px;margin-top:8px">${esc(w.h)}</p>
          <p class="muted" style="margin-top:6px">${esc(w.p)} — ${esc(tr(w))}</p>
        </div>`;
      after(ok);
    });
  }

  function finish() {
    if (finished) return;
    finished = true;
    clearInterval(timer);
    clearInterval(gTimer);
    const score = wordsList.length ? Math.round(correct / wordsList.length * 100) : 0;
    recordScore(state.level, state.day, 'exam', tier, score);
    const stars = score >= 90 ? '⭐⭐⭐' : score >= 70 ? '⭐⭐' : score >= 50 ? '⭐' : '💪';
    const msg = score >= 90 ? t('ex.great') : score >= 70 ? t('ex.good') : score >= 50 ? t('ex.ok') : t('ex.retry');
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="score-screen">
        <div class="score-big ${score >= 80 ? 'jade' : 'gold'}">${score}%</div>
        <div class="stars">${stars}</div>
        <p style="font-size:17px;font-weight:700">${msg}</p>
        ${missed.length === 0
          ? `<p class="muted" style="margin-top:10px">${t('exam.allOk')}</p>`
          : `
          <div class="card pad" style="max-width:560px;margin:20px auto 0;text-align:left">
            <div class="t2" style="font-size:15px;color:var(--gold)">${t('exam.weak', { n: missed.length })}</div>
            <div class="word-table" style="margin-top:12px">
              ${missed.map(m => `
                <div class="word-row">
                  <div class="hz hanzi-font">${esc(m.h)}</div>
                  <div class="py">${esc(m.p)}</div>
                  <div class="tr">${esc(m.t)}</div>
                  <button class="spk" data-rev-speak="${esc(m.h)}">🔊</button>
                </div>`).join('')}
            </div>
          </div>`}
        <div class="flex" style="justify-content:center;margin-top:26px;gap:12px">
          <button class="btn gold" data-replay>${t('ex.replay')}</button>
          <button class="btn" data-ex-close>${t('ex.finish')}</button>
        </div>
      </div>`;
    body.querySelectorAll('[data-rev-speak]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); speak(b.dataset.revSpeak); }));
    body.querySelector('[data-replay]').addEventListener('click', () => openExamTest(tier));
    body.querySelector('[data-ex-close]').addEventListener('click', closeExScreen);
    if (score >= 80) confetti(70);
    else if (score >= 50) confetti(30);
  }
}
