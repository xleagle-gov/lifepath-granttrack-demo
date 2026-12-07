/* GrantTrack demo - state, permissions, audit and calculation engine */
(function () {
  'use strict';
  const GT = window.GT;
  const U = GT.util;
  const KEY = 'granttrack.demo.v3d';

  const S = (GT.store = {});
  let state = null;

  S.load = function () {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === 3) { state = parsed; return state; }
      }
    } catch (e) { /* fall through to seed */ }
    state = GT.seed();
    state.session = null;
    state.ui = { period: 'l12' };
    S.save();
    return state;
  };
  S.save = function () {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('localStorage unavailable', e); }
  };
  S.reset = function () {
    const session = state && state.session;
    const ui = state && state.ui;
    state = GT.seed();
    state.session = session;
    state.ui = ui || { period: 'l12' };
    S.save();
    if (session) S.audit('Reset', 'Demo data', 'all', '', '', '', 'Sample dataset restored to original state');
  };
  S.get = function () { return state; };

  // ---------------- session & permissions ----------------
  S.user = function () {
    if (!state.session) return null;
    return state.users.find((u) => u.id === state.session.userId) || null;
  };
  S.role = function () { const u = S.user(); return u ? u.role : null; };
  S.userName = function (id) { const u = state.users.find((x) => x.id === id); return u ? u.name : id || '-'; };
  S.userOrg = function (id) { const u = state.users.find((x) => x.id === id); return u ? u.org : ''; };
  S.roleName = function (r) { const x = GT.ROLES.find((y) => y.id === r); return x ? x.name : r; };

  // Permission matrix - the single source of truth for what each role can see and do.
  GT.PERMISSIONS = [
    { id: 'dashboard.view', label: 'View dashboards', group: 'Dashboards & reporting', roles: ['PS', 'GM', 'EX', 'CA', 'SA'] },
    { id: 'grants.viewAll', label: 'View all grants (otherwise assigned grants only)', group: 'Dashboards & reporting', roles: ['GM', 'EX', 'CA', 'SA'] },
    { id: 'reports.view', label: 'Run standard and ad hoc reports', group: 'Dashboards & reporting', roles: ['PS', 'GM', 'EX', 'CA', 'SA'] },
    { id: 'reports.schedule', label: 'Manage scheduled reports', group: 'Dashboards & reporting', roles: ['GM', 'EX', 'SA'] },
    { id: 'data.enter', label: 'Enter data records', group: 'Data collection', roles: ['PS', 'GM'] },
    { id: 'data.import', label: 'Import data (CSV)', group: 'Data collection', roles: ['GM', 'SA'] },
    { id: 'data.correct', label: 'Correct records / resolve exceptions (reason required)', group: 'Data collection', roles: ['PS', 'GM'] },
    { id: 'forms.build', label: 'Configure forms, fields and validation rules', group: 'Data collection', roles: ['GM', 'SA'] },
    { id: 'perf.manage', label: 'Edit targets, milestones, variance explanations, corrective actions', group: 'Performance monitoring', roles: ['GM'] },
    { id: 'eval.edit', label: 'Edit logic models and evaluation plans', group: 'Performance monitoring', roles: ['GM'] },
    { id: 'wf.draft', label: 'Create drafts and send for internal review', group: 'Compliance workflow', roles: ['PS', 'GM'] },
    { id: 'wf.review', label: 'Complete internal review and route to Center approval', group: 'Compliance workflow', roles: ['GM'] },
    { id: 'wf.authorize', label: 'Authorize official submission / certification', group: 'Compliance workflow', roles: ['CA'] },
    { id: 'audit.view', label: 'View audit trail', group: 'Administration', roles: ['GM', 'EX', 'CA', 'SA'] },
    { id: 'admin.view', label: 'View administration settings and data dictionaries', group: 'Administration', roles: ['GM', 'EX', 'CA', 'SA'] },
    { id: 'admin.edit', label: 'Manage users, roles, periods, integrations, security', group: 'Administration', roles: ['SA'] },
    { id: 'export.all', label: 'Export all Center data (transition bundle)', group: 'Administration', roles: ['CA', 'SA'] }
  ];
  S.can = function (perm) {
    const r = S.role();
    const p = GT.PERMISSIONS.find((x) => x.id === perm);
    return !!(r && p && p.roles.indexOf(r) >= 0);
  };
  S.whoCan = function (perm) {
    const p = GT.PERMISSIONS.find((x) => x.id === perm);
    return p ? p.roles.map(S.roleName).join(' or ') : '';
  };

  S.signIn = function (userId, how) {
    state.session = { userId, at: U.nowTs(), mfa: false, demoAccess: true, lastActive: Date.now() };
    const u = S.user();
    u.lastLogin = U.nowTs();
    S.audit('Sign in', 'Session', userId, '', '', '', how === 'auto' ? 'Evaluator demo access (automatic entry). Production: SSO with enforced MFA' : 'Evaluator demo access (password). Production: SSO with enforced MFA');
  };
  S.signOut = function (reason) {
    if (state.session) S.audit('Sign out', 'Session', state.session.userId, '', '', '', reason || 'User signed out');
    state.session = null;
    S.save();
  };

  // ---------------- audit ----------------
  S.audit = function (action, entity, entityId, field, oldV, newV, detail) {
    const u = S.user();
    state.audit.unshift({
      id: 'A' + (state.audit.length + 1) + '-' + Date.now().toString(36),
      ts: U.nowTs(), user: u ? u.id : 'system', role: u ? u.role : '',
      action, entity, entityId: entityId || '', field: field || '',
      old: oldV === undefined || oldV === null ? '' : String(oldV),
      new: newV === undefined || newV === null ? '' : String(newV),
      detail: detail || ''
    });
    S.save();
  };

  // ---------------- scoping ----------------
  S.visibleGrants = function () {
    const u = S.user();
    if (!u) return [];
    if (S.can('grants.viewAll') || u.grants === 'all') return state.grants.slice();
    return state.grants.filter((g) => u.grants.indexOf(g.id) >= 0);
  };
  S.grant = function (id) { return state.grants.find((g) => g.id === id); };
  S.division = function (id) { return GT.DIVISIONS.find((d) => d.id === id); };
  S.measuresFor = function (grantId) { return state.measures.filter((m) => m.grantId === grantId); };
  S.measure = function (id) { return state.measures.find((m) => m.id === id); };
  S.form = function (id) { return state.forms.find((f) => f.id === id); };

  // ---------------- periods ----------------
  GT.PERIODS = [
    { id: 'fy27', label: 'FY2027 YTD (Sep-Nov 2026)', from: '2026-09', to: '2026-11' },
    { id: 'fy26', label: 'FY2026 (Sep 2025-Aug 2026)', from: '2025-09', to: '2026-08' },
    { id: 'fy25', label: 'FY2025 (Jan-Aug 2025, partial)', from: '2025-01', to: '2025-08' },
    { id: 'l12', label: 'Last 12 months (Dec 2025-Nov 2026)', from: '2025-12', to: '2026-11' },
    { id: 'all', label: 'All history (Jan 2025-Nov 2026)', from: '2025-01', to: '2026-11' }
  ];
  S.period = function () {
    return GT.PERIODS.find((p) => p.id === (state.ui && state.ui.period)) || GT.PERIODS[0];
  };
  S.periodMonths = function (p) { p = p || S.period(); return U.monthRange(p.from, p.to); };
  S.setPeriod = function (id) { state.ui.period = id; S.save(); };

  // ---------------- measure math ----------------
  // Aggregation rules are shown verbatim in "How this number is calculated" panels.
  S.aggregate = function (m, months) {
    const vals = [], tg = [];
    let expected = 0;
    months.forEach((ym) => {
      if (!(ym in m.data)) return;
      expected++;
      const v = m.data[ym];
      if (v !== null && v !== undefined) { vals.push(v); tg.push(m.targets[ym]); }
    });
    if (!vals.length) return { actual: null, target: expected ? (m.agg === 'sum' ? null : m.target) : null, n: 0, expected };
    let actual, target;
    if (m.agg === 'sum') {
      actual = vals.reduce((a, b) => a + b, 0);
      target = tg.reduce((a, b) => a + b, 0);
    } else {
      actual = vals.reduce((a, b) => a + b, 0) / vals.length;
      target = tg.reduce((a, b) => a + b, 0) / tg.length;
    }
    return { actual: U.round(actual, m.decimals === 0 && m.agg === 'sum' ? 0 : 1), target: U.round(target, 1), n: vals.length, expected };
  };
  S.favorable = function (m, actual, target) {
    if (actual === null || actual === undefined || !target) return null;
    return m.direction === 'up' ? ((actual - target) / target) * 100 : ((target - actual) / target) * 100;
  };
  S.status = function (m, actual, target) {
    const f = S.favorable(m, actual, target);
    if (f === null) return { key: 'nodata', label: 'No data' };
    if (f >= 0) return { key: 'met', label: 'On target' };
    if (f >= -state.settings.varianceThreshold / 2) return { key: 'near', label: 'Near target' };
    return { key: 'below', label: 'Below target' };
  };
  S.aggRule = function (m) {
    return m.agg === 'sum'
      ? 'Period value = SUM of monthly values; period target = SUM of monthly targets.'
      : 'Period value = MEAN of reported monthly values; period target = MEAN of monthly targets. Months with no reported value are excluded and flagged as incomplete.';
  };

  // All monthly variances beyond threshold (unfavorable) for visible grants.
  S.variances = function (months, grantIds) {
    const thr = state.settings.varianceThreshold;
    const out = [];
    state.measures.forEach((m) => {
      if (grantIds && grantIds.indexOf(m.grantId) < 0) return;
      months.forEach((ym) => {
        if (!(ym in m.data)) return;
        const a = m.data[ym], t = m.targets[ym];
        if (a === null) return;
        const f = S.favorable(m, a, t);
        if (f < -thr) {
          const ex = state.varianceExplanations[m.id + '|' + ym];
          out.push({ key: m.id + '|' + ym, measure: m, grantId: m.grantId, ym, actual: a, target: t, fav: f, explanation: ex || null });
        }
      });
    });
    return out.sort((a, b) => (a.ym < b.ym ? 1 : a.ym > b.ym ? -1 : a.fav - b.fav));
  };

  S.completeness = function (months, grantIds) {
    let exp = 0, got = 0;
    state.measures.forEach((m) => {
      if (grantIds && grantIds.indexOf(m.grantId) < 0) return;
      months.forEach((ym) => {
        if (!(ym in m.data)) return;
        exp++;
        if (m.data[ym] !== null) got++;
      });
    });
    return { expected: exp, reported: got, pct: exp ? (got / exp) * 100 : 100 };
  };

  S.onTarget = function (months, grantIds) {
    let met = 0, total = 0;
    state.measures.forEach((m) => {
      if (grantIds && grantIds.indexOf(m.grantId) < 0) return;
      const ag = S.aggregate(m, months);
      if (ag.actual === null) return;
      total++;
      if (S.status(m, ag.actual, ag.target).key === 'met') met++;
    });
    return { met, total, pct: total ? (met / total) * 100 : 0 };
  };

  // ---------------- compliance ----------------
  GT.WF = ['Draft', 'Internal review', 'Center approval', 'Submitted'];
  S.reqState = function (r) {
    const days = U.daysBetween(GT.DEMO_TODAY, r.due);
    if (r.status === 'Submitted') {
      const late = r.submitted && r.submitted > r.due;
      return { key: late ? 'late' : 'done', label: late ? 'Submitted late' : 'Submitted', days };
    }
    if (days < 0) return { key: 'overdue', label: 'Overdue ' + -days + 'd', days };
    if (days <= 14) return { key: 'soon', label: 'Due in ' + days + 'd', days };
    if (days <= 30) return { key: 'upcoming', label: 'Due in ' + days + 'd', days };
    return { key: 'future', label: 'Due ' + U.fmtDate(r.due), days };
  };
  S.alerts = function () {
    const ids = S.visibleGrants().map((g) => g.id);
    const out = [];
    state.requirements.forEach((r) => {
      if (ids.indexOf(r.grantId) < 0) return;
      const st = S.reqState(r);
      if (st.key === 'overdue') out.push({ level: 'danger', text: r.deliverable + ' is overdue (due ' + U.fmtDate(r.due) + ')', href: '#/compliance?req=' + r.id, req: r });
      else if (st.key === 'soon') out.push({ level: 'warn', text: r.deliverable + ' due ' + U.fmtDate(r.due) + ' - ' + r.status, href: '#/compliance?req=' + r.id, req: r });
      if (r.status === 'Center approval' && S.role() === 'CA') out.push({ level: 'info', text: 'Awaiting your authorization: ' + r.deliverable, href: '#/compliance?req=' + r.id, req: r });
    });
    state.correctiveActions.forEach((c) => {
      if (ids.indexOf(c.grantId) < 0 || c.status === 'Closed') return;
      if (c.due < GT.DEMO_TODAY) out.push({ level: 'danger', text: 'Corrective action ' + c.id + ' past due', href: '#/grants/' + c.grantId + '?tab=actions' });
    });
    const order = { danger: 0, info: 1, warn: 2 };
    return out.sort((a, b) => order[a.level] - order[b.level]);
  };

  S.advance = function (r, toStatus, note) {
    const from = r.status;
    r.status = toStatus;
    r.history.push({ status: toStatus, by: S.user().id, ts: U.nowTs(), note: note || '' });
    if (toStatus === 'Submitted') { r.submitted = GT.DEMO_TODAY; r.submittedBy = S.user().id; }
    S.audit(toStatus === 'Submitted' ? 'Authorize submission' : 'Workflow', 'Deliverable', r.id, 'status', from, toStatus, (note ? note + ' - ' : '') + r.deliverable);
  };

  // ---------------- validation engine ----------------
  S.isVisible = function (field, values) {
    if (!field.showIf) return true;
    return String(values[field.showIf.field] || '') === String(field.showIf.equals);
  };
  const empty = (v) => v === undefined || v === null || v === '' || v === false && false;

  S.validate = function (form, values, opts) {
    opts = opts || {};
    const issues = [];
    const add = (field, rule, msg, severity, category) => issues.push({ field, rule, msg, severity: severity || 'error', category: category || 'accuracy' });
    form.fields.forEach((f) => {
      if (!S.isVisible(f, values)) return;
      const v = values[f.key];
      if (f.required && empty(v) && f.type !== 'checkbox') { add(f.key, 'required', f.label + ' is required.', 'error', 'completeness'); return; }
      if (empty(v)) return;
      if (f.type === 'number') {
        const n = Number(v);
        if (isNaN(n)) add(f.key, 'type', f.label + ' must be a number.');
        else {
          if (f.min !== undefined && f.min !== '' && n < f.min) add(f.key, 'range', f.label + ' must be at least ' + f.min + ' (entered ' + v + ').');
          if (f.max !== undefined && f.max !== '' && n > f.max) add(f.key, 'range', f.label + ' must be at most ' + f.max + ' (entered ' + v + ').');
        }
      }
      if (f.type === 'date') {
        if (!U.parseDate(v)) add(f.key, 'type', f.label + ' must be a valid date.');
        else if (f.notFuture && v > GT.DEMO_TODAY) add(f.key, 'date', f.label + ' cannot be in the future.');
      }
      if (f.type === 'select' && f.options && f.options.indexOf(v) < 0) add(f.key, 'picklist', f.label + ': "' + v + '" is not an allowed value.');
      if (f.pattern) {
        try { if (!new RegExp(f.pattern).test(String(v))) add(f.key, 'format', f.label + ' format is invalid' + (f.help ? ' (' + f.help + ')' : '') + '.'); } catch (e) { /* bad regex in builder */ }
      }
    });
    (form.rules || []).forEach((r) => {
      const a = values[r.a], b = values[r.b];
      if (r.type === 'dateOrder' && a && b && b < a) add(r.b, 'cross-field', r.msg, 'error', 'consistency');
      if (r.type === 'dateBefore' && a && b && a > b) add(r.a, 'cross-field', r.msg, 'error', 'consistency');
      if (r.type === 'equalFields' && a && b && a !== b) add(r.a, 'cross-field', r.msg, 'warning', 'consistency');
      if (r.type === 'maxDaysRequire' && a && b && U.daysBetween(a, b) > r.days && empty(values[r.require])) add(r.require, 'cross-field', r.msg, 'error', 'consistency');
      if (r.type === 'maxDaysWarn' && a && b && U.daysBetween(a, b) > r.days) add(r.b, 'cross-field', r.msg, 'warning', 'consistency');
      if (r.type === 'requireIf' && String(values[r.when] || '') === r.equals && empty(values[r.field])) add(r.field, 'cross-field', r.msg, 'error', 'completeness');
    });
    // duplicate detection
    if (form.duplicateKey && form.duplicateKey.length && opts.records) {
      const key = form.duplicateKey.map((k) => String(values[k] || '')).join('|');
      if (form.duplicateKey.every((k) => !empty(values[k]))) {
        const dup = opts.records.find((r) => r.formId === form.id && !r.voided && r.id !== opts.selfId && form.duplicateKey.map((k) => String(r.values[k] || '')).join('|') === key);
        if (dup) add(form.duplicateKey[0], 'duplicate', 'Possible duplicate of ' + dup.id + ' (same ' + form.duplicateKey.map((k) => fieldLabel(form, k)).join(' + ') + ').', 'error', 'consistency');
      }
    }
    return issues;
  };
  function fieldLabel(form, key) { const f = form.fields.find((x) => x.key === key); return f ? f.label : key; }
  S.fieldLabel = fieldLabel;

  // ---------------- data quality ----------------
  S.recordIssues = function (rec) {
    const form = S.form(rec.formId);
    if (!form || rec.voided) return [];
    const issues = S.validate(form, rec.values, { records: state.records, selfId: rec.id });
    const lag = U.daysBetween(rec.values[form.timelinessField || 'service_date'], rec.createdAt.slice(0, 10));
    if (lag !== null && lag > (form.timelinessDays || 5)) issues.push({ field: 'createdAt', rule: 'timeliness', msg: 'Entered ' + lag + ' days after ' + (form.timelinessField ? S.fieldLabel(form, form.timelinessField).toLowerCase() : 'service') + ' (standard: ' + form.timelinessDays + ' days).', severity: 'warning', category: 'timeliness' });
    return issues;
  };
  // Duplicate check only flags the later record of a pair (the earliest is the presumed original).
  S.quality = function (grantIds) {
    const recs = state.records.filter((r) => (!grantIds || grantIds.indexOf(r.grantId) >= 0));
    const active = recs.filter((r) => !r.voided);
    const seenKey = {};
    const exceptions = [];
    let reqFields = 0, filled = 0, accFail = 0, late = 0, consFail = 0;
    active.forEach((r) => {
      const form = S.form(r.formId);
      form.fields.forEach((f) => {
        if (!f.required || !S.isVisible(f, r.values) || f.type === 'checkbox') return;
        reqFields++;
        if (!empty(r.values[f.key])) filled++;
      });
      let issues = S.recordIssues(r);
      // duplicates: only flag records after the first occurrence
      const key = r.formId + '|' + form.duplicateKey.map((k) => String(r.values[k] || '')).join('|');
      issues = issues.filter((i) => i.rule !== 'duplicate');
      if (seenKey[key]) issues.push({ field: form.duplicateKey[0], rule: 'duplicate', msg: 'Duplicate of ' + seenKey[key] + ' (same ' + form.duplicateKey.map((k) => fieldLabel(form, k)).join(' + ') + ').', severity: 'error', category: 'consistency', dupOf: seenKey[key] });
      else seenKey[key] = r.id;
      if (issues.some((i) => i.category === 'accuracy')) accFail++;
      if (issues.some((i) => i.category === 'timeliness')) late++;
      if (issues.some((i) => i.category === 'consistency')) consFail++;
      issues.forEach((i) => exceptions.push({ rec: r, form, issue: i, acknowledged: !!(r.ack && r.ack[i.rule + ':' + i.field]) }));
    });
    const n = active.length || 1;
    const completeness = reqFields ? (filled / reqFields) * 100 : 100;
    const accuracy = 100 - (accFail / n) * 100;
    const timeliness = 100 - (late / n) * 100;
    const consistency = 100 - (consFail / n) * 100;
    const measureCompl = S.completeness(S.periodMonths(GT.PERIODS[0]), grantIds).pct;
    const score = completeness * 0.3 + accuracy * 0.3 + timeliness * 0.2 + consistency * 0.2;
    const corrections = [];
    recs.forEach((r) => r.corrections.forEach((c) => corrections.push(Object.assign({ rec: r }, c))));
    corrections.sort((a, b) => (a.ts < b.ts ? 1 : -1));
    return {
      records: active.length, voided: recs.length - active.length,
      completeness, accuracy, timeliness, consistency, measureCompl, score,
      exceptions, openExceptions: exceptions.filter((e) => !e.acknowledged), corrections
    };
  };
  S.QUALITY_DEFS = {
    completeness: 'Required fields populated / required fields applicable (conditional fields counted only when shown). Weight 30%.',
    accuracy: '% of active records passing all field-level rules (type, range, picklist, format, future date). Weight 30%.',
    timeliness: '% of active records entered within the form\'s timeliness standard (days from service date to entry). Weight 20%.',
    consistency: '% of active records passing cross-field rules and duplicate detection. Weight 20%.',
    score: 'Overall score = 0.30 x Completeness + 0.30 x Accuracy + 0.20 x Timeliness + 0.20 x Consistency.',
    measureCompl: 'Monthly measure values reported / monthly measure values expected (current FY to date).'
  };

  S.correctRecord = function (rec, changes, reason) {
    Object.keys(changes).forEach((k) => {
      const old = rec.values[k];
      if (String(old === undefined ? '' : old) === String(changes[k])) return;
      rec.values[k] = changes[k];
      rec.corrections.push({ ts: U.nowTs(), by: S.user().id, field: k, old: old === undefined ? '' : old, new: changes[k], reason });
      S.audit('Correct', 'Record', rec.id, k, old, changes[k], reason);
    });
    rec.updatedAt = U.nowTs();
    S.save();
  };
})();
