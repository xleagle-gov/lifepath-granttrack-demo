/* GrantTrack demo - sign-in, dashboard, grant portfolio, grant detail */
(function () {
  'use strict';
  const GT = window.GT;
  const U = GT.util, S = GT.store, ui = GT.ui, esc = U.esc;
  const V = (GT.views = GT.views || {});

  // =============== SIGN-IN ===============
  const ROLE_USER = { PS: 'u1', GM: 'u2', EX: 'u3', CA: 'u4', SA: 'u5' };
  const DEMO_PASSWORD = '123';
  const AUTO_SECONDS = 10;
  let autoTimer = null;
  function stopAuto() { if (autoTimer) { clearInterval(autoTimer); autoTimer = null; } }
  function enterDemo(how) {
    stopAuto();
    if (S.user()) return;
    S.signIn(ROLE_USER.EX, how);
    location.hash = '#/dashboard';
    GT.app.render();
  }
  V.signin = {
    full: true,
    render: function () {
      return '<a class="skip-link" href="#signin-main">Skip to sign-in</a><div class="signin">' +
        '<section class="signin-hero" aria-label="About GrantTrack"><div class="signin-hero-inner">' +
          '<div class="brand brand-lg"><span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#14b8a6"/><path d="M8 21l5-6 4 3 7-9" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="brand-text"><strong>GrantTrack</strong><small>by XL Eagle</small></span></div>' +
          '<span class="hero-eyebrow">' + ui.icon('shield') + 'Grant performance monitoring platform</span>' +
          '<h1 class="hero-title">Grant performance, data quality and compliance in one secure workspace.</h1>' +
          '<ul class="hero-points" role="list"><li>' + ui.icon('check') + 'Configurable data collection with automated validation</li><li>' + ui.icon('check') + 'Actual-to-target monitoring, variances and corrective actions</li><li>' + ui.icon('check') + 'Compliance calendar with Center-controlled submission approval</li><li>' + ui.icon('check') + 'Reproducible reports, full audit trail and one-click data portability</li></ul>' +
          '<p class="hero-foot">Prepared for LifePath Systems · RFP ADMIN-2027-RFP-002<br>Research, Evaluation, Data Management, and Grant Performance Monitoring Services</p>' +
        '</div></section>' +
        '<main class="signin-panel" id="signin-main" tabindex="-1"><div class="signin-card" id="signin-card">' +
          '<form id="f-signin" novalidate><h2 class="signin-h">Sign in to GrantTrack</h2><p class="signin-lead">Evaluation committee demo. No account or code needed.</p>' +
          '<div class="eval-note" role="note">' + ui.icon('lock') + '<div><span class="eval-note-v">Evaluator access password: <code>' + DEMO_PASSWORD + '</code></span><span class="eval-note-k">Type it below, or wait and the demo opens on its own.</span></div></div>' +
          '<div class="field"><label for="si-pw">Access password</label><input id="si-pw" class="pw-input" type="password" inputmode="numeric" autocomplete="off" placeholder="Enter 123" aria-describedby="si-err"><p id="si-err" class="field-error" role="alert"></p></div>' +
          '<button type="submit" class="btn btn-primary btn-block">Enter demo</button>' +
          '<div class="auto-enter" id="auto-enter"><div class="auto-row"><span id="auto-text" aria-live="polite">Entering demo automatically in <strong id="auto-n">' + AUTO_SECONDS + 's</strong></span><button type="button" class="btn-link small" id="btn-stay">Stay on this page</button></div><div class="auto-bar" aria-hidden="true"><span id="auto-bar"></span></div></div>' +
          '</form></div>' +
          '<p class="signin-note">' + ui.sampleBadge() + '</p><p class="signin-note muted small">The demo opens as the Executive role. Switch roles any time with <strong>Viewing as</strong> in the top bar. Production sign-in uses the Center\'s identity provider (SSO) with enforced multifactor authentication.</p></main></div>';
    },
    mount: function () {
      stopAuto();
      const form = document.getElementById('f-signin');
      const pw = document.getElementById('si-pw');
      const err = document.getElementById('si-err');
      const n = document.getElementById('auto-n');
      const bar = document.getElementById('auto-bar');
      const box = document.getElementById('auto-enter');
      let left = AUTO_SECONDS;
      const tick = () => {
        left -= 1;
        if (n) n.textContent = Math.max(left, 0) + 's';
        if (bar) bar.style.transform = 'scaleX(' + Math.max(left, 0) / AUTO_SECONDS + ')';
        if (left <= 0) enterDemo('auto');
      };
      requestAnimationFrame(() => { if (bar) bar.style.transform = 'scaleX(' + (AUTO_SECONDS - 1) / AUTO_SECONDS + ')'; });
      autoTimer = setInterval(() => { if (!document.getElementById('auto-n')) { stopAuto(); return; } tick(); }, 1000);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (pw.value.trim() === DEMO_PASSWORD) { enterDemo('password'); return; }
        err.textContent = pw.value.trim() ? 'That password is not correct. The evaluator password is 123.' : 'Enter the evaluator password: 123';
        pw.setAttribute('aria-invalid', 'true');
        pw.focus();
      });
      pw.addEventListener('input', () => { pw.removeAttribute('aria-invalid'); err.textContent = ''; });
      document.getElementById('btn-stay').addEventListener('click', () => {
        stopAuto();
        box.classList.add('paused');
        document.getElementById('auto-text').textContent = 'Automatic entry paused. Enter the password to continue.';
        document.getElementById('btn-stay').hidden = true;
        pw.focus();
      });
    }
  };

  // =============== DASHBOARD ===============
  V.dashboard = {
    render: function () {
      const st = S.get();
      const role = S.role();
      const grants = S.visibleGrants();
      const gIds = grants.map((g) => g.id);
      const per = S.period();
      const months = S.periodMonths();
      const ot = S.onTarget(months, gIds);
      const reqs = st.requirements.filter((r) => gIds.indexOf(r.grantId) >= 0);
      const due30 = reqs.filter((r) => r.status !== 'Submitted' && r.due >= GT.DEMO_TODAY && U.daysBetween(GT.DEMO_TODAY, r.due) <= 30);
      const overdue = reqs.filter((r) => S.reqState(r).key === 'overdue');
      const cas = st.correctiveActions.filter((c) => gIds.indexOf(c.grantId) >= 0 && c.status !== 'Closed');
      const compl = S.completeness(months, gIds);
      const title = { EX: 'Executive dashboard', GM: 'Portfolio dashboard', PS: 'My grants', CA: 'Approvals dashboard', SA: 'Platform dashboard' }[role];

      const kpis = '<section class="kpi-grid" aria-label="Key performance indicators">' +
        ui.kpi({ label: 'Grants active', value: grants.filter((g) => g.status !== 'Closed').length, sub: '$' + (grants.reduce((a, g) => a + g.amount, 0) / 1e6).toFixed(1) + 'M total awards', href: '#/grants', def: 'Count of grants in the user\'s visible portfolio with status Active or Closeout pending. Award total = sum of total award amounts across all budget periods.' }) +
        ui.kpi({ label: 'Measures on target', value: ot.pct.toFixed(0) + '%', sub: ot.met + ' of ' + ot.total + ' measures', tone: ot.pct >= 70 ? 'good' : ot.pct >= 50 ? 'warn' : 'bad', def: 'For each measure, period value vs. period target (sums for count measures, means for rate measures). A measure is on target when the favorable variance is >= 0. Shown: measures meeting target / measures with reported data in the selected period.' }) +
        ui.kpi({ label: 'Due in 30 days', value: due30.length, sub: 'Through ' + U.fmtDate(U.addDays(GT.DEMO_TODAY, 30)), href: '#/compliance', def: 'Deliverables not yet submitted with due date between today (' + U.fmtDate(GT.DEMO_TODAY) + ') and today + 30 days.' }) +
        ui.kpi({ label: 'Overdue', value: overdue.length, sub: overdue.length ? esc(overdue[0].deliverable.slice(0, 38)) + (overdue.length > 1 ? ' +' + (overdue.length - 1) : '') : 'None', tone: overdue.length ? 'bad' : 'good', href: '#/compliance?view=list&filter=overdue', def: 'Deliverables not in Submitted status whose due date is before today.' }) +
        ui.kpi({ label: 'Corrective actions', value: cas.length, sub: 'open · ' + cas.filter((c) => c.due < GT.DEMO_TODAY).length + ' past due', tone: cas.length > 4 ? 'warn' : '', def: 'Corrective actions with status other than Closed, across visible grants.' }) +
        ui.kpi({ label: 'Data completeness', value: compl.pct.toFixed(1) + '%', sub: compl.reported + ' of ' + compl.expected + ' monthly values', tone: compl.pct >= 98 ? 'good' : compl.pct >= 95 ? 'warn' : 'bad', href: '#/quality', def: 'Monthly measure values reported / monthly measure values expected for the selected period (a value is expected for every month a grant is active).' }) +
        '</section>';

      // Trend: on-target % by month for each division (at least trailing 12 months)
      let tMonths = months.length >= 6 ? months : U.monthRange('2025-12', '2026-11');
      const roll = GT.rollWindow;
      const divs = GT.DIVISIONS.filter((d) => grants.some((g) => g.division === d.id));
      const trendRows = tMonths.map((ym) => {
        const row = { ym };
        divs.forEach((d) => {
          const ids = grants.filter((g) => g.division === d.id).map((g) => g.id);
          row[d.id] = S.onTarget(roll(ym), ids).pct;
        });
        row.all = S.onTarget(roll(ym), gIds).pct;
        return row;
      });
      const divRows = divs.map((d) => {
        const ids = grants.filter((g) => g.division === d.id).map((g) => g.id);
        const o = S.onTarget(months, ids);
        const od = reqs.filter((r) => ids.indexOf(r.grantId) >= 0 && S.reqState(r).key === 'overdue').length;
        const c = S.completeness(months, ids);
        return { d, ids, o, od, c, amount: grants.filter((g) => g.division === d.id).reduce((a, g) => a + g.amount, 0), n: ids.length };
      });

      const vars = []; // period-level variance highlights
      st.measures.filter((m) => gIds.indexOf(m.grantId) >= 0).forEach((m) => {
        const ag = S.aggregate(m, months);
        if (ag.actual === null) return;
        const f = S.favorable(m, ag.actual, ag.target);
        vars.push({ m, ag, f, st: S.status(m, ag.actual, ag.target) });
      });
      vars.sort((a, b) => a.f - b.f);
      const monthlyVars = S.variances(months, gIds);
      const unexplained = monthlyVars.filter((v) => !v.explanation).length;

      const upcoming = reqs.filter((r) => r.status !== 'Submitted').sort((a, b) => (a.due < b.due ? -1 : 1)).slice(0, 7);

      return ui.pageHead(title, esc(per.label) + ' · ' + grants.length + ' grant' + (grants.length === 1 ? '' : 's') + ' in your view · data as of ' + U.fmtDate(GT.DEMO_TODAY), '') +
        rolePanel(role, reqs, unexplained, gIds) +
        kpis +
        '<section class="grid-2" aria-label="Trends">' +
          '<div class="card">' + ui.chartFig('ch-trend', 'Measures on target by division (rolling 3-month)', 'Percent of measures meeting target over a rolling three-month window for ' + divs.map((d) => d.name).join(', ') + '.', [{ label: 'Month', get: (r) => U.monthLabel(r.ym, true) }].concat(divs.map((d) => ({ label: d.short || d.name, num: true, get: (r) => r[d.id].toFixed(0) + '%' }))).concat([{ label: 'Portfolio', num: true, get: (r) => r.all.toFixed(0) + '%' }]), trendRows, 270) + (months.length < 6 ? '<p class="muted small">Trend shows the trailing 12 months for context; KPIs use the selected period.</p>' : '') + '</div>' +
          '<div class="card">' + ui.chartFig('ch-div', 'Measures on target by division - ' + per.label.split(' (')[0], 'Bar chart of on-target percentage for each division in the selected period.', [{ label: 'Division', get: (r) => r.d.name }, { label: 'On target', num: true, get: (r) => r.o.met + '/' + r.o.total + ' (' + r.o.pct.toFixed(0) + '%)' }, { label: 'Completeness', num: true, get: (r) => r.c.pct.toFixed(1) + '%' }], divRows, 270) + '</div>' +
        '</section>' +
        '<section class="div-grid" aria-label="Divisions">' + divRows.map((r) => '<div class="card div-card" style="--dc:' + r.d.color + '"><div class="div-card-head"><h2 class="h3">' + esc(r.d.name) + '</h2><span class="muted small">' + r.n + ' grant' + (r.n > 1 ? 's' : '') + ' · $' + (r.amount / 1e6).toFixed(2) + 'M</span></div><div class="div-stats"><div><span class="big-num">' + r.o.pct.toFixed(0) + '%</span><span class="muted small">on target</span></div><div><span class="big-num' + (r.od ? ' txt-bad' : '') + '">' + r.od + '</span><span class="muted small">overdue</span></div><div><span class="big-num">' + r.c.pct.toFixed(0) + '%</span><span class="muted small">complete</span></div></div><div class="meter" role="img" aria-label="' + r.o.pct.toFixed(0) + ' percent of measures on target"><span style="width:' + r.o.pct + '%"></span></div></div>').join('') + '</section>' +
        '<section class="grid-2-1">' +
          '<div class="card"><div class="card-head"><h2 class="h3">Variance highlights</h2><span class="muted small">' + unexplained + ' monthly variance' + (unexplained === 1 ? '' : 's') + ' awaiting explanation</span></div>' +
            ui.table([
              { label: 'Measure', html: (r) => '<a href="#/grants/' + r.m.grantId + '?tab=measures#' + r.m.id + '">' + esc(r.m.name) + '</a><div class="muted small">' + esc(S.grant(r.m.grantId).code) + '</div>' },
              { label: 'Actual', num: true, get: (r) => U.fmtNum(r.ag.actual, r.m.unit) },
              { label: 'Target', num: true, get: (r) => U.fmtNum(r.ag.target, r.m.unit) },
              { label: 'Variance', num: true, html: (r) => '<span class="' + (r.f < 0 ? 'txt-bad' : 'txt-good') + '">' + (r.f >= 0 ? '+' : '') + r.f.toFixed(1) + '%</span>' },
              { label: 'Status', html: (r) => ui.measureStatus(r.st) }
            ], vars.slice(0, 8), { label: 'Variance highlights' }) + '</div>' +
          '<div class="card"><div class="card-head"><h2 class="h3">Upcoming & overdue deadlines</h2><a href="#/compliance" class="small">Calendar</a></div><ul class="deadline-list" role="list">' +
            upcoming.map((r) => { const s = S.reqState(r); return '<li><a href="#/compliance?req=' + r.id + '"><span class="dl-date ' + s.key + '"><b>' + U.MON[+r.due.slice(5, 7) - 1] + '</b>' + (+r.due.slice(8)) + '</span><span class="dl-main"><span class="dl-title">' + esc(r.deliverable) + '</span><span class="muted small">' + esc(S.grant(r.grantId).code) + ' · ' + ui.wfPill(r.status) + ' ' + ui.statusPill(s.key, s.label) + '</span></span></a></li>'; }).join('') +
          '</ul></div>' +
        '</section>' +
        '<section class="card"><div class="card-head"><div><h2 class="h3">Data completeness by grant</h2><p class="muted small" style="margin:4px 0 0">Share of expected monthly measure values reported · ' + esc(per.label.split(' (')[0]) + '</p></div><a class="small" href="#/quality">Data quality report</a></div>' +
          '<ul class="hbar-list" role="list" aria-label="Data completeness by grant">' + grants.map((g) => { const c = S.completeness(months, [g.id]).pct; const tone = c >= 98 ? '' : c >= 95 ? ' tone-warn' : ' tone-bad'; return '<li class="hbar-row"><span class="hbar-label" title="' + esc(g.name) + '">' + esc(g.code) + '</span><span class="hbar-track" role="img" aria-label="' + esc(g.code) + ' ' + c.toFixed(1) + ' percent complete"><span class="hbar-fill' + tone + '" style="width:' + Math.max(0, Math.min(100, c)).toFixed(1) + '%"></span><span class="hbar-goal" style="left:98%" title="98% goal"></span></span><span class="hbar-val">' + c.toFixed(1) + '%</span></li>'; }).join('') + '</ul>' +
          '<div class="hbar-legend"><span><i style="background:#0f766e"></i>At or above 98% goal</span><span><i style="background:#f79009"></i>95-98%</span><span><i style="background:#f04438"></i>Below 95%</span><span><i style="background:#98a2b3;width:2px;height:12px;border-radius:1px"></i>98% goal</span></div>' +
          '<details class="data-alt"><summary>View data table<span class="sr-only"> for data completeness by grant</span></summary>' + ui.table([{ label: 'Grant', get: (g) => g.code }, { label: 'Name', get: (g) => g.name }, { label: 'Completeness', num: true, get: (g) => S.completeness(months, [g.id]).pct.toFixed(1) + '%' }], grants, { label: 'Data completeness by grant data', caption: 'Data completeness by grant' }) + '</details>' +
        '</section>';
    },
    mount: function () {
      const st = S.get();
      const grants = S.visibleGrants();
      const gIds = grants.map((g) => g.id);
      const months = S.periodMonths();
      const tMonths = months.length >= 6 ? months : U.monthRange('2025-12', '2026-11');
      const divs = GT.DIVISIONS.filter((d) => grants.some((g) => g.division === d.id));
      ui.makeChart('ch-trend', {
        type: 'line',
        data: {
          labels: tMonths.map((m) => U.monthLabel(m)),
          datasets: divs.map((d) => ({ label: d.short || d.name, data: tMonths.map((ym) => U.round(S.onTarget(GT.rollWindow(ym), grants.filter((g) => g.division === d.id).map((g) => g.id)).pct, 1)), borderColor: d.color, backgroundColor: d.color, borderWidth: 1.75 }))
            .concat([{ label: 'Portfolio', data: tMonths.map((ym) => U.round(S.onTarget(GT.rollWindow(ym), gIds).pct, 1)), borderColor: '#101828', backgroundColor: 'rgba(16,24,40,.05)', fill: 'origin', borderWidth: 2.5, order: -1 }])
        },
        options: { scales: { y: { min: 0, max: 100, ticks: { callback: (v) => v + '%' } } } }
      });
      ui.makeChart('ch-div', {
        type: 'bar',
        data: {
          labels: divs.map((d) => d.short || d.name),
          datasets: [{ label: 'On target %', data: divs.map((d) => S.onTarget(months, grants.filter((g) => g.division === d.id).map((g) => g.id)).pct), backgroundColor: divs.map((d) => d.color), borderRadius: 6, maxBarThickness: 48 }]
        },
        options: { plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100, ticks: { callback: (v) => v + '%' } } } }
      });
      void st;
    }
  };

  function rolePanel(role, reqs, unexplained, gIds) {
    const st = S.get();
    if (role === 'CA') {
      const pending = reqs.filter((r) => r.status === 'Center approval');
      return '<section class="role-panel ca" aria-label="Awaiting your authorization"><div><h2 class="h3">' + ui.icon('shield') + ' Awaiting your authorization (' + pending.length + ')</h2><p class="small">Only the Center Approver can authorize an official submission or certification. Vendor staff prepare and review, but cannot submit.</p></div><ul role="list" class="rp-list">' +
        (pending.length ? pending.map((r) => '<li><span><strong>' + esc(r.deliverable) + '</strong><br><span class="muted small">' + esc(S.grant(r.grantId).code) + ' · due ' + U.fmtDate(r.due) + '</span></span><a class="btn btn-primary btn-sm" href="#/compliance?req=' + r.id + '">Review & authorize</a></li>').join('') : '<li class="muted">Nothing awaiting authorization.</li>') + '</ul></section>';
    }
    if (role === 'GM') {
      const rev = reqs.filter((r) => r.status === 'Internal review');
      return '<section class="role-panel gm" aria-label="Needs your attention"><div><h2 class="h3">' + ui.icon('info') + ' Needs your attention</h2><p class="small">Internal reviews, unexplained variances and open data exceptions in your portfolio.</p></div><ul role="list" class="rp-list">' +
        rev.map((r) => '<li><span><strong>Internal review:</strong> ' + esc(r.deliverable) + '<br><span class="muted small">due ' + U.fmtDate(r.due) + '</span></span><a class="btn btn-sm" href="#/compliance?req=' + r.id + '">Review</a></li>').join('') +
        '<li><span><strong>' + unexplained + '</strong> monthly variances need an explanation</span><a class="btn btn-sm" href="#/grants/' + (S.variances(S.periodMonths(), gIds).filter((v) => !v.explanation)[0] || { grantId: 'G1' }).grantId + '?tab=variances">Explain</a></li>' +
        '<li><span><strong>' + S.quality(gIds).openExceptions.length + '</strong> open data exceptions</span><a class="btn btn-sm" href="#/quality?tab=exceptions">Resolve</a></li></ul></section>';
    }
    if (role === 'PS') {
      const u = S.user();
      const mine = reqs.filter((r) => r.owner === u.id && r.status !== 'Submitted');
      const q = S.quality(gIds);
      const myEx = q.openExceptions.filter((e) => e.rec.createdBy === u.id).length;
      return '<section class="role-panel ps" aria-label="My tasks"><div><h2 class="h3">' + ui.icon('list') + ' My tasks</h2><p class="small">You see only your assigned grants: ' + esc(S.visibleGrants().map((g) => g.code).join(', ')) + '.</p></div><ul role="list" class="rp-list">' +
        mine.map((r) => { const s = S.reqState(r); return '<li><span><strong>' + esc(r.deliverable) + '</strong><br><span class="muted small">' + ui.wfPill(r.status) + ' ' + ui.statusPill(s.key, s.label) + '</span></span><a class="btn btn-sm" href="#/compliance?req=' + r.id + '">Open</a></li>'; }).join('') +
        '<li><span><strong>' + myEx + '</strong> data exceptions on records you entered</span><a class="btn btn-sm" href="#/quality?tab=exceptions">Fix</a></li><li><span>Enter today\'s encounters</span><a class="btn btn-primary btn-sm" href="#/entry/F1">New record</a></li></ul></section>';
    }
    if (role === 'SA') {
      const active = st.users.filter((u) => u.active).length;
      return '<section class="role-panel sa" aria-label="Platform status"><div><h2 class="h3">' + ui.icon('shield') + ' Platform status <span class="muted small">(simulated for demonstration)</span></h2><p class="small">Operational indicators shown here are illustrative of the production monitoring view.</p></div><ul role="list" class="rp-list cols"><li><span class="muted small">Availability (30d)</span><strong>99.95%</strong></li><li><span class="muted small">Last backup</span><strong>Dec 5, 02:00 ✓</strong></li><li><span class="muted small">Active users</span><strong>' + active + ' (MFA ' + st.users.filter((u) => u.active && u.mfa).length + '/' + active + ')</strong></li><li><span class="muted small">Integrations</span><strong>' + st.settings.integrations.filter((i) => /Active/.test(i.status)).length + ' active</strong></li></ul></section>';
    }
    // EX: auto-generated insight
    const months = S.periodMonths();
    const below = S.get().measures.filter((m) => gIds.indexOf(m.grantId) >= 0).filter((m) => { const a = S.aggregate(m, months); return a.actual !== null && S.status(m, a.actual, a.target).key === 'below'; });
    return '<section class="role-panel ex" aria-label="Key insights"><div><h2 class="h3">' + ui.icon('info') + ' Key insights</h2><p class="small">Generated from the data in the selected period.</p></div><ul role="list" class="insights">' +
      '<li>' + below.length + ' measure' + (below.length === 1 ? ' is' : 's are') + ' more than ' + S.get().settings.varianceThreshold / 2 + '% below target: ' + below.slice(0, 4).map((m) => '<a href="#/grants/' + m.grantId + '?tab=measures">' + esc(m.name) + '</a>').join(', ') + (below.length > 4 ? ' and others' : '') + '.</li>' +
      '<li>' + reqs.filter((r) => S.reqState(r).key === 'overdue').length + ' deliverables overdue; ' + reqs.filter((r) => r.status === 'Center approval').length + ' awaiting Center authorization.</li>' +
      '<li>Portfolio data quality score: <strong>' + S.quality(gIds).score.toFixed(1) + '</strong> / 100 (<a href="#/quality">details</a>).</li></ul></section>';
  }

  // =============== GRANT PORTFOLIO ===============
  V.grants = {
    render: function (p) {
      if (p.id) return grantDetail(p);
      const q = p.q || {};
      const months = S.periodMonths();
      let grants = S.visibleGrants();
      if (q.div) grants = grants.filter((g) => g.division === q.div);
      const st = S.get();
      const rows = grants.map((g) => {
        const ot = S.onTarget(months, [g.id]);
        const next = st.requirements.filter((r) => r.grantId === g.id && r.status !== 'Submitted').sort((a, b) => (a.due < b.due ? -1 : 1))[0];
        const qual = S.quality([g.id]);
        return { g, ot, next, qual: st.records.some((r) => r.grantId === g.id) ? qual.score : null };
      });
      return ui.pageHead('Grant portfolio', esc(S.period().label) + ' · ' + grants.length + ' grants', '') +
        '<div class="toolbar" role="group" aria-label="Filter grants"><span class="muted small">Division:</span>' +
          ['', 'BH', 'IDD', 'ECI', 'ADM'].map((d) => '<a class="chip' + ((q.div || '') === d ? ' active' : '') + '" href="#/grants' + (d ? '?div=' + d : '') + '"' + ((q.div || '') === d ? ' aria-current="true"' : '') + '>' + (d ? esc(S.division(d).short || S.division(d).name) : 'All') + '</a>').join('') +
        '</div>' +
        '<div class="card pad0">' + ui.table([
          { label: 'Grant', html: (r) => '<a class="strong" href="#/grants/' + r.g.id + '">' + esc(r.g.name) + '</a><div class="muted small">' + esc(r.g.code) + ' · ' + esc(r.g.funder) + '</div>' },
          { label: 'Division', html: (r) => ui.divTag(r.g.division) },
          { label: 'Period of performance', html: (r) => '<span class="nowrap">' + esc(U.fmtDate(r.g.start)) + ' –</span><br><span class="nowrap">' + esc(U.fmtDate(r.g.end)) + '</span>' },
          { label: 'Award', num: true, get: (r) => U.fmtNum(r.g.amount, 'USD') },
          { label: 'On target', num: true, html: (r) => '<span class="' + (r.ot.pct >= 70 ? 'txt-good' : r.ot.pct >= 50 ? 'txt-warn' : 'txt-bad') + '">' + r.ot.met + '/' + r.ot.total + '</span>' },
          { label: 'Next deliverable', html: (r) => r.next ? esc(r.next.deliverable) + '<div>' + ui.statusPill(S.reqState(r.next).key, S.reqState(r.next).label) + '</div>' : '<span class="muted">-</span>' },
          { label: 'Data quality', num: true, html: (r) => r.qual === null ? '<span class="muted">n/a</span>' : '<span class="' + (r.qual >= 95 ? 'txt-good' : r.qual >= 90 ? 'txt-warn' : 'txt-bad') + '">' + r.qual.toFixed(1) + '</span>' },
          { label: 'Status', html: (r) => ui.statusPill(r.g.status === 'Active' ? 'met' : 'near', r.g.status) }
        ], rows, { label: 'Grant portfolio', cls: 'tbl-portfolio' }) + '</div>';
    }
  };

  function grantDetail(p) {
    const st = S.get();
    const g = S.grant(p.id);
    if (!g || S.visibleGrants().indexOf(g) < 0) return ui.pageHead('Grant not available', '') + '<div class="card empty-state"><p>This grant is not in your assigned portfolio.</p><a class="btn" href="#/grants">Back to portfolio</a></div>';
    const q = p.q || {};
    const tab = q.tab || 'overview';
    const months = S.periodMonths();
    const ms = S.measuresFor(g.id);
    const vars = S.variances(months, [g.id]);
    const reqs = st.requirements.filter((r) => r.grantId === g.id);
    const cas = st.correctiveActions.filter((c) => c.grantId === g.id);
    const mls = st.milestones.filter((m) => m.grantId === g.id);
    const ot = S.onTarget(months, [g.id]);
    const tabs = [
      { id: 'overview', label: 'Overview' },
      { id: 'measures', label: 'Performance measures', count: ms.length },
      { id: 'milestones', label: 'Milestones & deliverables', count: mls.length + reqs.length },
      { id: 'variances', label: 'Variances', count: vars.filter((v) => !v.explanation).length || undefined },
      { id: 'actions', label: 'Corrective actions', count: cas.filter((c) => c.status !== 'Closed').length },
      { id: 'history', label: 'Grant-period history' }
    ].map((t) => Object.assign(t, { href: '#/grants/' + g.id + '?tab=' + t.id }));
    let body = '';
    if (tab === 'overview') body = gOverview(g, ms, months, ot, reqs, cas, mls);
    if (tab === 'measures') body = gMeasures(g, ms, q);
    if (tab === 'milestones') body = gMilestones(g, mls, reqs);
    if (tab === 'variances') body = gVariances(g, vars);
    if (tab === 'actions') body = gActions(g, cas);
    if (tab === 'history') body = gHistory(g, ms, reqs);
    return ui.pageHead(g.name, ui.divTag(g.division) + ' ' + esc(g.funder) + ' · Award ' + esc(g.awardNo) + ' · ALN ' + esc(g.aln) + ' · ' + U.fmtDate(g.start) + ' – ' + U.fmtDate(g.end),
      '<a class="btn" href="#/reports/quarterly?grant=' + g.id + '">' + ui.icon('reports') + 'Quarterly report</a>',
      [{ label: 'Grant portfolio', href: '#/grants' }, { label: g.code }]) +
      ui.tabs('Grant sections', tabs, tab) + '<div class="tab-body">' + body + '</div>';
  }

  function gOverview(g, ms, months, ot, reqs, cas, mls) {
    const st = S.get();
    const mgr = S.userName(g.manager);
    const objectives = g.objectives.map((o) => {
      const om = ms.filter((m) => m.objectiveId === o.id);
      return '<li class="obj"><div class="obj-head"><span class="obj-id">' + esc(o.id) + '</span><span>' + esc(o.text) + '</span></div><ul class="obj-measures" role="list">' + om.map((m) => { const a = S.aggregate(m, months); const s = S.status(m, a.actual, a.target); return '<li><a href="#/grants/' + g.id + '?tab=measures#' + m.id + '">' + esc(m.name) + '</a><span class="num">' + U.fmtNum(a.actual, m.unit) + ' <span class="muted">/ ' + U.fmtNum(a.target, m.unit) + '</span></span>' + ui.measureStatus(s) + '</li>'; }).join('') + '</ul></li>';
    }).join('');
    const nextReq = reqs.filter((r) => r.status !== 'Submitted').sort((a, b) => (a.due < b.due ? -1 : 1));
    return '<div class="kpi-grid kpi-4">' +
      ui.kpi({ label: 'Measures on target', value: ot.met + '/' + ot.total, sub: esc(S.period().label.split(' (')[0]), tone: ot.pct >= 70 ? 'good' : ot.pct >= 50 ? 'warn' : 'bad' }) +
      ui.kpi({ label: 'Total award', value: U.fmtNum(g.amount, 'USD'), sub: esc(g.type) }) +
      ui.kpi({ label: 'Open deliverables', value: nextReq.length, sub: nextReq[0] ? 'Next: ' + U.fmtDate(nextReq[0].due) : '' , tone: nextReq.some((r) => S.reqState(r).key === 'overdue') ? 'bad' : '' }) +
      ui.kpi({ label: 'Open corrective actions', value: cas.filter((c) => c.status !== 'Closed').length, sub: 'Grant manager: ' + esc(mgr) }) +
      '</div><div class="grid-2-1"><div class="card"><h2 class="h3">Objectives & measures</h2><ol class="obj-list" role="list">' + objectives + '</ol></div>' +
      '<div class="card"><h2 class="h3">Grant facts</h2><dl class="facts"><dt>Funding agency</dt><dd>' + esc(g.funder) + '</dd><dt>Award number</dt><dd>' + esc(g.awardNo) + ' <span class="muted small">(fictional)</span></dd><dt>Assistance listing</dt><dd>' + esc(g.aln) + '</dd><dt>Funding type</dt><dd>' + esc(g.type) + '</dd><dt>Period of performance</dt><dd>' + U.fmtDate(g.start) + ' – ' + U.fmtDate(g.end) + '</dd><dt>Grant manager</dt><dd>' + esc(mgr) + '</dd><dt>Program staff</dt><dd>' + esc(g.staff.map(S.userName).join(', ')) + '</dd><dt>Milestones</dt><dd>' + mls.filter((m) => /Complete/.test(m.status)).length + ' of ' + mls.length + ' complete</dd><dt>Data collection forms</dt><dd>' + (st.forms.filter((f) => f.grantId === g.id).map((f) => '<a href="#/entry/' + f.id + '">' + esc(f.name) + '</a>').join('<br>') || '<span class="muted">Measures reported from source extracts</span>') + '</dd></dl></div></div>';
  }

  function gMeasures(g, ms, q) {
    const gran = q.gran === 'quarter' ? 'quarter' : 'month';
    const months = S.periodMonths();
    const canEdit = S.can('perf.manage');
    const cards = ms.map((m) => {
      const a = S.aggregate(m, months);
      const s = S.status(m, a.actual, a.target);
      const series = seriesFor(m, gran);
      const f = S.favorable(m, a.actual, a.target);
      return '<article class="card measure-card" id="' + m.id + '" aria-labelledby="' + m.id + '-h"><div class="measure-head"><div><h2 class="h3" id="' + m.id + '-h">' + esc(m.name) + '</h2><p class="muted small">' + esc(m.id) + ' · Objective ' + esc(m.objectiveId) + ' · ' + (m.direction === 'up' ? 'Higher is better' : 'Lower is better') + ' · ' + esc(m.frequency) + ' · Source: ' + esc(m.source) + '</p></div><div class="measure-summary"><span class="big-num">' + U.fmtNum(a.actual, m.unit) + '</span><span class="muted small">target ' + U.fmtNum(a.target, m.unit) + (f !== null ? ' · ' + (f >= 0 ? '+' : '') + f.toFixed(1) + '%' : '') + '</span>' + ui.measureStatus(s) + (a.n < a.expected ? '<span class="pill pill-near">' + (a.expected - a.n) + ' month(s) missing</span>' : '') + '</div></div>' +
        ui.chartFig('mc-' + m.id, m.name + ' - actual vs target by ' + gran, 'Bars show actual values, line shows target.', [{ label: gran === 'month' ? 'Month' : 'Quarter', get: (r) => r.label }, { label: 'Actual', num: true, get: (r) => U.fmtNum(r.actual, m.unit) }, { label: 'Target', num: true, get: (r) => U.fmtNum(r.target, m.unit) }, { label: 'Status', get: (r) => S.status(m, r.actual, r.target).label }], series, 220) +
        '<div class="measure-foot"><button type="button" class="btn btn-ghost btn-sm" data-def="' + esc(m.definition + ' Numerator: ' + m.numerator + '. Denominator: ' + m.denominator + '. ' + S.aggRule(m) + ' Status: On target when favorable variance >= 0; Near target within ' + S.get().settings.varianceThreshold / 2 + '%; otherwise Below target.') + '">' + ui.icon('info') + 'How this is calculated</button>' +
        (canEdit ? '<button type="button" class="btn btn-ghost btn-sm" data-edit-value="' + m.id + '">Update a monthly value</button><button type="button" class="btn btn-ghost btn-sm" data-edit-target="' + m.id + '">Edit target</button>' : ui.lockNote('perf.manage')) + '</div></article>';
    }).join('');
    return '<div class="toolbar"><span class="muted small">View by:</span><a class="chip' + (gran === 'month' ? ' active' : '') + '" href="#/grants/' + g.id + '?tab=measures&gran=month">Month</a><a class="chip' + (gran === 'quarter' ? ' active' : '') + '" href="#/grants/' + g.id + '?tab=measures&gran=quarter">Quarter (Center FY)</a><span class="muted small toolbar-note">Chart range follows the grant period selector; switch to "All history" to see all ' + U.monthRange(GT.DATA_RANGE.from, GT.DATA_RANGE.to).length + ' months.</span></div><div class="measure-grid">' + cards + '</div>';
  }
  function seriesFor(m, gran) {
    const months = S.periodMonths();
    if (gran === 'month') return months.filter((ym) => ym in m.data).map((ym) => ({ label: U.monthLabel(ym), actual: m.data[ym], target: m.targets[ym] }));
    const groups = {};
    months.forEach((ym) => { if (!(ym in m.data)) return; const k = 'FY' + String(U.fyOf(ym)).slice(2) + ' Q' + U.fyQuarterOf(ym); (groups[k] = groups[k] || []).push(ym); });
    return Object.keys(groups).map((k) => { const a = S.aggregate(m, groups[k]); return { label: k, actual: a.actual, target: a.target }; });
  }
  GT.seriesFor = seriesFor;
  function yRange(m, s) {
    const tick = { callback: (v) => (m.unit === '%' ? v + '%' : v) };
    if (m.agg === 'sum' || m.unit === 'count') return { beginAtZero: true, ticks: tick };
    const vals = s.map((r) => r.actual).concat(s.map((r) => r.target)).filter((v) => v !== null && v !== undefined);
    const lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    const span = Math.max(1, hi - lo);
    const raw = span * 1.6 / 4;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((x) => x >= raw) || 10 * mag;
    let min = Math.max(0, Math.floor((lo - span * 0.3) / step) * step);
    let max = Math.ceil((hi + span * 0.3) / step) * step;
    if (m.unit === '%') max = Math.min(100, max);
    if (max <= min) max = min + step;
    return { min, max, ticks: Object.assign({ stepSize: step, maxTicksLimit: 8 }, tick) };
  }
  GT.rollWindow = function (ym) {
    const [y, mo] = ym.split('-').map(Number);
    const d = new Date(Date.UTC(y, mo - 3, 1));
    return U.monthRange(U.iso(d).slice(0, 7), ym);
  };

  function gMilestones(g, mls, reqs) {
    const canEdit = S.can('perf.manage');
    return '<div class="card"><div class="card-head"><h2 class="h3">Milestones</h2></div>' + ui.table([
      { label: 'Milestone', get: (m) => m.name },
      { label: 'Due', get: (m) => U.fmtDate(m.due) },
      { label: 'Completed', get: (m) => m.done ? U.fmtDate(m.done) : '-' },
      { label: 'Status', html: (m) => ui.statusPill(/Complete \(late/.test(m.status) ? 'late' : /Complete/.test(m.status) ? 'met' : m.status === 'On track' ? 'upcoming' : m.status === 'At risk' ? 'near' : 'below', m.status) },
      { label: '', html: (m) => canEdit && !m.done ? '<button type="button" class="btn btn-ghost btn-sm" data-ms="' + m.id + '">Update</button>' : '' }
    ], mls, { label: 'Milestones' }) + '</div>' +
      '<div class="card"><div class="card-head"><h2 class="h3">Deliverables & submission status</h2><a class="small" href="#/compliance?grant=' + g.id + '&view=list">Open in compliance calendar</a></div>' + ui.table([
        { label: 'Deliverable', html: (r) => '<a href="#/compliance?req=' + r.id + '">' + esc(r.deliverable) + '</a><div class="muted small">' + esc(r.citation) + '</div>' },
        { label: 'Type', get: (r) => r.type },
        { label: 'Due', get: (r) => U.fmtDate(r.due) },
        { label: 'Workflow', html: (r) => ui.wfPill(r.status) },
        { label: 'Timeliness', html: (r) => { const s = S.reqState(r); return ui.statusPill(s.key, s.label) + (r.submitted ? '<div class="muted small">Submitted ' + U.fmtDate(r.submitted) + ' by ' + esc(S.userName(r.submittedBy)) + '</div>' : ''); } }
      ], reqs.slice().sort((a, b) => (a.due < b.due ? -1 : 1)), { label: 'Deliverables' }) + '</div>';
  }

  function gVariances(g, vars) {
    const canEdit = S.can('perf.manage');
    const thr = S.get().settings.varianceThreshold;
    return '<div class="callout">' + ui.icon('info') + '<div>A monthly value more than <strong>' + thr + '%</strong> unfavorable to target is a reportable variance and requires a written explanation before the period\'s performance report can move to internal review. Threshold is configurable in Administration.</div></div>' +
      '<div class="card pad0">' + ui.table([
        { label: 'Month', get: (v) => U.monthLabel(v.ym, true) },
        { label: 'Measure', get: (v) => v.measure.name },
        { label: 'Actual', num: true, get: (v) => U.fmtNum(v.actual, v.measure.unit) },
        { label: 'Target', num: true, get: (v) => U.fmtNum(v.target, v.measure.unit) },
        { label: 'Variance', num: true, html: (v) => '<span class="txt-bad">' + v.fav.toFixed(1) + '%</span>' },
        { label: 'Explanation', html: (v) => v.explanation ? '<div class="expl">' + esc(v.explanation.text) + '<div class="muted small">' + esc(S.userName(v.explanation.by)) + ' · ' + U.fmtTs(v.explanation.ts) + '</div></div>' : '<span class="pill pill-below">Explanation required</span>' },
        { label: '', html: (v) => canEdit ? '<button type="button" class="btn btn-ghost btn-sm" data-explain="' + v.key + '">' + (v.explanation ? 'Edit' : 'Explain') + '</button>' : '' }
      ], vars, { label: 'Variances', empty: 'No reportable variances in the selected period.' }) + '</div>' + (canEdit ? '' : '<p class="small">' + ui.lockNote('perf.manage') + '</p>');
  }

  function gActions(g, cas) {
    const canEdit = S.can('perf.manage');
    return '<div class="toolbar">' + ui.btn({ label: 'New corrective action', id: 'btn-new-ca', cls: 'btn-primary', icon: 'plus', perm: 'perf.manage', attrs: 'data-grant="' + g.id + '"' }) + '</div><div class="card pad0">' + ui.table([
      { label: 'ID', get: (c) => c.id },
      { label: 'Issue', html: (c) => esc(c.issue) + (c.measureId ? '<div class="muted small">Measure: ' + esc(S.measure(c.measureId).name) + '</div>' : '') },
      { label: 'Corrective action', get: (c) => c.action },
      { label: 'Owner', get: (c) => S.userName(c.owner) },
      { label: 'Due', html: (c) => '<span class="' + (c.status !== 'Closed' && c.due < GT.DEMO_TODAY ? 'txt-bad' : '') + '">' + U.fmtDate(c.due) + '</span>' },
      { label: 'Follow-up', get: (c) => c.followUp ? U.fmtDate(c.followUp) : (c.closed ? 'Closed ' + U.fmtDate(c.closed) : '-') },
      { label: 'Status', html: (c) => ui.statusPill(c.status === 'Closed' ? 'met' : c.status === 'Pending verification' ? 'review' : c.status === 'In progress' ? 'upcoming' : 'near', c.status) },
      { label: '', html: (c) => canEdit ? '<button type="button" class="btn btn-ghost btn-sm" data-ca="' + c.id + '">Edit</button>' : '' }
    ], cas, { label: 'Corrective actions' }) + '</div>';
  }

  function gHistory(g, ms, reqs) {
    const fys = [{ id: 'FY2025', from: '2025-01', to: '2025-08' }, { id: 'FY2026', from: '2025-09', to: '2026-08' }, { id: 'FY2027 YTD', from: '2026-09', to: '2026-11' }];
    const rows = ms.map((m) => {
      const r = { m };
      fys.forEach((f) => { r[f.id] = S.aggregate(m, U.monthRange(f.from, f.to)); });
      return r;
    });
    const cols = [{ label: 'Measure', html: (r) => esc(r.m.name) + '<div class="muted small">' + (r.m.agg === 'sum' ? 'Period total' : 'Period mean') + '</div>' }];
    fys.forEach((f) => cols.push({ label: f.id, num: true, html: (r) => { const a = r[f.id]; if (a.actual === null) return '<span class="muted">-</span>'; const s = S.status(r.m, a.actual, a.target); return U.fmtNum(a.actual, r.m.unit) + '<div class="muted small">target ' + U.fmtNum(a.target, r.m.unit) + '</div>' + ui.measureStatus(s); } }));
    const sub = reqs.filter((r) => r.status === 'Submitted');
    return '<div class="callout">' + ui.icon('info') + '<div>Historical grant-period reporting: values are recomputed from stored monthly data using the same definitions, so prior-period figures are reproducible. Locked periods (FY2025, FY2026) cannot be edited without an administrator unlock, which is audited.</div></div><div class="card pad0">' + ui.table(cols, rows, { label: 'Grant-period history' }) + '</div>' +
      '<div class="card"><h2 class="h3">Submission history</h2>' + ui.table([{ label: 'Deliverable', get: (r) => r.deliverable }, { label: 'Due', get: (r) => U.fmtDate(r.due) }, { label: 'Submitted', get: (r) => U.fmtDate(r.submitted) }, { label: 'Authorized by', get: (r) => S.userName(r.submittedBy) }, { label: 'On time', html: (r) => r.submitted <= r.due ? ui.statusPill('met', 'On time') : ui.statusPill('late', (U.daysBetween(r.due, r.submitted)) + ' days late') }], sub, { label: 'Submission history', empty: 'No submissions recorded yet.' }) + '</div>';
  }

  V.grants.mount = function (p) {
    if (!p.id) return;
    const g = S.grant(p.id);
    if (!g) return;
    const q = p.q || {};
    const st = S.get();
    const main = document.getElementById('main');
    if ((q.tab || 'overview') === 'measures') {
      const gran = q.gran === 'quarter' ? 'quarter' : 'month';
      S.measuresFor(g.id).forEach((m) => {
        const s = seriesFor(m, gran);
        ui.makeChart('mc-' + m.id, {
          type: 'bar',
          data: { labels: s.map((r) => r.label), datasets: [
            { type: 'line', label: 'Target', data: s.map((r) => r.target), borderColor: '#64748b', borderDash: [6, 4], borderWidth: 2, pointRadius: 0, stepped: gran === 'month' ? 'middle' : false, order: 0 },
            { label: 'Actual', data: s.map((r) => r.actual), backgroundColor: s.map((r) => { const k = S.status(m, r.actual, r.target).key; return k === 'met' ? '#0f766e' : k === 'near' ? '#d97706' : '#dc2626'; }), legendColor: '#0d9488', borderRadius: 4, maxBarThickness: 28, order: 1 }
          ] },
          options: { scales: { y: yRange(m, s) } }
        });
      });
      if (location.hash.indexOf('#M') > 0) { /* anchor via hash fragment inside hash route */ }
    }
    main.addEventListener('click', (e) => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.explain) explainModal(t.dataset.explain);
      if (t.dataset.editTarget) targetModal(S.measure(t.dataset.editTarget));
      if (t.dataset.editValue) valueModal(S.measure(t.dataset.editValue));
      if (t.dataset.ca || t.id === 'btn-new-ca') caModal(g, t.dataset.ca ? st.correctiveActions.find((c) => c.id === t.dataset.ca) : null);
      if (t.dataset.ms) msModal(st.milestones.find((m) => m.id === t.dataset.ms));
    });
  };

  function explainModal(key) {
    const st = S.get();
    const [mid, ym] = key.split('|');
    const m = S.measure(mid);
    const cur = st.varianceExplanations[key];
    ui.modal({
      title: 'Variance explanation - ' + m.name + ', ' + U.monthLabel(ym, true),
      body: '<p class="small">Actual <strong>' + U.fmtNum(m.data[ym], m.unit) + '</strong> vs target <strong>' + U.fmtNum(m.targets[ym], m.unit) + '</strong>. Explain the cause and any planned response; this text appears verbatim in the performance report.</p><div class="field"><label for="v-text">Explanation (required)</label><textarea id="v-text" rows="4">' + esc(cur ? cur.text : '') + '</textarea><p class="field-error" id="v-err" role="alert" hidden>An explanation of at least 20 characters is required.</p></div>',
      actions: [{ label: 'Cancel' }, { label: 'Save explanation', cls: 'btn-primary', onClick: (close, root) => {
        const v = root.querySelector('#v-text').value.trim();
        if (v.length < 20) { root.querySelector('#v-err').hidden = false; root.querySelector('#v-text').setAttribute('aria-invalid', 'true'); return false; }
        st.varianceExplanations[key] = { text: v, by: S.user().id, ts: U.nowTs() };
        S.audit('Explain variance', 'Measure', mid, ym, cur ? cur.text : '', v, m.name);
        ui.toast('Variance explanation saved');
        GT.app.render();
      } }]
    });
  }
  function targetModal(m) {
    ui.modal({
      title: 'Edit target - ' + m.name,
      body: '<div class="field"><label for="t-val">Monthly target (' + esc(m.unit) + ') for open period FY2027</label><input id="t-val" type="number" step="any" value="' + m.target + '"></div><div class="field"><label for="t-why">Reason / authority (required)</label><input id="t-why" placeholder="e.g., Approved continuation application, NoA revision"></div><p class="muted small">Targets in locked periods are not changed. The change is recorded in the audit trail.</p>',
      actions: [{ label: 'Cancel' }, { label: 'Save target', cls: 'btn-primary', onClick: (c, root) => {
        const v = parseFloat(root.querySelector('#t-val').value);
        const why = root.querySelector('#t-why').value.trim();
        if (isNaN(v) || !why) { ui.toast('Target and reason are required', 'error'); return false; }
        const old = m.target;
        m.target = v;
        Object.keys(m.targets).forEach((ym) => { if (ym >= '2026-09') m.targets[ym] = v; });
        S.audit('Update', 'Measure', m.id, 'target', old, v, why);
        ui.toast('Target updated');
        GT.app.render();
      } }]
    });
  }
  function valueModal(m) {
    const opts = Object.keys(m.data).filter((ym) => ym >= '2026-09').map((ym) => '<option value="' + ym + '">' + U.monthLabel(ym, true) + (m.data[ym] === null ? ' (missing)' : ' - ' + m.data[ym]) + '</option>').join('');
    ui.modal({
      title: 'Update monthly value - ' + m.name,
      body: '<div class="field"><label for="mv-m">Month (open period only)</label><select id="mv-m">' + opts + '</select></div><div class="field"><label for="mv-v">Value (' + esc(m.unit) + ')</label><input id="mv-v" type="number" step="any"></div><div class="field"><label for="mv-r">Source / reason (required)</label><input id="mv-r" placeholder="e.g., Telephony KPI file received 12/04"></div>',
      actions: [{ label: 'Cancel' }, { label: 'Save value', cls: 'btn-primary', onClick: (c, root) => {
        const ym = root.querySelector('#mv-m').value;
        const v = parseFloat(root.querySelector('#mv-v').value);
        const r = root.querySelector('#mv-r').value.trim();
        if (isNaN(v) || !r) { ui.toast('Value and reason are required', 'error'); return false; }
        if (m.unit === '%' && (v < 0 || v > 100)) { ui.toast('Percent must be between 0 and 100', 'error'); return false; }
        const old = m.data[ym];
        m.data[ym] = v;
        S.audit('Update', 'Measure value', m.id, ym, old === null ? '(missing)' : old, v, r);
        ui.toast('Value saved for ' + U.monthLabel(ym, true));
        GT.app.render();
      } }]
    });
  }
  function caModal(g, ca) {
    const st = S.get();
    const users = st.users.filter((u) => u.active);
    const ms = S.measuresFor(g.id);
    const c = ca || { id: 'CA-' + (st.correctiveActions.length + 1), grantId: g.id, measureId: '', issue: '', action: '', owner: S.user().id, opened: GT.DEMO_TODAY, due: U.addDays(GT.DEMO_TODAY, 30), status: 'Open', followUp: U.addDays(GT.DEMO_TODAY, 14) };
    ui.modal({
      title: (ca ? 'Edit ' : 'New ') + 'corrective action ' + c.id, wide: true,
      body: '<div class="form-grid"><div class="field span-2"><label for="ca-issue">Issue / deficiency</label><textarea id="ca-issue" rows="2">' + esc(c.issue) + '</textarea></div><div class="field span-2"><label for="ca-act">Corrective action</label><textarea id="ca-act" rows="3">' + esc(c.action) + '</textarea></div>' +
        '<div class="field"><label for="ca-m">Related measure</label><select id="ca-m"><option value="">(none)</option>' + ms.map((m) => '<option value="' + m.id + '"' + (m.id === c.measureId ? ' selected' : '') + '>' + esc(m.name) + '</option>').join('') + '</select></div>' +
        '<div class="field"><label for="ca-o">Responsible party</label><select id="ca-o">' + users.map((u) => '<option value="' + u.id + '"' + (u.id === c.owner ? ' selected' : '') + '>' + esc(u.name + ' (' + u.org + ')') + '</option>').join('') + '</select></div>' +
        '<div class="field"><label for="ca-d">Due date</label><input id="ca-d" type="date" value="' + c.due + '"></div><div class="field"><label for="ca-f">Next follow-up</label><input id="ca-f" type="date" value="' + (c.followUp || '') + '"></div>' +
        '<div class="field"><label for="ca-s">Status</label><select id="ca-s">' + ['Open', 'In progress', 'Pending verification', 'Closed'].map((s) => '<option' + (s === c.status ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></div></div>',
      actions: [{ label: 'Cancel' }, { label: 'Save', cls: 'btn-primary', onClick: (cl, root) => {
        const v = (id) => root.querySelector(id).value;
        if (!v('#ca-issue').trim() || !v('#ca-act').trim()) { ui.toast('Issue and action are required', 'error'); return false; }
        const before = JSON.stringify({ status: c.status, due: c.due, owner: c.owner });
        Object.assign(c, { issue: v('#ca-issue').trim(), action: v('#ca-act').trim(), measureId: v('#ca-m') || null, owner: v('#ca-o'), due: v('#ca-d'), followUp: v('#ca-f') || null, status: v('#ca-s') });
        if (c.status === 'Closed' && !c.closed) c.closed = GT.DEMO_TODAY;
        if (!ca) { st.correctiveActions.push(c); S.audit('Create', 'Corrective action', c.id, '', '', c.status, c.issue); }
        else S.audit('Update', 'Corrective action', c.id, 'status/due/owner', before, JSON.stringify({ status: c.status, due: c.due, owner: c.owner }), '');
        ui.toast('Corrective action saved');
        GT.app.render();
      } }]
    });
  }
  function msModal(m) {
    ui.modal({
      title: 'Update milestone',
      body: '<p><strong>' + esc(m.name) + '</strong></p><div class="field"><label for="ms-s">Status</label><select id="ms-s">' + ['On track', 'At risk', 'Late', 'Complete'].map((s) => '<option' + (s === m.status ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></div><div class="field"><label for="ms-d">Completion date (if complete)</label><input id="ms-d" type="date" value="' + GT.DEMO_TODAY + '"></div>',
      actions: [{ label: 'Cancel' }, { label: 'Save', cls: 'btn-primary', onClick: (c, root) => {
        const old = m.status;
        let s = root.querySelector('#ms-s').value;
        if (s === 'Complete') { m.done = root.querySelector('#ms-d').value; if (m.done > m.due) s = 'Complete (late)'; }
        m.status = s;
        S.audit('Update', 'Milestone', m.id, 'status', old, s, m.name);
        ui.toast('Milestone updated');
        GT.app.render();
      } }]
    });
  }
})();
