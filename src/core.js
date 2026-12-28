/* ============ HSK VOYAGE — Noyau (état, auth, utilitaires) ============ */
'use strict';

const LS = { users: 'hv_users', session: 'hv_session', notif: 'hv_notif', progress: 'hv_progress', settings: 'hv_settings', ui: 'hv_ui', uiSet: 'hv_ui_set' };
const LEVELS = [
  { id: 1, name: 'HSK 1', color: '#3ecf8e' },
  { id: 2, name: 'HSK 2', color: '#59b7ff' },
  { id: 3, name: 'HSK 3', color: '#9d7bff' },
  { id: 4, name: 'HSK 4', color: '#f5c56b' },
  { id: 5, name: 'HSK 5', color: '#e63946' },
];
const LANGS = [
  { id: 'fr', name: 'Français', flag: '🇫🇷' },
  { id: 'en', name: 'English', flag: '🇬🇧' },
];
const TOTAL_DAYS = 30;
const PASS_SCORE = 80;
const VERIFY_MINUTES = 10;

let state = {
  user: null,            // objet utilisateur courant
  ui: 'fr',              // langue de l'interface (24 langues)
  lang: 'fr',            // langue d'apprentissage sélectionnée (fr/en)
  view: 'splash',        // splash | onboard | auth | verify | home | learn | discovery | progress | settings
  level: null,
  day: null,
};

/* ---------- stockage ---------- */
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { localStorage.setItem(k, JSON.stringify(v)); },
  del(k) { localStorage.removeItem(k); },
};
function progressKey(email) { return LS.progress + '_' + email; }
function notifKey(email) { return LS.notif + '_' + email; }
function settingsKey(email) { return LS.settings + '_' + email; }

// Restaure la langue d'interface persistée (défaut : français).
state.ui = store.get(LS.ui, 'fr') || 'fr';

function getProgress() { return store.get(progressKey(state.user.email), { lang: null, current: { level: 1, day: 1 }, levels: {}, badges: [] }); }
function saveProgress(p) { store.set(progressKey(state.user.email), p); }
function getSettings(email) { return store.get(settingsKey(email || (state.user && state.user.email) || ''), { emailjs: { service: '', template: '', pubkey: '' } }); }
function saveSettings(s, email) { store.set(settingsKey(email || (state.user && state.user.email) || ''), s); }
function getNotifs() { return store.get(notifKey(state.user.email), []); }
function saveNotifs(n) { store.set(notifKey(state.user.email), n); }

/* ---------- sécurité ---------- */
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}
async function hashPassword(pw, salt) { return sha256(salt + '::' + pw + '::hsk-voyage'); }

/* ---------- notifications ---------- */
function addNotification(userEmail, icon, title, desc) {
  const list = store.get(notifKey(userEmail), []);
  list.unshift({ icon, title, desc, date: Date.now(), read: false });
  store.set(notifKey(userEmail), list.slice(0, 60));
}
function unreadCount() {
  if (!state.user) return 0;
  return getNotifs().filter(n => !n.read).length;
}

/* ---------- Emails via EmailJS (optionnel) ---------- */
function loadEmailJS() {
  if (window.emailjs) return Promise.resolve(true);
  return new Promise(resolve => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
}
async function emailjsSend(email, templateVars) {
  const cfg = getSettings(email).emailjs;
  if (!cfg.service || !cfg.template || !cfg.pubkey) return 'not-configured';
  const ok = await loadEmailJS();
  if (!ok) return 'error';
  try {
    window.emailjs.init({ publicKey: cfg.pubkey });
    await window.emailjs.send(cfg.service, cfg.template, templateVars);
    return 'sent';
  } catch (e) { return 'error'; }
}
function sendWelcomeEmail(userName, userEmail) {
  return emailjsSend(userEmail, {
    to_email: userEmail,
    user_name: userName,
    app_name: 'HSK Voyage',
    code: '—',
  });
}
function sendVerificationEmail(userName, userEmail, code) {
  return emailjsSend(userEmail, {
    to_email: userEmail,
    user_name: userName,
    app_name: 'HSK Voyage',
    code: String(code),
  });
}

/* ---------- code de vérification (client-side) ---------- */
function genCode() { return String(Math.floor(100000 + Math.random() * 900000)); }
function genCodeExp() { return Date.now() + VERIFY_MINUTES * 60 * 1000; }

/* ---------- audio & sons ---------- */
let audioCtx = null;
function beep(freq, dur, type) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* silencieux */ }
}
function soundOk() { beep(880, 0.12); setTimeout(() => beep(1320, 0.18), 90); }
function soundBad() { beep(220, 0.22, 'triangle'); }
function soundClick() { beep(660, 0.06); }

function speak(text, rate) {
  if (!('speechSynthesis' in window)) { toast(t('toast.voiceUnavail')); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'zh-CN';
  u.rate = rate || 0.9;
  const voices = speechSynthesis.getVoices();
  const zh = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('zh'));
  if (zh) u.voice = zh;
  speechSynthesis.speak(u);
}

/* ---------- utilitaires ---------- */
function $(sel, root) { return (root || document).querySelector(sel); }
function $$(sel, root) { return Array.from((root || document).querySelectorAll(sel)); }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function shuffle(arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function randInt(n) { return Math.floor(Math.random() * n); }
function pick(arr, n) { return shuffle(arr).slice(0, n); }
function tr(w) { return w[state.lang] || w.f || w.e || ''; }
function fmtDate(ts) { return new Date(ts).toLocaleDateString(state.ui === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }
function toast(msg, ms) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), ms || 2600);
}
function confetti(count) {
  const colors = ['#e63946', '#f5c56b', '#3ecf8e', '#59b7ff', '#9d7bff', '#ffd88a'];
  for (let i = 0; i < (count || 60); i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = colors[randInt(colors.length)];
    c.style.animationDuration = (2 + Math.random() * 2.4) + 's';
    c.style.animationDelay = Math.random() * 0.5 + 's';
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 5200);
  }
}

/* ---------- jours ---------- */
function chunkWords(words, n) {
  const res = [], base = Math.floor(words.length / n), rem = words.length % n;
  let i = 0;
  for (let d = 0; d < n; d++) {
    const size = base + (d < rem ? 1 : 0);
    res.push(words.slice(i, i + size));
    i += size;
  }
  return res;
}
function dayWords(level, day) {
  const words = (window.WORDS && window.WORDS[level]) || [];
  const days = chunkWords(words, TOTAL_DAYS);
  return days[day - 1] || [];
}
function prevDaysWords(level, day) {
  const words = (window.WORDS && window.WORDS[level]) || [];
  const days = chunkWords(words, TOTAL_DAYS);
  let out = [];
  for (let d = 0; d < Math.min(day - 1, TOTAL_DAYS); d++) out = out.concat(days[d]);
  return out;
}

/* ---------- progression helpers ---------- */
function dayStats(level, day) {
  const p = getProgress();
  const lv = p.levels[level] || {};
  const d = lv.days ? (lv.days[day] || {}) : {};
  const acts = ['ex1', 'ex2', 'ex3', 'ex4', 'ex5', 'qcm', 'rapid', 'write', 'phrase', 'review', 'exam', 'memory', 'robot', 'cards'];
  let done = 0;
  acts.forEach(a => { if (d[a] && typeof d[a] === 'object' && Object.keys(d[a]).length) done++; });
  return { data: d, done, total: acts.length, pct: Math.round(done / acts.length * 100) };
}
function recordScore(level, day, activity, key, score) {
  const p = getProgress();
  if (!p.levels[level]) p.levels[level] = { days: {} };
  if (!p.levels[level].days[day]) p.levels[level].days[day] = {};
  const d = p.levels[level].days[day];
  if (!d[activity]) d[activity] = {};
  if (!d[activity][key] || score > d[activity][key]) {
    d[activity][key] = Math.round(score);
    d[activity][key + '_date'] = Date.now();
  }
  p.current = { level, day };
  saveProgress(p);
  checkBadges();
}
function overallStats() {
  const p = getProgress();
  let daysDone = 0, activities = 0, totalWords = 0, bestSum = 0, bestCount = 0;
  Object.keys(WORDS).forEach(lv => {
    const days = chunkWords(WORDS[lv], TOTAL_DAYS);
    const lvl = p.levels[lv] || {};
    Object.keys(lvl.days || {}).forEach(dk => {
      const st = dayStats(lv, +dk);
      if (st.done >= 1) daysDone++;
      if (st.done >= st.total) totalWords += (days[+dk - 1] || []).length;
      activities += st.done;
    });
  });
  const all = allScores();
  all.forEach(s => { bestSum += s; bestCount++; });
  return { daysDone, activities, totalWords, avg: bestCount ? Math.round(bestSum / bestCount) : 0 };
}
function allScores() {
  const p = getProgress(), out = [];
  Object.keys(p.levels || {}).forEach(lv => {
    Object.keys(p.levels[lv].days || {}).forEach(dk => {
      const d = p.levels[lv].days[dk];
      Object.keys(d).forEach(a => {
        const v = d[a];
        if (v && typeof v === 'object') Object.keys(v).forEach(k => { if (!k.endsWith('_date') && typeof v[k] === 'number') out.push(v[k]); });
      });
    });
  });
  return out;
}

/* ---------- badges ---------- */
const BADGES = [
  { id: 'welcome', icon: '🎉' },
  { id: 'first', icon: '🚀' },
  { id: 'day1', icon: '📖' },
  { id: 'day7', icon: '🔥' },
  { id: 'day15', icon: '🧭' },
  { id: 'day30', icon: '🏔️' },
  { id: 'master1', icon: '🥇' },
  { id: 'master2', icon: '🥈' },
  { id: 'master3', icon: '🥉' },
  { id: 'master4', icon: '🎖️' },
  { id: 'master5', icon: '👑' },
  { id: 'ear', icon: '👂' },
  { id: 'memory', icon: '🧠' },
  { id: 'gtest', icon: '🧪' },
];
function badgeName(id) { return t('bd.' + id); }
function checkBadges() {
  const p = getProgress();
  const gained = [];
  const have = new Set(p.badges);
  const all = allScores();
  if (all.length && !have.has('first')) gained.push('first');
  let fullDays = 0;
  Object.keys(p.levels || {}).forEach(lv => {
    const lvl = p.levels[lv];
    Object.keys(lvl.days || {}).forEach(dk => {
      const st2 = dayStats(+lv, +dk);
      if (st2.done >= st2.total) fullDays++;
    });
  });
  if (fullDays >= 1 && !have.has('day1')) gained.push('day1');
  if (fullDays >= 7 && !have.has('day7')) gained.push('day7');
  if (fullDays >= 15 && !have.has('day15')) gained.push('day15');
  if (fullDays >= 30 && !have.has('day30')) gained.push('day30');
  [1, 2, 3, 4, 5].forEach(lv => {
    const days = chunkWords(WORDS[lv] || [], TOTAL_DAYS);
    if (days.length === 0) return;
    const lvl = p.levels[lv] || {};
    let complete = 0;
    for (let d = 1; d <= TOTAL_DAYS; d++) {
      const st2 = dayStats(lv, d);
      if (st2.done >= st2.total) complete++;
    }
    if (complete >= TOTAL_DAYS && !have.has('master' + lv)) gained.push('master' + lv);
  });
  const rob = Object.values(p.levels).map(l => Object.values(l.days || {}).map(d => (d.robot && d.robot.best) || 0));
  if (rob.flat().some(s => s >= 100) && !have.has('ear')) gained.push('ear');
  const crd = Object.values(p.levels).map(l => Object.values(l.days || {}).map(d => (d.cards && d.cards.best) || 0));
  if (crd.flat().some(s => s >= 100) && !have.has('memory')) gained.push('memory');
  const gts = Object.values(p.levels).map(l => Object.values(l.days || {}).map(d => {
    if (!d.exam) return 0;
    return Math.max(d.exam.t1 || 0, d.exam.t2 || 0, d.exam.t3 || 0);
  }));
  if (gts.flat().some(s => s >= 80) && !have.has('gtest')) gained.push('gtest');
  if (gained.length) {
    p.badges = p.badges.concat(gained);
    saveProgress(p);
    gained.forEach(id => {
      addNotification(state.user.email, (BADGES.find(x => x.id === id) || {}).icon || '🏅', t('notif.badge'), badgeName(id));
    });
    if (state.view === 'progress') render();
  }
}

/* ---------- auth ---------- */
/* Mode « serveur » (projet Eclipse) : quand l'app est servie par Server.java
   (balise <meta name="hsk-api"> injectée par le serveur), l'authentification et
   les comptes passent par l'API Java (base de données côté serveur + email réel
   via EmailJS). Sinon : localStorage. */
const API_BASE = document.querySelector('meta[name="hsk-api"]') ? '/api' : '';
async function apiCall(path, body) {
  try {
    const r = await fetch(API_BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    return await r.json();
  } catch (e) { return { ok: false, msg: 'err.network' }; }
}
const attemptsKey = email => 'hv_attempts_' + email;
function clearAttempts(email) { store.del(attemptsKey(email)); }
function checkLocked(email) {
  const a = store.get(attemptsKey(email), { n: 0, lockUntil: 0 });
  if (Date.now() < a.lockUntil) return Math.ceil((a.lockUntil - Date.now()) / 1000);
  return 0;
}
function failAttempt(email) {
  const a = store.get(attemptsKey(email), { n: 0, lockUntil: 0 });
  a.n++;
  if (a.n >= 10) { a.n = 0; a.lockUntil = Date.now() + 5 * 60 * 1000; }
  else if (a.n >= 5) { a.n = 0; a.lockUntil = Date.now() + 60 * 1000; }
  store.set(attemptsKey(email), a);
}
function sanitize(v, max) { return String(v || '').replace(/[<>]/g, '').slice(0, max || 80).trim(); }

async function doRegister(name, email, pw) {
  name = sanitize(name, 60); email = sanitize(email, 80);
  if (API_BASE) {
    const r = await apiCall('/register', { name, email, pw });
    return { ok: r.ok, msg: r.msg, mailStatus: r.mailStatus || 'sent', demoCode: r.demoCode, code: r.demoCode };
  }
  const users = store.get(LS.users, []);
  if (users.some(u => u.email === email)) return { ok: false, msg: 'err.exists' };
  const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const passHash = await hashPassword(pw, salt);
  const code = genCode();
  const user = {
    name, email, salt, passHash, createdAt: Date.now(), lang: 'fr',
    verified: false, code, codeExp: genCodeExp(),
  };
  users.push(user);
  store.set(LS.users, users);
  // notification de bienvenue pour la première inscription
  addNotification(email, '🎉', t('notif.welcome', { name }), t('notif.welcomeDesc'));
  const mailStatus = await sendVerificationEmail(name, email, code);
  return { ok: true, mailStatus, code };
}
async function doLogin(email, pw) {
  email = sanitize(email, 80);
  if (API_BASE) {
    const locked = checkLocked(email);
    if (locked) return { ok: false, msg: 'err.locked', secs: locked };
    const r = await apiCall('/login', { email, pw });
    if (!r.ok) { failAttempt(email); if (r.msg === 'err.locked') return { ok: false, msg: r.msg, secs: r.secs }; return { ok: false, msg: r.msg, unverified: r.unverified, email }; }
    clearAttempts(email);
    store.set(LS.session, { email, name: r.name, api: true });
    return { ok: true, name: r.name };
  }
  const locked = checkLocked(email);
  if (locked) return { ok: false, msg: 'err.locked', secs: locked };
  const users = store.get(LS.users, []);
  const u = users.find(x => x.email === email);
  if (!u) return { ok: false, msg: 'err.nouser' };
  const h = await hashPassword(pw, u.salt);
  if (h !== u.passHash) { failAttempt(email); return { ok: false, msg: 'err.badpw' }; }
  clearAttempts(email);
  // Les anciens comptes (sans champ `verified`) sont considérés comme vérifiés.
  if (u.verified === false) return { ok: false, unverified: true, email };
  store.set(LS.session, { email });
  return { ok: true };
}
function doVerify(email, code) {
  email = sanitize(email, 80);
  if (API_BASE) {
    return apiCall('/verify', { email, code }).then(r => ({ ok: r.ok, msg: r.msg }));
  }
  const users = store.get(LS.users, []);
  const u = users.find(x => x.email === email);
  if (!u) return { ok: false, msg: 'err.nouser' };
  if (u.verified !== false) return { ok: true, already: true };
  if (Date.now() > (u.codeExp || 0)) return { ok: false, msg: 'verify.expired' };
  if (String(code).trim() !== String(u.code)) return { ok: false, msg: 'verify.wrong' };
  u.verified = true; u.code = null; u.codeExp = null;
  store.set(LS.users, users);
  return { ok: true };
}
async function resendCode(email) {
  email = sanitize(email, 80);
  if (API_BASE) {
    const r = await apiCall('/resend', { email });
    return { ok: r.ok, msg: r.msg, secs: r.secs, mailStatus: r.mailStatus || 'sent', demoCode: r.demoCode, code: r.demoCode };
  }
  const users = store.get(LS.users, []);
  const u = users.find(x => x.email === email);
  if (!u) return { ok: false, msg: 'err.nouser' };
  u.code = genCode(); u.codeExp = genCodeExp();
  store.set(LS.users, users);
  const mailStatus = await sendVerificationEmail(u.name, u.email, u.code);
  return { ok: true, mailStatus, code: u.code };
}
function doLogout() {
  store.del(LS.session);
  state.user = null;
  state.view = 'auth';
  render();
  toast(t('shell.byebye'));
}

/* ---------- rendu principal ---------- */
function render() {
  const app = $('#app');
  if (!state.user) {
    if (state.view === 'verify') { app.innerHTML = viewVerify(); bindVerify(); return; }
    if (state.view === 'onboard') { app.innerHTML = viewOnboard(); bindOnboard(); return; }
    if (state.view === 'splash') { app.innerHTML = viewSplash(); bindSplash(); return; }
    app.innerHTML = viewAuth(); bindAuth(); return;
  }
  app.innerHTML = viewShell() + viewMain();
  bindShell();
  bindView();
}
function nav(view, level, day) {
  soundClick();
  state.view = view;
  if (level) state.level = level;
  if (day) state.day = day;
  render();
  window.scrollTo({ top: 0 });
}
