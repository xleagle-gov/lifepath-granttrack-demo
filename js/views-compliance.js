/* GrantTrack demo - compliance calendar & approval workflow, reports, evaluation */
(function () {
  'use strict';
  const GT = window.GT;
  const U = GT.util, S = GT.store, ui = GT.ui, esc = U.esc;
  const V = GT.views;

  // =============== COMPLIANCE ===============
  V.compliance = {
    render: function (p) {
      const q = p.q || {};
      const st = S.get();
      const view = q.view || 'calendar';
      const vis = S.visibleGrants().map((g) => g.id);
      const gSel = q.grant && vis.indexOf(q.grant) >= 0 ? q.grant : 'all';
      let reqs = st.requirements.filter((r) => vis.indexOf(r.grantId) >= 0 && (gSel === 'all' || r.grantId === gSel));
      const counts = {
        overdue: reqs.filter((r) => S.reqState(r).key === 'overdue').length,
        soon: reqs.filter((r) => S.reqState(r).key === 'soon').length,
        approval: reqs.filter((r) => r.status === 'Center approval').length,
        submitted: reqs.filter((r) => r.status === 'Submitted').length
      };
      if (q.filter === 'overdue') reqs = reqs.filter((r) => S.reqState(r).key === 'overdue');
      if (q.filter === 'approval') reqs = reqs.filter((r) => r.status === 'Center approval');
      const sel = q.req ? st.requirements.find((r) => r.id === q.req && vis.indexOf(r.grantId) >= 0) : null;
      const base = '#/compliance?view=' + view + (gSel !== 'all' ? '&grant=' + gSel : '');
      return ui.pageHead('Compliance calendar', 'Award conditions mapped to deliverables, data and deadlines, with a controlled review and approval workflow.',
        '<label class="ctl inline"><span>Grant</span><select id="c-grant">' + ui.grantOptions(gSel, true) + '</select></label>' +
        '<div class="seg" role="group" aria-label="View"><a class="seg-btn' + (view === 'calendar' ? ' active' : '') + '" href="#/compliance?view=calendar' + (gSel !== 'all' ? '&grant=' + gSel : '') + (q.req ? '&req=' + q.req : '') + '"' + (view === 'calendar' ? ' aria-current="true"' : '') + '>' + ui.icon('calendar') + 'Calendar</a><a class="seg-btn' + (view === 'list' ? ' active' : '') + '" href="#/compliance?view=list' + (gSel !== 'all' ? '&grant=' + gSel : '') + (q.req ? '&req=' + q.req : '') + '"' + (view === 'list' ? ' aria-current="true"' : '') + '>' + ui.icon('list') + 'List</a></div>' +
        ui.btn({ label: 'Add requirement', id: 'btn-new-req', icon: 'plus', perm: 'wf.review' })) +
        '<div class="authz-banner" role="note">' + ui.icon('shield') + '<div><strong>Center-controlled submission.</strong> Program staff and XL Eagle personnel prepare and review deliverables. Only a LifePath <strong>Center Approver</strong> can authorize an official submission, certification or funding-agency representation. The vendor never submits independently (RFP A.02, Federal Grant Compliance Support).</div></div>' +
        '<ol class="wf-legend" aria-label="Workflow stages"><li><span class="pill pill-wf-draft">Draft</span><small>Program Staff / Grant Manager</small></li><li aria-hidden="true">→</li><li><span class="pill pill-wf-review">Internal review</span><small>Grant Manager</small></li><li aria-hidden="true">→</li><li><span class="pill pill-wf-approval">Center approval</span><small>Center Approver only</small></li><li aria-hidden="true">→</li><li><span class="pill pill-wf-submitted">Submitted</span><small>Authorized & recorded</small></li></ol>' +
        '<div class="chip-row"><a class="stat-chip bad" href="' + base + '&filter=overdue">' + counts.overdue + ' overdue</a><span class="stat-chip warn">' + counts.soon + ' due in 14 days</span><a class="stat-chip info" href="' + base + '&filter=approval">' + counts.approval + ' awaiting Center approval</a><span class="stat-chip ok">' + counts.submitted + ' submitted</span>' + (q.filter ? '<a class="small" href="' + base + '">Clear filter</a>' : '') + '</div>' +
        (sel ? reqDetail(sel) : '') +
        (view === 'calendar' ? calendar(reqs, q, gSel) : listView(reqs));
    },
    mount: function (p) {
      const q = p.q || {};
      const main = document.getElementById('main');
      const gs = document.getElementById('c-grant');
      gs.addEventListener('change', () => { location.hash = '#/compliance?view=' + (q.view || 'calendar') + (gs.value !== 'all' ? '&grant=' + gs.value : ''); });
      const nb = document.getElementById('btn-new-req');
      if (nb) nb.addEventListener('click', newReqModal);
      main.addEventListener('click', (e) => {
        const t = e.target.closest('button');
        if (!t || !t.dataset.wf) return;
        const r = S.get().requirements.find((x) => x.id === t.dataset.req);
        const to = t.dataset.wf;
        if (to === 'Submitted') return authorizeModal(r);
        noteModal(r, to);
      });
      if (q.req) { const d = document.getElementById('req-detail'); if (d) d.focus(); }
    }
  };

  function reqDetail(r) {
    const g = S.grant(r.grantId);
    const s = S.reqState(r);
    const idx = GT.WF.indexOf(r.status);
    const role = S.role();
    const btns = [];
    if (r.status === 'Draft') btns.push(ui.btn({ label: 'Send to internal review', cls: 'btn-primary', perm: 'wf.draft', attrs: 'data-wf="Internal review" data-req="' + r.id + '"' }));
    if (r.status === 'Internal review') {
      btns.push(ui.btn({ label: 'Return to draft', perm: 'wf.review', attrs: 'data-wf="Draft" data-req="' + r.id + '"' }));
      btns.push(ui.btn({ label: 'Complete review - route to Center approval', cls: 'btn-primary', perm: 'wf.review', attrs: 'data-wf="Center approval" data-req="' + r.id + '"' }));
    }
    if (r.status === 'Center approval') {
      btns.push(ui.btn({ label: 'Return for revision', perm: 'wf.authorize', attrs: 'data-wf="Internal review" data-req="' + r.id + '"' }));
      btns.push(ui.btn({ label: 'Authorize official submission', cls: 'btn-primary', icon: 'shield', perm: 'wf.authorize', attrs: 'data-wf="Submitted" data-req="' + r.id + '"' }));
    }
    const measures = S.measuresFor(r.grantId);
    return '<section class="card req-detail" id="req-detail" tabindex="-1" aria-labelledby="rd-h"><div class="rd-head"><div><div class="muted small">' + ui.divTag(g.division) + ' ' + esc(g.code) + ' · ' + esc(r.id) + ' · ' + esc(r.type) + ' · ' + esc(r.freq) + '</div><h2 class="h2" id="rd-h">' + esc(r.deliverable) + '</h2></div><div class="rd-status">' + ui.wfPill(r.status) + ' ' + ui.statusPill(s.key, s.label) + '<a class="icon-btn" href="#/compliance?view=calendar" aria-label="Close detail">' + ui.icon('x') + '</a></div></div>' +
      '<ol class="stepper" aria-label="Workflow progress">' + GT.WF.map((w, i) => '<li class="' + (i < idx ? 'done' : i === idx ? 'cur' : '') + '"' + (i === idx ? ' aria-current="step"' : '') + '><span class="dot">' + (i < idx || r.status === 'Submitted' ? ui.icon('check') : i + 1) + '</span><span class="st-l">' + esc(w) + '</span><span class="st-who">' + ['Program Staff / Grant Manager', 'Grant Manager', 'Center Approver only', 'Recorded'][i] + '</span></li>').join('') + '</ol>' +
      '<div class="grid-2 rd-grid"><div><dl class="facts"><dt>Award condition</dt><dd>' + esc(r.condition) + '</dd><dt>Citation</dt><dd>' + esc(r.citation) + '</dd><dt>Data & sources</dt><dd>' + esc(r.dataSources) + '</dd><dt>Due date</dt><dd>' + U.fmtDate(r.due) + '</dd><dt>Owner</dt><dd>' + esc(S.userName(r.owner)) + ' <span class="muted small">(' + esc(S.userOrg(r.owner)) + ')</span></dd><dt>Template version</dt><dd>v' + r.version + ' · <a href="#/reports/' + (r.type === 'Performance report' ? 'quarterly?grant=' + r.grantId : 'monthly') + '">Generated draft from Reports</a></dd>' + (r.submitted ? '<dt>Submitted</dt><dd>' + U.fmtDate(r.submitted) + ' - authorized by ' + esc(S.userName(r.submittedBy)) + (r.confirmation ? ' · Confirmation ' + esc(r.confirmation) : '') + '</dd>' : '') + '</dl>' +
        (/Financial|Local Match|certif/i.test(r.type + r.deliverable) ? '<div class="callout warn">' + ui.icon('alert') + '<div>Financial reports and certifications are prepared and certified by Center finance. GrantTrack supplies supporting performance data only; the vendor does not certify expenditures.</div></div>' : '') +
        '<div class="rd-actions">' + (btns.length ? btns.join('') : '<span class="muted small">' + (r.status === 'Submitted' ? 'Submission recorded. No further workflow actions.' : '') + '</span>') + '</div>' +
        (r.status === 'Center approval' && role !== 'CA' ? '<p class="small lock-explain">' + ui.icon('lock') + ' Awaiting a Center Approver. Your role (' + esc(S.roleName(role)) + ') cannot authorize official submissions.</p>' : '') +
      '</div><div><h3 class="h4">Workflow history</h3><ol class="timeline">' + r.history.slice().reverse().map((h) => '<li><span class="tl-dot"></span><div><strong>' + esc(h.status) + '</strong> · ' + esc(S.userName(h.by)) + ' <span class="muted small">(' + esc(S.roleName((S.get().users.find((u) => u.id === h.by) || {}).role)) + ')</span><div class="muted small">' + U.fmtTs(h.ts) + '</div>' + (h.note ? '<div class="small">' + esc(h.note) + '</div>' : '') + '</div></li>').join('') + '</ol>' +
        '<h3 class="h4">Linked measures</h3><ul class="linked" role="list">' + measures.map((m) => { const a = S.aggregate(m, S.periodMonths()); return '<li>' + esc(m.name) + ' ' + ui.measureStatus(S.status(m, a.actual, a.target)) + '</li>'; }).join('') + '</ul></div></div></section>';
  }

  function calendar(reqs, q, gSel) {
    const month = q.month || GT.DEMO_TODAY.slice(0, 7);
    const [y, m] = month.split('-').map(Number);
    const first = new Date(Date.UTC(y, m - 1, 1));
    const startDow = first.getUTCDay();
    const daysIn = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const prev = m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0');
    const next = m === 12 ? (y + 1) + '-01' : y + '-' + String(m + 1).padStart(2, '0');
    const base = '#/compliance?view=calendar' + (gSel !== 'all' ? '&grant=' + gSel : '') + (q.filter ? '&filter=' + q.filter : '');
    let cells = '';
    for (let i = 0; i < startDow; i++) cells += '<div class="cal-cell empty" aria-hidden="true"></div>';
    for (let d = 1; d <= daysIn; d++) {
      const iso = month + '-' + String(d).padStart(2, '0');
      const items = reqs.filter((r) => r.due === iso);
      const ms = S.get().milestones.filter((x) => x.due === iso && S.visibleGrants().some((g) => g.id === x.grantId) && (gSel === 'all' || x.grantId === gSel));
      cells += '<div class="cal-cell' + (iso === GT.DEMO_TODAY ? ' today' : '') + '"><div class="cal-day">' + (iso === GT.DEMO_TODAY ? '<span class="sr-only">Today, </span>' : '') + d + '</div>' +
        items.map((r) => { const s = S.reqState(r); return '<a class="cal-item st-' + s.key + '" href="' + base + '&month=' + month + '&req=' + r.id + '" title="' + esc(r.deliverable) + '"><span class="cal-code">' + esc(S.grant(r.grantId).code) + '</span> ' + esc(r.deliverable) + '<span class="sr-only"> - ' + esc(r.status) + ', ' + esc(s.label) + '</span></a>'; }).join('') +
        ms.map((x) => '<span class="cal-item st-milestone">◆ ' + esc(x.name) + '</span>').join('') + '</div>';
    }
    return '<section class="card cal" aria-labelledby="cal-h"><div class="cal-head"><a class="icon-btn" href="' + base + '&month=' + prev + '" aria-label="Previous month">' + ui.icon('chevron', 'flip') + '</a><h2 class="h3" id="cal-h">' + U.MONTHS_LONG[m - 1] + ' ' + y + '</h2><a class="icon-btn" href="' + base + '&month=' + next + '" aria-label="Next month">' + ui.icon('chevron') + '</a><a class="btn btn-ghost btn-sm" href="' + base + '">Today</a>' +
      '<div class="cal-legend"><span class="lg st-overdue">Overdue</span><span class="lg st-soon">Due ≤14d</span><span class="lg st-upcoming">Upcoming</span><span class="lg st-done">Submitted</span><span class="lg st-late">Submitted late</span><span class="lg st-milestone">Milestone</span></div></div>' +
      '<div class="cal-grid" role="presentation"><div class="cal-dow">Sun</div><div class="cal-dow">Mon</div><div class="cal-dow">Tue</div><div class="cal-dow">Wed</div><div class="cal-dow">Thu</div><div class="cal-dow">Fri</div><div class="cal-dow">Sat</div>' + cells + '</div></section>';
  }
  function listView(reqs) {
    return '<div class="card pad0">' + ui.table([
      { label: 'Due', html: (r) => '<span class="nowrap">' + U.fmtDate(r.due) + '</span>' },
      { label: 'Deliverable', html: (r) => '<a href="#/compliance?view=list&req=' + r.id + '">' + esc(r.deliverable) + '</a><div class="muted small">' + esc(S.grant(r.grantId).code) + ' · ' + esc(r.type) + '</div>' },
      { label: 'Award condition', html: (r) => esc(r.condition) + '<div class="muted small">' + esc(r.citation) + '</div>' },
      { label: 'Data mapped', get: (r) => r.dataSources },
      { label: 'Owner', get: (r) => S.userName(r.owner) },
      { label: 'Workflow', html: (r) => ui.wfPill(r.status) },
      { label: 'Timeliness', html: (r) => { const s = S.reqState(r); return ui.statusPill(s.key, s.label); } }
    ], reqs.slice().sort((a, b) => (a.due < b.due ? -1 : 1)), { label: 'Requirements', empty: 'No requirements match.' }) + '</div>';
  }
  function noteModal(r, to) {
    ui.modal({
      title: (to === 'Draft' || (to === 'Internal review' && r.status === 'Center approval') ? 'Return: ' : 'Advance: ') + r.deliverable,
      body: '<p>Move from <strong>' + esc(r.status) + '</strong> to <strong>' + esc(to) + '</strong>.</p><div class="field"><label for="wf-note">Comment' + (to === 'Draft' || r.status === 'Center approval' ? ' (required)' : ' (optional)') + '</label><textarea id="wf-note" rows="3"></textarea></div>',
      actions: [{ label: 'Cancel' }, { label: 'Confirm', cls: 'btn-primary', onClick: (c, root) => {
        const note = root.querySelector('#wf-note').value.trim();
        if ((to === 'Draft' || r.status === 'Center approval') && !note) { ui.toast('A comment is required when returning an item', 'error'); return false; }
        S.advance(r, to, note);
        ui.toast(r.deliverable + ' → ' + to);
        GT.app.render();
      } }]
    });
  }
  function authorizeModal(r) {
    if (!S.can('wf.authorize')) { ui.toast('Only a Center Approver can authorize submissions', 'error'); return; }
    const u = S.user();
    ui.modal({
      title: 'Authorize official submission',
      body: '<div class="callout">' + ui.icon('shield') + '<div>You are authorizing <strong>' + esc(r.deliverable) + '</strong> (' + esc(S.grant(r.grantId).awardNo) + ') for official submission to the funding agency on behalf of LifePath Systems. This written authorization is recorded in the audit trail.</div></div>' +
        '<div class="form-grid"><div class="field"><label for="az-method">Submission channel</label><select id="az-method"><option>Funding agency portal (submitted by Center)</option><option>Funding agency portal (vendor submits under this written authorization)</option><option>Email to grants officer</option></select></div><div class="field"><label for="az-conf">Confirmation / receipt number (optional)</label><input id="az-conf" placeholder="e.g., PMS-2026-118733"></div></div>' +
        '<label class="check"><input type="checkbox" id="az-attest"> I have reviewed this deliverable and its supporting data and I am authorized to approve its submission.</label>' +
        '<div class="field"><label for="az-sign">Type your full name to sign</label><input id="az-sign" placeholder="' + esc(u.name) + '" autocomplete="off"></div><p class="field-error" id="az-err" role="alert" hidden></p>',
      actions: [{ label: 'Cancel' }, { label: 'Sign & authorize', cls: 'btn-primary', onClick: (c, root) => {
        const err = root.querySelector('#az-err');
        if (!root.querySelector('#az-attest').checked) { err.textContent = 'Confirm the attestation to continue.'; err.hidden = false; return false; }
        if (root.querySelector('#az-sign').value.trim().toLowerCase() !== u.name.toLowerCase()) { err.textContent = 'Signature must match your name: ' + u.name; err.hidden = false; return false; }
        r.confirmation = root.querySelector('#az-conf').value.trim();
        S.advance(r, 'Submitted', 'Written authorization e-signed by ' + u.name + ' · ' + root.querySelector('#az-method').value + (r.confirmation ? ' · Conf. ' + r.confirmation : ''));
        ui.toast('Submission authorized and recorded');
        GT.app.render();
      } }]
    });
  }
  function newReqModal() {
    ui.modal({
      title: 'Add award requirement', wide: true,
      body: '<div class="form-grid"><div class="field"><label for="nr-g">Grant</label><select id="nr-g">' + ui.grantOptions('G1') + '</select></div><div class="field"><label for="nr-type">Type</label><select id="nr-type"><option>Performance report</option><option>Data submission</option><option>Financial report</option><option>Compliance attestation</option><option>Records</option><option>Closeout</option></select></div>' +
        '<div class="field span-2"><label for="nr-cond">Award condition (text)</label><textarea id="nr-cond" rows="2"></textarea></div><div class="field"><label for="nr-cit">Citation</label><input id="nr-cit" placeholder="NoA Term 9; 2 CFR 200.328"></div><div class="field"><label for="nr-del">Deliverable</label><input id="nr-del"></div>' +
        '<div class="field"><label for="nr-due">Due date</label><input id="nr-due" type="date" value="' + U.addDays(GT.DEMO_TODAY, 21) + '"></div><div class="field"><label for="nr-freq">Frequency</label><select id="nr-freq"><option>One-time</option><option>Monthly</option><option>Quarterly</option><option>Semi-annual</option><option>Annual</option></select></div><div class="field span-2"><label for="nr-data">Mapped data / measures</label><input id="nr-data"></div></div>',
      actions: [{ label: 'Cancel' }, { label: 'Add', cls: 'btn-primary', onClick: (c, root) => {
        const g = (id) => root.querySelector(id).value.trim();
        if (!g('#nr-cond') || !g('#nr-del')) { ui.toast('Condition and deliverable are required', 'error'); return false; }
        const st = S.get();
        const r = { id: 'R' + (st.requirements.length + 1), grantId: g('#nr-g'), condition: g('#nr-cond'), citation: g('#nr-cit'), deliverable: g('#nr-del'), type: g('#nr-type'), dataSources: g('#nr-data'), due: g('#nr-due'), freq: g('#nr-freq'), owner: S.user().id, status: 'Draft', version: 1, history: [{ status: 'Draft', by: S.user().id, ts: U.nowTs(), note: 'Requirement added' }] };
        st.requirements.push(r);
        S.audit('Create', 'Deliverable', r.id, '', '', 'Draft', r.deliverable);
        location.hash = '#/compliance?view=list&req=' + r.id;
      } }]
    });
  }

  // =============== REPORTS ===============
  const STD = [
    { id: 'monthly', name: 'Monthly status report', desc: 'Portfolio-wide: completed activities, milestones, measures, quality issues, risks and upcoming deadlines.', freq: 'Monthly' },
    { id: 'quarterly', name: 'Quarterly grant performance report', desc: 'Per grant: measures, outcomes, trends, variances with explanations, milestones, deliverables and corrective actions.', freq: 'Quarterly' },
    { id: 'annual', name: 'Annual performance summary', desc: 'Per fiscal year: annual results vs targets across the portfolio, submission timeliness and milestones.', freq: 'Annual' },
    { id: 'dq', name: 'Data quality report', desc: 'Completeness, validation, exceptions, corrections, sampling and corrective actions.', freq: 'Monthly / quarterly' }
  ];
  function quarters() {
    const out = [];
    [[2025, 3], [2025, 4], [2026, 1], [2026, 2], [2026, 3], [2026, 4], [2027, 1]].forEach(([fy, q]) => out.push({ id: fy + 'Q' + q, fy, q, label: 'FY' + fy + ' Q' + q, months: U.fyQuarterMonths(fy, q) }));
    return out.reverse();
  }
  function hashData(obj) {
    const s = JSON.stringify(obj);
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return ('0000000' + (h >>> 0).toString(16)).slice(-8).toUpperCase();
  }

  V.reports = {
    render: function (p) {
      if (p.id === 'adhoc') return adhoc(p);
      if (p.id) return stdReport(p);
      const st = S.get();
      const canSch = S.can('reports.schedule');
      return ui.pageHead('Reports', 'Standard reports are generated directly from platform data with reproducible definitions. Exports: PDF (print), Excel and CSV.', '') +
        '<div class="report-cards">' + STD.map((r) => '<div class="card report-card"><div class="rc-icon" aria-hidden="true">' + ui.icon('reports') + '</div><h2 class="h3">' + esc(r.name) + '</h2><p class="small">' + esc(r.desc) + '</p><p class="muted small">' + esc(r.freq) + '</p><a class="btn btn-primary" href="#/reports/' + r.id + '">Generate</a></div>').join('') +
        '<div class="card report-card accent"><div class="rc-icon" aria-hidden="true">' + ui.icon('forms') + '</div><h2 class="h3">Ad hoc report builder</h2><p class="small">Pick grants, measures, period and granularity. Compare trends across grants and export.</p><p class="muted small">Self-service</p><a class="btn btn-primary" href="#/reports/adhoc">Build report</a></div></div>' +
        '<section class="card"><div class="card-head"><h2 class="h3">Scheduled reports & notifications</h2>' + ui.btn({ label: 'New schedule', id: 'btn-new-sch', icon: 'plus', perm: 'reports.schedule' }) + '</div><p class="muted small">Demonstration of configuration: in production, scheduled reports are rendered and delivered by email or secure link to authorized recipients. Delivery is simulated in this demo.</p>' +
          ui.table([{ label: 'Report', get: (s) => s.report }, { label: 'Scope', get: (s) => (s.grant === 'all' ? 'All grants' : S.grant(s.grant).code) }, { label: 'Frequency', get: (s) => s.freq }, { label: 'Recipients', get: (s) => s.recipients }, { label: 'Format', get: (s) => s.format }, { label: 'Next run', get: (s) => U.fmtDate(s.next) }, { label: 'Active', html: (s) => canSch ? '<label class="switch"><input type="checkbox" data-sch="' + s.id + '"' + (s.active ? ' checked' : '') + '><span class="sr-only">Active: ' + esc(s.report) + '</span><span class="slider" aria-hidden="true"></span></label>' : (s.active ? 'Yes' : 'No') }], st.settings.schedules, { label: 'Scheduled reports' }) + '</section>';
    },
    mount: function (p) {
      const main = document.getElementById('main');
      if (!p.id) {
        main.querySelectorAll('[data-sch]').forEach((c) => c.addEventListener('change', () => {
          const s = S.get().settings.schedules.find((x) => x.id === c.dataset.sch);
          s.active = c.checked;
          S.audit('Update', 'Report schedule', s.id, 'active', !c.checked, c.checked, s.report);
          ui.toast('Schedule ' + (c.checked ? 'enabled' : 'paused'));
        }));
        const nb = document.getElementById('btn-new-sch');
        if (nb) nb.addEventListener('click', schModal);
        return;
      }
      if (p.id === 'adhoc') return adhocMount(p);
      stdMount(p);
    }
  };
  function schModal() {
    ui.modal({
      title: 'New scheduled report',
      body: '<div class="form-grid"><div class="field"><label for="sc-r">Report</label><select id="sc-r">' + STD.map((r) => '<option>' + esc(r.name) + '</option>').join('') + '</select></div><div class="field"><label for="sc-g">Scope</label><select id="sc-g">' + ui.grantOptions('all', true) + '</select></div><div class="field"><label for="sc-f">Frequency</label><select id="sc-f"><option>Weekly - Monday 07:00</option><option>Monthly - 5th business day</option><option>Quarterly - 10 days after quarter end</option></select></div><div class="field"><label for="sc-fmt">Format</label><select id="sc-fmt"><option>PDF</option><option>Excel</option><option>CSV</option></select></div><div class="field span-2"><label for="sc-to">Recipients</label><input id="sc-to" value="Grants Office"></div></div>',
      actions: [{ label: 'Cancel' }, { label: 'Save schedule', cls: 'btn-primary', onClick: (c, root) => {
        const st = S.get();
        const g = (id) => root.querySelector(id).value;
        const s = { id: 'S' + (st.settings.schedules.length + 1), report: g('#sc-r'), grant: g('#sc-g'), freq: g('#sc-f'), recipients: g('#sc-to'), format: g('#sc-fmt'), next: U.addDays(GT.DEMO_TODAY, 7), active: true };
        st.settings.schedules.push(s);
        S.audit('Create', 'Report schedule', s.id, '', '', s.freq, s.report);
        GT.app.render();
      } }]
    });
  }

  function stdReport(p) {
    const q = p.q || {};
    const def = STD.find((r) => r.id === p.id);
    if (!def) return ui.pageHead('Report not found', '');
    const vis = S.visibleGrants();
    const u = S.user();
    let params = '', doc = '';
    if (p.id === 'quarterly') {
      const gid = q.grant && vis.some((g) => g.id === q.grant) ? q.grant : vis[0].id;
      const qs = quarters();
      const qq = qs.find((x) => x.id === q.q) || qs[0];
      params = '<label class="ctl inline"><span>Grant</span><select id="rp-grant">' + ui.grantOptions(gid) + '</select></label><label class="ctl inline"><span>Quarter</span><select id="rp-q">' + qs.map((x) => '<option value="' + x.id + '"' + (x.id === qq.id ? ' selected' : '') + '>' + x.label + ' (' + U.monthLabel(x.months[0]) + '–' + U.monthLabel(x.months[2]) + ')</option>').join('') + '</select></label>';
      doc = quarterlyDoc(S.grant(gid), qq, u);
    } else if (p.id === 'monthly') {
      const months = U.monthRange('2025-06', '2026-11').reverse();
      const ym = q.m && months.indexOf(q.m) >= 0 ? q.m : '2026-11';
      params = '<label class="ctl inline"><span>Month</span><select id="rp-m">' + months.map((m) => '<option value="' + m + '"' + (m === ym ? ' selected' : '') + '>' + U.monthLabel(m, true) + '</option>').join('') + '</select></label>';
      doc = monthlyDoc(ym, vis, u);
    } else if (p.id === 'annual') {
      const fy = q.fy || '2026';
      params = '<label class="ctl inline"><span>Fiscal year</span><select id="rp-fy"><option value="2026"' + (fy === '2026' ? ' selected' : '') + '>FY2026 (Sep 2025–Aug 2026)</option><option value="2025"' + (fy === '2025' ? ' selected' : '') + '>FY2025 (Jan–Aug 2025 available)</option></select></label>';
      doc = annualDoc(+fy, vis, u);
    } else if (p.id === 'dq') {
      const gid = q.grant && vis.some((g) => g.id === q.grant) ? q.grant : 'all';
      params = '<label class="ctl inline"><span>Scope</span><select id="rp-grant">' + ui.grantOptions(gid, true) + '</select></label>';
      doc = dqDoc(gid, vis, u);
    }
    return '<div class="no-print">' + ui.pageHead(def.name, esc(def.desc), '', [{ label: 'Reports', href: '#/reports' }, { label: def.name }]) +
      '<div class="toolbar report-toolbar">' + params + '<span class="spacer"></span><button type="button" class="btn" id="btn-csv">' + ui.icon('download') + 'CSV</button><button type="button" class="btn" id="btn-xlsx">' + ui.icon('download') + 'Excel</button><button type="button" class="btn btn-primary" id="btn-print">' + ui.icon('print') + 'Print / Save as PDF</button></div></div>' + doc;
  }
  function docHeader(title, subtitle, u, dataObj, front) {
    return '<header class="rd-top"><div class="rd-brand"><span class="brand-mark" aria-hidden="true"><img src="img/xleagle-mark.png" alt="" width="34" height="32"></span><span><strong>GrantTrack</strong> · LifePath Systems grant performance workspace</span></div><div class="rd-draft">DRAFT - not an official submission until authorized by a Center Approver</div></header>' +
      (front || '<h1 class="rd-title">' + esc(title) + '</h1>') + '<div class="rd-detail-head"><h2>' + esc(title) + ': detail</h2><p class="rd-sub">' + subtitle + '</p>' +
      '<p class="rd-meta">Generated ' + U.fmtDate(GT.DEMO_TODAY) + ' by ' + esc(u.name) + ' (' + esc(S.roleName(u.role)) + ') · Data snapshot checksum <code>' + hashData(dataObj) + '</code> · ' + ui.sampleBadge() + '</p></div>';
  }
  function defsSection(measures) {
    return '<section class="rd-sec rd-defs"><h2>Definitions and calculation methods</h2><p class="small">These definitions are applied identically every time the report is generated. Re-running this report on the same data snapshot (checksum above) reproduces every figure.</p><table class="tbl tbl-doc"><thead><tr><th scope="col">Measure</th><th scope="col">Definition</th><th scope="col">Numerator / denominator</th><th scope="col">Period aggregation</th><th scope="col">Source</th></tr></thead><tbody>' +
      measures.map((m) => '<tr><td>' + esc(m.id + ' ' + m.name) + '</td><td>' + esc(m.definition) + '</td><td>' + esc(m.numerator) + ' / ' + esc(m.denominator) + '</td><td>' + esc(S.aggRule(m)) + '</td><td>' + esc(m.source) + '</td></tr>').join('') +
      '</tbody></table><p class="small">Status rules: <strong>On target</strong> = favorable variance ≥ 0; <strong>Near target</strong> = within ' + S.get().settings.varianceThreshold / 2 + '%; <strong>Below target</strong> otherwise. Favorable variance = (actual − target) / target for higher-is-better measures and (target − actual) / target for lower-is-better measures. Monthly variances beyond ' + S.get().settings.varianceThreshold + '% require a written explanation.</p></section>';
  }
  function signoff() {
    return '<section class="rd-sec rd-sign"><h2>Review and authorization</h2><div class="sign-grid"><div><span>Prepared by</span><i></i><small>Name / date</small></div><div><span>Internal review (Grant Manager)</span><i></i><small>Name / date</small></div><div><span>Center authorization (Center Approver)</span><i></i><small>Required before official submission</small></div></div></section>';
  }
  // ---------- executive front page (XL Eagle "year in review" style) ----------
  function prevYm(ym) { const [y, m] = ym.split('-').map(Number); return m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0'); }
  function nextStart(ym) { const [y, m] = ym.split('-').map(Number); return m === 12 ? (y + 1) + '-01-01' : y + '-' + String(m + 1).padStart(2, '0') + '-01'; }
  function money(v) { return v >= 1e6 ? '$' + (v / 1e6).toFixed(2) + 'm' : v >= 1e3 ? '$' + Math.round(v / 1e3) + 'k' : '$' + v; }
  function pc(v, d) { return (v === null || v === undefined || isNaN(v)) ? '-' : v.toFixed(d === undefined ? 0 : d) + '%'; }
  function sumAmt(gs) { return gs.reduce((a, g) => a + (g.amount || 0), 0); }
  function subsBetween(reqs, from, toEx) { return reqs.filter((r) => r.submitted && r.submitted >= from && r.submitted < toEx); }
  function overdueAt(reqs, end) { return reqs.filter((r) => r.due < end && (!r.submitted || r.submitted >= end)); }
  function measureRows(months, ids) {
    return S.get().measures.filter((m) => ids.indexOf(m.grantId) >= 0).map((m) => { const a = S.aggregate(m, months); return { m, a, s: S.status(m, a.actual, a.target) }; });
  }
  function opPage(o) {
    return '<div class="op">' +
      '<div class="op-kicker"><div><b>' + esc(o.kicker) + '</b><i>|</i>LifePath Systems<i>|</i>' + esc(o.kicker2) + '</div><div>Prepared for ' + esc(o.audience) + ', ' + U.fmtDate(GT.DEMO_TODAY) + '</div></div>' +
      '<h1 class="op-title">' + esc(o.title) + '</h1><p class="op-dek">' + o.dek + '</p>' +
      '<div class="op-rule"><b>' + esc(o.stripTitle) + '</b> <span>' + esc(o.stripSub) + '</span></div>' +
      '<div class="op-strip">' + o.strip.map((t) => '<div class="op-tile"><span>' + esc(t[0]) + '</span><p>' + (t[1] !== null && t[1] !== undefined ? '<s>' + t[1] + '</s><i aria-hidden="true">→</i><span class="sr-only"> to </span>' : '') + '<b class="' + (t[3] || '') + '">' + t[2] + '</b></p></div>').join('') + '</div>' +
      '<div class="op-rule"><b>' + esc(o.gridTitle) + '</b> <span>' + esc(o.gridSub) + '</span></div>' +
      '<div class="op-grid">' + o.blocks.map((b, i) => '<section class="op-block"><h3>' + (i + 1) + '. ' + esc(b.title) + '</h3>' + (b.ago ? '<p class="op-ago">' + b.ago + '</p>' : '') + '<dl>' + b.rows.map((r) => '<div><dt>' + esc(r[0]) + '</dt><dd class="' + (r[2] || '') + '">' + r[1] + '</dd></div>').join('') + '</dl></section>').join('') + '</div>' +
      (o.notes && o.notes.length ? '<div class="op-rule"><b>' + esc(o.notesTitle) + '</b></div><ul class="op-notes">' + o.notes.map((n) => '<li>' + n + '</li>').join('') + '</ul>' : '') +
      '<p class="op-sources">Sources: ' + o.sources + ' Sample fictional demonstration data.</p></div>';
  }
  function belowNotes(rows, n) {
    return rows.filter((r) => r.s.key === 'below').slice(0, n).map((r) => '<b>' + esc(S.grant(r.m.grantId).code) + ': ' + esc(r.m.name) + '.</b> ' + U.fmtNum(r.a.actual, r.m.unit) + ' against a target of ' + U.fmtNum(r.a.target, r.m.unit) + '; explanation and corrective action tracked in the detail below.');
  }
  function qualityBlock(Q, ago) {
    return { title: 'Data quality', ago: ago, rows: [['Quality score (0-100)', Q.score.toFixed(1)], ['Completeness', pc(Q.completeness, 1)], ['Accuracy', pc(Q.accuracy, 1)], ['Timeliness', pc(Q.timeliness, 1)], ['Consistency', pc(Q.consistency, 1)], ['Open exceptions', Q.openExceptions.length, Q.openExceptions.length ? 'bad' : ''], ['Corrections documented', Q.corrections.length]] };
  }
  function opMonthly(ym, vis) {
    const st = S.get(), ids = vis.map((g) => g.id), pm = prevYm(ym);
    const reqs = st.requirements.filter((r) => ids.indexOf(r.grantId) >= 0);
    const ot = S.onTarget([ym], ids), otp = S.onTarget([pm], ids);
    const cm = S.completeness([ym], ids), cp = S.completeness([pm], ids);
    const end = nextStart(ym), pend = nextStart(pm);
    const subs = subsBetween(reqs, ym + '-01', end), psubs = subsBetween(reqs, pm + '-01', pend);
    const over = overdueAt(reqs, end), pover = overdueAt(reqs, pend);
    const vars = S.variances([ym], ids), pvars = S.variances([pm], ids);
    const rows = measureRows([ym], ids);
    const Q = S.quality(ids);
    const divs = GT.DIVISIONS.filter((d) => vis.some((g) => g.division === d.id));
    const blocks = divs.map((d) => {
      const gs = vis.filter((g) => g.division === d.id), gids = gs.map((g) => g.id);
      const o = S.onTarget([ym], gids), op = S.onTarget([pm], gids);
      return { title: d.name, ago: U.monthLabel(pm, true) + ': ' + op.met + ' of ' + op.total + ' measures on target', rows: [['Grants in scope', gs.length], ['Award value', money(sumAmt(gs))], ['Measures on target', o.met + ' of ' + o.total], ['On-target rate', pc(o.pct), o.pct < 50 ? 'bad' : ''], ['Variances to explain', S.variances([ym], gids).length], ['Values reported', pc(S.completeness([ym], gids).pct, 1)]] };
    });
    blocks.push({ title: 'Deliverables', ago: U.monthLabel(pm, true) + ': ' + psubs.length + ' submitted, ' + pover.length + ' overdue at month end', rows: [['Submitted in month', subs.length], ['Submitted on time', subs.filter((r) => r.submitted <= r.due).length], ['Overdue at month end', over.length, over.length ? 'bad' : ''], ['In internal review', reqs.filter((r) => r.status === 'Internal review').length], ['Awaiting Center approval', reqs.filter((r) => r.status === 'Center approval').length], ['Due in next 45 days', reqs.filter((r) => r.status !== 'Submitted' && r.due >= end && r.due <= U.addDays(end, 45)).length]] });
    blocks.push(qualityBlock(Q, 'Scored on every record as it is entered'));
    const notes = belowNotes(rows, 3).concat(over.slice(0, 2).map((r) => '<b>Overdue: ' + esc(r.deliverable) + '.</b> Due ' + U.fmtDate(r.due) + ', currently ' + esc(r.status).toLowerCase() + '.'));
    return opPage({ kicker: 'Monthly status', kicker2: U.monthLabel(ym, true), audience: 'Center leadership',
      title: (ot.pct >= otp.pct ? 'More' : 'Fewer') + ' measures on target in ' + U.monthLabel(ym, true).split(' ')[0],
      dek: ot.met + ' of ' + ot.total + ' performance measures met target, against ' + otp.met + ' of ' + otp.total + ' in ' + U.monthLabel(pm, true) + '. ' + subs.length + ' deliverable' + (subs.length === 1 ? '' : 's') + ' went in during the month and ' + over.length + ' ' + (over.length === 1 ? 'was' : 'were') + ' overdue at month end. ' + pc(cm.pct, 1) + ' of expected monthly values are reported.',
      stripTitle: 'Month on month', stripSub: U.monthLabel(pm, true) + ' to ' + U.monthLabel(ym, true),
      strip: [['Measures on target', pc(otp.pct), pc(ot.pct)], ['Deliverables submitted', psubs.length, subs.length], ['Overdue at month end', pover.length, over.length, over.length ? 'bad' : ''], ['Values reported', pc(cp.pct, 1), pc(cm.pct, 1)], ['Variances to explain', pvars.length, vars.length]],
      gridTitle: 'Where the month landed', gridSub: 'by division, then deliverables and data quality',
      blocks, notesTitle: 'What needs attention', notes: notes.length ? notes : ['All measures are on or near target and nothing is overdue.'],
      sources: 'GrantTrack measure records and compliance calendar for ' + vis.length + ' grants, snapshot ' + U.fmtDate(GT.DEMO_TODAY) + '. Prior period is ' + U.monthLabel(pm, true) + '. Definitions and calculation methods are listed at the end of this report.' });
  }
  function opQuarterly(g, qq) {
    const st = S.get(), ids = [g.id];
    const pqm = U.fyQuarterMonths(qq.q === 1 ? qq.fy - 1 : qq.fy, qq.q === 1 ? 4 : qq.q - 1);
    const pLabel = 'FY' + (qq.q === 1 ? qq.fy - 1 : qq.fy) + ' Q' + (qq.q === 1 ? 4 : qq.q - 1);
    const reqs = st.requirements.filter((r) => r.grantId === g.id);
    const qs = qq.months[0] + '-01', qe = nextStart(qq.months[2]), ps = pqm[0] + '-01', pe = nextStart(pqm[2]);
    const ot = S.onTarget(qq.months, ids), otp = S.onTarget(pqm, ids);
    const vars = S.variances(qq.months, ids), pvars = S.variances(pqm, ids);
    const subs = subsBetween(reqs, qs, qe), psubs = subsBetween(reqs, ps, pe);
    const cm = S.completeness(qq.months, ids), cp = S.completeness(pqm, ids);
    const rows = measureRows(qq.months, ids), prow = measureRows(pqm, ids);
    const objs = [];
    rows.forEach((r) => { if (objs.indexOf(r.m.objectiveId) < 0) objs.push(r.m.objectiveId); });
    const blocks = objs.map((o) => {
      const rs = rows.filter((r) => r.m.objectiveId === o), ps2 = prow.filter((r) => r.m.objectiveId === o);
      return { title: 'Objective ' + o, ago: pLabel + ': ' + ps2.filter((r) => r.s.key === 'met').length + ' of ' + ps2.length + ' measures on target', rows: rs.map((r) => [r.m.name, U.fmtNum(r.a.actual, r.m.unit) + ' <small>/ ' + U.fmtNum(r.a.target, r.m.unit) + '</small>', r.s.key === 'below' ? 'bad' : '']) };
    });
    const cas = st.correctiveActions.filter((c) => c.grantId === g.id);
    blocks.push({ title: 'Deliverables', ago: pLabel + ': ' + psubs.length + ' submitted', rows: [['Submitted in quarter', subs.length], ['Submitted on time', subs.filter((r) => r.submitted <= r.due).length], ['Overdue at quarter end', overdueAt(reqs, qe).length, overdueAt(reqs, qe).length ? 'bad' : ''], ['Awaiting Center approval', reqs.filter((r) => r.status === 'Center approval').length]] });
    blocks.push({ title: 'Corrective actions', ago: 'Opened when a measure misses target by more than ' + st.settings.varianceThreshold + '%', rows: [['Open', cas.filter((c) => c.status !== 'Closed').length], ['Past due', cas.filter((c) => c.status !== 'Closed' && c.due < GT.DEMO_TODAY).length, cas.some((c) => c.status !== 'Closed' && c.due < GT.DEMO_TODAY) ? 'bad' : ''], ['Closed to date', cas.filter((c) => c.status === 'Closed').length]] });
    blocks.push(qualityBlock(S.quality(ids), 'Record-level checks for this grant'));
    return opPage({ kicker: 'Quarterly performance', kicker2: g.code + ' · ' + qq.label, audience: 'the Grants Office and ' + g.funder,
      title: ot.met + ' of ' + ot.total + ' measures on target in ' + qq.label,
      dek: esc(g.name) + ' met target on ' + ot.met + ' of ' + ot.total + ' measures this quarter, against ' + otp.met + ' of ' + otp.total + ' in ' + pLabel + '. ' + vars.length + ' monthly variance' + (vars.length === 1 ? '' : 's') + ' needed a written explanation; ' + subs.length + ' deliverable' + (subs.length === 1 ? ' was' : 's were') + ' submitted.',
      stripTitle: 'Quarter on quarter', stripSub: pLabel + ' to ' + qq.label,
      strip: [['Measures on target', otp.met + '/' + otp.total, ot.met + '/' + ot.total], ['Variances to explain', pvars.length, vars.length], ['Deliverables submitted', psubs.length, subs.length], ['Values reported', pc(cp.pct, 1), pc(cm.pct, 1)], ['Award value', null, money(g.amount || 0)]],
      gridTitle: 'Results by objective', gridSub: 'quarter actual / target, then delivery and quality',
      blocks, notesTitle: 'What needs attention', notes: belowNotes(rows, 4),
      sources: 'GrantTrack measure records for award ' + esc(g.awardNo) + ', ' + U.monthLabel(qq.months[0], true) + ' to ' + U.monthLabel(qq.months[2], true) + ', snapshot ' + U.fmtDate(GT.DEMO_TODAY) + '. Prior period is ' + pLabel + '.' });
  }
  function opAnnual(fy, vis) {
    const st = S.get(), ids = vis.map((g) => g.id);
    const mk = (y) => U.monthRange((y - 1) + '-09', y + '-08').filter((m) => m >= GT.DATA_RANGE.from && m <= GT.DATA_RANGE.to);
    const months = mk(fy), pmonths = mk(fy - 1);
    const reqs = st.requirements.filter((r) => ids.indexOf(r.grantId) >= 0);
    const s1 = (fy - 1) + '-09-01', e1 = fy + '-09-01', s0 = (fy - 2) + '-09-01';
    const subs = subsBetween(reqs, s1, e1), psubs = subsBetween(reqs, s0, s1);
    const rows = measureRows(months, ids), prow = pmonths.length ? measureRows(pmonths, ids) : [];
    const met = rows.filter((r) => r.s.key === 'met').length, pmet = prow.filter((r) => r.s.key === 'met').length;
    const ms = st.milestones.filter((m) => ids.indexOf(m.grantId) >= 0);
    const done = (a, b) => ms.filter((m) => m.done && m.done >= a && m.done < b).length;
    const onTime = subs.length ? subs.filter((r) => r.submitted <= r.due).length / subs.length * 100 : null;
    const pOnTime = psubs.length ? psubs.filter((r) => r.submitted <= r.due).length / psubs.length * 100 : null;
    const blocks = vis.map((g) => {
      const gr = rows.filter((r) => r.m.grantId === g.id), gp = prow.filter((r) => r.m.grantId === g.id);
      return { title: g.code, ago: esc(g.name), rows: [['Award value', money(g.amount || 0)], ['Met annual target', gr.filter((r) => r.s.key === 'met').length + ' of ' + gr.length], ['Below target', gr.filter((r) => r.s.key === 'below').length, gr.some((r) => r.s.key === 'below') ? 'bad' : ''], ['FY' + (fy - 1) + ' met', gp.length ? gp.filter((r) => r.s.key === 'met').length + ' of ' + gp.length : 'no data'], ['Values reported', pc(S.completeness(months, [g.id]).pct, 1)], ['Deliverables submitted', subs.filter((r) => r.grantId === g.id).length]] };
    });
    return opPage({ kicker: 'Annual summary', kicker2: 'FY' + fy, audience: 'the Board and executive leadership',
      title: met + ' of ' + rows.length + ' measures met their FY' + fy + ' target',
      dek: 'Across ' + vis.length + ' grants worth ' + money(sumAmt(vis)) + ', ' + met + ' annual measures met target' + (prow.length ? ', against ' + pmet + ' of ' + prow.length + ' in FY' + (fy - 1) : '') + '. ' + subs.length + ' deliverables were submitted' + (onTime !== null ? ', ' + pc(onTime) + ' of them on time' : '') + '.',
      stripTitle: 'Year on year', stripSub: 'FY' + (fy - 1) + ' to FY' + fy + ' (Center fiscal year, September to August)',
      strip: [['Measures met target', prow.length ? pmet + '/' + prow.length : null, met + '/' + rows.length], ['Deliverables submitted', psubs.length, subs.length], ['Submitted on time', pOnTime === null ? null : pc(pOnTime), pc(onTime)], ['Milestones completed', done(s0, s1), done(s1, e1)], ['Award value in view', null, money(sumAmt(vis))]],
      gridTitle: 'Results by grant', gridSub: 'annual totals or means, per the measure definition',
      blocks, notesTitle: 'What to carry into next year', notes: belowNotes(rows, 4),
      sources: 'GrantTrack measure records and compliance calendar, FY' + fy + (pmonths.length ? ' and FY' + (fy - 1) : '') + '; platform data begin ' + U.monthLabel(GT.DATA_RANGE.from, true) + '. Snapshot ' + U.fmtDate(GT.DEMO_TODAY) + '.' });
  }
  function opQuality(gid, vis) {
    const st = S.get(), ids = gid === 'all' ? vis.map((g) => g.id) : [gid];
    const Q = S.quality(ids);
    const by = (k) => { const o = {}; Q.openExceptions.forEach((e) => { const v = e.issue[k] || 'other'; o[v] = (o[v] || 0) + 1; }); return o; };
    const rule = by('rule'), cat = by('category');
    const smp = st.sampling;
    const rate = smp.size ? smp.discrepancies / smp.size * 100 : 0;
    const gs = vis.filter((g) => ids.indexOf(g.id) >= 0);
    const blocks = [
      { title: 'Records', ago: 'Every record is checked on entry and import', rows: [['Active records assessed', Q.records], ['Voided as duplicates', Q.voided], ['Open exceptions', Q.openExceptions.length, Q.openExceptions.length ? 'bad' : ''], ['Corrections documented', Q.corrections.length]] },
      { title: 'Exceptions by rule', ago: 'Open items only', rows: Object.keys(rule).length ? Object.keys(rule).map((k) => [k, rule[k]]) : [['None open', 0]] },
      { title: 'Exceptions by dimension', ago: 'Completeness, accuracy, timeliness, consistency', rows: Object.keys(cat).length ? Object.keys(cat).map((k) => [k, cat[k]]) : [['None open', 0]] },
      { title: 'Source reconciliation', ago: 'Last sample drawn ' + U.fmtDate(smp.lastDrawn), rows: [['Records sampled', smp.size], ['Reconciled to source', smp.reconciled], ['Discrepancies', smp.discrepancies, smp.discrepancies ? 'bad' : ''], ['Discrepancy rate', pc(rate), rate > 5 ? 'bad' : ''], ['Threshold', '5%']] },
      { title: 'Values reported by grant', ago: 'Monthly measure values, last 12 months', rows: gs.map((g) => [g.code, pc(S.completeness(U.monthRange('2025-12', '2026-11'), [g.id]).pct, 1)]) },
      qualityBlock(Q, 'Weighted score, 0 to 100')
    ];
    return opPage({ kicker: 'Data quality', kicker2: gid === 'all' ? 'All grants in scope' : S.grant(gid).code, audience: 'the Grants Office and data stewards',
      title: Q.score >= 95 ? 'The data are fit for reporting' : 'The data need attention before reporting',
      dek: 'The portfolio scores ' + Q.score.toFixed(1) + ' out of 100 on ' + Q.records + ' active records. ' + Q.openExceptions.length + ' exception' + (Q.openExceptions.length === 1 ? ' is' : 's are') + ' open and ' + Q.corrections.length + ' correction' + (Q.corrections.length === 1 ? ' has' : 's have') + ' been documented with a reason and an audit entry.',
      stripTitle: 'Scores', stripSub: 'as of ' + U.fmtDate(GT.DEMO_TODAY),
      strip: [['Overall score', null, Q.score.toFixed(1)], ['Completeness', null, pc(Q.completeness, 1)], ['Accuracy', null, pc(Q.accuracy, 1)], ['Timeliness', null, pc(Q.timeliness, 1)], ['Consistency', null, pc(Q.consistency, 1)]],
      gridTitle: 'Where the issues are', gridSub: 'records, rules, reconciliation and coverage',
      blocks, notesTitle: 'Open exceptions to clear first', notes: Q.openExceptions.slice(0, 4).map((e) => '<b>' + esc(e.rec.id) + ' (' + esc(e.form.name) + ').</b> ' + esc(e.issue.msg)),
      sources: 'GrantTrack record store and validation rules, ' + Q.records + ' active records, snapshot ' + U.fmtDate(GT.DEMO_TODAY) + '. Definitions are listed at the end of this report.' });
  }
  let lastExport = null; // {name, sheets}

  function quarterlyDoc(g, qq, u) {
    const st = S.get();
    const ms = S.measuresFor(g.id);
    const rows = ms.map((m) => {
      const a = S.aggregate(m, qq.months);
      const ytdMonths = U.monthRange((qq.fy - 1) + '-09', qq.months[2]).filter((x) => x <= GT.DATA_RANGE.to);
      const y = S.aggregate(m, ytdMonths);
      const prevQ = U.fyQuarterMonths(qq.q === 1 ? qq.fy - 1 : qq.fy, qq.q === 1 ? 4 : qq.q - 1);
      const pq = S.aggregate(m, prevQ);
      return { m, a, y, pq, f: S.favorable(m, a.actual, a.target), st: S.status(m, a.actual, a.target) };
    });
    const vars = S.variances(qq.months, [g.id]);
    const met = rows.filter((r) => r.st.key === 'met').length;
    const reqs = st.requirements.filter((r) => r.grantId === g.id);
    const qStart = qq.months[0] + '-01', qEnd = U.addDays(U.fyQuarterMonths(qq.q === 4 ? qq.fy + 1 : qq.fy, qq.q === 4 ? 1 : qq.q + 1)[0] + '-01', -1);
    const cas = st.correctiveActions.filter((c) => c.grantId === g.id && (c.status !== 'Closed' || (c.closed && c.closed >= qStart)));
    const mls = st.milestones.filter((m) => m.grantId === g.id);
    const Q = S.quality([g.id]);
    const below = rows.filter((r) => r.st.key === 'below');
    lastExport = { name: 'Quarterly_' + g.code + '_' + qq.label.replace(' ', '_'), sheets: [
      { name: 'Measures', cols: [{ label: 'Measure ID', get: (r) => r.m.id }, { label: 'Measure', get: (r) => r.m.name }, { label: 'Unit', get: (r) => r.m.unit }, { label: 'Quarter actual', get: (r) => r.a.actual }, { label: 'Quarter target', get: (r) => r.a.target }, { label: 'Favorable variance %', get: (r) => r.f === null ? '' : U.round(r.f, 1) }, { label: 'Status', get: (r) => r.st.label }, { label: 'Prior quarter', get: (r) => r.pq.actual }, { label: 'FY to date', get: (r) => r.y.actual }, { label: 'Months reported', get: (r) => r.a.n + '/' + r.a.expected }], rows },
      { name: 'Variances', cols: [{ label: 'Month', get: (v) => v.ym }, { label: 'Measure', get: (v) => v.measure.name }, { label: 'Actual', get: (v) => v.actual }, { label: 'Target', get: (v) => v.target }, { label: 'Variance %', get: (v) => U.round(v.fav, 1) }, { label: 'Explanation', get: (v) => (v.explanation ? v.explanation.text : 'EXPLANATION REQUIRED') }], rows: vars },
      { name: 'Monthly detail', cols: [{ label: 'Measure', get: (r) => r.m.name }].concat(qq.months.map((ym) => ({ label: ym, get: (r) => r.m.data[ym] }))).concat(qq.months.map((ym) => ({ label: 'Target ' + ym, get: (r) => r.m.targets[ym] }))), rows },
      { name: 'Definitions', cols: [{ label: 'Measure', get: (m) => m.id + ' ' + m.name }, { label: 'Definition', get: (m) => m.definition }, { label: 'Numerator', get: (m) => m.numerator }, { label: 'Denominator', get: (m) => m.denominator }, { label: 'Aggregation', get: (m) => S.aggRule(m) }, { label: 'Source', get: (m) => m.source }], rows: ms }
    ] };
    return '<article class="report-doc" aria-label="Quarterly grant performance report">' + docHeader('Quarterly Grant Performance Report', esc(g.name) + '<br>' + esc(g.funder) + ' · Award ' + esc(g.awardNo) + ' · ' + qq.label + ' (' + U.monthLabel(qq.months[0], true) + ' – ' + U.monthLabel(qq.months[2], true) + ')', u, { m: ms.map((m) => m.data), q: qq.id }, opQuarterly(g, qq)) +
      '<section class="rd-sec"><h2>1. Summary</h2><div class="rd-kpis"><div><b>' + met + ' / ' + rows.length + '</b><span>measures on target</span></div><div><b>' + vars.length + '</b><span>reportable monthly variances</span></div><div><b>' + reqs.filter((r) => r.status === 'Submitted' && r.submitted >= qStart && r.submitted <= qEnd).length + '</b><span>deliverables submitted in quarter</span></div><div><b>' + Q.score.toFixed(1) + '</b><span>data quality score</span></div></div>' +
        '<p>' + esc(g.code) + ' met target on ' + met + ' of ' + rows.length + ' performance measures in ' + qq.label + '. ' + (below.length ? 'Measures below target: ' + below.map((r) => r.m.name + ' (' + U.fmtNum(r.a.actual, r.m.unit) + ' vs ' + U.fmtNum(r.a.target, r.m.unit) + ')').join('; ') + '. Explanations and corrective actions are provided in Sections 3 and 5.' : 'No measures were more than ' + S.get().settings.varianceThreshold / 2 + '% below target.') + '</p></section>' +
      '<section class="rd-sec"><h2>2. Performance measures</h2><table class="tbl tbl-doc"><thead><tr><th scope="col">Objective / measure</th><th scope="col" class="num">Quarter actual</th><th scope="col" class="num">Target</th><th scope="col" class="num">Variance</th><th scope="col">Status</th><th scope="col" class="num">Prior quarter</th><th scope="col" class="num">FY to date</th></tr></thead><tbody>' +
        rows.map((r) => '<tr><td><span class="muted">' + esc(r.m.objectiveId) + '</span> ' + esc(r.m.name) + (r.a.n < r.a.expected ? ' <span class="pill pill-near">' + (r.a.expected - r.a.n) + ' mo. missing</span>' : '') + '</td><td class="num">' + U.fmtNum(r.a.actual, r.m.unit) + '</td><td class="num">' + U.fmtNum(r.a.target, r.m.unit) + '</td><td class="num ' + (r.f < 0 ? 'txt-bad' : 'txt-good') + '">' + (r.f === null ? '-' : (r.f >= 0 ? '+' : '') + r.f.toFixed(1) + '%') + '</td><td>' + ui.measureStatus(r.st) + '</td><td class="num">' + U.fmtNum(r.pq.actual, r.m.unit) + '</td><td class="num">' + U.fmtNum(r.y.actual, r.m.unit) + '</td></tr>').join('') +
        '</tbody></table><div class="rd-charts">' + ms.map((m) => '<figure class="rd-chart"><figcaption>' + esc(m.name) + ' - 12-month trend</figcaption><div style="height:150px"><canvas id="rq-' + m.id + '" role="img" aria-label="' + esc(m.name) + ' monthly actual versus target, 12 months ending ' + U.monthLabel(qq.months[2], true) + '"></canvas></div></figure>').join('') + '</div></section>' +
      '<section class="rd-sec"><h2>3. Variances and explanations</h2>' + (vars.length ? '<table class="tbl tbl-doc"><thead><tr><th scope="col">Month</th><th scope="col">Measure</th><th scope="col" class="num">Actual</th><th scope="col" class="num">Target</th><th scope="col" class="num">Variance</th><th scope="col">Explanation</th></tr></thead><tbody>' + vars.map((v) => '<tr><td>' + U.monthLabel(v.ym, true) + '</td><td>' + esc(v.measure.name) + '</td><td class="num">' + U.fmtNum(v.actual, v.measure.unit) + '</td><td class="num">' + U.fmtNum(v.target, v.measure.unit) + '</td><td class="num txt-bad">' + v.fav.toFixed(1) + '%</td><td>' + (v.explanation ? esc(v.explanation.text) : '<strong class="txt-bad">Explanation required before internal review</strong>') + '</td></tr>').join('') + '</tbody></table>' : '<p>No reportable variances this quarter.</p>') + '</section>' +
      '<section class="rd-sec"><h2>4. Milestones and deliverables</h2><table class="tbl tbl-doc"><thead><tr><th scope="col">Milestone</th><th scope="col">Due</th><th scope="col">Status</th></tr></thead><tbody>' + mls.map((m) => '<tr><td>' + esc(m.name) + '</td><td>' + U.fmtDate(m.due) + '</td><td>' + esc(m.status) + (m.done ? ' (' + U.fmtDate(m.done) + ')' : '') + '</td></tr>').join('') + '</tbody></table>' +
        '<table class="tbl tbl-doc"><thead><tr><th scope="col">Deliverable</th><th scope="col">Due</th><th scope="col">Workflow status</th><th scope="col">Timeliness</th></tr></thead><tbody>' + reqs.map((r) => '<tr><td>' + esc(r.deliverable) + '</td><td>' + U.fmtDate(r.due) + '</td><td>' + esc(r.status) + '</td><td>' + esc(S.reqState(r).label) + '</td></tr>').join('') + '</tbody></table></section>' +
      '<section class="rd-sec"><h2>5. Corrective actions</h2>' + (cas.length ? '<table class="tbl tbl-doc"><thead><tr><th scope="col">ID</th><th scope="col">Issue</th><th scope="col">Action</th><th scope="col">Responsible</th><th scope="col">Due</th><th scope="col">Status</th></tr></thead><tbody>' + cas.map((c) => '<tr><td>' + esc(c.id) + '</td><td>' + esc(c.issue) + '</td><td>' + esc(c.action) + '</td><td>' + esc(S.userName(c.owner)) + '</td><td>' + U.fmtDate(c.due) + '</td><td>' + esc(c.status) + '</td></tr>').join('') + '</tbody></table>' : '<p>No open corrective actions.</p>') + '</section>' +
      '<section class="rd-sec"><h2>6. Data quality</h2><p>Record-level data quality score ' + Q.score.toFixed(1) + ' (completeness ' + Q.completeness.toFixed(1) + '%, accuracy ' + Q.accuracy.toFixed(1) + '%, timeliness ' + Q.timeliness.toFixed(1) + '%, consistency ' + Q.consistency.toFixed(1) + '%). ' + Q.openExceptions.length + ' open exceptions; ' + Q.corrections.length + ' documented corrections.' + (st.records.some((r) => r.grantId === g.id) ? '' : ' Measures for this grant are reported from source extracts; completeness is ' + S.completeness(qq.months, [g.id]).pct.toFixed(1) + '%.') + '</p></section>' +
      defsSection(ms) + signoff() + '<footer class="rd-foot">GrantTrack by XL Eagle · Prepared for LifePath Systems - ADMIN-2027-RFP-002 · Sample fictional demonstration data</footer></article>';
  }
  function monthlyDoc(ym, vis, u) {
    const st = S.get();
    const ids = vis.map((g) => g.id);
    const rows = st.measures.filter((m) => ids.indexOf(m.grantId) >= 0).map((m) => { const a = S.aggregate(m, [ym]); return { m, a, s: S.status(m, a.actual, a.target), f: S.favorable(m, a.actual, a.target) }; });
    const mStart = ym + '-01', mEnd = U.addDays(U.monthRange(ym, ym)[0] + '-28', 10).slice(0, 7) + '-01';
    const nextEnd = U.addDays(mEnd, 45);
    const submitted = st.requirements.filter((r) => ids.indexOf(r.grantId) >= 0 && r.submitted && r.submitted >= mStart && r.submitted < mEnd);
    const upcoming = st.requirements.filter((r) => ids.indexOf(r.grantId) >= 0 && r.status !== 'Submitted' && r.due >= mEnd && r.due <= nextEnd);
    const overdue = st.requirements.filter((r) => ids.indexOf(r.grantId) >= 0 && r.status !== 'Submitted' && r.due < mEnd);
    const msDone = st.milestones.filter((m) => ids.indexOf(m.grantId) >= 0 && m.done && m.done >= mStart && m.done < mEnd);
    const msRisk = st.milestones.filter((m) => ids.indexOf(m.grantId) >= 0 && /At risk|Late/.test(m.status));
    const Q = S.quality(ids);
    lastExport = { name: 'Monthly_Status_' + ym, sheets: [{ name: 'Measures', cols: [{ label: 'Grant', get: (r) => S.grant(r.m.grantId).code }, { label: 'Measure', get: (r) => r.m.name }, { label: 'Actual', get: (r) => r.a.actual }, { label: 'Target', get: (r) => r.a.target }, { label: 'Variance %', get: (r) => r.f === null ? '' : U.round(r.f, 1) }, { label: 'Status', get: (r) => r.s.label }], rows }, { name: 'Deliverables', cols: [{ label: 'Deliverable', key: 'deliverable' }, { label: 'Grant', get: (r) => S.grant(r.grantId).code }, { label: 'Due', key: 'due' }, { label: 'Status', key: 'status' }, { label: 'Submitted', key: 'submitted' }], rows: submitted.concat(upcoming, overdue) }] };
    const sect = (t, list, f) => '<h3>' + t + ' (' + list.length + ')</h3>' + (list.length ? '<ul>' + list.map(f).join('') + '</ul>' : '<p class="muted">None.</p>');
    return '<article class="report-doc" aria-label="Monthly status report">' + docHeader('Monthly Status Report - ' + U.monthLabel(ym, true), 'All grants in scope (' + vis.length + ') · Research, Evaluation, Data Management, and Grant Performance Monitoring Services', u, { ym, ids }, opMonthly(ym, vis)) +
      '<section class="rd-sec"><h2>1. Highlights</h2><div class="rd-kpis"><div><b>' + rows.filter((r) => r.s.key === 'met').length + ' / ' + rows.filter((r) => r.a.actual !== null).length + '</b><span>measures on target</span></div><div><b>' + submitted.length + '</b><span>deliverables submitted</span></div><div><b>' + overdue.length + '</b><span>overdue at month end</span></div><div><b>' + Q.score.toFixed(1) + '</b><span>data quality score</span></div></div></section>' +
      '<section class="rd-sec"><h2>2. Completed activities and milestones</h2>' + sect('Deliverables submitted', submitted, (r) => '<li>' + esc(S.grant(r.grantId).code) + ' - ' + esc(r.deliverable) + ' (submitted ' + U.fmtDate(r.submitted) + (r.submitted > r.due ? ', ' + U.daysBetween(r.due, r.submitted) + ' days late' : ', on time') + ')</li>') + sect('Milestones completed', msDone, (m) => '<li>' + esc(S.grant(m.grantId).code) + ' - ' + esc(m.name) + '</li>') + '</section>' +
      '<section class="rd-sec"><h2>3. Performance measures - ' + U.monthLabel(ym, true) + '</h2><table class="tbl tbl-doc"><thead><tr><th scope="col">Grant</th><th scope="col">Measure</th><th scope="col" class="num">Actual</th><th scope="col" class="num">Target</th><th scope="col" class="num">Variance</th><th scope="col">Status</th></tr></thead><tbody>' + rows.map((r) => '<tr><td>' + esc(S.grant(r.m.grantId).code) + '</td><td>' + esc(r.m.name) + '</td><td class="num">' + U.fmtNum(r.a.actual, r.m.unit) + '</td><td class="num">' + U.fmtNum(r.a.target, r.m.unit) + '</td><td class="num ' + (r.f < 0 ? 'txt-bad' : 'txt-good') + '">' + (r.f === null ? '-' : (r.f >= 0 ? '+' : '') + r.f.toFixed(1) + '%') + '</td><td>' + ui.measureStatus(r.s) + '</td></tr>').join('') + '</tbody></table></section>' +
      '<section class="rd-sec"><h2>4. Quality issues</h2><p>' + Q.openExceptions.length + ' open data exceptions (' + Q.openExceptions.filter((e) => e.issue.rule === 'duplicate').length + ' possible duplicates, ' + Q.openExceptions.filter((e) => e.issue.category === 'timeliness').length + ' late entries). ' + rows.filter((r) => r.a.actual === null).length + ' monthly measure values not yet reported.</p></section>' +
      '<section class="rd-sec"><h2>5. Risks and upcoming deadlines</h2>' + sect('Milestones at risk or late', msRisk, (m) => '<li>' + esc(S.grant(m.grantId).code) + ' - ' + esc(m.name) + ' (' + esc(m.status) + ', due ' + U.fmtDate(m.due) + ')</li>') + sect('Overdue deliverables', overdue, (r) => '<li>' + esc(S.grant(r.grantId).code) + ' - ' + esc(r.deliverable) + ' (due ' + U.fmtDate(r.due) + ', ' + esc(r.status) + ')</li>') + sect('Due in the next 45 days', upcoming, (r) => '<li>' + esc(S.grant(r.grantId).code) + ' - ' + esc(r.deliverable) + ' (due ' + U.fmtDate(r.due) + ', ' + esc(r.status) + ')</li>') + '</section>' +
      defsSection(st.measures.filter((m) => ids.indexOf(m.grantId) >= 0)) + signoff() + '<footer class="rd-foot">GrantTrack by XL Eagle · Prepared for LifePath Systems - ADMIN-2027-RFP-002 · Sample fictional demonstration data</footer></article>';
  }
  function annualDoc(fy, vis, u) {
    const st = S.get();
    const months = U.monthRange((fy - 1) + '-09', fy + '-08').filter((m) => m >= GT.DATA_RANGE.from);
    const ids = vis.map((g) => g.id);
    const rows = st.measures.filter((m) => ids.indexOf(m.grantId) >= 0).map((m) => { const a = S.aggregate(m, months); return { m, a, s: S.status(m, a.actual, a.target), f: S.favorable(m, a.actual, a.target) }; });
    const fyStart = (fy - 1) + '-09-01', fyEnd = fy + '-08-31';
    const subs = st.requirements.filter((r) => ids.indexOf(r.grantId) >= 0 && r.submitted && r.submitted >= fyStart && r.submitted <= fyEnd);
    const ms = st.milestones.filter((m) => ids.indexOf(m.grantId) >= 0 && m.due >= fyStart && m.due <= fyEnd);
    lastExport = { name: 'Annual_FY' + fy, sheets: [{ name: 'Annual measures', cols: [{ label: 'Grant', get: (r) => S.grant(r.m.grantId).code }, { label: 'Measure', get: (r) => r.m.name }, { label: 'FY actual', get: (r) => r.a.actual }, { label: 'FY target', get: (r) => r.a.target }, { label: 'Variance %', get: (r) => r.f === null ? '' : U.round(r.f, 1) }, { label: 'Status', get: (r) => r.s.label }], rows }] };
    return '<article class="report-doc" aria-label="Annual performance summary">' + docHeader('Annual Performance Summary - FY' + fy, 'Center fiscal year ' + U.fmtDate(fyStart) + ' – ' + U.fmtDate(fyEnd) + (fy === 2025 ? ' (platform data available from January 2025)' : ''), u, { fy, ids }, opAnnual(fy, vis)) +
      '<section class="rd-sec"><h2>1. Portfolio results</h2><div class="rd-kpis"><div><b>' + rows.filter((r) => r.s.key === 'met').length + ' / ' + rows.length + '</b><span>measures met annual target</span></div><div><b>' + subs.length + '</b><span>deliverables submitted</span></div><div><b>' + (subs.length ? (subs.filter((r) => r.submitted <= r.due).length / subs.length * 100).toFixed(0) : '-') + '%</b><span>submitted on time</span></div><div><b>' + ms.filter((m) => m.done).length + ' / ' + ms.length + '</b><span>milestones completed</span></div></div></section>' +
      vis.map((g) => { const gr = rows.filter((r) => r.m.grantId === g.id); return '<section class="rd-sec"><h2>' + esc(g.code) + ' - ' + esc(g.name) + '</h2><table class="tbl tbl-doc"><thead><tr><th scope="col">Measure</th><th scope="col" class="num">FY actual</th><th scope="col" class="num">FY target</th><th scope="col" class="num">Variance</th><th scope="col">Status</th></tr></thead><tbody>' + gr.map((r) => '<tr><td>' + esc(r.m.name) + ' <span class="muted small">(' + (r.m.agg === 'sum' ? 'annual total' : 'annual mean') + ')</span></td><td class="num">' + U.fmtNum(r.a.actual, r.m.unit) + '</td><td class="num">' + U.fmtNum(r.a.target, r.m.unit) + '</td><td class="num ' + (r.f < 0 ? 'txt-bad' : 'txt-good') + '">' + (r.f === null ? '-' : (r.f >= 0 ? '+' : '') + r.f.toFixed(1) + '%') + '</td><td>' + ui.measureStatus(r.s) + '</td></tr>').join('') + '</tbody></table></section>'; }).join('') +
      defsSection(st.measures.filter((m) => ids.indexOf(m.grantId) >= 0)) + signoff() + '<footer class="rd-foot">GrantTrack by XL Eagle · Prepared for LifePath Systems - ADMIN-2027-RFP-002 · Sample fictional demonstration data</footer></article>';
  }
  function dqDoc(gid, vis, u) {
    const ids = gid === 'all' ? vis.map((g) => g.id) : [gid];
    const Q = S.quality(ids);
    const st = S.get();
    const byRule = {};
    Q.openExceptions.forEach((e) => { byRule[e.issue.rule] = (byRule[e.issue.rule] || 0) + 1; });
    const cas = st.correctiveActions.filter((c) => ids.indexOf(c.grantId) >= 0 && /duplicate|data|Indicator|interface/i.test(c.issue));
    lastExport = { name: 'DataQuality_' + (gid === 'all' ? 'Portfolio' : S.grant(gid).code), sheets: [{ name: 'Exceptions', cols: [{ label: 'Record', get: (e) => e.rec.id }, { label: 'Form', get: (e) => e.form.name }, { label: 'Rule', get: (e) => e.issue.rule }, { label: 'Category', get: (e) => e.issue.category }, { label: 'Severity', get: (e) => e.issue.severity }, { label: 'Message', get: (e) => e.issue.msg }], rows: Q.openExceptions }, { name: 'Corrections', cols: [{ label: 'When', key: 'ts' }, { label: 'Record', get: (c) => c.rec.id }, { label: 'Field', key: 'field' }, { label: 'Old', key: 'old' }, { label: 'New', key: 'new' }, { label: 'Reason', key: 'reason' }], rows: Q.corrections }] };
    return '<article class="report-doc" aria-label="Data quality report">' + docHeader('Data Quality Report', (gid === 'all' ? 'All grants in scope' : esc(S.grant(gid).name)) + ' · as of ' + U.fmtDate(GT.DEMO_TODAY), u, { ids, n: Q.records, e: Q.exceptions.length }, opQuality(gid, vis)) +
      '<section class="rd-sec"><h2>1. Scores</h2><div class="rd-kpis"><div><b>' + Q.score.toFixed(1) + '</b><span>overall score</span></div><div><b>' + Q.completeness.toFixed(1) + '%</b><span>completeness</span></div><div><b>' + Q.accuracy.toFixed(1) + '%</b><span>accuracy</span></div><div><b>' + Q.timeliness.toFixed(1) + '%</b><span>timeliness</span></div><div><b>' + Q.consistency.toFixed(1) + '%</b><span>consistency</span></div></div><p>' + Q.records + ' active records assessed; ' + Q.voided + ' voided as duplicates. Monthly measure completeness (FY2027 to date): ' + Q.measureCompl.toFixed(1) + '%.</p></section>' +
      '<section class="rd-sec"><h2>2. Validation exceptions by rule</h2><table class="tbl tbl-doc"><thead><tr><th scope="col">Rule</th><th scope="col" class="num">Open exceptions</th></tr></thead><tbody>' + Object.keys(byRule).map((k) => '<tr><td>' + esc(k) + '</td><td class="num">' + byRule[k] + '</td></tr>').join('') + '</tbody></table></section>' +
      '<section class="rd-sec"><h2>3. Exceptions list</h2><table class="tbl tbl-doc"><thead><tr><th scope="col">Record</th><th scope="col">Form</th><th scope="col">Rule</th><th scope="col">Issue</th></tr></thead><tbody>' + Q.openExceptions.map((e) => '<tr><td>' + esc(e.rec.id) + '</td><td>' + esc(e.form.name) + '</td><td>' + esc(e.issue.rule) + '</td><td>' + esc(e.issue.msg) + '</td></tr>').join('') + '</tbody></table></section>' +
      '<section class="rd-sec"><h2>4. Corrections documented</h2><table class="tbl tbl-doc"><thead><tr><th scope="col">When</th><th scope="col">Record</th><th scope="col">Field</th><th scope="col">Original → corrected</th><th scope="col">Reason</th></tr></thead><tbody>' + Q.corrections.map((c) => '<tr><td>' + U.fmtTs(c.ts) + '</td><td>' + esc(c.rec.id) + '</td><td>' + esc(c.field) + '</td><td>' + esc(c.old) + ' → ' + esc(c.new) + '</td><td>' + esc(c.reason) + '</td></tr>').join('') + '</tbody></table></section>' +
      '<section class="rd-sec"><h2>5. Sampling and source reconciliation</h2><p>' + esc(st.sampling.note) + ' Sample of ' + st.sampling.size + ' records drawn ' + U.fmtDate(st.sampling.lastDrawn) + '; discrepancy rate ' + (st.sampling.size ? (st.sampling.discrepancies / st.sampling.size * 100).toFixed(0) : 0) + '% (threshold 5%).</p></section>' +
      '<section class="rd-sec"><h2>6. Corrective actions related to data quality</h2>' + (cas.length ? '<ul>' + cas.map((c) => '<li><strong>' + esc(c.id) + '</strong> ' + esc(c.issue) + ' - ' + esc(c.status) + ' (due ' + U.fmtDate(c.due) + ')</li>').join('') + '</ul>' : '<p>None.</p>') + '</section>' +
      '<section class="rd-sec rd-defs"><h2>Definitions</h2><ul>' + Object.keys(S.QUALITY_DEFS).map((k) => '<li><strong>' + k + ':</strong> ' + esc(S.QUALITY_DEFS[k]) + '</li>').join('') + '</ul></section>' + signoff() + '<footer class="rd-foot">GrantTrack by XL Eagle · Prepared for LifePath Systems - ADMIN-2027-RFP-002 · Sample fictional demonstration data</footer></article>';
  }
  function stdMount(p) {
    const q = p.q || {};
    const go = (k, v) => { const nq = Object.assign({}, q); nq[k] = v; location.hash = '#/reports/' + p.id + '?' + Object.keys(nq).map((x) => x + '=' + encodeURIComponent(nq[x])).join('&'); };
    [['rp-grant', 'grant'], ['rp-q', 'q'], ['rp-m', 'm'], ['rp-fy', 'fy']].forEach(([id, k]) => { const el = document.getElementById(id); if (el) el.addEventListener('change', () => go(k, el.value)); });
    document.getElementById('btn-print').addEventListener('click', () => { S.audit('Export', 'Report', p.id, '', '', 'PDF/print', lastExport && lastExport.name); window.print(); });
    document.getElementById('btn-csv').addEventListener('click', () => { const s = lastExport.sheets[0]; U.downloadCSV(lastExport.name + '.csv', s.rows, s.cols); S.audit('Export', 'Report', p.id, '', '', 'CSV', lastExport.name); });
    document.getElementById('btn-xlsx').addEventListener('click', () => { U.downloadXLSX(lastExport.name + '.xlsx', lastExport.sheets); S.audit('Export', 'Report', p.id, '', '', 'XLSX', lastExport.name); });
    if (p.id === 'quarterly') {
      const vis = S.visibleGrants();
      const gid = q.grant && vis.some((g) => g.id === q.grant) ? q.grant : vis[0].id;
      const qq = quarters().find((x) => x.id === q.q) || quarters()[0];
      const end = qq.months[2];
      const [ey, em] = end.split('-').map(Number);
      const startD = new Date(Date.UTC(ey, em - 12, 1));
      const months = U.monthRange(U.iso(startD).slice(0, 7), end);
      S.measuresFor(gid).forEach((m) => {
        const ms = months.filter((x) => x in m.data);
        ui.makeChart('rq-' + m.id, {
          type: 'line',
          data: { labels: ms.map((x) => U.monthLabel(x)), datasets: [{ label: 'Actual', data: ms.map((x) => m.data[x]), borderColor: '#1d4ed8', backgroundColor: 'rgba(29,78,216,.12)', fill: true, tension: 0.3, pointRadius: ms.map((x) => (qq.months.indexOf(x) >= 0 ? 3 : 0)), borderWidth: 2 }, { label: 'Target', data: ms.map((x) => m.targets[x]), borderColor: '#6b737f', borderDash: [5, 4], pointRadius: 0, borderWidth: 1.5 }] },
          options: { animation: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 6, font: { size: 9 } } }, y: { ticks: { font: { size: 9 } } } } }
        });
      });
    }
  }

  // ---------- ad hoc ----------
  let ah = { grants: ['G1', 'G2'], measures: null, from: '2025-12', to: '2026-11', gran: 'month', ran: false };
  function adhoc() {
    const vis = S.visibleGrants();
    ah.grants = ah.grants.filter((g) => vis.some((x) => x.id === g));
    if (!ah.grants.length) ah.grants = [vis[0].id];
    const ms = S.get().measures.filter((m) => ah.grants.indexOf(m.grantId) >= 0);
    if (!ah.measures) ah.measures = ms.slice(0, 3).map((m) => m.id);
    ah.measures = ah.measures.filter((id) => ms.some((m) => m.id === id));
    const months = U.monthRange(GT.DATA_RANGE.from, GT.DATA_RANGE.to);
    const res = ah.ran ? adhocData() : null;
    return ui.pageHead('Ad hoc report builder', 'Select grants, measures, period and granularity. Results use the same definitions as standard reports.', '', [{ label: 'Reports', href: '#/reports' }, { label: 'Ad hoc builder' }]) +
      '<div class="grid-adhoc"><section class="card" aria-labelledby="ah-h"><h2 class="h3" id="ah-h">Report criteria</h2>' +
        '<fieldset class="field"><legend>Grants</legend><div class="chk-col">' + vis.map((g) => '<label class="check"><input type="checkbox" data-ahg="' + g.id + '"' + (ah.grants.indexOf(g.id) >= 0 ? ' checked' : '') + '> ' + esc(g.code) + '</label>').join('') + '</div></fieldset>' +
        '<fieldset class="field"><legend>Measures</legend><div class="chk-col">' + ms.map((m) => '<label class="check"><input type="checkbox" data-ahm="' + m.id + '"' + (ah.measures.indexOf(m.id) >= 0 ? ' checked' : '') + '> <span>' + esc(m.name) + ' <span class="muted small">(' + esc(S.grant(m.grantId).code) + ')</span></span></label>').join('') + '</div></fieldset>' +
        '<div class="form-grid"><div class="field"><label for="ah-from">From</label><select id="ah-from">' + months.map((m) => '<option value="' + m + '"' + (m === ah.from ? ' selected' : '') + '>' + U.monthLabel(m, true) + '</option>').join('') + '</select></div><div class="field"><label for="ah-to">To</label><select id="ah-to">' + months.map((m) => '<option value="' + m + '"' + (m === ah.to ? ' selected' : '') + '>' + U.monthLabel(m, true) + '</option>').join('') + '</select></div></div>' +
        '<fieldset class="field"><legend>Granularity</legend><label class="check"><input type="radio" name="ah-gran" value="month"' + (ah.gran === 'month' ? ' checked' : '') + '> Month</label><label class="check"><input type="radio" name="ah-gran" value="quarter"' + (ah.gran === 'quarter' ? ' checked' : '') + '> Quarter (Center FY)</label></fieldset>' +
        '<button type="button" class="btn btn-primary btn-block" id="btn-ah-run">Run report</button></section>' +
      '<section class="card" aria-labelledby="ahr-h"><div class="card-head"><h2 class="h3" id="ahr-h">Results</h2>' + (res ? '<div class="row-gap tight"><button type="button" class="btn btn-sm" id="btn-ah-csv">' + ui.icon('download') + 'CSV</button><button type="button" class="btn btn-sm" id="btn-ah-xlsx">' + ui.icon('download') + 'Excel</button></div>' : '') + '</div>' +
        (res ? '<p class="muted small">' + res.cols.length + ' periods · ' + res.rows.length + ' measures · % of target shown so measures with different units can be compared on one chart.</p>' + ui.chartFig('ch-ah', 'Percent of target by ' + ah.gran, 'Line chart comparing each selected measure as percent of its target.', [{ label: 'Measure', get: (r) => r.m.name }].concat(res.cols.map((c, i) => ({ label: c.label, num: true, get: (r) => U.fmtNum(r.vals[i].actual, r.m.unit) }))), res.rows, 280) +
          ui.table([{ label: 'Measure', html: (r) => esc(r.m.name) + '<div class="muted small">' + esc(S.grant(r.m.grantId).code) + '</div>' }].concat(res.cols.map((c, i) => ({ label: c.label, num: true, html: (r) => { const v = r.vals[i]; return v.actual === null ? '<span class="muted">-</span>' : '<span class="txt-' + ({ met: 'good', near: 'warn', below: 'bad' }[S.status(r.m, v.actual, v.target).key] || '') + '">' + U.fmtNum(v.actual, r.m.unit) + '</span>'; } }))), res.rows, { label: 'Ad hoc results' })
          : '<div class="empty-state">' + ui.icon('reports', 'big') + '<p>Choose criteria and select <strong>Run report</strong>.</p></div>') + '</section></div>';
  }
  function adhocData() {
    const months = U.monthRange(ah.from <= ah.to ? ah.from : ah.to, ah.to >= ah.from ? ah.to : ah.from);
    let cols;
    if (ah.gran === 'month') cols = months.map((m) => ({ label: U.monthLabel(m), months: [m] }));
    else {
      const g = {};
      months.forEach((m) => { const k = 'FY' + String(U.fyOf(m)).slice(2) + ' Q' + U.fyQuarterOf(m); (g[k] = g[k] || []).push(m); });
      cols = Object.keys(g).map((k) => ({ label: k, months: g[k] }));
    }
    const rows = ah.measures.map((id) => { const m = S.measure(id); return { m, vals: cols.map((c) => S.aggregate(m, c.months)) }; });
    return { cols, rows };
  }
  function adhocMount() {
    const main = document.getElementById('main');
    main.querySelectorAll('[data-ahg]').forEach((c) => c.addEventListener('change', () => { ah.grants = Array.from(main.querySelectorAll('[data-ahg]:checked')).map((x) => x.dataset.ahg); ah.ran = false; GT.app.render(true); }));
    main.querySelectorAll('[data-ahm]').forEach((c) => c.addEventListener('change', () => { ah.measures = Array.from(main.querySelectorAll('[data-ahm]:checked')).map((x) => x.dataset.ahm); }));
    document.getElementById('ah-from').addEventListener('change', (e) => { ah.from = e.target.value; });
    document.getElementById('ah-to').addEventListener('change', (e) => { ah.to = e.target.value; });
    main.querySelectorAll('[name=ah-gran]').forEach((r) => r.addEventListener('change', () => { ah.gran = r.value; }));
    document.getElementById('btn-ah-run').addEventListener('click', () => {
      if (!ah.measures.length) { ui.toast('Select at least one measure', 'error'); return; }
      ah.ran = true;
      S.audit('Run report', 'Ad hoc report', ah.measures.join(','), '', '', ah.from + '..' + ah.to + ' / ' + ah.gran, '');
      GT.app.render(true);
    });
    if (!ah.ran) return;
    const res = adhocData();
    ui.makeChart('ch-ah', {
      type: 'line',
      data: { labels: res.cols.map((c) => c.label), datasets: res.rows.map((r, i) => ({ label: r.m.name + ' (' + S.grant(r.m.grantId).code + ')', data: r.vals.map((v) => (v.actual === null || !v.target ? null : U.round(r.m.direction === 'up' ? v.actual / v.target * 100 : v.target / v.actual * 100, 1))), borderColor: ui.COLORS[i % ui.COLORS.length], backgroundColor: ui.COLORS[i % ui.COLORS.length], tension: 0.3, borderWidth: 2, pointRadius: 2, spanGaps: false })) },
      options: { scales: { y: { ticks: { callback: (v) => v + '%' } } }, plugins: { annotation: {} } }
    });
    const flat = [];
    res.rows.forEach((r) => res.cols.forEach((c, i) => flat.push({ grant: S.grant(r.m.grantId).code, measure: r.m.name, unit: r.m.unit, period: c.label, actual: r.vals[i].actual, target: r.vals[i].target, status: S.status(r.m, r.vals[i].actual, r.vals[i].target).label })));
    const cols = [{ label: 'Grant', key: 'grant' }, { label: 'Measure', key: 'measure' }, { label: 'Unit', key: 'unit' }, { label: 'Period', key: 'period' }, { label: 'Actual', key: 'actual' }, { label: 'Target', key: 'target' }, { label: 'Status', key: 'status' }];
    document.getElementById('btn-ah-csv').addEventListener('click', () => { U.downloadCSV('adhoc_report.csv', flat, cols); S.audit('Export', 'Ad hoc report', '', '', '', 'CSV', ''); });
    document.getElementById('btn-ah-xlsx').addEventListener('click', () => { U.downloadXLSX('adhoc_report.xlsx', [{ name: 'Results', cols, rows: flat }, { name: 'Definitions', cols: [{ label: 'Measure', get: (r) => r.m.name }, { label: 'Definition', get: (r) => r.m.definition }, { label: 'Aggregation', get: (r) => S.aggRule(r.m) }], rows: res.rows }]); S.audit('Export', 'Ad hoc report', '', '', '', 'XLSX', ''); });
  }

  // =============== EVALUATION ===============
  V.evaluation = {
    render: function (p) {
      const q = p.q || {};
      const st = S.get();
      const vis = S.visibleGrants().map((g) => g.id);
      const avail = Object.keys(st.evaluation).filter((id) => vis.indexOf(id) >= 0);
      if (!avail.length) return ui.pageHead('Evaluation', '') + '<div class="card empty-state"><p>No evaluation plans for your assigned grants.</p></div>';
      const gid = q.grant && avail.indexOf(q.grant) >= 0 ? q.grant : avail[0];
      const ev = st.evaluation[gid];
      const g = S.grant(gid);
      const col = (title, items, cls) => '<div class="lm-col ' + cls + '"><h3>' + title + '</h3><ul role="list">' + items.map((i) => '<li>' + esc(i) + '</li>').join('') + '</ul></div>';
      return ui.pageHead('Evaluation framework', 'Logic models and evaluation plans with measurable goals, indicators, data sources and methods.', '<button type="button" class="btn" id="btn-ev-csv">' + ui.icon('download') + 'Export plan (CSV)</button>') +
        ui.tabs('Grants with evaluation plans', avail.map((id) => ({ id, label: S.grant(id).code, href: '#/evaluation?grant=' + id })), gid) +
        '<div class="tab-body"><section class="card"><div class="card-head"><h2 class="h3">Logic model - ' + esc(g.name) + '</h2></div><div class="logic-model" role="group" aria-label="Logic model: inputs lead to activities, outputs, short-term and long-term outcomes">' +
          col('Inputs', ev.logic.inputs, 'c1') + '<span class="lm-arrow" aria-hidden="true">→</span>' + col('Activities', ev.logic.activities, 'c2') + '<span class="lm-arrow" aria-hidden="true">→</span>' + col('Outputs', ev.logic.outputs, 'c3') + '<span class="lm-arrow" aria-hidden="true">→</span>' + col('Short-term outcomes', ev.logic.shortTerm, 'c4') + '<span class="lm-arrow" aria-hidden="true">→</span>' + col('Long-term outcomes', ev.logic.longTerm, 'c5') +
        '</div></section>' +
        '<section class="card"><div class="card-head"><h2 class="h3">Evaluation plan</h2>' + ui.btn({ label: 'Add evaluation question', id: 'btn-ev-add', icon: 'plus', perm: 'eval.edit' }) + '</div>' +
          ui.table([{ label: 'Evaluation question', get: (r) => r.q }, { label: 'Indicators', get: (r) => r.indicator }, { label: 'Data sources', get: (r) => r.source }, { label: 'Methods', get: (r) => r.method }, { label: 'Timing', get: (r) => r.timing }], ev.plan, { label: 'Evaluation plan' }) + '</section>' +
        '<div class="grid-2"><section class="card"><h2 class="h3">Human subjects & ethics determination</h2><p>' + esc(ev.irb) + '</p><p class="muted small">Determinations are documented before data collection begins; IRB, consent and privacy requirements are tracked as compliance requirements where applicable.</p></section>' +
        '<section class="card"><h2 class="h3">Linked performance measures</h2><ul class="linked" role="list">' + S.measuresFor(gid).map((m) => { const a = S.aggregate(m, S.periodMonths()); return '<li><a href="#/grants/' + gid + '?tab=measures">' + esc(m.name) + '</a> <span class="num">' + U.fmtNum(a.actual, m.unit) + '</span> ' + ui.measureStatus(S.status(m, a.actual, a.target)) + '</li>'; }).join('') + '</ul></section></div></div>';
    },
    mount: function (p) {
      const q = p.q || {};
      const st = S.get();
      const vis = S.visibleGrants().map((g) => g.id);
      const avail = Object.keys(st.evaluation).filter((id) => vis.indexOf(id) >= 0);
      const gid = q.grant && avail.indexOf(q.grant) >= 0 ? q.grant : avail[0];
      if (!gid) return;
      const ev = st.evaluation[gid];
      document.getElementById('btn-ev-csv').addEventListener('click', () => U.downloadCSV('evaluation_plan_' + S.grant(gid).code + '.csv', ev.plan, [{ label: 'Question', key: 'q' }, { label: 'Indicators', key: 'indicator' }, { label: 'Data sources', key: 'source' }, { label: 'Methods', key: 'method' }, { label: 'Timing', key: 'timing' }]));
      const add = document.getElementById('btn-ev-add');
      if (add) add.addEventListener('click', () => ui.modal({
        title: 'Add evaluation question', wide: true,
        body: '<div class="form-grid"><div class="field span-2"><label for="eq-q">Evaluation question</label><input id="eq-q"></div><div class="field"><label for="eq-i">Indicators</label><input id="eq-i"></div><div class="field"><label for="eq-s">Data sources</label><input id="eq-s"></div><div class="field"><label for="eq-m">Methods</label><input id="eq-m"></div><div class="field"><label for="eq-t">Timing</label><input id="eq-t"></div></div>',
        actions: [{ label: 'Cancel' }, { label: 'Add', cls: 'btn-primary', onClick: (c, root) => {
          const g = (id) => root.querySelector(id).value.trim();
          if (!g('#eq-q')) { ui.toast('Question is required', 'error'); return false; }
          ev.plan.push({ q: g('#eq-q'), indicator: g('#eq-i'), source: g('#eq-s'), method: g('#eq-m'), timing: g('#eq-t') });
          S.audit('Create', 'Evaluation question', gid, '', '', g('#eq-q'), '');
          GT.app.render();
        } }]
      }));
    }
  };
})();
