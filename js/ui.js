/* GrantTrack demo - UI shell, components, charts, dialogs */
(function () {
  'use strict';
  const GT = window.GT;
  const U = GT.util;
  const S = GT.store;
  const esc = U.esc;
  const ui = (GT.ui = {});

  // ---------- icons (inline SVG, decorative) ----------
  const P = {
    dashboard: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
    grants: 'M4 4h16v4H4zM4 10h16v4H4zM4 16h10v4H4z',
    entry: 'M4 4h12l4 4v12H4zM8 12h8M8 16h5M8 8h4',
    forms: 'M4 5h16M4 12h16M4 19h10M18 17l2 2 3-4',
    import: 'M12 3v12M7 10l5 5 5-5M4 19h16',
    quality: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z M9 12l2 2 4-4',
    compliance: 'M4 6h16v14H4zM4 10h16M9 3v6M15 3v6',
    reports: 'M5 3h10l4 4v14H5zM9 17v-4M12 17v-7M15 17v-2',
    evaluation: 'M4 12h4l3-8 3 16 3-8h3',
    audit: 'M12 8v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    admin: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1-2 3.4-.2-.1a1.7 1.7 0 0 0-1.9.2 7 7 0 0 1-1.6.9 1.7 1.7 0 0 0-1.1 1.5V23h-4v-.2a1.7 1.7 0 0 0-1.1-1.5 7 7 0 0 1-1.6-.9 1.7 1.7 0 0 0-1.9-.2l-.2.1-2-3.4.1-.1A1.7 1.7 0 0 0 4.6 15a7 7 0 0 1 0-2 1.7 1.7 0 0 0-.3-1.8l-.1-.1 2-3.4.2.1a1.7 1.7 0 0 0 1.9-.2 7 7 0 0 1 1.6-.9A1.7 1.7 0 0 0 11 5.2V5h4v.2a1.7 1.7 0 0 0 1.1 1.5 7 7 0 0 1 1.6.9 1.7 1.7 0 0 0 1.9.2l.2-.1 2 3.4-.1.1a1.7 1.7 0 0 0-.3 1.8 7 7 0 0 1 0 2z',
    transition: 'M4 7h13l-3-3M20 17H7l3 3',
    help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.5',
    a11y: 'M12 4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM5 9l7 1 7-1M12 10v5l-3 6M12 15l3 6',
    bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',
    lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
    check: 'M5 12l4 4 10-10',
    x: 'M6 6l12 12M18 6L6 18',
    download: 'M12 3v12M7 10l5 5 5-5M4 19h16',
    print: 'M7 8V3h10v5M7 17H4v-7h16v7h-3M7 14h10v7H7z',
    plus: 'M12 5v14M5 12h14',
    up: 'M12 19V5M5 12l7-7 7 7',
    down: 'M12 5v14M5 12l7 7 7-7',
    trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
    shield: 'M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z',
    info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5v.5',
    alert: 'M12 3l10 18H2zM12 10v5M12 18v.5',
    menu: 'M4 6h16M4 12h16M4 18h16',
    chevron: 'M9 6l6 6-6 6',
    calendar: 'M4 6h16v14H4zM4 10h16M9 3v6M15 3v6',
    list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0'
  };
  ui.icon = function (name, cls) {
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + (P[name] || '') + '"/></svg>';
  };

  ui.NAV = [
    { group: 'Overview', items: [
      { id: 'dashboard', label: 'Dashboard', icon: 'dashboard', perm: 'dashboard.view' },
      { id: 'grants', label: 'Grant portfolio', icon: 'grants', perm: 'dashboard.view' }
    ] },
    { group: 'Data management', items: [
      { id: 'entry', label: 'Data entry', icon: 'entry', perm: 'dashboard.view' },
      { id: 'forms', label: 'Form builder', icon: 'forms', perm: 'dashboard.view' },
      { id: 'import', label: 'Import data', icon: 'import', perm: 'data.import' },
      { id: 'quality', label: 'Data quality', icon: 'quality', perm: 'dashboard.view' }
    ] },
    { group: 'Compliance & reporting', items: [
      { id: 'compliance', label: 'Compliance calendar', icon: 'compliance', perm: 'dashboard.view', badge: true },
      { id: 'reports', label: 'Reports', icon: 'reports', perm: 'reports.view' },
      { id: 'evaluation', label: 'Evaluation', icon: 'evaluation', perm: 'dashboard.view' }
    ] },
    { group: 'Governance', items: [
      { id: 'audit', label: 'Audit trail', icon: 'audit', perm: 'audit.view' },
      { id: 'admin', label: 'Administration', icon: 'admin', perm: 'admin.view' },
      { id: 'transition', label: 'Export & transition', icon: 'transition', perm: 'export.all' }
    ] },
    { group: 'Support', items: [
      { id: 'help', label: 'Help & training', icon: 'help', perm: 'dashboard.view' },
      { id: 'accessibility', label: 'Accessibility', icon: 'a11y', perm: 'dashboard.view' }
    ] }
  ];

  ui.sampleBadge = function () {
    return '<span class="sample-badge" title="All names, IDs and values are fictional">' + ui.icon('shield') + 'Sample fictional demonstration data</span>';
  };

  ui.renderShell = function (active) {
    const u = S.user();
    const alerts = S.alerts();
    const overdueCount = alerts.filter((a) => a.level === 'danger').length;
    const nav = ui.NAV.map((g) => {
      const items = g.items.filter((it) => S.can(it.perm));
      if (!items.length) return '';
      return '<div class="nav-group"><div class="nav-group-label" id="ng-' + g.group.replace(/\W/g, '') + '">' + esc(g.group) + '</div><ul role="list" aria-labelledby="ng-' + g.group.replace(/\W/g, '') + '">' +
        items.map((it) => '<li><a class="nav-link' + (active === it.id ? ' active' : '') + '" href="#/' + it.id + '"' + (active === it.id ? ' aria-current="page"' : '') + '>' + ui.icon(it.icon) + '<span>' + esc(it.label) + '</span>' +
          (it.badge && overdueCount ? '<span class="nav-badge" aria-label="' + overdueCount + ' overdue">' + overdueCount + '</span>' : '') + '</a></li>').join('') +
        '</ul></div>';
    }).join('');
    const periodOpts = GT.PERIODS.map((p) => '<option value="' + p.id + '"' + (p.id === S.period().id ? ' selected' : '') + '>' + esc(p.label) + '</option>').join('');
    const roleOpts = GT.ROLES.map((r) => '<option value="' + r.id + '"' + (r.id === u.role ? ' selected' : '') + '>' + esc(r.name) + '</option>').join('');
    return '' +
      '<a class="skip-link" href="#main">Skip to main content</a>' +
      '<div class="app">' +
      '<aside class="sidebar" id="sidebar" aria-label="Primary">' +
        '<div class="brand"><a href="#/dashboard" class="brand-link" aria-label="GrantTrack home"><span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#14b8a6"/><path d="M8 21l5-6 4 3 7-9" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="brand-text"><strong>GrantTrack</strong><small>by XL Eagle</small></span></a></div>' +
        '<nav aria-label="Main navigation">' + nav + '</nav>' +
        '<div class="sidebar-foot"><button type="button" class="btn-link" id="btn-reset">Reset demo data</button></div>' +
      '</aside>' +
      '<div class="main-col">' +
        '<header class="topbar" role="banner">' +
          '<button type="button" class="icon-btn menu-btn" id="btn-menu" aria-label="Toggle navigation" aria-controls="sidebar" aria-expanded="false">' + ui.icon('menu') + '</button>' +
          '<div class="topbar-ctx"><span class="tenant">LifePath Systems <span class="muted">· Grant performance workspace</span></span></div>' +
          '<div class="topbar-controls">' +
            '<label class="ctl"><span>Period</span><select id="sel-period" aria-label="Grant reporting period">' + periodOpts + '</select></label>' +
            '<label class="ctl role-ctl"><span>Viewing as</span><select id="sel-role" aria-label="Switch demo role">' + roleOpts + '</select></label>' +
            '<div class="bell-wrap"><button type="button" class="icon-btn" id="btn-bell" aria-haspopup="true" aria-expanded="false" aria-controls="alert-pop" aria-label="Alerts: ' + alerts.length + '">' + ui.icon('bell') + (alerts.length ? '<span class="bell-count">' + alerts.length + '</span>' : '') + '</button>' +
              '<div class="popover" id="alert-pop" hidden><div class="popover-head">Alerts <span class="muted">as of ' + U.fmtDate(GT.DEMO_TODAY) + '</span></div><ul role="list">' +
                (alerts.length ? alerts.slice(0, 10).map((a) => '<li class="alert-item lvl-' + a.level + '"><a href="' + a.href + '">' + ui.icon(a.level === 'danger' ? 'alert' : 'info') + '<span>' + esc(a.text) + '</span></a></li>').join('') : '<li class="muted pad">No alerts.</li>') +
              '</ul><a class="popover-foot" href="#/compliance">Open compliance calendar</a></div></div>' +
            '<div class="user-chip"><span class="avatar" aria-hidden="true">' + esc(u.name.split(' ').map((x) => x[0]).join('').slice(0, 2)) + '</span><span class="user-meta"><strong>' + esc(u.name) + '</strong><small>' + esc(S.roleName(u.role)) + ' · ' + esc(u.org) + '</small></span><button type="button" class="btn btn-ghost btn-sm" id="btn-signout">Sign out</button></div>' +
          '</div>' +
        '</header>' +
        '<main id="main" tabindex="-1"></main>' +
        '<footer class="app-footer" role="contentinfo"><div><strong>GrantTrack</strong> by XL Eagle LLC · Prepared for LifePath Systems - ADMIN-2027-RFP-002 · Demonstration build</div><div>' + ui.sampleBadge() + ' <a href="#/accessibility">Accessibility statement</a></div></footer>' +
      '</div></div>' +
      '<div id="toast-region" class="toast-region" role="status" aria-live="polite"></div>';
  };

  // ---------- page header ----------
  ui.pageHead = function (title, sub, actions, crumbs) {
    return '<div class="page-head">' +
      (crumbs ? '<nav class="crumbs" aria-label="Breadcrumb"><ol>' + crumbs.map((c, i) => '<li>' + (c.href && i < crumbs.length - 1 ? '<a href="' + c.href + '">' + esc(c.label) + '</a>' : '<span aria-current="page">' + esc(c.label) + '</span>') + '</li>').join('') + '</ol></nav>' : '') +
      '<div class="page-head-row"><div><h1>' + esc(title) + '</h1>' + (sub ? '<p class="page-sub">' + sub + '</p>' : '') + '</div><div class="page-actions">' + (actions || '') + ui.sampleBadge() + '</div></div></div>';
  };

  // ---------- badges ----------
  ui.statusPill = function (key, label) {
    return '<span class="pill pill-' + key + '">' + esc(label) + '</span>';
  };
  ui.measureStatus = function (st) { return ui.statusPill(st.key, st.label); };
  ui.wfPill = function (s) {
    const k = { Draft: 'draft', 'Internal review': 'review', 'Center approval': 'approval', Submitted: 'submitted' }[s] || 'draft';
    return '<span class="pill pill-wf-' + k + '">' + esc(s) + '</span>';
  };
  ui.divTag = function (divId) {
    const d = S.division(divId);
    return '<span class="div-tag" style="--dc:' + d.color + '">' + esc(d.short || d.name) + '</span>';
  };

  // ---------- locked control ----------
  ui.lockNote = function (perm) {
    return '<span class="lock-note">' + ui.icon('lock') + 'Requires ' + esc(S.whoCan(perm)) + '</span>';
  };
  ui.btn = function (opts) {
    // {label, id, cls, perm, icon, attrs}
    const allowed = !opts.perm || S.can(opts.perm);
    const attrs = opts.attrs || '';
    if (!allowed) {
      return '<button type="button" class="btn ' + (opts.cls || '') + ' is-locked" aria-disabled="true" title="Requires ' + esc(S.whoCan(opts.perm)) + '" data-locked="' + esc(S.whoCan(opts.perm)) + '">' + ui.icon('lock') + esc(opts.label) + '</button>';
    }
    return '<button type="button" class="btn ' + (opts.cls || '') + '"' + (opts.id ? ' id="' + opts.id + '"' : '') + ' ' + attrs + '>' + (opts.icon ? ui.icon(opts.icon) : '') + esc(opts.label) + '</button>';
  };

  // ---------- KPI card ----------
  ui.kpi = function (o) {
    return '<div class="kpi' + (o.tone ? ' tone-' + o.tone : '') + '"><div class="kpi-label">' + esc(o.label) + (o.def ? ' <button type="button" class="info-btn" data-def="' + esc(o.def) + '" aria-label="How ' + esc(o.label) + ' is calculated">' + ui.icon('info') + '</button>' : '') + '</div><div class="kpi-value">' + o.value + '</div>' + (o.sub ? '<div class="kpi-sub">' + o.sub + '</div>' : '') + (o.href ? '<a class="kpi-link" href="' + o.href + '">View<span class="sr-only"> ' + esc(o.label) + '</span> ' + ui.icon('chevron') + '</a>' : '') + '</div>';
  };

  // ---------- tables ----------
  ui.table = function (cols, rows, opts) {
    opts = opts || {};
    return '<div class="table-wrap"' + (opts.maxH ? ' style="max-height:' + opts.maxH + 'px"' : '') + ' tabindex="0" role="region" aria-label="' + esc(opts.label || 'Data table') + '"><table class="tbl' + (opts.cls ? ' ' + opts.cls : '') + '">' +
      (opts.caption ? '<caption class="sr-only">' + esc(opts.caption) + '</caption>' : '') +
      '<thead><tr>' + cols.map((c) => '<th scope="col"' + (c.num ? ' class="num"' : '') + '>' + esc(c.label) + '</th>').join('') + '</tr></thead><tbody>' +
      (rows.length ? rows.map((r) => '<tr' + (opts.rowAttr ? ' ' + opts.rowAttr(r) : '') + '>' + cols.map((c) => '<td' + (c.num ? ' class="num"' : '') + '>' + (c.html ? c.html(r) : esc(typeof c.get === 'function' ? c.get(r) : r[c.key])) + '</td>').join('') + '</tr>').join('') : '<tr><td colspan="' + cols.length + '" class="empty">' + esc(opts.empty || 'No records.') + '</td></tr>') +
      '</tbody></table></div>';
  };

  // ---------- charts ----------
  ui.charts = [];
  ui.destroyCharts = function () { ui.charts.forEach((c) => { try { c.destroy(); } catch (e) { /* ignore */ } }); ui.charts = []; };
  ui.COLORS = ['#0d9488', '#6366f1', '#f59e0b', '#0ea5e9', '#ec4899', '#84cc16', '#8b5cf6', '#64748b'];
  // Map legacy saturated colors used by individual views onto the v2 chart palette.
  const COLOR_MAP = { '#0f766e': '#0d9488', '#1e3a8a': '#6366f1', '#c2410c': '#f59e0b', '#6d28d9': '#8b5cf6', '#d97706': '#fdb022', '#b45309': '#fdb022', '#dc2626': '#f97066', '#b91c1c': '#f04438', '#64748b': '#98a2b3', '#0f172a': '#101828' };
  function remap(c) { if (typeof c === 'string') return COLOR_MAP[c.toLowerCase()] || c; if (Array.isArray(c)) return c.map(remap); return c; }
  // A chart figure with an accessible name, a text summary and a data-table alternative.
  ui.chartFig = function (id, title, summary, tableCols, tableRows, height) {
    return '<figure class="chart-fig" aria-labelledby="' + id + '-t"><figcaption id="' + id + '-t" class="chart-title">' + esc(title) + '</figcaption>' +
      '<div class="chart-wrap" style="height:' + (height || 260) + 'px"><canvas id="' + id + '" role="img" aria-label="' + esc(title + '. ' + summary) + '"></canvas></div>' +
      '<details class="data-alt"><summary>View data table<span class="sr-only"> for ' + esc(title) + '</span></summary>' + ui.table(tableCols, tableRows, { label: title + ' data', caption: title }) + '</details></figure>';
  };
  let chartDefaultsSet = false;
  function setChartDefaults() {
    if (chartDefaultsSet || !window.Chart) return;
    chartDefaultsSet = true;
    Chart.defaults.font.family = '"Inter", -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
    Chart.defaults.font.size = 12;
    Chart.defaults.color = '#667085';
    Chart.defaults.borderColor = '#eaecf0';
  }
  function legendLabels(chart) {
    const items = Chart.defaults.plugins.legend.labels.generateLabels(chart);
    items.forEach((it) => {
      const ds = chart.data.datasets[it.datasetIndex] || {};
      const isLine = (ds.type || chart.config.type) === 'line';
      let col = Array.isArray(ds.backgroundColor) ? (ds.legendColor || ds.backgroundColor.find((c) => c === '#0d9488') || ds.backgroundColor[0]) : (isLine ? ds.borderColor : ds.backgroundColor);
      if (ds.legendColor) col = ds.legendColor;
      it.fillStyle = col; it.strokeStyle = col; it.lineWidth = isLine ? 2 : 0;
      it.pointStyle = isLine && ds.borderDash ? 'dash' : (isLine ? 'line' : 'rectRounded');
      if (it.pointStyle === 'dash') { it.pointStyle = 'line'; it.lineDash = [4, 3]; }
    });
    return items;
  }
  ui.makeChart = function (id, config) {
    const el = document.getElementById(id);
    if (!el || !window.Chart) return null;
    setChartDefaults();
    const isDough = config.type === 'doughnut' || config.type === 'pie';
    // Normalize dataset styling: crisp 2px lines, no point markers, rounded bars, refined palette.
    (config.data.datasets || []).forEach((ds) => {
      ds.borderColor = remap(ds.borderColor);
      ds.backgroundColor = remap(ds.backgroundColor);
      if (ds.legendColor) ds.legendColor = remap(ds.legendColor);
      const type = ds.type || config.type;
      if (type === 'line') {
        if (!Array.isArray(ds.pointRadius)) ds.pointRadius = 0;
        ds.pointHoverRadius = 4;
        ds.pointHitRadius = 8;
        ds.pointBackgroundColor = ds.borderColor;
        ds.pointBorderColor = '#fff';
        ds.pointBorderWidth = 1.5;
        if (ds.borderWidth === undefined) ds.borderWidth = 2;
        if (ds.borderDash) ds.borderWidth = Math.min(ds.borderWidth, 1.5);
        if (!ds.stepped) { ds.cubicInterpolationMode = 'monotone'; ds.tension = 0; }
        if (ds.fill && typeof ds.backgroundColor === 'string' && /^#/.test(ds.borderColor || '')) ds.backgroundColor = hexA(ds.borderColor, 0.08);
      } else if (type === 'bar') {
        if (ds.borderRadius === undefined || ds.borderRadius < 4) ds.borderRadius = 4;
        ds.borderSkipped = false;
      }
    });
    const base = {
      responsive: true, maintainAspectRatio: false, animation: { duration: 400 },
      interaction: { mode: 'index', intersect: false },
      layout: { padding: { top: 4, right: 4 } },
      plugins: {
        legend: { position: 'top', align: 'end', labels: { usePointStyle: true, boxWidth: 8, boxHeight: 8, padding: 16, color: '#475467', font: { size: 12, weight: '500' }, generateLabels: isDough ? undefined : legendLabels } },
        tooltip: { backgroundColor: '#ffffff', titleColor: '#101828', bodyColor: '#344054', borderColor: '#e4e7ec', borderWidth: 1, padding: 12, cornerRadius: 8, boxPadding: 6, usePointStyle: true, titleFont: { weight: '600', size: 12.5 }, bodyFont: { size: 12.5 }, caretSize: 6 }
      },
      scales: isDough ? undefined : {
        x: { grid: { display: false }, border: { display: true, color: '#e4e7ec' }, ticks: { color: '#667085', font: { size: 11.5 }, maxRotation: 0, autoSkip: true, autoSkipPadding: 16, padding: 6 } },
        y: { grid: { color: '#f2f4f7', drawTicks: false }, border: { display: false }, ticks: { color: '#667085', font: { size: 11.5 }, padding: 10, maxTicksLimit: 6 }, beginAtZero: false }
      }
    };
    if ((config.data.labels || []).length <= 8) base.scales && (base.scales.x.ticks.autoSkip = false);
    config.options = deepMerge(base, config.options || {});
    const c = new Chart(el, config);
    ui.charts.push(c);
    return c;
  };
  function hexA(hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function deepMerge(a, b) {
    const out = Array.isArray(a) ? a.slice() : Object.assign({}, a);
    Object.keys(b).forEach((k) => {
      if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a && typeof a[k] === 'object' && a[k]) out[k] = deepMerge(a[k], b[k]);
      else out[k] = b[k];
    });
    return out;
  }

  // ---------- toast ----------
  ui.toast = function (msg, kind) {
    const r = document.getElementById('toast-region');
    if (!r) return;
    const t = document.createElement('div');
    t.className = 'toast toast-' + (kind || 'ok');
    t.innerHTML = ui.icon(kind === 'error' ? 'alert' : 'check') + '<span>' + esc(msg) + '</span>';
    r.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3800);
  };

  // ---------- modal dialog (focus-trapped) ----------
  ui.modal = function (opts) {
    // opts: {title, body (html), actions: [{label, cls, onClick(close, root) -> false keeps open}], wide}
    const prev = document.activeElement;
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    const id = 'dlg-' + Date.now();
    wrap.innerHTML = '<div class="modal' + (opts.wide ? ' modal-wide' : '') + '" role="dialog" aria-modal="true" aria-labelledby="' + id + '-t"><div class="modal-head"><h2 id="' + id + '-t">' + esc(opts.title) + '</h2><button type="button" class="icon-btn" data-close aria-label="Close dialog">' + ui.icon('x') + '</button></div><div class="modal-body">' + opts.body + '</div><div class="modal-foot">' +
      (opts.actions || []).map((a, i) => '<button type="button" class="btn ' + (a.cls || '') + '" data-act="' + i + '">' + esc(a.label) + '</button>').join('') + '</div></div>';
    document.body.appendChild(wrap);
    const dlg = wrap.querySelector('.modal');
    const close = () => { wrap.remove(); document.removeEventListener('keydown', onKey, true); if (prev && prev.focus) prev.focus(); };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') {
        const f = dlg.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        const list = Array.prototype.filter.call(f, (x) => !x.disabled && x.offsetParent !== null);
        if (!list.length) return;
        const first = list[0], last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey, true);
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap || e.target.closest('[data-close]')) close();
      const b = e.target.closest('[data-act]');
      if (b) {
        const a = opts.actions[+b.dataset.act];
        const keep = a.onClick ? a.onClick(close, dlg) : undefined;
        if (keep !== false) close();
      }
    });
    setTimeout(() => {
      const f = dlg.querySelector('input, select, textarea') || dlg.querySelector('[data-act]');
      if (f) f.focus();
    }, 30);
    if (opts.onOpen) opts.onOpen(dlg);
    return { close, root: dlg };
  };

  ui.defPopover = function (text) {
    ui.modal({ title: 'How this number is calculated', body: '<p class="def-text">' + esc(text) + '</p><p class="muted small">Definitions are versioned with the grant data dictionary and appear verbatim on every generated report so results are reproducible.</p>', actions: [{ label: 'Close', cls: 'btn-primary' }] });
  };

  ui.tabs = function (id, tabs, active) {
    return '<div class="tabs" role="tablist" aria-label="' + esc(id) + '">' + tabs.map((t) => '<a role="tab" class="tab' + (t.id === active ? ' active' : '') + '" aria-selected="' + (t.id === active) + '" href="' + t.href + '"' + (t.id === active ? ' aria-current="page"' : '') + '>' + esc(t.label) + (t.count !== undefined ? ' <span class="tab-count">' + t.count + '</span>' : '') + '</a>').join('') + '</div>';
  };

  ui.restricted = function (perm) {
    return ui.pageHead('Access restricted', '') + '<div class="card empty-state">' + ui.icon('lock', 'big') + '<h2>This area requires a different role</h2><p>Your current role (' + esc(S.roleName(S.role())) + ') does not include the permission <strong>' + esc((GT.PERMISSIONS.find((p) => p.id === perm) || {}).label || perm) + '</strong>.</p><p>Allowed roles: ' + esc(S.whoCan(perm)) + '. Use the <em>Viewing as</em> role selector in the top bar to switch.</p></div>';
  };

  ui.grantOptions = function (selected, includeAll) {
    return (includeAll ? '<option value="all"' + (selected === 'all' ? ' selected' : '') + '>All visible grants</option>' : '') +
      S.visibleGrants().map((g) => '<option value="' + g.id + '"' + (g.id === selected ? ' selected' : '') + '>' + esc(g.code + ' - ' + g.name) + '</option>').join('');
  };
})();
