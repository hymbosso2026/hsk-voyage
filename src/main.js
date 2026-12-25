/* ============ HSK VOYAGE — Initialisation ============ */
(function init() {
  // Précharger les voix
  if ('speechSynthesis' in window) {
    speechSynthesis.getVoices();
    speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices();
  }
  // Restaurer la session
  const session = store.get(LS.session, null);
  if (session && session.email) {
    const u = store.get(LS.users, []).find(x => x.email === session.email);
    if (u) {
      state.user = u;
      const p = getProgress();
      state.lang = p.lang || u.lang || 'fr';
      state.view = 'home';
    } else {
      store.del(LS.session);
    }
  }
  render();
})();
