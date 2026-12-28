/* ============ HSK VOYAGE — Vues ============ */

/* ---------- Logo (SVG inline, sans filigrane) ---------- */
function sealMark() { return '<span class="seal">旅</span>'; }
function logoSvg() {
  return `<svg class="hsk-logo" viewBox="0 0 660 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="HSK Voyage">
    <defs>
      <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#e3bd68"/>
        <stop offset="0.5" stop-color="#f8e6ae"/>
        <stop offset="1" stop-color="#d8a64d"/>
      </linearGradient>
    </defs>
    <g transform="translate(118,95)">
      <rect x="-56" y="-56" width="112" height="112" rx="18" fill="#c0392b"/>
      <rect x="-47" y="-47" width="94" height="94" rx="13" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2.5"/>
      <text x="0" y="34" font-size="82" fill="#ffffff" text-anchor="middle" font-family="'Noto Serif SC','Songti SC',serif">旅</text>
    </g>
    <path d="M 200 62 Q 410 6 624 62" fill="none" stroke="url(#goldGrad)" stroke-width="5" stroke-linecap="round" stroke-dasharray="0.1 17"/>
    <path d="M 200 142 Q 410 198 624 142" fill="none" stroke="url(#goldGrad)" stroke-width="5" stroke-linecap="round" stroke-dasharray="0.1 17"/>
    <text x="412" y="116" font-size="58" fill="url(#goldGrad)" text-anchor="middle" font-family="'Noto Serif SC',Georgia,serif" font-weight="700" letter-spacing="5">HSK VOYAGE</text>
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
function viewVerify() {
  const email = pendingVerify.email || '';
  const showCode = pendingVerify.mailStatus === 'not-configured' && pendingVerify.code;
  return `
  <div class="verify-wrap">
    <div class="card verify-card">
      <div class="tac">
        <div style="font-size:52px">📬</div>
        <h1 class="t1" style="margin-top:10px">${t('verify.title')}</h1>
        <p class="muted" style="margin-top:10px">${t('verify.sub', { email: esc(email) })}</p>
      </div>
      ${showCode ? `<div class="test-code">${t('verify.notconfigured', { code: pendingVerify.code })}</div>` : ''}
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
  const boxes = $$('#code-row .code-box');
  boxes.forEach((b, i) => {
    b.addEventListener('input', () => {
      b.value = b.value.replace(/\D/g, '').slice(0, 1);
      if (b.value && i < boxes.length - 1) boxes[i + 1].focus();
    });
    b.addEventListener('keydown', e => {
      if (e.key === 'Backspace' && !b.value && i > 0) boxes[i - 1].focus();
    });
  });
  const read = () => boxes.map(b => b.value).join('');
  $('#verify-go').addEventListener('click', () => {
    const code = read();
    if (code.length !== 6) { toast('❌ ' + t('verify.wrong')); return; }
    const r = doVerify(email, code);
    if (!r.ok) { toast('❌ ' + t(r.msg)); return; }
    soundOk(); confetti(30);
    toast(t('verify.ok'));
    state.view = 'auth';
    render();
  });
  $('#verify-resend').addEventListener('click', async () => {
    if (!email) return;
    toast(t('toast.ejTest'));
    const r = await resendCode(email);
    pendingVerify.code = r.code || pendingVerify.code;
    pendingVerify.mailStatus = r.mailStatus;
    render();
    toast(r.mailStatus === 'not-configured' ? t('verify.notconfigured', { code: pendingVerify.code }) : t('toast.codeSent', { email }));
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
          <div class="field"><label>${t('auth.password')}</label><input type="password" id="li-pw" placeholder="••••••••" required><div class="err" id="li-pw-err"></div></div>
          <button class="btn" style="width:100%;margin-top:6px" type="submit">${t('auth.enter')}</button>
          <p class="small muted tac" style="margin-top:16px;line-height:1.6">${t('auth.haveAccount')} <a href="#" data-goto="register" style="font-weight:700">${t('auth.signup')}</a></p>
        </form>
        <form id="form-register" class="hidden" novalidate>
          <div class="field"><label>${t('auth.fullname')}</label><input type="text" id="rg-name" placeholder="${t('auth.phName')}" required><div class="err" id="rg-name-err"></div></div>
          <div class="field"><label>${t('auth.email')}</label><input type="email" id="rg-email" placeholder="${t('auth.phEmail')}" required><div class="err" id="rg-email-err"></div></div>
          <div class="field"><label>${t('auth.pw6')}</label><input type="password" id="rg-pw" placeholder="••••••••" required><div class="err" id="rg-pw-err"></div></div>
          <div class="field"><label>${t('auth.pw2')}</label><input type="password" id="rg-pw2" placeholder="••••••••" required><div class="err" id="rg-pw2-err"></div></div>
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
    if (r.unverified) {
      pendingVerify = { email, mailStatus: 'sent', code: '' };
      state.view = 'verify';
      render();
      toast('⚠️ ' + t('err.unverified'));
      return;
    }
    if (!r.ok) { toast('❌ ' + t(r.msg)); return; }
    state.user = store.get(LS.users, []).find(u => u.email === email);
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
    pendingVerify = { email, mailStatus: r.mailStatus, code: r.code };
    state.view = 'verify';
    render();
    toast(r.mailStatus === 'not-configured' ? t('verify.notconfigured', { code: r.code }) : t('toast.codeSent', { email }));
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
    <div class="logo-mark"><span class="seal">旅</span><span style="font-size:17px">HSK Voyage</span></div>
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
  <h2 class="t2" style="margin-top:30px">${t('home.quickTitle')}</h2>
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
        <div class="level-card" data-level="${lv.id}">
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

    <h2 class="t2" style="margin-top:26px">📖 ${t('learn.wordsOfDayN', { n: words.length })}</h2>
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

    <h2 class="t2" style="margin-top:30px">🎯 ${t('learn.activitiesTitle')}</h2>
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
      <div><div class="an">${title}</div><div class="small gold">${subtitle}</div></div></div>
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
    <h2 class="t2" style="margin-top:30px">${t('prog.badges')}</h2>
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

/* ---------- DÉCOUVERTE & IA ---------- */
const DISCOVERY = {
  pays: { icon: '🌍', key: 'disco.catPays', items: ['France', 'Chine', 'Japon', 'Brésil', 'Cameroun', 'Sénégal', 'Canada', 'Italie', 'Espagne', 'États-Unis', 'Corée du Sud', 'Maroc'] },
  villes: { icon: '🏙️', key: 'disco.catVilles', items: ['Paris', 'Pékin', 'Shanghai', 'New York', 'Londres', 'Dubaï', 'Tokyo', 'Douala', 'Yaoundé', 'Montréal', 'Sydney', 'Le Caire'] },
  sport: { icon: '⚽', key: 'disco.catSport', items: ['Lionel Messi', 'Cristiano Ronaldo', 'Kylian Mbappé', 'LeBron James', 'Serena Williams', 'Novak Djokovic', "Samuel Eto'o", 'Usain Bolt', 'Teddy Riner', 'Victor Wembanyama', 'Roger Federer', 'Simone Biles'] },
  musique: { icon: '🎵', key: 'disco.catMusique', items: ['Michael Jackson', 'Céline Dion', 'Beyoncé', 'Fally Ipupa', 'Aya Nakamura', 'Édith Piaf', 'Bob Marley', 'Ludwig van Beethoven', 'Jay Chou', 'Burna Boy', 'Whitney Houston', 'Franco Luambo'] },
};
const ENGINES = [
  { n: '🔍 Google', u: 'https://www.google.com/search?q=' },
  { n: '🔎 Bing', u: 'https://www.bing.com/search?q=' },
  { n: '🇨🇳 Baidu', u: 'https://www.baidu.com/s?wd=' },
  { n: '🦆 DuckDuckGo', u: 'https://duckduckgo.com/?q=' },
  { n: '🎬 YouTube', u: 'https://www.youtube.com/results?search_query=' },
  { n: '📚 Wikipédia', u: 'https://fr.wikipedia.org/w/index.php?search=' },
];
let discoState = { cat: 'pays', query: '' };

async function wikiSummary(title) {
  try {
    const r = await fetch('https://fr.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title), { signal: AbortSignal.timeout(9000) });
    if (!r.ok) return null;
    const j = await r.json();
    return { title: j.title, extract: j.extract, img: j.thumbnail && j.thumbnail.source, url: (j.content_urls && j.content_urls.desktop && j.content_urls.desktop.page) || '' };
  } catch (e) { return null; }
}
async function commonsImages(query, n) {
  try {
    const u = 'https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=' + encodeURIComponent(query) + '&gsrnamespace=6&gsrlimit=' + (n || 12) + '&prop=imageinfo&iiprop=url&iiurlwidth=420&format=json&origin=*';
    const r = await fetch(u, { signal: AbortSignal.timeout(10000) });
    if (!r.ok) return [];
    const j = await r.json();
    const pages = (j.query && j.query.pages) || {};
    return Object.values(pages).map(p => p.imageinfo && p.imageinfo[0] && p.imageinfo[0].thumburl).filter(u2 => u2 && /\.(jpe?g|png|gif)$/i.test(String(u2).split('?')[0]));
  } catch (e) { return []; }
}
function viewDiscovery() {
  const cat = DISCOVERY[discoState.cat];
  return `
  <div style="padding-top:26px">
    <h1 class="t1">${t('disco.title')}</h1>
    <p class="muted" style="margin-top:8px;max-width:640px;line-height:1.7">${t('disco.sub')}</p>
    <div class="search-box">
      <input id="ai-query" placeholder="${t('disco.placeholder')}" value="${esc(discoState.query)}">
      <button class="btn" id="ai-go">${t('disco.explore')}</button>
    </div>
    <div class="cat-tabs" id="cat-tabs">
      ${Object.keys(DISCOVERY).map(k => `<button class="${discoState.cat === k ? 'on' : ''}" data-cat="${k}">${DISCOVERY[k].icon} ${t(DISCOVERY[k].key)}</button>`).join('')}
    </div>
    <div class="entity-grid" id="entity-grid">
      ${cat.items.map(t2 => `<div class="entity-card" data-entity="${esc(t2)}"><div class="em">${cat.icon}</div><div class="en">${esc(t2)}</div></div>`).join('')}
    </div>
    <div id="disco-detail"></div>
    <h2 class="t2" style="margin-top:30px">${t('disco.engines')}</h2>
    <p class="muted small" style="margin-top:6px">${t('disco.enginesSub')}</p>
    <div class="engine-row" id="engine-row">
      ${ENGINES.map(e => `<a class="engine-btn" href="${e.u}${encodeURIComponent(discoState.query || 'Chine')}" target="_blank" rel="noopener">${e.n}</a>`).join('')}
    </div>
  </div>`;
}
function engineLinks(query) {
  return ENGINES.map(e => `<a class="engine-btn" href="${e.u}${encodeURIComponent(query)}" target="_blank" rel="noopener">${e.n}</a>`).join('');
}
async function showDiscoDetail(query) {
  discoState.query = query;
  const box = $('#disco-detail');
  box.innerHTML = `<div class="card pad" style="margin-top:20px"><div class="flex"><div style="font-size:26px" class="robot">🤖</div><div><div class="t2">${t('disco.exploring', { q: esc(query) })}</div><div class="muted small">${t('disco.searching')}</div></div></div></div>`;
  const wiki = await wikiSummary(query);
  const imgs = await commonsImages(query, 12);
  const engineRow = engineLinks(query);
  if (!wiki && !imgs.length) {
    box.innerHTML = `
      <div class="card pad" style="margin-top:20px">
        <div class="t2">${t('disco.noResult')}</div>
        <p class="muted small" style="margin-top:8px;line-height:1.6">${t('disco.noResultSub', { q: esc(query) })}</p>
        <div class="engine-row" style="margin-top:12px">${engineRow}</div>
      </div>`;
    return;
  }
  box.innerHTML = `
    <div class="card pad" style="margin-top:20px">
      <div class="flex" style="justify-content:space-between;flex-wrap:wrap;gap:10px">
        <div class="t2">✨ ${esc(wiki ? wiki.title : query)}</div>
        <button class="btn ghost sm" data-speak-detail="${esc(query)}">${t('disco.listen')}</button>
      </div>
      ${wiki ? `
      <div class="wiki-panel" style="margin-top:14px">
        ${wiki.img ? `<div><img src="${esc(wiki.img)}" alt="${esc(wiki.title)}" referrerpolicy="no-referrer" onerror="this.style.display='none'"></div>` : '<div></div>'}
        <div>
          <p style="line-height:1.75;font-size:14.5px">${esc((wiki.extract || '').slice(0, 900))}</p>
          ${wiki.url ? `<a class="engine-btn" style="margin-top:12px" href="${esc(wiki.url)}" target="_blank" rel="noopener">${t('disco.readFull')}</a>` : ''}
        </div>
      </div>` : ''}
      <div class="t3" style="margin-top:18px">${t('disco.photos')}</div>
      <div class="img-grid">
        ${imgs.length ? imgs.slice(0, 8).map(u => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'"></a>`).join('') : '<p class="muted small">' + t('disco.noImg') + '</p>'}
      </div>
      <div class="t3" style="margin-top:18px">${t('disco.videos')}</div>
      <div class="engine-row" style="margin-top:10px">${engineRow}</div>
    </div>`;
  const spk = box.querySelector('[data-speak-detail]');
  if (spk) spk.addEventListener('click', () => speak(query, 0.85));
}
function bindDiscovery() {
  $$('#cat-tabs button').forEach(b => b.addEventListener('click', () => {
    discoState.cat = b.dataset.cat;
    discoState.query = '';
    render();
  }));
  $$('#entity-grid .entity-card').forEach(c => c.addEventListener('click', () => showDiscoDetail(c.dataset.entity)));
  $('#ai-go').addEventListener('click', () => {
    const q = $('#ai-query').value.trim();
    if (q) showDiscoDetail(q);
  });
  $('#ai-query').addEventListener('keydown', e => {
    if (e.key === 'Enter') { const q = e.target.value.trim(); if (q) showDiscoDetail(q); }
  });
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
