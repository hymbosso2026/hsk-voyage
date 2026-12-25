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
  const msg = score >= 90 ? 'Excellent ! Niveau maître !' : score >= 70 ? 'Très bien, continuez !' : score >= 50 ? 'Pas mal — encore un effort !' : 'Révisez les mots et retentez.';
  const body = $('#ex-screen .ex-body');
  body.innerHTML = `
    <div class="score-screen">
      <div class="score-big ${score >= 80 ? 'jade' : 'gold'}">${score}%</div>
      <div class="stars">${stars}</div>
      <p style="font-size:17px;font-weight:700">${msg}</p>
      ${extra ? `<p class="muted small" style="margin-top:10px">${extra}</p>` : ''}
      <div class="flex" style="justify-content:center;margin-top:26px;gap:12px">
        ${onReplay ? '<button class="btn gold" data-replay>🔄 Rejouer</button>' : ''}
        <button class="btn" data-ex-close>✅ Terminer</button>
      </div>
    </div>`;
  if (onReplay) body.querySelector('[data-replay]').addEventListener('click', onReplay);
  body.querySelector('[data-ex-close]').addEventListener('click', closeExScreen);
  if (score >= 80) confetti(70);
  else if (score >= 50) confetti(30);
}

/* ================= EXERCICES 1 & 2 : RELIER AVEC FLÈCHES ================= */
function openLinkExercise(mode, tier) {
  const t = mode === 'pinyin'
    ? { title: 'Exercice 1 · Caractères ↔ Pinyin', sub: 'Cliquez un caractère, puis son pinyin : une flèche les reliera.' }
    : { title: 'Exercice 2 · Caractères ↔ Traduction', sub: 'Cliquez un caractère, puis sa traduction : une flèche les reliera.' };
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

  openExScreen(t.title, t.sub + ` · Niveau ${tier.toUpperCase()}`, '', () => renderRound());

  function renderRound() {
    const words = rounds[ri];
    setRoundBadge(`Manche ${ri + 1}/${rounds.length} · ${total} mots`);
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
        <button class="btn ghost" id="btn-undo">↩️ Défaire</button>
        <button class="btn ghost" id="btn-clear">🧹 Tout effacer</button>
        <button class="btn" id="btn-validate" disabled>✅ Valider</button>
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
            scoreScreen(t.title, cumScore, `${cumCorrect}/${answered} bonnes liaisons.`, () => { cumScore = 0; cumCorrect = 0; answered = 0; ri = 0; renderRound(); });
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
        <p style="font-weight:700;font-size:17px">${correct}/${n} liaisons correctes</p>
        <div class="flex" style="justify-content:center;margin-top:22px;gap:12px">
          <button class="btn" id="btn-next">${ri + 1 < rounds.length ? 'Manche suivante ▶' : 'Résultat final ▶'}</button>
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
  let ri = 0, mistakes = 0, firstTry = 0, tried = 0;

  openExScreen('Exercice 3 · Paires mélangées', 'Associez chaque caractère à son pinyin : cliquez un caractère puis son pinyin.', '', () => renderRound());

  function renderRound() {
    const words = shuffle(rounds[ri]);
    setRoundBadge(`Manche ${ri + 1}/${rounds.length} · ${day.length} mots`);
    const cards = shuffle(
      words.map((w, i) => ({ key: i, txt: w.h, type: 'h', cls: 'hanzi-font', big: true }))
        .concat(words.map((w, i) => ({ key: i, txt: w.p, type: 'p', cls: '', big: false })))
    );
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <p class="muted tac">${words.length} paires à former — les cartes sont versées en désordre.</p>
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
        matched++; tried++;
        sel.classList.remove('sel'); sel.classList.add('matched');
        el.classList.add('matched');
        soundOk();
        sel = null;
        if (matched === words.length) {
          const score = Math.round((words.length - roundMistakes) / words.length * 100);
          mistakes += roundMistakes;
          setTimeout(() => {
            if (ri + 1 < rounds.length) { ri++; renderRound(); }
            else {
              const totalScore = Math.round((day.length - mistakes) / day.length * 100);
              recordScore(state.level, state.day, 'ex3', 'go', totalScore);
              scoreScreen('Exercice 3 · Paires mélangées', totalScore, `${day.length - mistakes}/${day.length} paires trouvées du premier coup.`, () => { ri = 0; mistakes = 0; renderRound(); });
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

  openExScreen('Exercice 4 · Composer les caractères', 'Le pinyin vous guide : choisissez les caractères dans l\'ordre pour former le mot.', '', () => renderRound());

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
    setRoundBadge(`Mot ${ri + 1}/${targets.length}`);
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="builder-target">
        <div class="bpy">${esc(w.p)}</div>
        <div class="btr">${esc(tr(w))}</div>
        <div class="builder-slots" id="builder-slots">
          ${chars.map((c, i) => `<div class="builder-slot" data-slot="${i}"></div>`).join('')}
        </div>
      </div>
      <p class="muted tac">Choisissez les caractères ci-dessous pour composer le mot (${chars.length} caractère${chars.length > 1 ? 's' : ''}).</p>
      <div class="tile-pool" id="tile-pool">
        ${tiles.map(c => `<button class="tile hanzi-font" data-c="${esc(c)}">${esc(c)}</button>`).join('')}
      </div>
      <div class="flex" style="justify-content:center;margin-top:22px;gap:12px">
        <button class="btn ghost" id="btn-undo2">↩️ Effacer</button>
        <button class="btn" id="btn-check" disabled>✅ Vérifier</button>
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
          <p style="margin-top:12px;font-weight:700;font-size:17px">${ok ? 'Bravo, mot correct !' : 'La bonne réponse était :'}</p>
          <p class="hanzi-font" style="font-size:34px;margin-top:8px">${esc(w.h)}</p>
          <p class="muted" style="margin-top:6px">${esc(w.p)} — ${esc(tr(w))}</p>
          <button class="btn" style="margin-top:22px" id="btn-nextw">${ri + 1 < targets.length ? 'Mot suivant ▶' : 'Résultat final ▶'}</button>
        </div>`;
      $('#btn-nextw').addEventListener('click', () => {
        if (ri + 1 < targets.length) { ri++; renderRound(); }
        else {
          const score = Math.round(correct / targets.length * 100);
          recordScore(state.level, state.day, 'ex4', 'go', score);
          scoreScreen('Exercice 4 · Composer les caractères', score, `${correct}/${targets.length} mots formés correctement.`, () => { ri = 0; correct = 0; renderRound(); });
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

  openExScreen('Exercice 5 · Texte à trous', 'Complétez chaque vide avec le mot en caractères, guidé par le pinyin.', '', () => {
    setRoundBadge(`${words.length} trous à compléter`);
    const body = $('#ex-screen .ex-body');
    body.innerHTML = `
      <div class="cloze-text hanzi-font" id="cloze-text">
        ${words.map((w, i) => `<p style="margin-bottom:10px">${i + 1}. ${frames[i % frames.length](w)}</p>`).join('')}
      </div>
      <p class="muted tac" style="margin-top:16px">Cliquez un trou, puis choisissez le mot ci-dessous.</p>
      <div class="cloze-pool" id="cloze-pool">
        ${pool.map(w => `<button class="cloze-chip hanzi-font" data-w="${esc(w.h)}">${esc(w.h)}</button>`).join('')}
      </div>
      <div class="flex" style="justify-content:center;margin-top:22px;gap:12px">
        <button class="btn ghost" id="btn-clr">🧹 Effacer</button>
        <button class="btn" id="btn-ver" disabled>✅ Vérifier</button>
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
        scoreScreen('Exercice 5 · Texte à trous', score, `${ok}/${words.length} trous correctement remplis.`, () => { openClozeExercise(); });
      }, 1200);
    });
  });
}
