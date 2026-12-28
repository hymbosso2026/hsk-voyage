/* ============ HSK VOYAGE — Vues ============ */

/* ---------- Logo (SVG inline, sans filigrane) ---------- */
function sealMark() { return '<span class="seal">NKH</span>'; }
function logoSvg() {
  return `<svg class="hsk-logo" viewBox="0 0 660 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="NKH HSK Voyage">
    <defs>
      <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#e3bd68"/>
        <stop offset="0.5" stop-color="#f8e6ae"/>
        <stop offset="1" stop-color="#d8a64d"/>
      </linearGradient>
      <linearGradient id="nkhGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffffff"/>
        <stop offset="1" stop-color="#f8e6ae"/>
      </linearGradient>
    </defs>
    <g transform="translate(118,95)">
      <rect x="-62" y="-62" width="124" height="124" rx="22" fill="#c0392b"/>
      <rect x="-53" y="-53" width="106" height="106" rx="16" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2.5"/>
      <rect x="-46" y="-46" width="92" height="92" rx="12" fill="none" stroke="url(#nkhGrad)" stroke-width="1.2" opacity=".45"/>
      <text x="0" y="30" font-size="56" fill="url(#nkhGrad)" text-anchor="middle" font-family="'Noto Serif SC',Georgia,serif" font-weight="900" letter-spacing="2">NKH</text>
      <text x="0" y="48" font-size="13" fill="#f8e6ae" text-anchor="middle" font-family="'Noto Sans SC',sans-serif" letter-spacing="4" opacity=".95">旅 · VOYAGE</text>
    </g>
    <path d="M 208 60 Q 420 4 632 60" fill="none" stroke="url(#goldGrad)" stroke-width="5" stroke-linecap="round" stroke-dasharray="0.1 17"/>
    <path d="M 208 140 Q 420 196 632 140" fill="none" stroke="url(#goldGrad)" stroke-width="5" stroke-linecap="round" stroke-dasharray="0.1 17"/>
    <text x="420" y="100" font-size="46" fill="url(#goldGrad)" text-anchor="middle" font-family="'Noto Serif SC',Georgia,serif" font-weight="700" letter-spacing="4">HSK VOYAGE</text>
    <text x="420" y="128" font-size="14" fill="#9aa4c0" text-anchor="middle" font-family="'Noto Sans SC',sans-serif" letter-spacing="2">APPRENDRE LE CHINOIS · 30 JOURS</text>
  </svg>`;
}

/* ---------- SPLASH (logo seul, plein écran) ---------- */
function viewSplash() {
  return `
  <div class="splash" id="splash">
    <div class="splash-logo">${logoSvg()}</div>
    <p class="splash-tag">${t('splash.tag')}</p>
    <div class="splash-hint">${t('onboard.next')} ›</div>
  </div>`;
}
function bindSplash() {
  const el = $('#splash');
  let done = false;
  const go = () => {
    if (done) return; done = true;
    state.view = store.get(LS.uiSet, false) ? 'auth' : 'onboard';
    render();
  };
  const timer = setTimeout(go, 2600);
  el.addEventListener('click', () => { clearTimeout(timer); go(); });
}

/* ---------- ONBOARDING : langue de l'interface (24 langues) ---------- */
function viewOnboard() {
  return `
  <div class="onboard-wrap">
    <div class="logo-mark onboard-logo">${sealMark()} HSK Voyage</div>
    <div class="on-globe">🌐</div>
    <h1 class="t1">${t('onboard.title')}</h1>
    <p class="muted" style="max-width:600px;margin:10px auto 0">${t('onboard.sub')}</p>
    <div class="lang-grid" id="onboard-langs">
      ${UI_LANGS.map(l => `<button class="lang-item ${state.ui === l.id ? 'on' : ''}" data-ui-lang="${l.id}"><span class="flag">${l.flag}</span><span class="nm">${l.name}</span></button>`).join('')}
    </div>
    <button class="btn gold" id="onboard-next">${t('onboard.next')} →</button>
  </div>`;
}
function bindOnboard() {
  $$('#onboard-langs [data-ui-lang]').forEach(b => b.addEventListener('click', () => {
    state.ui = b.dataset.uiLang;
    store.set(LS.ui, state.ui);
    $$('#onboard-langs [data-ui-lang]').forEach(x => x.classList.toggle('on', x === b));
    $('#onboard-next').textContent = t('onboard.next') + ' →';
    toast(t('toast.uiLang', { lang: (UI_LANGS.find(l => l.id === state.ui) || {}).name || state.ui }));
  }));
  $('#onboard-next').addEventListener('click', () => { store.set(LS.uiSet, true); state.view = 'auth'; render(); });
}

/* ---------- VÉRIFICATION par email ---------- */
let pendingVerify = { email: '', mailStatus: 'not-configured', code: '' };
let resendTimer = null;
let resendUntil = 0;
function viewVerify() {
  const email = pendingVerify.email || '';
  const showCode = (pendingVerify.mailStatus === 'not-configured' || pendingVerify.mailStatus === 'demo') && pendingVerify.code;
  const sent = pendingVerify.mailStatus === 'sent';
  return `
  <div class="verify-wrap">
    <div class="card verify-card">
      <div class="tac">
        <div style="font-size:52px">${sent ? '📬' : '✉️'}</div>
        <h1 class="t1" style="margin-top:10px">${t('verify.title')}</h1>
        <p class="muted" style="margin-top:10px">${t('verify.sub', { email: esc(email) })}</p>
      </div>
      ${sent ? `<div class="verify-banner">${t('verify.mailSent', { email: esc(email) })}</div>` : ''}
      ${showCode ? `<div class="test-code">${pendingVerify.mailStatus === 'demo' ? t('verify.demo', { code: pendingVerify.code }) : t('verify.notconfigured', { code: pendingVerify.code })}</div>` : ''}
      <div class="code-row" id="code-row">
        ${[0, 1, 2, 3, 4, 5].map(i => `<input class="code-box" maxlength="1" inputmode="numeric" autocomplete="off" data-i="${i}">`).join('')}
      </div>
      <button class="btn gold" style="width:100%;margin-top:18px" id="verify-go">${t('verify.confirm')}</button>
      <div class="flex" style="justify-content:space-between;margin-top:14px;flex-wrap:wrap;gap:8px">
        <button class="link" id="verify-resend">${t('verify.resend')}</button>
        <button class="link" id="verify-back">${t('verify.backLogin')}</button>
      </div>
    </div>
  </div>`;
}
function bindVerify() {
  const email = pendingVerify.email || '';
  if (resendTimer) { clearInterval(resendTimer); resendTimer = null; }
  const boxes = $$('#code-row .code-box');
  let submitting = false;
  const read = () => boxes.map(b => b.value).join('');
  const submit = async () => {
    if (submitting) return;
    const code = read();
    if (code.length !== 6) { if (code) toast('❌ ' + t('verify.wrong')); return; }
    submitting = true;
    const r = await doVerify(email, code);
    submitting = false;
    if (!r.ok) { toast('❌ ' + t(r.msg || 'verify.wrong')); soundBad(); return; }
    soundOk(); confetti(30);
    toast(t('verify.ok'));
    state.view = 'auth';
    render();
  };
  boxes.forEach((b, i) => {
    b.addEventListener('input', () => {
      b.value = b.value.replace(/\D/g, '').slice(0, 1);
      if (b.value && i < boxes.length - 1) boxes[i + 1].focus();
      if (read().length === 6) submit();
    });
    b.addEventListener('keydown', e => {
      if (e.key === 'Backspace' && !b.value && i > 0) boxes[i - 1].focus();
    });
    b.addEventListener('paste', e => {
      e.preventDefault();
      const txt = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6);
      txt.split('').forEach((c, j) => { if (boxes[j]) boxes[j].value = c; });
      if (read().length === 6) submit();
    });
  });
  $('#verify-go').addEventListener('click', submit);
  const resendBtn = $('#verify-resend');
  let cooldown = Math.max(0, Math.ceil((resendUntil - Date.now()) / 1000));
  const tick = () => {
    if (cooldown > 0) { cooldown--; resendBtn.textContent = t('verify.resendWait', { s: cooldown }); }
    else { if (resendTimer) { clearInterval(resendTimer); resendTimer = null; } resendBtn.textContent = t('verify.resend'); }
  };
  if (cooldown > 0) { tick(); resendTimer = setInterval(tick, 1000); }
  resendBtn.addEventListener('click', async () => {
    if (cooldown > 0 || !email) return;
    toast(t('toast.ejTest'));
    const r = await resendCode(email);
    if (!r.ok) {
      if (r.msg === 'verify.cooldown' && r.secs) {
        cooldown = Math.max(1, Math.ceil(r.secs));
        resendUntil = Date.now() + cooldown * 1000;
        tick();
        if (!resendTimer) resendTimer = setInterval(tick, 1000);
        toast('⏳ ' + t('verify.cooldown', { s: cooldown }));
      } else toast('❌ ' + t(r.msg || 'verify.wrong'));
      return;
    }
    pendingVerify.code = r.code || pendingVerify.code || '';
    pendingVerify.mailStatus = r.mailStatus;
    resendUntil = Date.now() + 60 * 1000;
    render();
    if (r.mailStatus === 'demo') toast(t('verify.demo', { code: pendingVerify.code }));
    else if (r.mailStatus === 'not-configured') toast(t('verify.notconfigured', { code: pendingVerify.code }));
    else toast(t('toast.codeSent', { email }));
  });
  $('#verify-back').addEventListener('click', () => { state.view = 'auth'; render(); });
  setTimeout(() => boxes[0] && boxes[0].focus(), 60);
}

/* ---------- AUTH ---------- */
function viewAuth() {
  const floats = ['学', '汉', '语', '中', '文', '爱'];
  const fh = floats.map((h, i) =>
    `<span class="float-hanzi" style="left:${8 + i * 15}%;top:${12 + (i % 3) * 28}%;font-size:${64 + (i % 3) * 34}px;animation-delay:${i * 0.7}s">${h}</span>`
  ).join('');
  return `
  <div class="auth-wrap">
    <div class="auth-left">
      ${fh}
      <div class="logo-mark" style="font-size:22px">${sealMark()} HSK Voyage</div>
      <div class="big-hanzi hanzi-font" style="margin-top:26px">学</div>
      <h2 style="font-size:30px;margin-top:10px;font-weight:800">${t('auth.welcome')}</h2>
      <p class="muted" style="margin-top:14px;max-width:430px;line-height:1.7;font-size:14.5px">${t('auth.tagline')}</p>
      <div class="flex" style="margin-top:26px;gap:8px;flex-wrap:wrap">
        ${['📚 ' + LEVELS.length + ' · HSK 1–5', '🗓️ 30 ' + t('prog.days'), '🎮 7 ' + t('learn.activities'), '🤖 AI & ' + t('nav.discoshort')].map(x => `<span style="background:var(--panel2);border:1px solid var(--stroke);padding:8px 14px;border-radius:999px;font-size:12.5px;font-weight:600">${x}</span>`).join('')}
      </div>
    </div>
    <div class="auth-right">
      <div class="card auth-card">
        <div class="auth-tabs">
          <button id="tab-login" class="on" data-tab="login">${t('auth.login')}</button>
          <button id="tab-register" data-tab="register">${t('auth.register')}</button>
        </div>
        <form id="form-login" novalidate>
          <div class="field"><label>${t('auth.email')}</label><input type="email" id="li-email" placeholder="${t('auth.phEmail')}" required><div class="err" id="li-email-err"></div></div>
          <div class="field"><label>${t('auth.password')}</label><div class="input-wrap"><input type="password" id="li-pw" placeholder="••••••••" required><button type="button" class="pw-eye" data-for="li-pw" tabindex="-1" title="${t('auth.showPw')}">👁</button></div><div class="err" id="li-pw-err"></div></div>
          <button class="btn" style="width:100%;margin-top:6px" type="submit">${t('auth.enter')}</button>
          <p class="small muted tac" style="margin-top:16px;line-height:1.6">${t('auth.haveAccount')} <a href="#" data-goto="register" style="font-weight:700">${t('auth.signup')}</a></p>
        </form>
        <form id="form-register" class="hidden" novalidate>
          <div class="field"><label>${t('auth.fullname')}</label><input type="text" id="rg-name" placeholder="${t('auth.phName')}" required><div class="err" id="rg-name-err"></div></div>
          <div class="field"><label>${t('auth.email')}</label><input type="email" id="rg-email" placeholder="${t('auth.phEmail')}" required><div class="err" id="rg-email-err"></div></div>
          <div class="field"><label>${t('auth.pw6')}</label><div class="input-wrap"><input type="password" id="rg-pw" placeholder="••••••••" required><button type="button" class="pw-eye" data-for="rg-pw" tabindex="-1" title="${t('auth.showPw')}">👁</button></div><div class="pw-meter" id="rg-pw-meter"><i></i><i></i><i></i><span class="small muted" id="rg-pw-meter-lbl"></span></div><div class="err" id="rg-pw-err"></div></div>
          <div class="field"><label>${t('auth.pw2')}</label><div class="input-wrap"><input type="password" id="rg-pw2" placeholder="••••••••" required><button type="button" class="pw-eye" data-for="rg-pw2" tabindex="-1" title="${t('auth.showPw')}">👁</button></div><div class="err" id="rg-pw2-err"></div></div>
          <button class="btn" style="width:100%;margin-top:6px" type="submit">${t('auth.create')}</button>
          <p class="small muted tac" style="margin-top:16px;line-height:1.6">${t('auth.hasAccount')} <a href="#" data-goto="login" style="font-weight:700">${t('auth.signin')}</a></p>
        </form>
        <p class="small muted tac" style="margin-top:18px">${t('auth.notice')}</p>
      </div>
    </div>
  </div>`;
}
function bindAuth() {
  const tabs = $$('.auth-tabs button');
  tabs.forEach(t => t.addEventListener('click', () => {
    const which = t.dataset.tab;
    tabs.forEach(x => x.classList.toggle('on', x === t));
    $('#form-login').classList.toggle('hidden', which !== 'login');
    $('#form-register').classList.toggle('hidden', which !== 'register');
  }));
  $$('a[data-goto]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const which = a.dataset.goto;
    tabs.forEach(x => x.classList.toggle('on', x.dataset.tab === which));
    $('#form-login').classList.toggle('hidden', which !== 'login');
    $('#form-register').classList.toggle('hidden', which !== 'register');
  }));
  /* œil afficher/masquer le mot de passe */
  $$('.pw-eye').forEach(b => b.addEventListener('click', () => {
    const inp = $('#' + b.dataset.for);
    if (!inp) return;
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    b.textContent = show ? '🙈' : '👁';
  }));
  /* jauge de force du mot de passe (inscription) */
  const pwInput = $('#rg-pw');
  if (pwInput) {
    const meter = $('#rg-pw-meter'), lbl = $('#rg-pw-meter-lbl');
    pwInput.addEventListener('input', () => {
      const v = pwInput.value;
      let s = 0;
      if (v.length >= 6) s++;
      if (v.length >= 10) s++;
      if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++;
      if (/\d/.test(v)) s++;
      if (/[^A-Za-z0-9]/.test(v)) s++;
      const level = s <= 1 ? 1 : s <= 3 ? 2 : 3;
      meter.className = 'pw-meter l' + level;
      if (lbl) lbl.textContent = level === 1 ? t('auth.pwWeak') : level === 2 ? t('auth.pwOk') : t('auth.pwStrong');
    });
  }
  $('#form-login').addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('#li-email').value.trim(), pw = $('#li-pw').value;
    let bad = false;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { $('#li-email-err').textContent = t('err.email'); bad = true; } else $('#li-email-err').textContent = '';
    if (!pw) { $('#li-pw-err').textContent = t('err.pwReq'); bad = true; } else $('#li-pw-err').textContent = '';
    if (bad) return;
    const btn = $('#form-login button[type=submit]'); btn.disabled = true; const old = btn.textContent; btn.textContent = '⏳ ' + t('auth.loading');
    const r = await doLogin(email, pw);
    btn.disabled = false; btn.textContent = old;
    if (r.secs) { toast(t('err.locked', { s: r.secs })); return; }
    if (r.unverified) {
      pendingVerify = { email, mailStatus: 'sent', code: '' };
      state.view = 'verify';
      render();
      toast('⚠️ ' + t('err.unverified'));
      return;
    }
    if (!r.ok) { toast('❌ ' + t(r.msg)); return; }
    if (r.name) state.user = { email, name: r.name, lang: 'fr' };
    else state.user = store.get(LS.users, []).find(u => u.email === email);
    state.lang = state.user.lang || 'fr';
    const p = getProgress(); state.lang = p.lang || state.lang;
    state.view = 'home';
    render();
    toast(t('toast.welcomeBack', { name: state.user.name.split(' ')[0] }));
    if (!state.user.welcomed) {
      state.user.welcomed = true;
      const users = store.get(LS.users, []); const uu = users.find(x => x.email === email); if (uu) uu.welcomed = true; store.set(LS.users, users);
      setTimeout(() => openWelcomeModal(state.user.name), 450);
    }
  });
  $('#form-register').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#rg-name').value.trim(), email = $('#rg-email').value.trim(), pw = $('#rg-pw').value, pw2 = $('#rg-pw2').value;
    let bad = false;
    if (name.length < 2) { $('#rg-name-err').textContent = t('err.name'); bad = true; } else $('#rg-name-err').textContent = '';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { $('#rg-email-err').textContent = t('err.email'); bad = true; } else $('#rg-email-err').textContent = '';
    if (pw.length < 6) { $('#rg-pw-err').textContent = t('err.pw6'); bad = true; } else $('#rg-pw-err').textContent = '';
    if (pw2 !== pw) { $('#rg-pw2-err').textContent = t('err.pwMatch'); bad = true; } else $('#rg-pw2-err').textContent = '';
    if (bad) return;
    const btn = $('#form-register button[type=submit]'); btn.disabled = true; const old = btn.textContent; btn.textContent = '⏳ ' + t('auth.loading');
    const r = await doRegister(name, email, pw);
    btn.disabled = false; btn.textContent = old;
    if (!r.ok) { toast('❌ ' + t(r.msg)); return; }
    pendingVerify = { email, mailStatus: r.mailStatus, code: r.code || '' };
    state.view = 'verify';
    render();
    if (r.mailStatus === 'demo') toast(t('verify.demo', { code: r.code }));
    else toast(r.mailStatus === 'not-configured' ? t('verify.notconfigured', { code: r.code }) : t('toast.codeSent', { email }));
  });
}
function openWelcomeModal(name) {
  openModal(`
    <div class="tac">
      <div style="font-size:64px">🎊</div>
      <h2 class="t1" style="font-size:26px;margin-top:10px">${t('welcome.title', { name: esc(name) })}</h2>
      <p class="muted" style="margin-top:12px;line-height:1.7">${t('welcome.body')}</p>
      <button class="btn gold" style="margin-top:20px" data-close-modal>${t('welcome.start')}</button>
    </div>`);
}

/* ---------- SHELL ---------- */
function uiLangMenu() {
  return UI_LANGS.map(l => `<button data-ui-lang="${l.id}" class="${state.ui === l.id ? 'on' : ''}">${l.flag} ${l.name}</button>`).join('');
}
function viewShell() {
  const n = unreadCount();
  return `
  <header class="topbar">
    <div class="logo-mark">${sealMark()}<span style="font-size:17px">HSK Voyage</span></div>
    <nav class="nav-tabs">
      <button data-nav="home" class="${state.view === 'home' ? 'on' : ''}">🏠 ${t('nav.home')}</button>
      <button data-nav="learn" class="${state.view === 'learn' ? 'on' : ''}">📚 ${t('nav.learn')}</button>
      <button data-nav="discovery" class="${state.view === 'discovery' ? 'on' : ''}">🌍 ${t('nav.disco')}</button>
      <button data-nav="progress" class="${state.view === 'progress' ? 'on' : ''}">📈 ${t('nav.progress')}</button>
    </nav>
    <div class="spacer"></div>
    <div class="lang-switch" title="${t('shell.learningLang')}">
      ${LANGS.map(l => `<button data-lang="${l.id}" class="${state.lang === l.id ? 'on' : ''}">${l.flag} ${l.id.toUpperCase()}</button>`).join('')}
    </div>
    <div class="rel">
      <button class="lang-globe" id="ui-lang-btn" title="${t('onboard.title')}">🌐</button>
      <div id="ui-lang-menu" class="dropdown ui-lang-menu hidden">${uiLangMenu()}</div>
    </div>
    <div class="rel">
      <button class="bell" id="bell-btn" title="${t('shell.notif')}">🔔${n ? '<span class="dot"></span>' : ''}</button>
      <div id="notif-panel" class="notif-panel hidden"></div>
    </div>
    <div class="rel">
      <button class="avatar-btn" id="avatar-btn">${avatarHtml(state.user)}<span class="small" style="font-weight:700">${esc(state.user.name.split(' ')[0])}</span> ▾</button>
      <div id="user-menu" class="dropdown hidden">
        <button data-nav="progress">📈 ${t('shell.myProgress')}</button>
        <button data-nav="settings">⚙️ ${t('shell.settings')}</button>
        <button id="logout-btn">🚪 ${t('shell.logout')}</button>
      </div>
    </div>
  </header>
  <nav class="mobile-nav">
    <button data-nav="home" class="${state.view === 'home' ? 'on' : ''}">🏠<span>${t('nav.home')}</span></button>
    <button data-nav="learn" class="${state.view === 'learn' ? 'on' : ''}">📚<span>${t('nav.learn')}</span></button>
    <button data-nav="discovery" class="${state.view === 'discovery' ? 'on' : ''}">🌍<span>${t('nav.discoshort')}</span></button>
    <button data-nav="progress" class="${state.view === 'progress' ? 'on' : ''}">📈<span>${t('nav.progresshort')}</span></button>
  </nav>`;
}
function avatarHtml(u) {
  const initials = u.name.split(/\s+/).map(x => x[0]).join('').slice(0, 2).toUpperCase();
  return `<span class="av">${esc(initials || 'A')}</span>`;
}
function bindShell() {
  $$('[data-nav]').forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.nav;
    $('#user-menu').classList.add('hidden');
    nav(v);
  }));
  $$('[data-lang]').forEach(b => b.addEventListener('click', () => {
    state.lang = b.dataset.lang;
    const p = getProgress(); p.lang = state.lang; saveProgress(p);
    const users = store.get(LS.users, []); const u = users.find(x => x.email === state.user.email);
    if (u) { u.lang = state.lang; store.set(LS.users, users); }
    toast(t('toast.langLearn', { lang: state.lang === 'fr' ? 'Français' : 'English' }));
    render();
  }));
  $('#ui-lang-btn').addEventListener('click', e => { e.stopPropagation(); $('#ui-lang-menu').classList.toggle('hidden'); });
  $$('#ui-lang-menu [data-ui-lang]').forEach(b => b.addEventListener('click', () => {
    state.ui = b.dataset.uiLang;
    store.set(LS.ui, state.ui);
    $('#ui-lang-menu').classList.add('hidden');
    toast(t('toast.uiLang', { lang: (UI_LANGS.find(l => l.id === state.ui) || {}).name || state.ui }));
    render();
  }));
  $('#bell-btn').addEventListener('click', e => { e.stopPropagation(); toggleNotifPanel(); });
  $('#avatar-btn').addEventListener('click', e => { e.stopPropagation(); $('#user-menu').classList.toggle('hidden'); });
  $('#logout-btn').addEventListener('click', doLogout);
  document.addEventListener('click', ev => {
    const menu = $('#user-menu'); if (menu && !menu.classList.contains('hidden') && !ev.target.closest('#avatar-btn')) menu.classList.add('hidden');
    const np = $('#notif-panel'); if (np && !np.classList.contains('hidden') && !ev.target.closest('#bell-btn') && !ev.target.closest('.notif-panel')) np.classList.add('hidden');
    const ul = $('#ui-lang-menu'); if (ul && !ul.classList.contains('hidden') && !ev.target.closest('#ui-lang-btn') && !ev.target.closest('.ui-lang-menu')) ul.classList.add('hidden');
  });
}
function toggleNotifPanel() {
  const np = $('#notif-panel');
  const list = getNotifs();
  if (np.classList.contains('hidden')) {
    np.classList.remove('hidden');
    np.innerHTML = list.length
      ? list.map(n => `
        <div class="notif-item">
          <div class="nic">${n.icon}</div>
          <div><div class="nw">${esc(n.title)}</div><div class="nd">${esc(n.desc)}<br><span style="opacity:.6">${fmtDate(n.date)}</span></div></div>
        </div>`).join('')
      : '<p class="muted pad tac">' + t('shell.noNotif') + '</p>';
    const notifs = getNotifs().map(n => ({ ...n, read: true }));
    saveNotifs(notifs);
    const b = $('#bell-btn'); b.innerHTML = '🔔';
  } else np.classList.add('hidden');
}

/* ---------- MAIN ---------- */
function viewMain() {
  const views = { home: viewHome, learn: viewLearn, discovery: viewDiscovery, progress: viewProgress, settings: viewSettings };
  return `<main class="wrap" style="padding-bottom:70px">${(views[state.view] || viewHome)()}</main>`;
}
function bindView() {
  const binders = { home: bindHome, learn: bindLearn, discovery: bindDiscovery, progress: bindProgress, settings: bindSettings };
  (binders[state.view] || bindHome)();
}

/* ---------- HOME ---------- */
function viewHome() {
  const st = overallStats();
  const p = getProgress();
  const curLv = p.current ? p.current.level : 1;
  const curDay = p.current ? p.current.day : 1;
  const quotes = [
    ['学而时习之，不亦说乎', '« Apprendre et réviser sans cesse, n\'est-ce pas un plaisir ? » — Confucius'],
    ['千里之行，始于足下', '« Un voyage de mille lieues commence par un pas. » — Lao Tseu'],
    ['滴水穿石', '« Goutte à goutte, l\'eau perce la pierre. »'],
  ];
  const q = quotes[new Date().getDate() % quotes.length];
  return `
  <div class="hero">
    <span class="hanzi-bg hanzi-font">旅</span>
    <h1 class="t1">${t('home.greet', { name: esc(state.user.name.split(' ')[0]) })}</h1>
    <p class="muted" style="margin-top:8px;max-width:560px;line-height:1.7">${t('home.sub', { days: TOTAL_DAYS })}</p>
    <div class="flex" style="margin-top:22px;gap:12px;flex-wrap:wrap">
      <button class="btn" data-goto-resume>${t('home.resume', { lv: curLv, day: curDay })}</button>
      <button class="btn ghost" data-nav2="learn">${t('home.chooseLevel')}</button>
      <button class="btn ghost" data-nav2="discovery">${t('home.disco')}</button>
    </div>
    <p class="small" style="margin-top:20px;color:var(--gold)"><span class="hanzi-font" style="font-size:17px">${q[0]}</span> — ${q[1]}</p>
  </div>
  <div class="stat-grid">
    <div class="stat"><div class="num jade">${st.daysDone}</div><div class="lbl">${t('home.stDays')}</div></div>
    <div class="stat"><div class="num gold">${st.totalWords}</div><div class="lbl">${t('home.stWords')}</div></div>
    <div class="stat"><div class="num" style="color:var(--sky)">${st.activities}</div><div class="lbl">${t('home.stActs')}</div></div>
    <div class="stat"><div class="num" style="color:var(--violet)">${st.avg}%</div><div class="lbl">${t('home.stAvg')}</div></div>
  </div>
  <h2 class="t2 sec" style="margin-top:34px">${t('home.quickTitle')}</h2>
  <div class="quick-grid">
    <div class="quick" data-nav2="learn"><div class="ic">📚</div><div class="tt">${t('quick.tt1')}</div><div class="ds">${t('quick.ds1')}</div></div>
    <div class="quick" data-nav2="learn"><div class="ic">🔗</div><div class="tt">${t('quick.tt2')}</div><div class="ds">${t('quick.ds2')}</div></div>
    <div class="quick" data-nav2="learn"><div class="ic">✍️</div><div class="tt">${t('quick.tt3')}</div><div class="ds">${t('quick.ds3')}</div></div>
    <div class="quick" data-nav2="learn"><div class="ic">🤖</div><div class="tt">${t('quick.tt4')}</div><div class="ds">${t('quick.ds4')}</div></div>
    <div class="quick" data-nav2="learn"><div class="ic">🃏</div><div class="tt">${t('quick.tt5')}</div><div class="ds">${t('quick.ds5')}</div></div>
    <div class="quick" data-nav2="discovery"><div class="ic">🌍</div><div class="tt">${t('quick.tt6')}</div><div class="ds">${t('quick.ds6')}</div></div>
  </div>`;
}
function bindHome() {
  $$('[data-goto-resume]').forEach(b => b.addEventListener('click', () => {
    const p = getProgress();
    nav('learn', p.current ? p.current.level : 1, p.current ? p.current.day : 1);
  }));
  $$('[data-nav2]').forEach(b => b.addEventListener('click', () => nav(b.dataset.nav2)));
}

/* ---------- LEARN : langue → niveaux → jours → journée ---------- */
function learnStep() {
  const p = getProgress();
  if (!p.lang) return 'lang';
  if (!state.level) return 'levels';
  if (!state.day) return 'days';
  return 'day';
}
function viewLearn() {
  const step = learnStep();
  if (step === 'lang') return viewLangChoice();
  if (step === 'levels') return viewLevels();
  if (step === 'days') return viewDays();
  return viewDay();
}
function viewLangChoice() {
  return `
  <div class="tac" style="padding-top:40px">
    <div style="font-size:54px">🌐</div>
    <h1 class="t1" style="margin-top:12px">${t('learn.langTitle')}</h1>
    <p class="muted" style="margin-top:10px;max-width:560px;margin-left:auto;margin-right:auto;line-height:1.7">${t('learn.langSub')}</p>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr));max-width:640px;margin:30px auto 0">
      ${LANGS.map(l => `
        <div class="card pad" style="cursor:pointer;padding:34px;transition:.2s" data-choose-lang="${l.id}">
          <div style="font-size:52px">${l.flag}</div>
          <div style="font-size:22px;font-weight:800;margin-top:12px">${l.name}</div>
          <div class="muted small" style="margin-top:8px">${l.id.toUpperCase()}</div>
        </div>`).join('')}
    </div>
  </div>`;
}
function viewLevels() {
  const p = getProgress();
  return `
  <div style="padding-top:26px">
    <div class="flex" style="justify-content:space-between;flex-wrap:wrap;gap:10px">
      <div><h1 class="t1">${t('learn.levels')}</h1><p class="muted" style="margin-top:6px">${t('learn.langIs')} : ${LANGS.find(l => l.id === state.lang).flag} ${LANGS.find(l => l.id === state.lang).name}</p></div>
    </div>
    <div class="level-grid">
      ${LEVELS.map(lv => {
        const days = chunkWords(WORDS[lv.id] || [], TOTAL_DAYS);
        const lvl = p.levels[lv.id] || {};
        const doneDays = Object.keys(lvl.days || {}).filter(d => dayStats(lv.id, +d).done >= 1).length;
        const pct = TOTAL_DAYS ? Math.round(doneDays / TOTAL_DAYS * 100) : 0;
        return `
        <div class="level-card" data-level="${lv.id}" style="--lv:${lv.color}">
          <span class="lv-hanzi hanzi-font">${['一', '二', '三', '四', '五'][lv.id - 1]}</span>
          <span class="lv-tag" style="background:${lv.color}22;color:${lv.color};border:1px solid ${lv.color}55">${t('lv' + lv.id + '.tag')}</span>
          <div class="lv-name">${lv.name}</div>
          <div class="lv-desc">${t('lv' + lv.id + '.desc')}</div>
          <div class="lv-count">${t('learn.perDay', { n: days.length ? days[0].length : '?' })} · ${t('learn.totalWords', { n: (WORDS[lv.id] || []).length })}</div>
          <div class="flex" style="margin-top:14px;gap:12px">
            <div class="ring">
              <svg width="52" height="52"><circle cx="26" cy="26" r="21" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="5"/><circle cx="26" cy="26" r="21" fill="none" stroke="${lv.color}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * 21}" stroke-dashoffset="${2 * Math.PI * 21 * (1 - pct / 100)}"/></svg>
              <span class="pct">${pct}%</span>
            </div>
            <div class="small muted">${t('learn.doneDays', { done: doneDays, total: TOTAL_DAYS })}</div>
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}
function viewDays() {
  const lv = LEVELS.find(l => l.id === state.level);
  const days = chunkWords(WORDS[state.level] || [], TOTAL_DAYS);
  return `
  <div style="padding-top:26px">
    <button class="btn ghost sm" data-back="levels">${t('learn.backLevels')}</button>
    <h1 class="t1" style="margin-top:16px">${lv.name} · ${t('learn.planDays', { days: TOTAL_DAYS })}</h1>
    <p class="muted" style="margin-top:8px">${t('learn.wordsPerDay')}</p>
    <div class="day-grid">
      ${days.map((w, i) => {
        const d = i + 1;
        const st = dayStats(state.level, d);
        const p = getProgress();
        const isToday = p.current && p.current.level === state.level && p.current.day === d;
        return `
        <div class="day-card ${st.done >= st.total ? 'done' : ''} ${isToday ? 'today' : ''}" data-day="${d}">
          <div class="dn">${d}</div>
          <div class="dw">${w.length} ${t('ex.mots')}</div>
          <div class="progress-bar"><i style="width:${st.pct}%"></i></div>
          <div class="small muted" style="margin-top:8px">${st.done}/${st.total} ${t('learn.activities')}</div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}
function viewDay() {
  const lv = LEVELS.find(l => l.id === state.level);
  const words = dayWords(state.level, state.day);
  const st = dayStats(state.level, state.day);
  const d = st.data;
  return `
  <div style="padding-top:26px">
    <div class="flex" style="gap:12px;flex-wrap:wrap">
      <button class="btn ghost sm" data-back="days">${t('learn.backDays')}</button>
      <button class="btn ghost sm" data-back="levels">${t('learn.backLevels')}</button>
      <div class="spacer"></div>
      <span class="small muted" style="background:var(--panel2);padding:8px 14px;border-radius:999px">${LANGS.find(l => l.id === state.lang).flag} ${LANGS.find(l => l.id === state.lang).name}</span>
    </div>
    <h1 class="t1" style="margin-top:14px">${lv.name} · ${t('learn.jour')} ${state.day} <span style="font-size:16px;color:var(--gold)">${st.done}/${st.total} ${t('learn.activities')}</span></h1>
    <p class="muted" style="margin-top:6px">${t('learn.memorize')}</p>

    <h2 class="t2 sec" style="margin-top:28px">📖 ${t('learn.wordsOfDayN', { n: words.length })}</h2>
    <div class="word-table">
      <div class="word-row" style="background:rgba(255,255,255,.04)">
        <div class="idx">#</div><div style="font-weight:800">${t('learn.colChar')}</div><div style="font-weight:800">${t('learn.colPinyin')}</div><div style="font-weight:800">${t('learn.colTrad')}</div><div></div>
      </div>
      ${words.map((w, i) => `
        <div class="word-row">
          <div class="idx">${i + 1}</div>
          <div class="hz hanzi-font">${esc(w.h)}</div>
          <div class="py">${esc(w.p)}</div>
          <div class="tr">${esc(tr(w))}</div>
          <button class="spk" data-speak="${esc(w.h)}" title="${t('learn.listen')}">🔊</button>
        </div>`).join('')}
    </div>

    <h2 class="t2 sec" style="margin-top:32px">🎯 ${t('learn.activitiesTitle')}</h2>
    <div class="act-grid">
      ${ACTIVITIES.map((a, idx) => actCard(idx + 1, a[1], t(a[2] + '.title'), t(a[2] + '.sub'), t(a[2] + '.desc'), d[a[0]], a[3], a[0], a[4])).join('')}
    </div>
  </div>`;
}
const ACTIVITIES = [
  ['ex1', '🔗', 'act1', ['t1', 't2', 't3'], 'pinyin'],
  ['ex2', '🧩', 'act2', ['t1', 't2', 't3'], 'trad'],
  ['ex3', '🌀', 'act3', ['go'], ''],
  ['ex4', '✍️', 'act4', ['go'], ''],
  ['ex5', '📝', 'act5', ['go'], ''],
  ['qcm', '❓', 'act8', ['go'], ''],
  ['rapid', '⚡', 'act9', ['go'], ''],
  ['write', '🖊️', 'act10', ['go'], ''],
  ['phrase', '📜', 'act11', ['t1', 't2', 't3', 't4'], ''],
  ['review', '🔁', 'act12', ['t1', 't2', 't3'], ''],
  ['exam', '📋', 'act13', ['t1', 't2', 't3'], ''],
  ['memory', '🧠', 'act14', ['t1', 't2', 't3'], ''],
  ['robot', '🤖', 'act6', ['best'], ''],
  ['cards', '🃏', 'act7', ['best'], ''],
];
function actCard(n, icon, title, subtitle, desc, data, keys, activity, mode) {
  const SEQ = ['ex1', 'ex2', 'phrase', 'review', 'exam', 'memory'];
  const seq = SEQ.includes(activity);
  const tiers = keys.map(k => {
    const idx = keys.indexOf(k);
    const sc = data && data[k];
    const lock = seq ? (idx > 0 && !(data && data[keys[idx - 1]] >= PASS_SCORE)) : false;
    const label = k === 't1' ? 'T1' : k === 't2' ? 'T2' : k === 't3' ? 'T3' : k === 't4' ? 'T4' : t('act.play');
    const stateClass = lock ? 'locked' : (sc !== undefined ? 'done' : 'on');
    const txt = lock ? '🔒 ' + label : (sc !== undefined ? label + ' · ' + sc + '%' : '▶ ' + label);
    return `<button class="tier-chip ${stateClass}" data-act="${activity}" data-key="${k}" data-mode="${mode}" ${lock ? 'disabled' : ''}>${txt}</button>`;
  }).join('');
  return `
  <div class="act-card">
    <div class="at"><div class="aic" style="background:linear-gradient(135deg,rgba(230,57,70,.25),rgba(245,197,107,.18))">${icon}</div>
      <div><div class="an"><span class="act-num">${n}</span>${title}</div><div class="small gold">${subtitle}</div></div></div>
    <div class="ad">${desc}</div>
    <div class="tier-row">${tiers}</div>
  </div>`;
}
function bindLearn() {
  $$('[data-choose-lang]').forEach(c => c.addEventListener('click', () => {
    state.lang = c.dataset.chooseLang;
    const p = getProgress(); p.lang = state.lang; saveProgress(p);
    const users = store.get(LS.users, []); const u = users.find(x => x.email === state.user.email);
    if (u) u.lang = state.lang;
    store.set(LS.users, users);
    state.level = null; state.day = null;
    toast(t('toast.langChosen', { lang: state.lang === 'fr' ? 'Français' : 'English' }));
    render();
  }));
  $$('[data-level]').forEach(c => c.addEventListener('click', () => { state.level = +c.dataset.level; state.day = null; render(); }));
  $$('[data-day]').forEach(c => c.addEventListener('click', () => { state.day = +c.dataset.day; render(); }));
  $$('[data-back]').forEach(b => b.addEventListener('click', () => {
    const to = b.dataset.back;
    if (to === 'levels') { state.level = null; state.day = null; }
    if (to === 'days') { state.day = null; }
    render();
  }));
  $$('[data-speak]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); speak(b.dataset.speak); }));
  $$('[data-act]').forEach(b => b.addEventListener('click', () => {
    const activity = b.dataset.act, key = b.dataset.key, mode = b.dataset.mode;
    if (activity === 'ex1') openLinkExercise('pinyin', key);
    else if (activity === 'ex2') openLinkExercise('trad', key);
    else if (activity === 'ex3') openPairsExercise();
    else if (activity === 'ex4') openBuilderExercise();
    else if (activity === 'ex5') openClozeExercise();
    else if (activity === 'qcm') openQcmExercise();
    else if (activity === 'rapid') openRapidExercise();
    else if (activity === 'write') openWriteExercise();
    else if (activity === 'phrase') openPhraseExercise(key);
    else if (activity === 'review') openReviewGame(key);
    else if (activity === 'exam') openExamTest(key);
    else if (activity === 'memory') openMemoryGame(key);
    else if (activity === 'robot') openRobotGame();
    else if (activity === 'cards') openCardsGame();
  }));
}

/* ---------- PROGRESSION ---------- */
function viewProgress() {
  const p = getProgress();
  return `
  <div style="padding-top:26px">
    <h1 class="t1">${t('prog.title')}</h1>
    <p class="muted" style="margin-top:6px">${t('prog.sub')}</p>
    ${LEVELS.map(lv => {
      const lvl = p.levels[lv.id] || {};
      const days = chunkWords(WORDS[lv.id] || [], TOTAL_DAYS);
      const doneDays = Object.keys(lvl.days || {}).filter(d => dayStats(lv.id, +d).done >= 1).length;
      const pct = Math.round(doneDays / TOTAL_DAYS * 100);
      return `
      <div class="card pad" style="margin-top:18px">
        <div class="flex" style="justify-content:space-between;flex-wrap:wrap;gap:10px">
          <div class="t2">${lv.name} <span class="small muted">· ${(WORDS[lv.id] || []).length} ${t('prog.mots')}</span></div>
          <div class="small" style="color:${lv.color};font-weight:700">${doneDays}/${TOTAL_DAYS} ${t('prog.days')} (${pct}%)</div>
        </div>
        <div class="progress-bar" style="margin-top:12px;height:10px"><i style="width:${pct}%;background:linear-gradient(90deg,${lv.color},${lv.color}88)"></i></div>
        <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:8px;margin-top:14px">
          ${days.map((w, i) => {
            const d = i + 1;
            const st2 = dayStats(lv.id, d);
            return `<div title="${t('prog.dayTitle', { d, done: st2.done, total: st2.total })}" style="border-radius:10px;padding:8px 4px;text-align:center;font-size:11.5px;font-weight:700;cursor:pointer;background:${st2.done >= st2.total ? 'rgba(62,207,142,.2)' : st2.done > 0 ? 'rgba(245,197,107,.14)' : 'rgba(255,255,255,.05)'};color:${st2.done >= st2.total ? 'var(--jade)' : st2.done > 0 ? 'var(--gold)' : 'var(--txt3)'}" data-goto-day="${lv.id}:${d}">${t('learn.jour')} ${d}</div>`;
          }).join('')}
        </div>
      </div>`;
    }).join('')}
    <h2 class="t2 sec" style="margin-top:32px">${t('prog.badges')}</h2>
    <div class="badge-grid">
      ${BADGES.map(b => {
        const has = (p.badges || []).includes(b.id);
        return `<div class="badge-item ${has ? '' : 'locked'}"><div class="bi">${b.icon}</div><div class="bn">${badgeName(b.id)}</div></div>`;
      }).join('')}
    </div>
  </div>`;
}
function bindProgress() {
  $$('[data-goto-day]').forEach(el => el.addEventListener('click', () => {
    const [lv, d] = el.dataset.gotoDay.split(':');
    nav('learn', +lv, +d);
  }));
}

/* ---------- PARAMÈTRES ---------- */
function viewSettings() {
  const s = getSettings();
  const cfg = s.emailjs || { service: '', template: '', pubkey: '' };
  return `
  <div style="padding-top:26px;max-width:720px">
    <h1 class="t1">${t('set.title')}</h1>
    <div class="card pad" style="margin-top:18px">
      <div class="t2">${t('set.account')}</div>
      <p class="muted small" style="margin-top:6px">${esc(state.user.name)} · ${esc(state.user.email)} · ${t('set.since')} ${fmtDate(state.user.createdAt)}</p>
      <div class="flex" style="margin-top:14px;gap:10px;flex-wrap:wrap">
        <button class="btn ghost sm" id="btn-export">${t('set.export')}</button>
        <button class="btn ghost sm" id="btn-reset" style="color:#ff8080">${t('set.reset')}</button>
      </div>
    </div>
    <div class="card pad" style="margin-top:18px">
      <div class="t2">${t('set.emailTitle')}</div>
      <p class="muted small" style="margin-top:6px;line-height:1.6">${t('set.emailDesc')}</p>
      <div class="field" style="margin-top:14px"><label>Service ID</label><input id="ej-service" placeholder="service_xxxxxxx" value="${esc(cfg.service)}"></div>
      <div class="field"><label>Template ID</label><input id="ej-template" placeholder="template_xxxxxxx" value="${esc(cfg.template)}"></div>
      <div class="field"><label>Public Key</label><input id="ej-pubkey" placeholder="Public Key" value="${esc(cfg.pubkey)}"></div>
      <div class="flex" style="gap:10px">
        <button class="btn sm" id="btn-save-ej">${t('set.save')}</button>
        <button class="btn ghost sm" id="btn-test-ej">${t('set.test')}</button>
      </div>
    </div>
    <div class="card pad" style="margin-top:18px">
      <div class="t2">${t('set.about')}</div>
      <p class="muted small" style="margin-top:6px;line-height:1.7">${t('set.aboutText')}</p>
    </div>
  </div>`;
}
function bindSettings() {
  $('#btn-save-ej').addEventListener('click', () => {
    const s = getSettings();
    s.emailjs = { service: $('#ej-service').value.trim(), template: $('#ej-template').value.trim(), pubkey: $('#ej-pubkey').value.trim() };
    saveSettings(s);
    toast(t('toast.ejSaved'));
  });
  $('#btn-test-ej').addEventListener('click', async () => {
    $('#btn-save-ej').click();
    toast(t('toast.ejTest'));
    const r = await sendVerificationEmail(state.user.name, state.user.email, '123456');
    toast(r === 'sent' ? t('toast.ejSent') : r === 'not-configured' ? t('toast.ejNoConfig') : t('toast.ejFail'));
  });
  $('#btn-export').addEventListener('click', () => {
    const data = { user: state.user, progress: getProgress(), notifications: getNotifs(), exported: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'hsk-voyage-donnees.json';
    a.click();
    toast(t('toast.exported'));
  });
  $('#btn-reset').addEventListener('click', () => {
    openModal(`
      <h2 class="t2">${t('set.resetQ')}</h2>
      <p class="muted" style="margin-top:10px;line-height:1.6">${t('set.resetQSub', { email: esc(state.user.email) })}</p>
      <div class="flex" style="margin-top:20px;gap:10px">
        <button class="btn" style="background:linear-gradient(135deg,#d33,#e63946)" id="confirm-reset">${t('set.yes')}</button>
        <button class="btn ghost" data-close-modal>${t('set.cancel')}</button>
      </div>`);
    $('#confirm-reset').addEventListener('click', () => {
      store.set(progressKey(state.user.email), { lang: state.lang, current: { level: 1, day: 1 }, levels: {}, badges: [] });
      closeModal();
      toast(t('toast.reset'));
      render();
    });
  });
}

/* ---------- DÉCOUVERTE : base de données + encyclopédie + assistant + moteurs ---------- */
const ENCYCLO = [
  { id: 'chine', icon: '🏯', q: ['Chine', 'China', '中国'], t: { fr: 'La Chine', en: 'China' }, txt: { fr: ["La Chine (中国, Zhōngguó) est le pays le plus peuplé du monde avec plus de 1,4 milliard d'habitants. Sa capitale est Pékin et sa langue officielle est le chinois standard, appelé mandarin (普通话, Pǔtōnghuà).", "La Chine possède plus de 5 000 ans d'histoire et 56 groupes ethniques reconnus. Le pays est célèbre pour ses inventions anciennes : le papier, l'imprimerie, la boussole et la poudre à canon."], en: ["China (中国, Zhōngguó) is the most populous country in the world, with more than 1.4 billion people. Its capital is Beijing and its official language is Standard Chinese, called Mandarin (普通话, Pǔtōnghuà).", "China has more than 5,000 years of history and 56 recognised ethnic groups. The country is famous for its ancient inventions: paper, printing, the compass and gunpowder."] } },
  { id: 'muraille', icon: '🧱', q: ['Grande Muraille', 'Great Wall', '长城'], t: { fr: 'La Grande Muraille', en: 'The Great Wall' }, txt: { fr: ["La Grande Muraille (长城, Chángchéng) s'étend sur plus de 20 000 km à travers le nord de la Chine. Elle a été construite sur plus de 2 000 ans pour protéger le pays des invasions.", "En chinois, son nom signifie « la longue muraille ». La partie la plus visitée, Badaling, se trouve près de Pékin et attire des millions de touristes chaque année."], en: ["The Great Wall (长城, Chángchéng) stretches over 20,000 km across northern China. It was built over more than 2,000 years to protect the country from invasions.", "In Chinese, its name means “the long wall”. The most visited section, Badaling, is near Beijing and attracts millions of tourists every year."] } },
  { id: 'pekin', icon: '🏛️', q: ['Pékin', 'Beijing', '北京'], t: { fr: 'Pékin', en: 'Beijing' }, txt: { fr: ["Pékin (北京, Běijīng) est la capitale de la Chine. Son nom signifie littéralement « capitale du Nord ». Elle compte plus de 21 millions d'habitants.", "Pékin abrite la Cité interdite, le Temple du Ciel et les hutong, les anciens quartiers à ruelles traditionnelles. C'est aussi le centre politique et culturel du pays."], en: ["Beijing (北京, Běijīng) is the capital of China. Its name literally means “northern capital”. It has more than 21 million inhabitants.", "Beijing is home to the Forbidden City, the Temple of Heaven and the hutong, the old neighbourhoods with traditional alleys. It is also the political and cultural centre of the country."] } },
  { id: 'langue', icon: '🗣️', q: ['Mandarin', 'Chinois', 'Chinese language', '汉语'], t: { fr: 'La langue chinoise', en: 'The Chinese language' }, txt: { fr: ["Le mandarin (普通话, Pǔtōnghuà) est la langue officielle de la Chine. Il est parlé par plus d'un milliard de personnes et s'écrit avec des caractères chinois (汉字, hànzì).", "La prononciation s'écrit en pinyin, un alphabet latin avec des accents indiquant les tons. Une même syllabe peut avoir jusqu'à 4 significations différentes selon le ton."], en: ["Mandarin (普通话, Pǔtōnghuà) is the official language of China. It is spoken by more than one billion people and is written with Chinese characters (汉字, hànzì).", "Pronunciation is written in pinyin, a Latin alphabet with accents showing the tones. The same syllable can have up to 4 different meanings depending on the tone."] } },
  { id: 'hanzi', icon: '🀄', q: ['Caractères', 'Hanzi', '汉字'], t: { fr: 'Les caractères (hanzi)', en: 'Chinese characters (hanzi)' }, txt: { fr: ["Les caractères chinois (汉字, hànzì) sont des signes qui représentent un sens et parfois un son. Un caractère est composé de traits écrits dans un ordre précis, et un mot est souvent formé de deux caractères.", "Pour lire un journal chinois, il faut connaître environ 2 000 caractères. Le HSK 1–5 que vous apprenez dans HSK Voyage couvre les caractères les plus utiles au quotidien."], en: ["Chinese characters (汉字, hànzì) are signs that represent a meaning and sometimes a sound. A character is made of strokes written in a precise order, and a word is often formed of two characters.", "To read a Chinese newspaper you need about 2,000 characters. The HSK 1–5 you learn in HSK Voyage covers the most useful everyday characters."] } },
  { id: 'pinyin', icon: '🔤', q: ['Pinyin', '拼音'], t: { fr: 'Le pinyin', en: 'Pinyin' }, txt: { fr: ["Le pinyin (拼音, pīnyīn) est le système officiel pour écrire la prononciation du mandarin avec l'alphabet latin. Il a été adopté en 1958 et est utilisé partout dans le monde pour apprendre le chinois.", "Dans HSK Voyage, chaque mot affiche son pinyin : par exemple 你好 s'écrit nǐ hǎo et signifie « bonjour ». Les accents indiquent les tons."], en: ["Pinyin (拼音, pīnyīn) is the official system for writing Mandarin pronunciation with the Latin alphabet. It was adopted in 1958 and is used worldwide to learn Chinese.", "In HSK Voyage, every word shows its pinyin: for example 你好 is written nǐ hǎo and means “hello”. The accents show the tones."] } },
  { id: 'tons', icon: '🎵', q: ['Tons', 'Tones', '声调'], t: { fr: 'Les 4 tons', en: 'The 4 tones' }, txt: { fr: ["Le mandarin possède 4 tons : le 1er est haut et plat (mā), le 2e monte (má), le 3e descend puis remonte (mǎ), le 4e descend brusquement (mà). Il existe aussi un ton neutre.", "Avec la syllabe « ma », les tons changent totalement le sens : mā (maman), má (chanvre), mǎ (cheval), mà (insulter). C'est pourquoi la maîtrise des tons est essentielle."], en: ["Mandarin has 4 tones: the 1st is high and flat (mā), the 2nd rises (má), the 3rd dips then rises (mǎ), the 4th falls sharply (mà). There is also a neutral tone.", "With the syllable “ma”, the tones change the meaning completely: mā (mother), má (hemp), mǎ (horse), mà (to scold). That is why mastering tones is essential."] } },
  { id: 'hsk', icon: '🎓', q: ['HSK', 'Hanyu Shuiping Kaoshi'], t: { fr: 'Le HSK', en: 'The HSK' }, txt: { fr: ["Le HSK (汉语水平考试, Hànyǔ Shuǐpíng Kǎoshì) est l'examen officiel de niveau de chinois. Il comporte 9 niveaux dans la nouvelle échelle, dont HSK 1 à 5 couverts par cette application.", "HSK 1 : 150 mots, HSK 2 : 150 mots supplémentaires, HSK 3 : 300, HSK 4 : 600, HSK 5 : 1 300. Au total, cette application vous apprend plus de 2 500 mots."], en: ["The HSK (汉语水平考试, Hànyǔ Shuǐpíng Kǎoshì) is the official Chinese proficiency exam. It has 9 levels on the new scale, including HSK 1 to 5 covered by this app.", "HSK 1: 150 words, HSK 2: 150 more words, HSK 3: 300, HSK 4: 600, HSK 5: 1,300. In total, this app teaches you more than 2,500 words."] } },
  { id: 'nouvelan', icon: '🧧', q: ['Nouvel An chinois', 'Chinese New Year', '春节'], t: { fr: 'Le Nouvel An chinois', en: 'Chinese New Year' }, txt: { fr: ["Le Nouvel An chinois (春节, Chūnjié), aussi appelé Fête du Printemps, est la fête la plus importante de Chine. Il tombe entre fin janvier et fin février selon le calendrier lunaire.", "On y fait des repas de famille, on offre des enveloppes rouges (红包, hóngbāo) avec de l'argent, et on termine par la fête des Lanternes (元宵节)."], en: ["Chinese New Year (春节, Chūnjié), also called Spring Festival, is the most important holiday in China. It falls between late January and late February according to the lunar calendar.", "People share family meals, give red envelopes (红包, hóngbāo) with money, and finish with the Lantern Festival (元宵节)."] } },
  { id: 'the', icon: '🍵', q: ['Thé', 'Tea', '茶'], t: { fr: 'Le thé chinois', en: 'Chinese tea' }, txt: { fr: ["Le thé (茶, chá) est né en Chine il y a plus de 4 000 ans. Le mot « thé » vient d'ailleurs du chinois « chá » ou du dialecte du Fujian « te ».", "Les thés chinois les plus célèbres sont le Longjing (thé vert de Hangzhou), le Pu-erh (thé fermenté du Yunnan) et le Tieguanyin (oolong)."], en: ["Tea (茶, chá) was born in China more than 4,000 years ago. The word “tea” actually comes from the Chinese “chá” or the Fujian dialect “te”.", "The most famous Chinese teas are Longjing (green tea from Hangzhou), Pu-erh (fermented tea from Yunnan) and Tieguanyin (oolong)."] } },
  { id: 'dragon', icon: '🐉', q: ['Dragon', '龙'], t: { fr: 'Le dragon chinois', en: 'The Chinese dragon' }, txt: { fr: ["Le dragon (龙, lóng) est le symbole de la Chine. Contrairement au dragon occidental, le dragon chinois est bienveillant : il apporte la pluie, la chance et la puissance.", "Il apparaît dans les danses du Nouvel An, sur les costumes impériaux et dans le mot « descendant du dragon » (龙的传人) qui désigne le peuple chinois."], en: ["The dragon (龙, lóng) is the symbol of China. Unlike the Western dragon, the Chinese dragon is benevolent: it brings rain, luck and power.", "It appears in New Year dances, on imperial costumes and in the phrase “descendants of the dragon” (龙的传人) which refers to the Chinese people."] } },
  { id: 'confucius', icon: '📜', q: ['Confucius', '孔子'], t: { fr: 'Confucius', en: 'Confucius' }, txt: { fr: ["Confucius (孔子, Kǒngzǐ, 551–479 av. J.-C.) est le plus grand philosophe chinois. Ses enseignements sur la morale, la famille et l'éducation ont façonné la civilisation chinoise.", "Il disait : « Celui qui ne progresse pas chaque jour recule chaque jour. » Les Instituts Confucius dans le monde portent son nom pour promouvoir la langue chinoise."], en: ["Confucius (孔子, Kǒngzǐ, 551–479 BC) is the greatest Chinese philosopher. His teachings on morality, family and education shaped Chinese civilisation.", "He said: “He who does not progress every day regresses every day.” The Confucius Institutes around the world are named after him to promote the Chinese language."] } },
];
const ENGINES = [
  { n: '🔍 Baidu', u: 'https://www.baidu.com/s?wd=' },
  { n: '🔎 Bing', u: 'https://www.bing.com/search?q=' },
  { n: '🌐 Google', u: 'https://www.google.com/search?q=' },
  { n: '🇷🇺 Yandex', u: 'https://yandex.com/search/?text=' },
  { n: '📖 Youdao (dict.)', u: 'https://dict.youdao.com/w/eng/' },
  { n: '📹 Bilibili (vidéos)', u: 'https://search.bilibili.com/all?keyword=' },
  { n: '🎬 YouTube', u: 'https://www.youtube.com/results?search_query=' },
];
let discoState = { tab: 'words', query: '', lv: 0, topic: null };

function discoWordCounts() {
  const counts = {}; let total = 0;
  [1, 2, 3, 4, 5].forEach(L => { counts[L] = (WORDS[L] || []).length; total += counts[L]; });
  return { counts, total };
}
function discoSearch(q, lv) {
  q = (q || '').trim().toLowerCase();
  const out = [];
  [1, 2, 3, 4, 5].forEach(L => {
    if (lv && lv !== L) return;
    chunkWords(WORDS[L] || [], TOTAL_DAYS).forEach((darr, di) => darr.forEach(w => {
      if (!q || w.h.toLowerCase().includes(q) || (w.p || '').toLowerCase().includes(q) || (w.f || '').toLowerCase().includes(q) || (w.e || '').toLowerCase().includes(q)) out.push({ w, L, day: di + 1 });
    }));
  });
  return out;
}
function discoWordCard(w, L, day) {
  const lvObj = LEVELS.find(x => x.id === L);
  return `<div class="db-word">
    <div class="db-hz hanzi-font">${esc(w.h)}</div>
    <div class="db-py">${esc(w.p)}</div>
    <div class="db-tr">${esc(tr(w))}</div>
    <div class="db-meta">${lvObj ? `<span style="color:${lvObj.color}">HSK ${L}</span> · ` : ''}${day ? t('disco.jour') + ' ' + day + ' · ' : ''}<button class="link" data-speak="${esc(w.h)}">🔊 ${t('disco.listen')}</button></div>
  </div>`;
}
function bindSpeak() { $$('#app [data-speak]').forEach(b => b.addEventListener('click', () => speak(b.dataset.speak, 0.85))); }

function viewDiscovery() {
  const tabs = [['words', 'disco.tabWords'], ['encyclo', 'disco.tabEncyclo'], ['ai', 'disco.tabAI'], ['engines', 'disco.tabEngines']];
  let body = '';
  if (discoState.tab === 'words') body = discoViewWords();
  else if (discoState.tab === 'encyclo') body = discoViewEncyclo();
  else if (discoState.tab === 'ai') body = discoViewAI();
  else body = discoViewEngines();
  return `
  <div style="padding-top:26px">
    <h1 class="t1">${t('disco.title')}</h1>
    <div class="cat-tabs" id="disco-tabs" style="margin-top:14px">
      ${tabs.map(([id, k]) => `<button class="${discoState.tab === id ? 'on' : ''}" data-dtab="${id}">${t(k)}</button>`).join('')}
    </div>
    ${body}
  </div>`;
}
function discoViewWords() {
  const st = discoWordCounts();
  return `
    <p class="muted" style="margin-top:14px;max-width:680px;line-height:1.7">${t('disco.dbSub', { total: st.total })}</p>
    <div class="search-box" style="margin-top:16px">
      <input id="db-query" placeholder="${t('disco.dbPlaceholder')}" value="${esc(discoState.query)}">
      <button class="btn gold" id="db-go">🔍</button>
    </div>
    <div class="cat-tabs" id="db-lv" style="margin-top:12px">
      <button class="${discoState.lv === 0 ? 'on' : ''}" data-lv="0">${t('disco.dbAll')}</button>
      ${[1, 2, 3, 4, 5].map(L => `<button class="${discoState.lv === L ? 'on' : ''}" data-lv="${L}">HSK ${L}</button>`).join('')}
    </div>
    <p class="muted small" style="margin-top:12px">${t('disco.dbStats', { total: st.total, n1: st.counts[1], n2: st.counts[2], n3: st.counts[3], n4: st.counts[4], n5: st.counts[5] })}</p>
    <div id="db-results"></div>`;
}
function discoViewEncyclo() {
  if (discoState.topic) {
    const e = ENCYCLO.find(x => x.id === discoState.topic);
    if (!e) return '';
    const paras = (e.txt[state.ui === 'en' ? 'en' : 'fr'] || e.txt.fr);
    return `
    <div class="card pad" style="margin-top:18px">
      <button class="btn ghost sm" id="enc-back">${t('disco.encBack')}</button>
      <div class="tac" style="margin-top:6px">
        <div style="font-size:64px">${e.icon}</div>
        <h2 class="t1" style="margin-top:10px">${esc(e.t.fr)}</h2>
        <div class="hanzi-font" style="font-size:26px;color:var(--gold);margin-top:6px">${esc(e.q[2] || '')}</div>
      </div>
      ${paras.map(p => `<p style="margin-top:18px;line-height:1.85;font-size:15px">${esc(p)}</p>`).join('')}
      <div class="flex" style="margin-top:20px;gap:10px;flex-wrap:wrap">
        <button class="btn" data-speak="${esc(e.q[2] || e.t.fr)}">🔊 ${t('disco.listen')}</button>
        ${e.q.map(q2 => `<a class="engine-btn" href="https://www.baidu.com/s?wd=${encodeURIComponent(q2)}" target="_blank" rel="noopener">🔍 Baidu : ${esc(q2)}</a>`).join('')}
      </div>
    </div>`;
  }
  return `
    <p class="muted" style="margin-top:14px;max-width:680px;line-height:1.7">${t('disco.encSub')}</p>
    <p class="muted small" style="margin-top:8px">${t('disco.encClick')}</p>
    <div class="db-grid" id="enc-grid" style="margin-top:16px">
      ${ENCYCLO.map(e => `<div class="enc-card" data-id="${e.id}"><div class="em">${e.icon}</div><div class="en">${esc(e.t.fr)}</div><div class="hanzi-font small" style="color:var(--gold)">${esc(e.q[2] || '')}</div></div>`).join('')}
    </div>`;
}
function discoViewAI() {
  return `
    <p class="muted" style="margin-top:14px;max-width:680px;line-height:1.7">${t('disco.aiSub')}</p>
    <div class="search-box" style="margin-top:16px">
      <input id="ai-query" placeholder="${t('disco.aiPlaceholder')}">
      <button class="btn gold" id="ai-go">${t('disco.aiAsk')}</button>
    </div>
    <div class="cat-tabs" id="ai-sugs" style="margin-top:12px">
      <button data-q="${t('disco.aiPlaceholder').split('?')[0].replace('Ex : ', '').trim().split(' ')[0]} combien de mots ?">❓ ${state.ui === 'en' ? 'How many words?' : 'Combien de mots ?'}</button>
      <button data-q="mots du jour 3">📅 ${state.ui === 'en' ? 'Day 3 words' : 'Mots du jour 3'}</button>
      <button data-q="中">🀄 ${state.ui === 'en' ? 'Words with 中' : 'Mots avec 中'}</button>
      <button data-q="niveau HSK">🎓 HSK</button>
    </div>
    <div id="ai-answer"></div>`;
}
function discoViewEngines() {
  return `
    <p class="muted" style="margin-top:14px;max-width:680px;line-height:1.7">${t('disco.enginesNote')}</p>
    <div class="search-box" style="margin-top:16px">
      <input id="engine-q" placeholder="${t('disco.enginesQuery')}" value="Chine">
    </div>
    <div class="engine-row" id="engine-row" style="margin-top:18px">
      ${ENGINES.map(e => `<a class="engine-btn" data-base="${e.u}" href="${e.u}Chine" target="_blank" rel="noopener">${e.n}</a>`).join('')}
    </div>`;
}
function renderAI(q) {
  const box = $('#ai-answer');
  if (!box) return;
  const s = (q || '').trim();
  let html = '';
  if (/^(bonjour|bonsoir|salut|hello|hi|coucou|你好|您好|ni hao)/i.test(s)) html = `<p style="line-height:1.8">${t('disco.aiHi')}</p>`;
  else if (/combien|how many|多少|nombre|count/i.test(s)) html = `<p style="line-height:1.8">${t('disco.aiCount', { n: discoWordCounts().total })}</p>`;
  else {
    const hits = discoSearch(s, 0);
    if (hits.length) {
      html = `<p class="muted" style="margin-bottom:12px">${t('disco.aiFound', { n: hits.length })}</p><div class="db-grid">${hits.slice(0, 8).map(h => discoWordCard(h.w, h.L, h.day)).join('')}</div>`;
    } else {
      const m = s.match(/(?:jour|day|j)\s*(\d{1,2})/i);
      if (m && +m[1] >= 1 && +m[1] <= 30) {
        const d = +m[1];
        const words = [1, 2, 3, 4, 5].map(L => dayWords(L, d)).flat();
        html = `<p class="muted" style="margin-bottom:12px">${t('disco.aiDay', { d })}</p><div class="db-grid">${words.slice(0, 12).map(w => discoWordCard(w, '', '')).join('')}</div>`;
      } else html = `<p style="line-height:1.8">${t('disco.aiHelp')}</p>`;
    }
  }
  box.innerHTML = `<div class="card pad" style="margin-top:16px"><div class="flex" style="gap:12px;align-items:flex-start"><div style="font-size:30px">🤖</div><div style="flex:1;min-width:0">${html}</div></div></div>`;
  bindSpeak();
}
function bindDiscovery() {
  $$('#disco-tabs button').forEach(b => b.addEventListener('click', () => {
    discoState.tab = b.dataset.dtab; discoState.topic = null; render();
  }));
  if (discoState.tab === 'words') {
    const run = () => {
      const q = $('#db-query') ? $('#db-query').value : discoState.query;
      discoState.query = q;
      const hits = discoSearch(q, discoState.lv);
      const box = $('#db-results');
      box.innerHTML = `<p class="muted" style="margin-top:16px">${t('disco.dbResults', { n: hits.length })}</p>
        <div class="db-grid">${hits.slice(0, 60).map(h => discoWordCard(h.w, h.L, h.day)).join('')}</div>
        ${hits.length ? '' : '<p class="muted">' + t('disco.dbNoRes') + '</p>'}`;
      bindSpeak();
    };
    $('#db-go').addEventListener('click', run);
    $('#db-query').addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
    $$('#db-lv button').forEach(b => b.addEventListener('click', () => { discoState.lv = +b.dataset.lv; run(); }));
    run();
  }
  if (discoState.tab === 'encyclo') {
    $$('#enc-grid .enc-card').forEach(c => c.addEventListener('click', () => { discoState.topic = c.dataset.id; render(); }));
    const back = $('#enc-back'); if (back) back.addEventListener('click', () => { discoState.topic = null; render(); });
    bindSpeak();
  }
  if (discoState.tab === 'ai') {
    const run = () => { const q = $('#ai-query').value.trim(); if (q) renderAI(q); };
    $('#ai-go').addEventListener('click', run);
    $('#ai-query').addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
    $$('#ai-sugs button').forEach(b => b.addEventListener('click', () => { $('#ai-query').value = b.dataset.q; renderAI(b.dataset.q); }));
  }
  if (discoState.tab === 'engines') {
    const fill = () => $$('#engine-row a').forEach(a => { a.href = a.dataset.base + encodeURIComponent(($('#engine-q').value || '').trim() || 'Chine'); });
    $('#engine-q').addEventListener('input', fill);
    fill();
  }
}

/* ---------- MODAL ---------- */
function openModal(html) {
  closeModal();
  const back = document.createElement('div');
  back.className = 'modal-back';
  back.id = 'modal-back';
  back.innerHTML = `<div class="modal">${html}</div>`;
  document.body.appendChild(back);
  back.addEventListener('click', e => { if (e.target === back) closeModal(); });
  $$('[data-close-modal]', back).forEach(b => b.addEventListener('click', closeModal));
}
function closeModal() { const b = $('#modal-back'); if (b) b.remove(); }
