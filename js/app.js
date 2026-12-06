/* GrantTrack demo - hash router and app bootstrap */
(function () {
  'use strict';
  const GT = window.GT;
  const S = GT.store, ui = GT.ui, U = GT.util;
  const ROLE_USER = { PS: 'u1', GM: 'u2', EX: 'u3', CA: 'u4', SA: 'u5' };

  function parse() {
    let h = decodeURI(location.hash || '').replace(/^#/, '');
    let anchor = '';
    const ai = h.indexOf('#');
    if (ai >= 0) { anchor = h.slice(ai + 1); h = h.slice(0, ai); }
    const qi = h.indexOf('?');
    const path = (qi >= 0 ? h.slice(0, qi) : h).replace(/^\//, '');
    const parts = path.split('/').filter(Boolean);
    return { route: parts[0] || 'dashboard', id: parts[1] || null, q: U.qs(h), anchor };
  }
  function permFor(route) {
    for (const g of ui.NAV) for (const it of g.items) if (it.id === route) return it.perm;
    const v = GT.views[route];
    return v && v.perm ? v.perm : 'dashboard.view';
  }

  let lastRoute = null;
  function render(keepScroll) {
    const p = parse();
    const app = document.getElementById('app');
    const y = window.scrollY;
    if (!S.user()) {
      if (p.route !== 'signin') { history.replaceState(null, '', '#/signin'); p.route = 'signin'; }
    } else if (p.route === 'signin') {
      history.replaceState(null, '', '#/dashboard');
      p.route = 'dashboard';
    }
    ui.destroyCharts();
    const view = GT.views[p.route];
    if (p.route === 'signin') {
      app.innerHTML = view.render(p);
      view.mount(p);
      document.title = 'Sign in — GrantTrack';
      lastRoute = 'signin';
      return;
    }
    app.innerHTML = ui.renderShell(p.route);
    const main = document.getElementById('main');
    const perm = permFor(p.route);
    if (!view) main.innerHTML = ui.pageHead('Page not found', '') + '<div class="card empty-state"><p>That page does not exist.</p><a class="btn" href="#/dashboard">Go to dashboard</a></div>';
    else if (!S.can(perm)) main.innerHTML = ui.restricted(perm);
    else {
      try {
        main.innerHTML = view.render(p);
        if (view.mount) view.mount(p);
      } catch (err) {
        console.error(err);
        main.innerHTML = ui.pageHead('Something went wrong', '') + '<div class="card"><pre class="small">' + U.esc(err && err.stack || err) + '</pre></div>';
      }
    }
    bindShell();
    const h1 = main.querySelector('h1');
    document.title = (h1 ? h1.textContent + ' — ' : '') + 'GrantTrack';
    if (keepScroll) window.scrollTo(0, y);
    else {
      window.scrollTo(0, 0);
      if (lastRoute !== null && h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    }
    if (p.anchor) { const el = document.getElementById(p.anchor); if (el) setTimeout(() => el.scrollIntoView({ block: 'start' }), 60); }
    lastRoute = p.route;
  }

  function bindShell() {
    const per = document.getElementById('sel-period');
    per.addEventListener('change', () => { S.setPeriod(per.value); render(true); ui.toast('Period: ' + S.period().label); });
    const role = document.getElementById('sel-role');
    role.addEventListener('change', () => {
      const old = S.role();
      const st = S.get();
      st.session.userId = ROLE_USER[role.value];
      S.audit('Switch role', 'Session', st.session.userId, 'role', old, role.value, 'Demo role switch');
      const p = parse();
      if (!S.can(permFor(p.route))) location.hash = '#/dashboard';
      render(true);
      ui.toast('Now signed in as ' + S.user().name + ' (' + S.roleName(role.value) + ')');
    });
    const bell = document.getElementById('btn-bell');
    const pop = document.getElementById('alert-pop');
    bell.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = pop.hidden;
      pop.hidden = !open;
      bell.setAttribute('aria-expanded', String(open));
      if (open) { const a = pop.querySelector('a'); if (a) a.focus(); }
    });
    document.addEventListener('click', (e) => { if (!pop.hidden && !e.target.closest('.bell-wrap')) { pop.hidden = true; bell.setAttribute('aria-expanded', 'false'); } }, { once: true });
    pop.addEventListener('keydown', (e) => { if (e.key === 'Escape') { pop.hidden = true; bell.setAttribute('aria-expanded', 'false'); bell.focus(); } });
    document.getElementById('btn-signout').addEventListener('click', () => { S.signOut(); location.hash = '#/signin'; render(); });
    const menu = document.getElementById('btn-menu');
    menu.addEventListener('click', () => {
      const sb = document.getElementById('sidebar');
      const open = !sb.classList.contains('open');
      sb.classList.toggle('open', open);
      menu.setAttribute('aria-expanded', String(open));
    });
    document.getElementById('btn-reset').addEventListener('click', () => {
      ui.modal({
        title: 'Reset demo data?',
        body: '<p>This restores the original fictional sample dataset and discards all changes made in this browser (records, corrections, approvals, settings). Your current sign-in is kept.</p>',
        actions: [{ label: 'Cancel' }, { label: 'Reset demo data', cls: 'btn-danger', onClick: () => { S.reset(); render(); ui.toast('Demo data reset'); } }]
      });
    });
  }

  // Global delegated handlers
  document.addEventListener('click', (e) => {
    const d = e.target.closest('[data-def]');
    if (d && d.tagName === 'BUTTON') { e.preventDefault(); ui.defPopover(d.dataset.def); return; }
    const l = e.target.closest('[data-locked]');
    if (l) { e.preventDefault(); ui.toast('This action requires the ' + l.dataset.locked + ' role', 'error'); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.altKey && (e.key === 'm' || e.key === 'M')) { const m = document.getElementById('main'); if (m) { e.preventDefault(); m.focus(); } }
    if (e.altKey && (e.key === 'n' || e.key === 'N')) { const n = document.querySelector('.nav-link'); if (n) { e.preventDefault(); n.focus(); } }
  });
  window.addEventListener('afterprint', () => document.body.classList.remove('printing'));

  // Idle session timeout (uses the configured security setting)
  ['click', 'keydown', 'mousemove', 'scroll', 'touchstart'].forEach((ev) => document.addEventListener(ev, U.debounce(() => { const st = S.get(); if (st && st.session) st.session.lastActive = Date.now(); }, 1000), { passive: true }));
  setInterval(() => {
    const st = S.get();
    if (!st || !st.session) return;
    const mins = (st.settings.security.sessionTimeout || 30);
    if (Date.now() - (st.session.lastActive || Date.now()) > mins * 60000) {
      S.signOut('Session timed out after ' + mins + ' minutes of inactivity');
      location.hash = '#/signin';
      render();
      setTimeout(() => ui.toast('You were signed out after ' + mins + ' minutes of inactivity', 'error'), 100);
    }
  }, 30000);

  GT.app = { render, parse };
  window.addEventListener('hashchange', () => render());
  document.addEventListener('DOMContentLoaded', () => {
    S.load();
    if (S.get().session) S.get().session.lastActive = Date.now();
    render();
  });
})();
