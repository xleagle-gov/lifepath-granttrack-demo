/* GrantTrack demo - audit trail, administration, transition export, help, accessibility */
(function () {
  'use strict';
  const GT = window.GT;
  const U = GT.util, S = GT.store, ui = GT.ui, esc = U.esc;
  const V = GT.views;

  // =============== AUDIT TRAIL ===============
  let af = { user: '', action: '', entity: '', from: '', to: '', text: '' };
  V.audit = {
    perm: 'audit.view',
    render: function () {
      const st = S.get();
      const rows = filtered();
      const actions = Array.from(new Set(st.audit.map((a) => a.action))).sort();
      const entities = Array.from(new Set(st.audit.map((a) => a.entity))).sort();
      return ui.pageHead('Audit trail', 'Every create, edit, correction, approval, export and sign-in is recorded with user, role, timestamp and old/new values. Entries are append-only.', '<button type="button" class="btn" id="btn-au-csv">' + ui.icon('download') + 'Export CSV</button>') +
        '<form class="card filters" id="au-form" role="search" aria-label="Filter audit trail"><div class="filter-grid">' +
          '<div class="field"><label for="au-user">User</label><select id="au-user"><option value="">All users</option>' + st.users.map((u) => '<option value="' + u.id + '"' + (af.user === u.id ? ' selected' : '') + '>' + esc(u.name) + '</option>').join('') + '</select></div>' +
          '<div class="field"><label for="au-action">Action</label><select id="au-action"><option value="">All actions</option>' + actions.map((a) => '<option' + (af.action === a ? ' selected' : '') + '>' + esc(a) + '</option>').join('') + '</select></div>' +
          '<div class="field"><label for="au-entity">Entity</label><select id="au-entity"><option value="">All entities</option>' + entities.map((a) => '<option' + (af.entity === a ? ' selected' : '') + '>' + esc(a) + '</option>').join('') + '</select></div>' +
          '<div class="field"><label for="au-from">From</label><input type="date" id="au-from" value="' + af.from + '"></div>' +
          '<div class="field"><label for="au-to">To</label><input type="date" id="au-to" value="' + af.to + '"></div>' +
          '<div class="field"><label for="au-text">Search</label><input type="search" id="au-text" value="' + esc(af.text) + '" placeholder="ID, value, detail…"></div>' +
        '</div><div class="row-gap"><button type="submit" class="btn btn-primary btn-sm">Apply filters</button><button type="button" class="btn btn-ghost btn-sm" id="au-clear">Clear</button><span class="muted small" aria-live="polite">' + rows.length + ' of ' + st.audit.length + ' entries</span></div></form>' +
        '<div class="card pad0">' + ui.table([
          { label: 'Timestamp', html: (a) => '<span class="nowrap">' + U.fmtTs(a.ts) + '</span>' },
          { label: 'User', html: (a) => esc(S.userName(a.user)) + '<div class="muted small">' + esc(S.roleName(a.role)) + '</div>' },
          { label: 'Action', html: (a) => '<span class="act act-' + a.action.toLowerCase().replace(/\W+/g, '-') + '">' + esc(a.action) + '</span>' },
          { label: 'Entity', html: (a) => esc(a.entity) + '<div class="muted small">' + esc(a.entityId) + '</div>' },
          { label: 'Field', get: (a) => a.field },
          { label: 'Old value', html: (a) => a.old ? '<span class="val-old">' + esc(String(a.old).slice(0, 80)) + '</span>' : '' },
          { label: 'New value', html: (a) => a.new ? '<span class="val-new">' + esc(String(a.new).slice(0, 80)) + '</span>' : '' },
          { label: 'Detail', get: (a) => a.detail }
        ], rows.slice(0, 300), { label: 'Audit entries', empty: 'No entries match the filters.' }) + '</div>' + (rows.length > 300 ? '<p class="muted small">Showing first 300; export for the full set.</p>' : '');
    },
    mount: function () {
      const f = document.getElementById('au-form');
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        af = { user: v('au-user'), action: v('au-action'), entity: v('au-entity'), from: v('au-from'), to: v('au-to'), text: v('au-text') };
        GT.app.render(true);
      });
      document.getElementById('au-clear').addEventListener('click', () => { af = { user: '', action: '', entity: '', from: '', to: '', text: '' }; GT.app.render(true); });
      document.getElementById('btn-au-csv').addEventListener('click', () => {
        U.downloadCSV('GrantTrack_audit_trail.csv', filtered(), [{ label: 'Timestamp', key: 'ts' }, { label: 'User', get: (a) => S.userName(a.user) }, { label: 'Role', get: (a) => S.roleName(a.role) }, { label: 'Action', key: 'action' }, { label: 'Entity', key: 'entity' }, { label: 'Entity ID', key: 'entityId' }, { label: 'Field', key: 'field' }, { label: 'Old value', key: 'old' }, { label: 'New value', key: 'new' }, { label: 'Detail', key: 'detail' }]);
        S.audit('Export', 'Audit trail', '', '', '', 'CSV', filtered().length + ' entries');
      });
      function v(id) { return document.getElementById(id).value.trim(); }
    }
  };
  function filtered() {
    const t = af.text.toLowerCase();
    return S.get().audit.filter((a) => (!af.user || a.user === af.user) && (!af.action || a.action === af.action) && (!af.entity || a.entity === af.entity) &&
      (!af.from || a.ts.slice(0, 10) >= af.from) && (!af.to || a.ts.slice(0, 10) <= af.to) &&
      (!t || [a.entityId, a.field, a.old, a.new, a.detail, S.userName(a.user)].join(' ').toLowerCase().indexOf(t) >= 0))
      .sort((a, b) => (a.ts < b.ts ? 1 : -1));
  }

  // =============== ADMINISTRATION ===============
  V.admin = {
    perm: 'admin.view',
    render: function (p) {
      const tab = p.id || 'users';
      const tabs = [{ id: 'users', label: 'Users' }, { id: 'roles', label: 'Roles & permissions' }, { id: 'dictionary', label: 'Data dictionary' }, { id: 'periods', label: 'Reporting periods' }, { id: 'integrations', label: 'Integrations' }, { id: 'security', label: 'Security' }]
        .map((t) => Object.assign(t, { href: '#/admin/' + t.id }));
      const body = { users: aUsers, roles: aRoles, dictionary: aDict, periods: aPeriods, integrations: aInteg, security: aSec }[tab](p);
      return ui.pageHead('Administration', 'Account management, role-based permissions, grant-reporting configuration, integrations and security settings.' + (S.can('admin.edit') ? '' : ' <strong>Read-only for your role.</strong>'), '') + ui.tabs('Administration sections', tabs, tab) + '<div class="tab-body">' + body + '</div>';
    },
    mount: function (p) {
      const tab = p.id || 'users';
      const main = document.getElementById('main');
      const st = S.get();
      if (tab === 'users') {
        main.addEventListener('click', (e) => {
          const b = e.target.closest('button');
          if (!b) return;
          if (b.dataset.user || b.id === 'btn-add-user') userModal(b.dataset.user ? st.users.find((u) => u.id === b.dataset.user) : null);
        });
      }
      if (tab === 'dictionary') {
        const sel = document.getElementById('dd-grant');
        sel.addEventListener('change', () => { location.hash = '#/admin/dictionary?grant=' + sel.value; });
        const gid = sel.value;
        document.getElementById('btn-dd-csv').addEventListener('click', () => { U.downloadCSV('data_dictionary_' + S.grant(gid).code + '.csv', dictRows(gid), DICT_COLS); S.audit('Export', 'Data dictionary', gid, '', '', 'CSV', ''); });
        document.getElementById('btn-dd-xlsx').addEventListener('click', () => { U.downloadXLSX('data_dictionary_' + S.grant(gid).code + '.xlsx', [{ name: 'Data dictionary', cols: DICT_COLS, rows: dictRows(gid) }]); S.audit('Export', 'Data dictionary', gid, '', '', 'XLSX', ''); });
      }
      if (tab === 'periods') {
        main.addEventListener('click', (e) => {
          const b = e.target.closest('[data-period]');
          if (b) {
            const per = st.settings.periods.find((x) => x.id === b.dataset.period);
            const to = per.status === 'Locked' ? 'Open' : 'Locked';
            ui.modal({ title: (to === 'Locked' ? 'Lock ' : 'Unlock ') + per.label, body: '<p>' + (to === 'Locked' ? 'Locking prevents edits to records and measure values in this period.' : 'Unlocking allows edits to a closed period. Use only for approved restatements.') + '</p><div class="field"><label for="pl-r">Reason (required)</label><input id="pl-r"></div>', actions: [{ label: 'Cancel' }, { label: 'Confirm', cls: 'btn-primary', onClick: (c, root) => { const r = root.querySelector('#pl-r').value.trim(); if (!r) { ui.toast('Reason required', 'error'); return false; } per.status = to; S.audit('Configure', 'Reporting period', per.id, 'status', to === 'Locked' ? 'Open' : 'Locked', to, r); GT.app.render(); } }] });
          }
        });
        const thr = document.getElementById('set-thr');
        if (thr) thr.addEventListener('change', () => { const old = st.settings.varianceThreshold; st.settings.varianceThreshold = +thr.value; S.audit('Configure', 'Setting', 'varianceThreshold', 'value', old, thr.value, 'Variance explanation threshold'); ui.toast('Variance threshold set to ' + thr.value + '%'); });
      }
      if (tab === 'security') {
        main.querySelectorAll('[data-sec]').forEach((el) => el.addEventListener('change', () => {
          const k = el.dataset.sec;
          const old = st.settings.security[k];
          st.settings.security[k] = el.type === 'checkbox' ? el.checked : (el.type === 'number' ? +el.value : el.value);
          S.audit('Configure', 'Security setting', k, 'value', old, st.settings.security[k], 'Demonstration configuration');
          ui.toast('Setting saved (demonstration)');
        }));
      }
      if (tab === 'integrations') {
        const t = document.getElementById('btn-test-int');
        if (t) t.addEventListener('click', () => { ui.toast('Connection test simulated - production tests run after Center security review'); S.audit('Test', 'Integration', 'I1', '', '', 'simulated', ''); });
      }
    }
  };
  function aUsers() {
    const st = S.get();
    return '<div class="toolbar">' + ui.btn({ label: 'Add user', id: 'btn-add-user', cls: 'btn-primary', icon: 'plus', perm: 'admin.edit' }) + '<span class="muted small toolbar-note">Production: users are provisioned from the Center identity provider (SCIM) and roles mapped from directory groups.</span></div><div class="card pad0">' + ui.table([
      { label: 'Name', html: (u) => '<strong>' + esc(u.name) + '</strong><div class="muted small">' + esc(u.email) + '</div>' },
      { label: 'Organization', get: (u) => u.org },
      { label: 'Unit', get: (u) => u.unit },
      { label: 'Role', html: (u) => '<span class="role-tag r-' + u.role + '">' + esc(S.roleName(u.role)) + '</span>' },
      { label: 'Grant access', get: (u) => (u.grants === 'all' ? 'All grants' : u.grants.map((g) => S.grant(g).code).join(', ')) },
      { label: 'MFA', html: (u) => u.mfa ? ui.statusPill('met', 'Enrolled') : ui.statusPill('below', 'Not enrolled') },
      { label: 'Last sign-in', get: (u) => U.fmtTs(u.lastLogin) },
      { label: 'Status', html: (u) => ui.statusPill(u.active ? 'met' : 'draft', u.active ? 'Active' : 'Deactivated') },
      { label: '', html: (u) => S.can('admin.edit') ? '<button type="button" class="btn btn-ghost btn-sm" data-user="' + u.id + '">Edit</button>' : '' }
    ], st.users, { label: 'Users' }) + '</div>';
  }
  function userModal(u) {
    const st = S.get();
    const isNew = !u;
    u = u || { id: 'u' + (st.users.length + 1), name: '', email: '', role: 'PS', org: 'Center', unit: '', grants: [], active: true, mfa: true, lastLogin: '' };
    ui.modal({
      title: isNew ? 'Add user' : 'Edit user - ' + u.name, wide: true,
      body: '<div class="form-grid"><div class="field"><label for="us-n">Full name</label><input id="us-n" value="' + esc(u.name) + '"></div><div class="field"><label for="us-e">Email</label><input id="us-e" type="email" value="' + esc(u.email) + '"></div><div class="field"><label for="us-r">Role</label><select id="us-r">' + GT.ROLES.map((r) => '<option value="' + r.id + '"' + (r.id === u.role ? ' selected' : '') + '>' + esc(r.name) + '</option>').join('') + '</select></div><div class="field"><label for="us-o">Organization</label><select id="us-o"><option' + (u.org === 'Center' ? ' selected' : '') + '>Center</option><option' + (u.org === 'XL Eagle' ? ' selected' : '') + '>XL Eagle</option></select></div>' +
        '<fieldset class="field span-2"><legend>Grant access (Program Staff only; other roles see all grants)</legend><div class="chk-wrap">' + st.grants.map((g) => '<label class="check"><input type="checkbox" data-ug="' + g.id + '"' + (u.grants === 'all' || u.grants.indexOf(g.id) >= 0 ? ' checked' : '') + '> ' + esc(g.code) + '</label>').join('') + '</div></fieldset>' +
        '<label class="check"><input type="checkbox" id="us-a"' + (u.active ? ' checked' : '') + '> Active</label><label class="check"><input type="checkbox" id="us-m"' + (u.mfa ? ' checked' : '') + '> MFA enrolled (required by policy)</label></div>' +
        '<p class="muted small">Center Approver may only be assigned to Center personnel - vendor staff cannot hold submission authority.</p><p class="field-error" id="us-err" role="alert" hidden></p>',
      actions: [{ label: 'Cancel' }, { label: 'Save user', cls: 'btn-primary', onClick: (c, root) => {
        const g = (id) => root.querySelector(id);
        const err = g('#us-err');
        if (!g('#us-n').value.trim() || !g('#us-e').value.trim()) { err.textContent = 'Name and email are required.'; err.hidden = false; return false; }
        if (g('#us-r').value === 'CA' && g('#us-o').value !== 'Center') { err.textContent = 'Separation of duties: the Center Approver role can only be assigned to Center personnel.'; err.hidden = false; return false; }
        const before = u.role + '/' + (u.active ? 'active' : 'inactive');
        u.name = g('#us-n').value.trim(); u.email = g('#us-e').value.trim(); u.role = g('#us-r').value; u.org = g('#us-o').value;
        u.active = g('#us-a').checked; u.mfa = g('#us-m').checked;
        const gs = Array.from(root.querySelectorAll('[data-ug]:checked')).map((x) => x.dataset.ug);
        u.grants = u.role === 'PS' ? gs : 'all';
        if (isNew) { st.users.push(u); S.audit('Create', 'User', u.id, 'role', '', u.role, u.name); }
        else S.audit('Update', 'User', u.id, 'role/status', before, u.role + '/' + (u.active ? 'active' : 'inactive'), u.name);
        ui.toast('User saved');
        GT.app.render();
      } }]
    });
  }
  function aRoles() {
    const groups = Array.from(new Set(GT.PERMISSIONS.map((p) => p.group)));
    return '<div class="callout">' + ui.icon('info') + '<div>Least-privilege, role-based access. This matrix is the live configuration the demo enforces - switch roles in the top bar to see navigation, data scope and actions change. <strong>Separation of duties:</strong> authorizing official submissions is reserved to the Center Approver role, which cannot be assigned to vendor personnel.</div></div>' +
      '<div class="card pad0"><div class="table-wrap" tabindex="0" role="region" aria-label="Permission matrix"><table class="tbl matrix"><caption class="sr-only">Permissions by role. Check mark means the role has the permission.</caption><thead><tr><th scope="col">Permission</th>' + GT.ROLES.map((r) => '<th scope="col" class="c">' + esc(r.name) + '</th>').join('') + '</tr></thead><tbody>' +
      groups.map((g) => '<tr class="grp"><th scope="rowgroup" colspan="' + (GT.ROLES.length + 1) + '">' + esc(g) + '</th></tr>' + GT.PERMISSIONS.filter((p) => p.group === g).map((p) => '<tr' + (p.id === 'wf.authorize' ? ' class="hl"' : '') + '><th scope="row">' + esc(p.label) + '</th>' + GT.ROLES.map((r) => '<td class="c">' + (p.roles.indexOf(r.id) >= 0 ? '<span class="yes" aria-label="Allowed">' + ui.icon('check') + '</span>' : '<span class="no" aria-label="Not allowed">-</span>') + '</td>').join('') + '</tr>').join('')).join('') +
      '</tbody></table></div></div><div class="role-desc-grid">' + GT.ROLES.map((r) => '<div class="card"><h3 class="h4"><span class="role-tag r-' + r.id + '">' + esc(r.name) + '</span></h3><p class="small">' + esc(r.desc) + '</p><p class="muted small">' + S.get().users.filter((u) => u.role === r.id && u.active).length + ' active user(s)</p></div>').join('') + '</div>';
  }
  const DICT_COLS = [{ label: 'Grant', key: 'grant' }, { label: 'Object', key: 'object' }, { label: 'Element', key: 'key' }, { label: 'Label', key: 'label' }, { label: 'Type', key: 'type' }, { label: 'Required', key: 'required' }, { label: 'Allowed values / range', key: 'allowed' }, { label: 'Definition / rule', key: 'definition' }, { label: 'Source', key: 'source' }, { label: 'Version', key: 'version' }];
  function dictRows(gid) {
    const st = S.get();
    const g = S.grant(gid);
    const rows = [];
    st.forms.filter((f) => f.grantId === gid).forEach((f) => {
      f.fields.forEach((x) => rows.push({ grant: g.code, object: 'Form: ' + f.name, key: x.key, label: x.label, type: x.type, required: x.required ? (x.showIf ? 'Conditional' : 'Yes') : 'No', allowed: x.options ? x.options.join(' | ') : (x.min !== undefined || x.max !== undefined ? (x.min ?? '') + ' to ' + (x.max ?? '') : x.pattern ? 'Pattern ' + x.pattern : ''), definition: [x.help, x.notFuture ? 'No future dates' : '', x.showIf ? 'Shown when ' + x.showIf.field + ' = ' + x.showIf.equals : '', f.duplicateKey.indexOf(x.key) >= 0 ? 'Part of duplicate key' : ''].filter(Boolean).join('; '), source: 'Data entry / import', version: 'v' + f.version }));
      (f.rules || []).forEach((r) => rows.push({ grant: g.code, object: 'Form rule: ' + f.name, key: r.id, label: r.type, type: 'rule', required: '', allowed: '', definition: r.msg, source: '', version: 'v' + f.version }));
    });
    S.measuresFor(gid).forEach((m) => rows.push({ grant: g.code, object: 'Measure', key: m.id, label: m.name, type: m.unit, required: 'Monthly', allowed: 'Target ' + m.target + ' (' + (m.direction === 'up' ? 'higher is better' : 'lower is better') + ')', definition: m.definition + ' Numerator: ' + m.numerator + '. Denominator: ' + m.denominator + '. ' + S.aggRule(m), source: m.source, version: 'FY2027' }));
    return rows;
  }
  GT.dictRows = dictRows; GT.DICT_COLS = DICT_COLS;
  function aDict(p) {
    const q = p.q || {};
    const gid = q.grant && S.grant(q.grant) ? q.grant : 'G1';
    const rows = dictRows(gid);
    return '<div class="toolbar"><label class="ctl inline"><span>Grant</span><select id="dd-grant">' + S.get().grants.map((g) => '<option value="' + g.id + '"' + (g.id === gid ? ' selected' : '') + '>' + esc(g.code) + '</option>').join('') + '</select></label><button type="button" class="btn btn-sm" id="btn-dd-csv">' + ui.icon('download') + 'CSV</button><button type="button" class="btn btn-sm" id="btn-dd-xlsx">' + ui.icon('download') + 'Excel</button><span class="muted small toolbar-note">' + rows.length + ' elements · generated from live form and measure configuration</span></div>' +
      '<div class="card pad0">' + ui.table(DICT_COLS.slice(1).map((c) => ({ label: c.label, get: (r) => r[c.key] })), rows, { label: 'Data dictionary', cls: 'tbl-dict' }) + '</div>';
  }
  function aPeriods() {
    const st = S.get();
    const can = S.can('admin.edit');
    return '<div class="card pad0">' + ui.table([{ label: 'Period', get: (p) => p.label }, { label: 'Start', get: (p) => U.fmtDate(p.start) }, { label: 'End', get: (p) => U.fmtDate(p.end) }, { label: 'Status', html: (p) => ui.statusPill(p.status === 'Open' ? 'met' : 'draft', p.status) }, { label: 'Note', get: (p) => p.note }, { label: '', html: (p) => can ? '<button type="button" class="btn btn-ghost btn-sm" data-period="' + p.id + '">' + (p.status === 'Locked' ? 'Unlock' : 'Lock') + '</button>' : '' }], st.settings.periods, { label: 'Reporting periods' }) + '</div>' +
      '<div class="grid-2"><div class="card"><h2 class="h3">Reporting calendar defaults</h2><dl class="facts"><dt>Center fiscal year</dt><dd>September 1 – August 31</dd><dt>Quarters</dt><dd>Q1 Sep–Nov · Q2 Dec–Feb · Q3 Mar–May · Q4 Jun–Aug</dd><dt>Monthly data due</dt><dd>' + st.settings.reportingDueDay + 'th of following month</dd><dt>Federal budget periods</dt><dd>Per notice of award (tracked per grant)</dd></dl></div>' +
      '<div class="card"><h2 class="h3">Variance policy</h2><div class="field"><label for="set-thr">Explanation required when unfavorable variance exceeds (%)</label><select id="set-thr"' + (can ? '' : ' disabled') + '>' + [5, 10, 15, 20].map((v) => '<option' + (v === st.settings.varianceThreshold ? ' selected' : '') + '>' + v + '</option>').join('') + '</select></div><p class="muted small">"Near target" band is half of this threshold. Changes are audited and apply to all reports going forward.</p></div></div>';
  }
  function aInteg() {
    const st = S.get();
    return '<div class="config-banner">' + ui.icon('info') + '<span><strong>Demonstration of configuration.</strong> Endpoints and mappings below illustrate how GrantTrack exchanges data with Center systems. No live connections exist in this demo. Every production integration requires Center authorization and security review.</span></div>' +
      '<div class="card pad0">' + ui.table([{ label: 'Integration', html: (i) => '<strong>' + esc(i.name) + '</strong>' }, { label: 'Method / format', get: (i) => i.method }, { label: 'Direction', get: (i) => i.direction }, { label: 'Endpoint', html: (i) => '<code class="wrap">' + esc(i.endpoint) + '</code>' }, { label: 'Maps to', get: (i) => i.mapping }, { label: 'Status', html: (i) => ui.statusPill(/Active/.test(i.status) ? 'met' : /pending|Available/.test(i.status) ? 'near' : 'draft', i.status) }], st.settings.integrations, { label: 'Integrations' }) + '</div>' +
      '<div class="grid-2"><div class="card"><div class="card-head"><h2 class="h3">Field mapping - EHR encounter extract → CCBHC encounter form</h2></div>' + ui.table([{ label: 'Source column', html: (m) => '<code>' + esc(m.source) + '</code>' }, { label: 'Target field', html: (m) => '<code>' + esc(m.target) + '</code>' }, { label: 'Transformation', get: (m) => m.transform }], st.settings.mapping, { label: 'Field mapping' }) + '</div>' +
      '<div class="card"><h2 class="h3">Exchange methods supported</h2><ul class="bullets"><li><strong>File:</strong> CSV and Excel import with mapping, validation report and audit (see Import data).</li><li><strong>SFTP:</strong> scheduled pickup of encrypted files from a Center-controlled host; PGP optional.</li><li><strong>REST API:</strong> read-only JSON endpoints for measures, deliverables and data quality (OAuth 2.0 client credentials, IP allow-list).</li><li><strong>Exports:</strong> CSV, Excel, PDF and state-template files for agency systems; Center staff submit to agency portals.</li><li><strong>Testing:</strong> each interface is validated with a parallel run and record-count reconciliation before go-live.</li></ul>' + ui.btn({ label: 'Test SFTP connection', id: 'btn-test-int', perm: 'admin.edit' }) + '</div></div>';
  }
  function aSec() {
    const s = S.get().settings.security;
    const can = S.can('admin.edit');
    const dis = can ? '' : ' disabled';
    const row = (label, ctl, note) => '<div class="sec-row"><div><strong>' + label + '</strong>' + (note ? '<div class="muted small">' + note + '</div>' : '') + '</div><div>' + ctl + '</div></div>';
    return '<div class="config-banner">' + ui.icon('shield') + '<span><strong>Demonstration of configuration - proposed production design.</strong> Values describe the proposed production environment and are not certifications held. Controls are finalized with Center IT security during implementation.</span></div>' +
      '<div class="grid-2"><section class="card"><h2 class="h3">Identity & access</h2>' +
        row('Require multifactor authentication', '<label class="switch"><input type="checkbox" data-sec="mfaRequired"' + (s.mfaRequired ? ' checked' : '') + dis + '><span class="sr-only">Require MFA</span><span class="slider" aria-hidden="true"></span></label>', 'Enforced for all roles. Production sign-in: Center SSO, then a second factor (authenticator app or FIDO2 key). This evaluator demo uses a shared access password instead.') +
        row('MFA methods', esc(s.mfaMethods)) +
        row('Single sign-on', esc(s.sso)) +
        row('Session timeout (minutes)', '<label class="sr-only" for="sec-to">Session timeout minutes</label><input id="sec-to" type="number" min="5" max="120" class="w-sm" data-sec="sessionTimeout" value="' + s.sessionTimeout + '"' + dis + '>', 'Idle sessions are signed out (active in this demo)') +
        row('Password policy', esc(s.passwordPolicy)) +
        row('Network restriction', esc(s.ipAllow)) +
      '</section><section class="card"><h2 class="h3">Data protection</h2>' +
        row('Encryption at rest', esc(s.encryptionRest)) +
        row('Encryption in transit', esc(s.encryptionTransit)) +
        row('42 CFR Part 2 handling', esc(s.part2)) +
        row('Audit log', esc(s.auditRetention)) +
        row('Record retention', esc(s.retention)) +
      '</section><section class="card"><h2 class="h3">Backup & disaster recovery</h2>' +
        row('Backups', esc(s.backups)) +
        row('Recovery point objective (RPO)', esc(s.rpo)) +
        row('Recovery time objective (RTO)', esc(s.rto)) +
        row('Last restore test', esc(s.lastRestoreTest)) +
        row('Last backup', 'Dec 5, 2026 02:00 - completed (simulated)') +
      '</section><section class="card"><h2 class="h3">Monitoring & response</h2>' +
        row('Security event logging', 'Centralized, alerting on anomalous access (proposed)') +
        row('Vulnerability management', 'Monthly scanning; annual third-party penetration test (proposed)') +
        row('Incident response', 'Documented plan; Center notified per BAA/contract deadlines') +
        row('Hosting', 'U.S. region, HIPAA-eligible cloud under signed BAA (proposed)') +
      '</section></div>';
  }

  // =============== TRANSITION & PORTABILITY ===============
  V.transition = {
    perm: 'export.all',
    render: function () {
      const st = S.get();
      const counts = [['Grants', st.grants.length], ['Performance measures', st.measures.length], ['Monthly measure values', st.measures.reduce((a, m) => a + Object.keys(m.data).length, 0)], ['Data records', st.records.length], ['Forms (configuration)', st.forms.length], ['Requirements / deliverables', st.requirements.length], ['Corrective actions', st.correctiveActions.length], ['Milestones', st.milestones.length], ['Audit entries', st.audit.length], ['Users', st.users.length]];
      return ui.pageHead('Export & transition', 'One-click export of all Center data in open, non-proprietary formats. The Center owns its data; there are no extraction fees or proprietary dependencies.', '') +
        '<div class="grid-2-1"><section class="card"><h2 class="h3">Export all Center data</h2><p>Produces a single ZIP bundle containing:</p><ul class="bullets"><li><code>granttrack_full_export.json</code> - complete structured dataset</li><li>One <code>.csv</code> per entity (grants, measures, monthly values, records, deliverables, corrective actions, milestones, variances, audit trail, users)</li><li><code>data_dictionary.csv</code> - every field, measure definition and validation rule</li><li><code>configuration/</code> - forms, rules, reporting periods, integration mappings</li><li><code>README.txt</code> - manifest, record counts and file checksums</li></ul>' +
          '<button type="button" class="btn btn-primary btn-lg" id="btn-export-all">' + ui.icon('download') + 'Export all Center data (.zip)</button><p class="muted small">Export is recorded in the audit trail.</p></section>' +
          '<section class="card"><h2 class="h3">Bundle contents</h2>' + ui.table([{ label: 'Entity', get: (r) => r[0] }, { label: 'Rows', num: true, get: (r) => r[1].toLocaleString() }], counts, { label: 'Bundle contents' }) + '</section></div>' +
        '<section class="card"><h2 class="h3">Final transition package (contract expiration or termination)</h2><ol class="numbered"><li><strong>Exports</strong> - full bundle above plus PDF copies of all approved submissions and reports.</li><li><strong>Documentation</strong> - data dictionary, calculation definitions, quality plan, user and administrator guides.</li><li><strong>Configuration records</strong> - form versions, validation rules, role matrix, integration mappings.</li><li><strong>Outstanding issues</strong> - open exceptions, corrective actions and pending deliverables.</li><li><strong>Assistance</strong> - knowledge-transfer sessions with the incoming provider; parallel-run support.</li><li><strong>Secure disposition</strong> - return or certified destruction of Center data as directed and permitted by law, with a certificate of destruction.</li></ol></section>';
    },
    mount: function () {
      document.getElementById('btn-export-all').addEventListener('click', exportAll);
    }
  };
  async function exportAll() {
    const st = S.get();
    const flatValues = [];
    st.measures.forEach((m) => Object.keys(m.data).forEach((ym) => flatValues.push({ measure_id: m.id, grant_id: m.grantId, month: ym, actual: m.data[ym], target: m.targets[ym] })));
    const recRows = st.records.map((r) => Object.assign({ record_id: r.id, form_id: r.formId, grant_id: r.grantId, created_by: r.createdBy, created_at: r.createdAt, voided: r.voided, corrections: r.corrections.length }, r.values));
    const recCols = Array.from(new Set([].concat.apply([], recRows.map((r) => Object.keys(r))))).map((k) => ({ key: k }));
    const varRows = Object.keys(st.varianceExplanations).map((k) => ({ key: k, measure_id: k.split('|')[0], month: k.split('|')[1], explanation: st.varianceExplanations[k].text, by: st.varianceExplanations[k].by, ts: st.varianceExplanations[k].ts }));
    const csv = (rows, cols) => '﻿' + U.toCSV(rows, cols || Object.keys(rows[0] || {}).map((k) => ({ key: k })));
    const flat = (o) => { const out = {}; Object.keys(o).forEach((k) => { out[k] = typeof o[k] === 'object' && o[k] !== null ? JSON.stringify(o[k]) : o[k]; }); return out; };
    const files = {
      'granttrack_full_export.json': JSON.stringify(Object.assign({}, st, { session: undefined, ui: undefined, exportedAt: U.nowTs(), exportedBy: S.user().name }), null, 2),
      'grants.csv': csv(st.grants.map(flat)),
      'measures.csv': csv(st.measures.map((m) => flat({ id: m.id, grantId: m.grantId, objectiveId: m.objectiveId, name: m.name, unit: m.unit, aggregation: m.agg, direction: m.direction, target: m.target, definition: m.definition, numerator: m.numerator, denominator: m.denominator, source: m.source }))),
      'measure_monthly_values.csv': csv(flatValues),
      'records.csv': csv(recRows, recCols),
      'record_corrections.csv': csv([].concat.apply([], st.records.map((r) => r.corrections.map((c) => Object.assign({ record_id: r.id }, c)))).map(flat).concat([]), [{ key: 'record_id' }, { key: 'ts' }, { key: 'by' }, { key: 'field' }, { key: 'old' }, { key: 'new' }, { key: 'reason' }]),
      'requirements_deliverables.csv': csv(st.requirements.map(flat)),
      'corrective_actions.csv': csv(st.correctiveActions.map(flat)),
      'milestones.csv': csv(st.milestones.map(flat)),
      'variance_explanations.csv': csv(varRows),
      'audit_trail.csv': csv(st.audit.map(flat)),
      'users.csv': csv(st.users.map(flat)),
      'data_dictionary.csv': csv([].concat.apply([], st.grants.map((g) => dictRows(g.id))), DICT_COLS),
      'configuration/forms.json': JSON.stringify(st.forms, null, 2),
      'configuration/settings.json': JSON.stringify(st.settings, null, 2),
      'configuration/permissions.json': JSON.stringify(GT.PERMISSIONS, null, 2),
      'configuration/evaluation_plans.json': JSON.stringify(st.evaluation, null, 2)
    };
    const manifest = ['GrantTrack - Full Center data export', 'Prepared for LifePath Systems (ADMIN-2027-RFP-002) - SAMPLE FICTIONAL DEMONSTRATION DATA', 'Exported: ' + U.nowTs() + ' by ' + S.user().name, '', 'Files:'].concat(Object.keys(files).map((f) => '  ' + f + '  (' + files[f].length.toLocaleString() + ' bytes)')).concat(['', 'Formats: UTF-8 CSV (RFC 4180) and JSON. No proprietary formats or extraction fees.']).join('\r\n');
    files['README.txt'] = manifest;
    S.audit('Export', 'All Center data', 'bundle', '', '', Object.keys(files).length + ' files', 'Transition/portability export');
    if (window.JSZip) {
      const zip = new JSZip();
      Object.keys(files).forEach((f) => zip.file(f, files[f]));
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      U.download('GrantTrack_Center_Data_Export_' + GT.DEMO_TODAY + '.zip', blob);
    } else {
      Object.keys(files).forEach((f, i) => setTimeout(() => U.download(f.replace('/', '_'), files[f]), i * 250));
    }
    ui.toast('Export bundle created (' + Object.keys(files).length + ' files)');
  }

  // =============== HELP & TRAINING ===============
  const GUIDES = {
    PS: { title: 'Program Staff quick start', steps: ['Open <a href="#/entry">Data entry</a> and choose your program\'s form.', 'Complete required fields (marked *). Conditional fields appear when needed.', 'Select <em>Validate & save</em>. Fix any errors listed at the top - each links to its field.', 'Check <a href="#/quality?tab=exceptions">Data quality → Exceptions</a> weekly for records you entered; correct them with a documented reason.', 'Prepare drafts of your deliverables in the <a href="#/compliance">Compliance calendar</a> and send them for internal review.'] },
    GM: { title: 'Grant Manager quick start', steps: ['Review your <a href="#/dashboard">portfolio dashboard</a> - the "Needs your attention" panel lists reviews, variances and exceptions.', 'Explain every reportable variance on the grant\'s <em>Variances</em> tab before routing a report.', 'Track corrective actions with owner, due date and follow-up.', 'Configure forms and validation rules in the <a href="#/forms">Form builder</a>; publish with a change note.', 'Complete internal review in the Compliance calendar and route to Center approval.'] },
    EX: { title: 'Executive quick start', steps: ['Use the <a href="#/dashboard">Executive dashboard</a> and the grant period selector to compare periods.', 'Select the (i) icon on any KPI to see exactly how it is calculated.', 'Open <a href="#/reports">Reports</a> for monthly, quarterly and annual summaries; print to PDF for board packets.', 'Review the <a href="#/audit">Audit trail</a> for approvals and changes.'] },
    CA: { title: 'Center Approver quick start', steps: ['Your dashboard lists items <em>Awaiting your authorization</em>.', 'Open the item, review the generated report, linked measures and workflow history.', 'Return for revision with a comment, or select <em>Authorize official submission</em>.', 'Confirm the attestation and type your name to e-sign. The authorization is recorded with timestamp in the audit trail.', 'Only your role can authorize submissions - vendor staff cannot submit or certify.'] },
    SA: { title: 'System Administrator quick start', steps: ['Manage accounts and roles in <a href="#/admin/users">Administration → Users</a>; MFA is enforced.', 'Review the <a href="#/admin/roles">permission matrix</a>; Center Approver cannot be assigned to vendor staff.', 'Lock closed reporting periods in <a href="#/admin/periods">Reporting periods</a>.', 'Configure integrations and security settings (demonstration of configuration).', 'Use <a href="#/transition">Export & transition</a> for full data portability.'] }
  };
  const FAQ = [
    ['Why can\'t I save my record?', 'A validation rule failed. The red summary at the top of the form lists each problem; select an item to jump to the field. Duplicate records (same key fields as an existing record) are blocked - check the existing record instead.'],
    ['How do I fix a record that was already saved?', 'Open it from Data quality → Exceptions or from the record list and select Correct. A reason is required; the original value is preserved in the correction log and audit trail.'],
    ['What does "Near target" mean?', 'The period value is unfavorable to target by no more than half the variance threshold (5% by default). Beyond the full threshold (10%), a written variance explanation is required.'],
    ['Who can submit a report to the funding agency?', 'Only a Center Approver can authorize official submissions or certifications. XL Eagle staff and program staff prepare and review but cannot submit.'],
    ['How are quarterly figures calculated?', 'Count measures are summed across the months in the quarter; rate measures are averaged. Each report includes a Definitions section and a data checksum so it can be reproduced.'],
    ['Can I get my data out?', 'Yes. Every table exports to CSV or Excel, reports print to PDF, and administrators can export all Center data in one ZIP bundle.'],
    ['How do I import a spreadsheet?', 'Use Import data: choose the target form, upload CSV, confirm the column mapping and review the validation report before importing.'],
    ['Is this real client data?', 'No. This demonstration uses entirely fictional sample data.']
  ];
  V.help = {
    render: function () {
      const role = S.role();
      const g = GUIDES[role];
      return ui.pageHead('Help & training', 'Role-specific quick-start guides, how-to articles and training resources.', '') +
        '<div class="grid-2-1"><section class="card guide"><div class="card-head"><h2 class="h3">' + esc(g.title) + '</h2><span class="role-tag r-' + role + '">Your role</span></div><ol class="numbered">' + g.steps.map((s) => '<li>' + s + '</li>').join('') + '</ol></section>' +
        '<section class="card"><h2 class="h3">Training curriculum</h2><ul class="bullets"><li><strong>Orientation</strong> (all users, 45 min, remote)</li><li><strong>Data entry & validation</strong> (Program Staff, 60 min)</li><li><strong>Quality review & corrections</strong> (Grant Managers, 60 min)</li><li><strong>Dashboards & reporting</strong> (Managers & Executives, 45 min)</li><li><strong>Configuration & administration</strong> (Administrators, 2 h)</li><li><strong>Access, security & privacy</strong> (all users, annual)</li></ul><p class="muted small">Delivered remote or onsite per the statement of work; attendance records retained.</p></section></div>' +
        '<section class="card"><h2 class="h3">Quick-start guides for every role</h2><div class="guide-grid">' + GT.ROLES.map((r) => '<details class="guide-mini"' + (r.id === role ? ' open' : '') + '><summary><span class="role-tag r-' + r.id + '">' + esc(r.name) + '</span></summary><ol>' + GUIDES[r.id].steps.map((s) => '<li>' + s + '</li>').join('') + '</ol></details>').join('') + '</div></section>' +
        '<section class="card"><div class="card-head"><h2 class="h3">Help center</h2><label class="sr-only" for="faq-q">Search help articles</label><input id="faq-q" type="search" placeholder="Search help…" class="w-md"></div><div id="faq-list">' + FAQ.map((f, i) => '<details class="faq" data-faq="' + esc((f[0] + ' ' + f[1]).toLowerCase()) + '"><summary>' + esc(f[0]) + '</summary><p>' + esc(f[1]) + '</p></details>').join('') + '</div><p id="faq-none" class="muted" hidden>No articles match.</p></section>' +
        '<section class="card"><h2 class="h3">Support</h2><dl class="facts"><dt>Technical support</dt><dd>Business days 8:00–17:00 Central; ticket portal and phone (production)</dd><dt>Response targets</dt><dd>Critical: 1 hour · High: 4 hours · Normal: 1 business day</dd><dt>Release management</dt><dd>Monthly release notes; changes tested in a staging environment before production</dd></dl></section>';
    },
    mount: function () {
      const inp = document.getElementById('faq-q');
      inp.addEventListener('input', () => {
        const t = inp.value.toLowerCase().trim();
        let n = 0;
        document.querySelectorAll('[data-faq]').forEach((d) => { const show = !t || d.dataset.faq.indexOf(t) >= 0; d.hidden = !show; if (show) n++; });
        document.getElementById('faq-none').hidden = n > 0;
      });
    }
  };

  // =============== ACCESSIBILITY ===============
  V.accessibility = {
    render: function () {
      return ui.pageHead('Accessibility statement', 'GrantTrack is designed to conform to WCAG 2.1 Level AA and Section 508.', '') +
        '<div class="grid-2-1"><section class="card prose"><h2 class="h3">Our commitment</h2><p>XL Eagle designs GrantTrack so that authorized users with varied technical experience and abilities can collect, review and report grant data independently. We target conformance with the <strong>Web Content Accessibility Guidelines (WCAG) 2.1, Level AA</strong>, Section 508 of the Rehabilitation Act, and Texas accessibility requirements for state-funded information resources (1 TAC 206 / 213).</p>' +
          '<h2 class="h3">Accessibility features in this build</h2><ul class="bullets">' +
          '<li><strong>Keyboard access</strong> - all functions operate by keyboard; a visible focus indicator is shown on every interactive element; dialogs trap focus and close with Esc.</li>' +
          '<li><strong>Skip link and landmarks</strong> - "Skip to main content" link; banner, navigation, main and contentinfo landmarks; logical heading order.</li>' +
          '<li><strong>Charts</strong> - every chart has an accessible name and summary and a "View data table" alternative with the same values.</li>' +
          '<li><strong>Color and contrast</strong> - text meets 4.5:1 contrast; status is never conveyed by color alone (text labels accompany every status pill).</li>' +
          '<li><strong>Forms</strong> - every input has a programmatic label; required fields are announced; errors are listed in an alert summary linked to fields, with <code>aria-invalid</code> and inline messages.</li>' +
          '<li><strong>Tables</strong> - header cells are marked up with scope; wide tables scroll within a labelled, focusable region.</li>' +
          '<li><strong>Status messages</strong> - confirmations are announced through a polite live region.</li>' +
          '<li><strong>Responsive and zoom</strong> - layouts reflow to tablet widths and support 200% zoom without loss of content.</li>' +
          '<li><strong>Reduced motion</strong> - animations are disabled when the operating system requests reduced motion.</li></ul>' +
          '<h2 class="h3">Testing approach</h2><p>Automated checks (axe-core) in the build pipeline, manual keyboard-only testing, screen reader testing with NVDA and JAWS on Windows and VoiceOver on macOS/iPadOS, and color-contrast verification. A VPAT/Accessibility Conformance Report (ACR) will be provided for the production release.</p>' +
          '<h2 class="h3">Known limitations of this demonstration</h2><ul class="bullets"><li>The month calendar grid is presentational; the equivalent List view is the recommended view for screen reader users.</li><li>Chart tooltips are mouse/touch only; the same values are always available in the data table alternative.</li></ul>' +
          '<h2 class="h3">Feedback</h2><p>If you encounter an accessibility barrier, contact XL Eagle support. We respond within two business days and provide the information in an accessible alternative format on request.</p></section>' +
        '<aside class="card"><h2 class="h3">Conformance summary</h2><dl class="facts"><dt>Standard</dt><dd>WCAG 2.1 AA; Section 508</dd><dt>Status</dt><dd>Designed to conform (demonstration build)</dd><dt>Assessment</dt><dd>Self-evaluation; independent audit proposed before production</dd><dt>Last reviewed</dt><dd>' + U.fmtDate(GT.DEMO_TODAY) + '</dd></dl><h3 class="h4">Keyboard shortcuts</h3><table class="tbl small"><caption class="sr-only">Keyboard shortcuts</caption><thead><tr><th scope="col">Key</th><th scope="col">Action</th></tr></thead><tbody><tr><td><kbd>Tab</kbd> / <kbd>Shift+Tab</kbd></td><td>Move between controls</td></tr><tr><td><kbd>Enter</kbd> / <kbd>Space</kbd></td><td>Activate</td></tr><tr><td><kbd>Esc</kbd></td><td>Close dialog or menu</td></tr><tr><td><kbd>Alt+M</kbd></td><td>Jump to main content</td></tr><tr><td><kbd>Alt+N</kbd></td><td>Jump to navigation</td></tr></tbody></table></aside></div>';
    }
  };
})();
