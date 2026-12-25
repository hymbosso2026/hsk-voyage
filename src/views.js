/* ============ HSK VOYAGE — Vues ============ */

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
      <div class="logo-mark" style="font-size:22px"><span class="seal">旅</span> HSK Voyage</div>
      <div class="big-hanzi hanzi-font" style="margin-top:26px">学</div>
      <h2 style="font-size:30px;margin-top:10px;font-weight:800">Apprenez le chinois,<br>niveau HSK 1 → 5</h2>
      <p class="muted" style="margin-top:14px;max-width:430px;line-height:1.7;font-size:14.5px">
        3 600+ mots officiels · plan de 30 jours par niveau · 5 exercices intelligents ·
        jeux de mémoire · robot de prononciation · découverte culturelle assistée par IA.
      </p>
      <div class="flex" style="margin-top:26px;gap:8px;flex-wrap:wrap">
        ${['📚 5 niveaux', '🗓️ 30 jours', '🎮 7 activités', '🤖 IA & multimédia'].map(x => `<span style="background:var(--panel2);border:1px solid var(--stroke);padding:8px 14px;border-radius:999px;font-size:12.5px;font-weight:600">${x}</span>`).join('')}
      </div>
    </div>
    <div class="auth-right">
      <div class="card auth-card">
        <div class="auth-tabs">
          <button id="tab-login" class="on" data-tab="login">Connexion</button>
          <button id="tab-register" data-tab="register">Inscription</button>
        </div>
        <form id="form-login" novalidate>
          <div class="field"><label>Email</label><input type="email" id="li-email" placeholder="vous@exemple.com" required><div class="err" id="li-email-err"></div></div>
          <div class="field"><label>Mot de passe</label><input type="password" id="li-pw" placeholder="••••••••" required><div class="err" id="li-pw-err"></div></div>
          <button class="btn" style="width:100%;margin-top:6px" type="submit">🚪 Entrer dans l'application</button>
          <p class="small muted tac" style="margin-top:16px;line-height:1.6">L'accès est réservé aux inscrits.<br>Pas encore de compte ? <a href="#" data-goto="register" style="font-weight:700">Inscrivez-vous</a></p>
        </form>
        <form id="form-register" class="hidden" novalidate>
          <div class="field"><label>Nom complet</label><input type="text" id="rg-name" placeholder="Votre nom" required><div class="err" id="rg-name-err"></div></div>
          <div class="field"><label>Email</label><input type="email" id="rg-email" placeholder="vous@exemple.com" required><div class="err" id="rg-email-err"></div></div>
          <div class="field"><label>Mot de passe (6 caractères min.)</label><input type="password" id="rg-pw" placeholder="••••••••" required><div class="err" id="rg-pw-err"></div></div>
          <div class="field"><label>Confirmer le mot de passe</label><input type="password" id="rg-pw2" placeholder="••••••••" required><div class="err" id="rg-pw2-err"></div></div>
          <button class="btn" style="width:100%;margin-top:6px" type="submit">🎉 Créer mon compte</button>
          <p class="small muted tac" style="margin-top:16px;line-height:1.6">Déjà inscrit ? <a href="#" data-goto="login" style="font-weight:700">Connectez-vous</a></p>
        </form>
        <p class="small muted tac" style="margin-top:18px">🔔 À la première inscription, une notification de bienvenue vous est envoyée.</p>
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
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { $('#li-email-err').textContent = 'Email invalide.'; bad = true; } else $('#li-email-err').textContent = '';
    if (!pw) { $('#li-pw-err').textContent = 'Mot de passe requis.'; bad = true; } else $('#li-pw-err').textContent = '';
    if (bad) return;
    const btn = $('#form-login button[type=submit]'); btn.disabled = true; btn.textContent = '⏳ Connexion…';
    const r = await doLogin(email, pw);
    btn.disabled = false; btn.textContent = '🚪 Entrer dans l\'application';
    if (!r.ok) { toast('❌ ' + r.msg); return; }
    state.user = store.get(LS.users, []).find(u => u.email === email);
    state.lang = state.user.lang || 'fr';
    const p = getProgress(); state.lang = p.lang || state.lang;
    state.view = 'home';
    render();
    toast('✅ Bon retour, ' + state.user.name.split(' ')[0] + ' !');
  });
  $('#form-register').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#rg-name').value.trim(), email = $('#rg-email').value.trim(), pw = $('#rg-pw').value, pw2 = $('#rg-pw2').value;
    let bad = false;
    if (name.length < 2) { $('#rg-name-err').textContent = 'Entrez votre nom.'; bad = true; } else $('#rg-name-err').textContent = '';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { $('#rg-email-err').textContent = 'Email invalide.'; bad = true; } else $('#rg-email-err').textContent = '';
    if (pw.length < 6) { $('#rg-pw-err').textContent = 'Au moins 6 caractères.'; bad = true; } else $('#rg-pw-err').textContent = '';
    if (pw2 !== pw) { $('#rg-pw2-err').textContent = 'Les mots de passe ne correspondent pas.'; bad = true; } else $('#rg-pw2-err').textContent = '';
    if (bad) return;
    const btn = $('#form-register button[type=submit]'); btn.disabled = true; btn.textContent = '⏳ Inscription…';
    const r = await doRegister(name, email, pw);
    btn.disabled = false; btn.textContent = '🎉 Créer mon compte';
    if (!r.ok) { toast('❌ ' + r.msg); return; }
    // auto-connexion + notification de bienvenue
    await doLogin(email, pw);
    state.user = store.get(LS.users, []).find(u => u.email === email);
    state.lang = 'fr';
    state.view = 'home';
    render();
    const mailMsg = r.mailStatus === 'sent' ? 'Un email de bienvenue vous a aussi été envoyé. 📬'
      : r.mailStatus === 'not-configured' ? 'La notification de bienvenue vous attend dans la cloche. 🔔'
      : 'La notification de bienvenue vous attend dans la cloche. 🔔';
    setTimeout(() => openWelcomeModal(name, mailMsg), 500);
  });
}
function openWelcomeModal(name, mailMsg) {
  openModal(`
    <div class="tac">
      <div style="font-size:64px">🎊</div>
      <h2 class="t1" style="font-size:26px;margin-top:10px">Bienvenue, ${esc(name)} !</h2>
      <p class="muted" style="margin-top:12px;line-height:1.7">Votre compte est créé et votre voyage vers les 5 niveaux HSK commence maintenant.<br>${mailMsg}</p>
      <button class="btn gold" style="margin-top:20px" data-close-modal>🚀 Commencer l'aventure</button>
    </div>`);
}

/* ---------- SHELL ---------- */
function viewShell() {
  const n = unreadCount();
  return `
  <header class="topbar">
    <div class="logo-mark"><span class="seal">旅</span><span style="font-size:17px">HSK Voyage</span></div>
    <nav class="nav-tabs">
      <button data-nav="home" class="${state.view === 'home' ? 'on' : ''}">🏠 Accueil</button>
      <button data-nav="learn" class="${state.view === 'learn' ? 'on' : ''}">📚 Apprendre</button>
      <button data-nav="discovery" class="${state.view === 'discovery' ? 'on' : ''}">🌍 Découverte</button>
      <button data-nav="progress" class="${state.view === 'progress' ? 'on' : ''}">📈 Progression</button>
    </nav>
    <div class="spacer"></div>
    <div class="lang-switch" title="Langue d'apprentissage">
      ${LANGS.map(l => `<button data-lang="${l.id}" class="${state.lang === l.id ? 'on' : ''}">${l.flag} ${l.id.toUpperCase()}</button>`).join('')}
    </div>
    <div class="rel">
      <button class="bell" id="bell-btn" title="Notifications">🔔${n ? '<span class="dot"></span>' : ''}</button>
      <div id="notif-panel" class="notif-panel hidden"></div>
    </div>
    <div class="rel">
      <button class="avatar-btn" id="avatar-btn">${avatarHtml(state.user)}<span class="small" style="font-weight:700">${esc(state.user.name.split(' ')[0])}</span> ▾</button>
      <div id="user-menu" class="dropdown hidden">
        <button data-nav="progress">📈 Ma progression</button>
        <button data-nav="settings">⚙️ Paramètres</button>
        <button id="logout-btn">🚪 Se déconnecter</button>
      </div>
    </div>
  </header>
  <nav class="mobile-nav">
    <button data-nav="home" class="${state.view === 'home' ? 'on' : ''}">🏠<span>Accueil</span></button>
    <button data-nav="learn" class="${state.view === 'learn' ? 'on' : ''}">📚<span>Apprendre</span></button>
    <button data-nav="discovery" class="${state.view === 'discovery' ? 'on' : ''}">🌍<span>Découvrir</span></button>
    <button data-nav="progress" class="${state.view === 'progress' ? 'on' : ''}">📈<span>Progrès</span></button>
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
    const u = store.get(LS.users, []).find(x => x.email === state.user.email);
    if (u) { u.lang = state.lang; store.set(LS.users, store.get(LS.users, [])); }
    toast('🌐 La langue d\'apprentissage est maintenant : ' + (state.lang === 'fr' ? 'Français' : 'English'));
    render();
  }));
  $('#bell-btn').addEventListener('click', e => { e.stopPropagation(); toggleNotifPanel(); });
  $('#avatar-btn').addEventListener('click', e => { e.stopPropagation(); $('#user-menu').classList.toggle('hidden'); });
  $('#logout-btn').addEventListener('click', doLogout);
  document.addEventListener('click', ev => {
    const menu = $('#user-menu'); if (menu && !menu.classList.contains('hidden') && !ev.target.closest('#avatar-btn')) menu.classList.add('hidden');
    const np = $('#notif-panel'); if (np && !np.classList.contains('hidden') && !ev.target.closest('#bell-btn') && !ev.target.closest('.notif-panel')) np.classList.add('hidden');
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
      : '<p class="muted pad tac">Aucune notification pour le moment.</p>';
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
    <h1 class="t1">Bonjour, ${esc(state.user.name.split(' ')[0])} 👋</h1>
    <p class="muted" style="margin-top:8px;max-width:560px;line-height:1.7">Chaque jour, quelques mots suffisent. Votre plan de ${TOTAL_DAYS} jours vous mène du niveau 1 au niveau 5, exercice après exercice.</p>
    <div class="flex" style="margin-top:22px;gap:12px;flex-wrap:wrap">
      <button class="btn" data-goto-resume>▶️ Continuer (HSK ${curLv} · Jour ${curDay})</button>
      <button class="btn ghost" data-nav2="learn">📚 Choisir un niveau</button>
      <button class="btn ghost" data-nav2="discovery">🌍 Découverte</button>
    </div>
    <p class="small" style="margin-top:20px;color:var(--gold)"><span class="hanzi-font" style="font-size:17px">${q[0]}</span> — ${q[1]}</p>
  </div>
  <div class="stat-grid">
    <div class="stat"><div class="num jade">${st.daysDone}</div><div class="lbl">Jours travaillés</div></div>
    <div class="stat"><div class="num gold">${st.totalWords}</div><div class="lbl">Mots maîtrisés</div></div>
    <div class="stat"><div class="num" style="color:var(--sky)">${st.activities}</div><div class="lbl">Activités réussies</div></div>
    <div class="stat"><div class="num" style="color:var(--violet)">${st.avg}%</div><div class="lbl">Score moyen</div></div>
  </div>
  <h2 class="t2" style="margin-top:30px">Que voulez-vous faire ?</h2>
  <div class="quick-grid">
    <div class="quick" data-nav2="learn"><div class="ic">📚</div><div class="tt">Apprendre le vocabulaire</div><div class="ds">Choisissez votre langue d'apprentissage, votre niveau HSK, puis suivez le plan de 30 jours : mots, 5 exercices et 2 jeux.</div></div>
    <div class="quick" data-nav2="learn"><div class="ic">🔗</div><div class="tt">Exercices de liaison</div><div class="ds">Reliez caractères ↔ pinyin ↔ traduction avec des flèches automatiques. 3 niveaux de test : T1, T2, T3.</div></div>
    <div class="quick" data-nav2="learn"><div class="ic">✍️</div><div class="tt">Écrire & composer</div><div class="ds">Assemblez les caractères pour former des mots, complétez des textes à trous guidés par le pinyin.</div></div>
    <div class="quick" data-nav2="learn"><div class="ic">🤖</div><div class="tt">Jeu du Robot</div><div class="ds">Le robot prononce un mot, vous avez 10 secondes pour cliquer le bon caractère. Rapidité et oreille !</div></div>
    <div class="quick" data-nav2="learn"><div class="ic">🃏</div><div class="tt">Cartes mémoire</div><div class="ds">Des cartes intelligentes qui reviennent sur les mots que vous ne connaissez pas, jusqu'à la maîtrise.</div></div>
    <div class="quick" data-nav2="discovery"><div class="ic">🌍</div><div class="tt">Découverte & IA</div><div class="ds">Pays, villes, sportifs, musiciens : photos, articles et vidéos via l'IA explorateur et tous les moteurs de recherche.</div></div>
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
    <h1 class="t1" style="margin-top:12px">Choisissez votre langue d'apprentissage</h1>
    <p class="muted" style="margin-top:10px;max-width:560px;margin-left:auto;margin-right:auto;line-height:1.7">Toutes les traductions, les exercices et les jeux obéiront à cette langue. Vous pourrez la changer à tout moment — le système suit immédiatement la nouvelle langue.</p>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr));max-width:640px;margin:30px auto 0">
      ${LANGS.map(l => `
        <div class="card pad" style="cursor:pointer;padding:34px;transition:.2s" data-choose-lang="${l.id}">
          <div style="font-size:52px">${l.flag}</div>
          <div style="font-size:22px;font-weight:800;margin-top:12px">${l.name}</div>
          <div class="muted small" style="margin-top:8px">${l.id === 'fr' ? 'Apprendre le chinois à travers le français' : 'Learn Chinese through English'}</div>
        </div>`).join('')}
    </div>
  </div>`;
}
function viewLevels() {
  const p = getProgress();
  return `
  <div style="padding-top:26px">
    <div class="flex" style="justify-content:space-between;flex-wrap:wrap;gap:10px">
      <div><h1 class="t1">Choisissez votre niveau</h1><p class="muted" style="margin-top:6px">Langue d'apprentissage : ${LANGS.find(l => l.id === state.lang).flag} ${LANGS.find(l => l.id === state.lang).name}</p></div>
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
          <span class="lv-tag" style="background:${lv.color}22;color:${lv.color};border:1px solid ${lv.color}55">${lv.tag}</span>
          <div class="lv-name">${lv.name}</div>
          <div class="lv-desc">${lv.desc}</div>
          <div class="lv-count">${days.length ? days[0].length : '?'} mots / jour · ${(WORDS[lv.id] || []).length} mots au total</div>
          <div class="flex" style="margin-top:14px;gap:12px">
            <div class="ring">
              <svg width="52" height="52"><circle cx="26" cy="26" r="21" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="5"/><circle cx="26" cy="26" r="21" fill="none" stroke="${lv.color}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * 21}" stroke-dashoffset="${2 * Math.PI * 21 * (1 - pct / 100)}"/></svg>
              <span class="pct">${pct}%</span>
            </div>
            <div class="small muted">${doneDays}/${TOTAL_DAYS} jours<br>travailés</div>
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}
function viewDays() {
  const p = getProgress();
  const lv = LEVELS.find(l => l.id === state.level);
  const days = chunkWords(WORDS[state.level] || [], TOTAL_DAYS);
  return `
  <div style="padding-top:26px">
    <button class="btn ghost sm" data-back="levels">← Niveaux</button>
    <h1 class="t1" style="margin-top:16px">${lv.name} · Plan de ${TOTAL_DAYS} jours</h1>
    <p class="muted" style="margin-top:8px">${days.length ? days[0].length : 0} mots par jour environ · suivez les jours dans l'ordre pour une mémorisation durable.</p>
    <div class="day-grid">
      ${days.map((w, i) => {
        const d = i + 1;
        const st = dayStats(state.level, d);
        const isToday = p.current && p.current.level === state.level && p.current.day === d;
        return `
        <div class="day-card ${st.done >= st.total ? 'done' : ''} ${isToday ? 'today' : ''}" data-day="${d}">
          <div class="dn">${d}</div>
          <div class="dw">${w.length} mots</div>
          <div class="progress-bar"><i style="width:${st.pct}%"></i></div>
          <div class="small muted" style="margin-top:8px">${st.done}/${st.total} activités</div>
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
      <button class="btn ghost sm" data-back="days">← Journées</button>
      <button class="btn ghost sm" data-back="levels">← Niveaux</button>
      <div class="spacer"></div>
      <span class="small muted" style="background:var(--panel2);padding:8px 14px;border-radius:999px">${LANGS.find(l => l.id === state.lang).flag} ${LANGS.find(l => l.id === state.lang).name}</span>
    </div>
    <h1 class="t1" style="margin-top:14px">${lv.name} · Jour ${state.day} <span style="font-size:16px;color:var(--gold)">${st.done}/${st.total} activités</span></h1>
    <p class="muted" style="margin-top:6px">Mémorisez d'abord les mots du jour, puis enchaînez les exercices. Cliquez 🔊 pour écouter la prononciation.</p>

    <h2 class="t2" style="margin-top:26px">📖 Les ${words.length} mots du jour</h2>
    <div class="word-table">
      <div class="word-row" style="background:rgba(255,255,255,.04)">
        <div class="idx">#</div><div style="font-weight:800">Caractère</div><div style="font-weight:800">Pinyin</div><div style="font-weight:800">Traduction</div><div></div>
      </div>
      ${words.map((w, i) => `
        <div class="word-row">
          <div class="idx">${i + 1}</div>
          <div class="hz hanzi-font">${esc(w.h)}</div>
          <div class="py">${esc(w.p)}</div>
          <div class="tr">${esc(tr(w))}</div>
          <button class="spk" data-speak="${esc(w.h)}" title="Écouter">🔊</button>
        </div>`).join('')}
    </div>

    <h2 class="t2" style="margin-top:30px">🎯 Les exercices & jeux</h2>
    <div class="act-grid">
      ${actCard(1, '🔗', 'Exercice 1 · Relier', 'Caractères ↔ Pinyin', 'Reliez chaque caractère à son pinyin avec une flèche automatique. Réussissez T1 pour débloquer T2, puis T3.', d.ex1, ['t1', 't2', 't3'], 'ex1', 'pinyin')}
      ${actCard(2, '🧩', 'Exercice 2 · Relier', 'Caractères ↔ Traduction', 'Reliez chaque caractère à sa traduction dans votre langue. Trois niveaux de difficulté croissante.', d.ex2, ['t1', 't2', 't3'], 'ex2', 'trad')}
      ${actCard(3, '🌀', 'Exercice 3 · Paires', 'Mots mélangés', 'Tous les mots sont versés en désordre : associez chaque caractère à son pinyin pour former les paires.', d.ex3, ['go'], 'ex3', '')}
      ${actCard(4, '✍️', 'Exercice 4 · Composer', 'Écrire les caractères', 'Le pinyin vous est donné : choisissez les caractères dans la liste pour former le mot chinois.', d.ex4, ['go'], 'ex4', '')}
      ${actCard(5, '📝', 'Exercice 5 · Texte à trous', 'Long test guidé', 'Un texte en caractères avec des vides : complétez avec le bon mot, guidé par son pinyin.', d.ex5, ['go'], 'ex5', '')}
      ${actCard(6, '🤖', 'Jeu · Le Robot', 'Écoute & clique', 'Le robot prononce un mot en pinyin. Trouvez le bon caractère parmi 6 en moins de 10 secondes !', d.robot, ['best'], 'robot', '')}
      ${actCard(7, '🃏', 'Jeu · Cartes mémoire', 'Mémorisation rapide', 'Des cartes intelligentes qui répètent les mots ratés pour ancrer les caractères dans votre mémoire.', d.cards, ['best'], 'cards', '')}
    </div>
  </div>`;
}
function actCard(n, icon, title, subtitle, desc, data, keys, activity, mode) {
  const tiers = keys.map(k => {
    const sc = data && data[k];
    const lock = (activity === 'ex1' || activity === 'ex2')
      ? ((k === 't2' && !(data && data.t1 >= PASS_SCORE)) || (k === 't3' && !(data && data.t2 >= PASS_SCORE)))
      : false;
    const label = k === 't1' ? 'T1' : k === 't2' ? 'T2' : k === 't3' ? 'T3' : 'Jouer';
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
    const u = store.get(LS.users, []).find(x => x.email === state.user.email);
    if (u) u.lang = state.lang;
    store.set(LS.users, store.get(LS.users, []));
    state.level = null; state.day = null;
    toast('🌐 Langue choisie : ' + (state.lang === 'fr' ? 'Français' : 'English') + ' — le système l\'utilisera partout.');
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
    else if (activity === 'robot') openRobotGame();
    else if (activity === 'cards') openCardsGame();
  }));
}

/* ---------- PROGRESSION ---------- */
function viewProgress() {
  const p = getProgress();
  const st = overallStats();
  return `
  <div style="padding-top:26px">
    <h1 class="t1">Ma progression</h1>
    <p class="muted" style="margin-top:6px">Votre voyage, niveau par niveau.</p>
    ${LEVELS.map(lv => {
      const lvl = p.levels[lv.id] || {};
      const days = chunkWords(WORDS[lv.id] || [], TOTAL_DAYS);
      const doneDays = Object.keys(lvl.days || {}).filter(d => dayStats(lv.id, +d).done >= 1).length;
      const pct = Math.round(doneDays / TOTAL_DAYS * 100);
      return `
      <div class="card pad" style="margin-top:18px">
        <div class="flex" style="justify-content:space-between;flex-wrap:wrap;gap:10px">
          <div class="t2">${lv.name} <span class="small muted">· ${(WORDS[lv.id] || []).length} mots</span></div>
          <div class="small" style="color:${lv.color};font-weight:700">${doneDays}/${TOTAL_DAYS} jours (${pct}%)</div>
        </div>
        <div class="progress-bar" style="margin-top:12px;height:10px"><i style="width:${pct}%;background:linear-gradient(90deg,${lv.color},${lv.color}88)"></i></div>
        <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:8px;margin-top:14px">
          ${days.map((w, i) => {
            const d = i + 1;
            const st2 = dayStats(lv.id, d);
            return `<div title="Jour ${d} : ${st2.done}/${st2.total} activités" style="border-radius:10px;padding:8px 4px;text-align:center;font-size:11.5px;font-weight:700;cursor:pointer;background:${st2.done >= st2.total ? 'rgba(62,207,142,.2)' : st2.done > 0 ? 'rgba(245,197,107,.14)' : 'rgba(255,255,255,.05)'};color:${st2.done >= st2.total ? 'var(--jade)' : st2.done > 0 ? 'var(--gold)' : 'var(--txt3)'}" data-goto-day="${lv.id}:${d}">J${d}</div>`;
          }).join('')}
        </div>
      </div>`;
    }).join('')}
    <h2 class="t2" style="margin-top:30px">🏅 Badges</h2>
    <div class="badge-grid">
      ${BADGES.map(b => {
        const has = (p.badges || []).includes(b.id);
        return `<div class="badge-item ${has ? '' : 'locked'}"><div class="bi">${b.icon}</div><div class="bn">${b.name}</div></div>`;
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
    <h1 class="t1">⚙️ Paramètres</h1>
    <div class="card pad" style="margin-top:18px">
      <div class="t2">👤 Mon compte</div>
      <p class="muted small" style="margin-top:6px">${esc(state.user.name)} · ${esc(state.user.email)} · inscrit le ${fmtDate(state.user.createdAt)}</p>
      <div class="flex" style="margin-top:14px;gap:10px;flex-wrap:wrap">
        <button class="btn ghost sm" id="btn-export">📥 Exporter mes données</button>
        <button class="btn ghost sm" id="btn-reset" style="color:#ff8080">🗑️ Réinitialiser ma progression</button>
      </div>
    </div>
    <div class="card pad" style="margin-top:18px">
      <div class="t2">📬 Email de bienvenue (EmailJS)</div>
      <p class="muted small" style="margin-top:6px;line-height:1.6">Facultatif : connectez votre compte <b>EmailJS</b> (emailjs.com). Créez un service et un modèle d'email avec les variables <code>{{to_email}}</code>, <code>{{user_name}}</code>, <code>{{app_name}}</code>, puis collez les identifiants ici. Chaque nouvelle inscription recevra alors un email en plus de la notification intégrée.</p>
      <div class="field" style="margin-top:14px"><label>Service ID</label><input id="ej-service" placeholder="service_xxxxxxx" value="${esc(cfg.service)}"></div>
      <div class="field"><label>Template ID</label><input id="ej-template" placeholder="template_xxxxxxx" value="${esc(cfg.template)}"></div>
      <div class="field"><label>Public Key</label><input id="ej-pubkey" placeholder="Votre clé publique" value="${esc(cfg.pubkey)}"></div>
      <div class="flex" style="gap:10px">
        <button class="btn sm" id="btn-save-ej">💾 Enregistrer</button>
        <button class="btn ghost sm" id="btn-test-ej">✉️ Tester l'email</button>
      </div>
    </div>
    <div class="card pad" style="margin-top:18px">
      <div class="t2">ℹ️ À propos</div>
      <p class="muted small" style="margin-top:6px;line-height:1.7">HSK Voyage — application d'apprentissage du vocabulaire chinois HSK 1 à 5 (3 600+ mots). Inscription obligatoire, plan de 30 jours par niveau, 5 exercices progressifs, jeux de mémorisation, robot de prononciation et page Découverte multimédia assistée par IA.</p>
    </div>
  </div>`;
}
function bindSettings() {
  $('#btn-save-ej').addEventListener('click', () => {
    const s = getSettings();
    s.emailjs = { service: $('#ej-service').value.trim(), template: $('#ej-template').value.trim(), pubkey: $('#ej-pubkey').value.trim() };
    saveSettings(s);
    toast('✅ Configuration EmailJS enregistrée.');
  });
  $('#btn-test-ej').addEventListener('click', async () => {
    $('#btn-save-ej').click();
    toast('⏳ Envoi du test…');
    const r = await sendWelcomeEmail(state.user.name, state.user.email);
    toast(r === 'sent' ? '✅ Email de test envoyé !' : r === 'not-configured' ? '⚠️ Configurez d\'abord les identifiants EmailJS.' : '❌ Échec de l\'envoi. Vérifiez vos identifiants.');
  });
  $('#btn-export').addEventListener('click', () => {
    const data = { user: state.user, progress: getProgress(), notifications: getNotifs(), exported: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'hsk-voyage-donnees.json';
    a.click();
    toast('📥 Données exportées.');
  });
  $('#btn-reset').addEventListener('click', () => {
    openModal(`
      <h2 class="t2">Réinitialiser la progression ?</h2>
      <p class="muted" style="margin-top:10px;line-height:1.6">Tous vos scores et badges pour <b>${esc(state.user.email)}</b> seront effacés. Le compte lui-même est conservé.</p>
      <div class="flex" style="margin-top:20px;gap:10px">
        <button class="btn" style="background:linear-gradient(135deg,#d33,#e63946)" id="confirm-reset">Oui, tout effacer</button>
        <button class="btn ghost" data-close-modal>Annuler</button>
      </div>`);
    $('#confirm-reset').addEventListener('click', () => {
      store.set(progressKey(state.user.email), { lang: state.lang, current: { level: 1, day: 1 }, levels: {}, badges: [] });
      closeModal();
      toast('🗑️ Progression réinitialisée.');
      render();
    });
  });
}

/* ---------- DÉCOUVERTE & IA ---------- */
const DISCOVERY = {
  pays: { icon: '🌍', title: 'Pays du monde', items: ['France', 'Chine', 'Japon', 'Brésil', 'Cameroun', 'Sénégal', 'Canada', 'Italie', 'Espagne', 'États-Unis', 'Corée du Sud', 'Maroc'] },
  villes: { icon: '🏙️', title: 'Grandes villes', items: ['Paris', 'Pékin', 'Shanghai', 'New York', 'Londres', 'Dubaï', 'Tokyo', 'Douala', 'Yaoundé', 'Montréal', 'Sydney', 'Le Caire'] },
  sport: { icon: '⚽', title: 'Joueurs & sportifs', items: ['Lionel Messi', 'Cristiano Ronaldo', 'Kylian Mbappé', 'LeBron James', 'Serena Williams', 'Novak Djokovic', "Samuel Eto'o", 'Usain Bolt', 'Teddy Riner', 'Victor Wembanyama', 'Roger Federer', 'Simone Biles'] },
  musique: { icon: '🎵', title: 'Musiciens du monde', items: ['Michael Jackson', 'Céline Dion', 'Beyoncé', 'Fally Ipupa', 'Aya Nakamura', 'Édith Piaf', 'Bob Marley', 'Ludwig van Beethoven', 'Jay Chou', 'Burna Boy', 'Whitney Houston', 'Franco Luambo'] },
};
const ENGINES = [
  { n: '🔍 Google', u: 'https://www.google.com/search?q=' },
  { n: '🔎 Bing', u: 'https://www.bing.com/search?q=' },
  { n: '🇨🇳 Baidu', u: 'https://www.baidu.com/s?wd=' },
  { n: '🦆 DuckDuckGo', u: 'https://duckduckgo.com/?q=' },
  { n: '🎬 YouTube (vidéos)', u: 'https://www.youtube.com/results?search_query=' },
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
    <h1 class="t1">🌍 Découverte & IA explorateur</h1>
    <p class="muted" style="margin-top:8px;max-width:640px;line-height:1.7">Tapez le nom de ce que vous voulez (un pays, une ville, un sportif, un musicien…) : l'IA explorateur vous présente immédiatement des images et des vidéos très intéressantes, reliées à Wikipédia et à tous les moteurs de recherche.</p>
    <div class="search-box">
      <input id="ai-query" placeholder="Ex : la Grande Muraille, Messi, la Tour Eiffel, Céline Dion…" value="${esc(discoState.query)}">
      <button class="btn" id="ai-go">🤖 Explorer avec l'IA</button>
    </div>
    <div class="cat-tabs" id="cat-tabs">
      ${Object.keys(DISCOVERY).map(k => `<button class="${discoState.cat === k ? 'on' : ''}" data-cat="${k}">${DISCOVERY[k].icon} ${DISCOVERY[k].title}</button>`).join('')}
    </div>
    <div class="entity-grid" id="entity-grid">
      ${cat.items.map(t => `<div class="entity-card" data-entity="${esc(t)}"><div class="em">${cat.icon}</div><div class="en">${esc(t)}</div></div>`).join('')}
    </div>
    <div id="disco-detail"></div>
    <h2 class="t2" style="margin-top:30px">🌐 Tous les moteurs de recherche</h2>
    <p class="muted small" style="margin-top:6px">L'application est connectée à l'ensemble des moteurs : un clic ouvre les résultats pour le sujet affiché.</p>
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
  box.innerHTML = `<div class="card pad" style="margin-top:20px"><div class="flex"><div style="font-size:26px" class="robot">🤖</div><div><div class="t2">L'IA explore « ${esc(query)} »…</div><div class="muted small">Recherche d'informations, de photos et de vidéos.</div></div></div></div>`;
  const wiki = await wikiSummary(query);
  const imgs = await commonsImages(query, 12);
  const engineRow = engineLinks(query);
  if (!wiki && !imgs.length) {
    box.innerHTML = `
      <div class="card pad" style="margin-top:20px">
        <div class="t2">😕 Aucun résultat local</div>
        <p class="muted small" style="margin-top:8px;line-height:1.6">Le réseau est peut-être indisponible. Utilisez les moteurs de recherche ci-dessous pour trouver des images et vidéos de « ${esc(query)} » :</p>
        <div class="engine-row" style="margin-top:12px">${engineRow}</div>
      </div>`;
    return;
  }
  box.innerHTML = `
    <div class="card pad" style="margin-top:20px">
      <div class="flex" style="justify-content:space-between;flex-wrap:wrap;gap:10px">
        <div class="t2">✨ ${esc(wiki ? wiki.title : query)}</div>
        <button class="btn ghost sm" data-speak-detail="${esc(query)}">🔊 Écouter le nom en chinois</button>
      </div>
      ${wiki ? `
      <div class="wiki-panel" style="margin-top:14px">
        ${wiki.img ? `<div><img src="${esc(wiki.img)}" alt="${esc(wiki.title)}" referrerpolicy="no-referrer" onerror="this.style.display='none'"></div>` : '<div></div>'}
        <div>
          <p style="line-height:1.75;font-size:14.5px">${esc((wiki.extract || '').slice(0, 900))}</p>
          ${wiki.url ? `<a class="engine-btn" style="margin-top:12px" href="${esc(wiki.url)}" target="_blank" rel="noopener">📖 Lire l'article complet sur Wikipédia ↗</a>` : ''}
        </div>
      </div>` : ''}
      <div class="t3" style="margin-top:18px">🖼️ Photos intéressantes</div>
      <div class="img-grid">
        ${imgs.length ? imgs.slice(0, 8).map(u => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.display='none'"></a>`).join('') : '<p class="muted small">Aucune image trouvée localement.</p>'}
      </div>
      <div class="t3" style="margin-top:18px">🎬 Vidéos & moteurs de recherche</div>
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
