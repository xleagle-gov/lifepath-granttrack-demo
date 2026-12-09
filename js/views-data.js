/* GrantTrack demo - data entry, form builder, CSV import, data quality */
(function () {
  'use strict';
  const GT = window.GT;
  const U = GT.util, S = GT.store, ui = GT.ui, esc = U.esc;
  const V = GT.views;

  const TYPE_LABELS = { text: 'Short text', textarea: 'Long text', number: 'Number', date: 'Date', select: 'Picklist', checkbox: 'Checkbox' };
  const RULE_LABELS = { dateOrder: 'Date order (B on/after A)', dateBefore: 'Date order (A on/before B)', equalFields: 'Fields must match (warning)', maxDaysRequire: 'If days between A and B exceed N, require field', maxDaysWarn: 'Warn if days between A and B exceed N', requireIf: 'Require field when another field equals value' };

  function visibleForms() {
    const ids = S.visibleGrants().map((g) => g.id);
    return S.get().forms.filter((f) => ids.indexOf(f.grantId) >= 0);
  }

  // Render one form field (used by data entry, builder preview and correction dialogs)
  function renderField(f, value, opts) {
    opts = opts || {};
    const id = (opts.prefix || 'fld') + '-' + f.key;
    const req = f.required ? ' <span class="req" aria-hidden="true">*</span>' : '';
    const describ = [f.help ? id + '-h' : '', id + '-e'].filter(Boolean).join(' ');
    const common = ' id="' + id + '" name="' + esc(f.key) + '" aria-describedby="' + describ + '"' + (f.required ? ' aria-required="true"' : '') + (opts.disabled ? ' disabled' : '');
    let input = '';
    const v = value === undefined || value === null ? '' : value;
    if (f.type === 'select') input = '<select' + common + '><option value="">Select…</option>' + (f.options || []).map((o) => '<option' + (String(o) === String(v) ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select>';
    else if (f.type === 'textarea') input = '<textarea rows="2"' + common + '>' + esc(v) + '</textarea>';
    else if (f.type === 'checkbox') return '<div class="field field-check" data-key="' + esc(f.key) + '"' + (opts.hidden ? ' hidden' : '') + '><label class="check"><input type="checkbox"' + common + (v ? ' checked' : '') + '> ' + esc(f.label) + '</label><p class="field-error" id="' + id + '-e"></p></div>';
    else input = '<input type="' + (f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text') + '"' + common + ' value="' + esc(v) + '"' + (f.type === 'number' ? ' step="any"' + (f.min !== undefined && f.min !== '' ? ' min="' + f.min + '"' : '') + (f.max !== undefined && f.max !== '' ? ' max="' + f.max + '"' : '') : '') + '>';
    const constraints = [];
    if (f.type === 'number' && (f.min !== undefined && f.min !== '' || f.max !== undefined && f.max !== '')) constraints.push('Range ' + (f.min !== undefined && f.min !== '' ? f.min : '…') + '–' + (f.max !== undefined && f.max !== '' ? f.max : '…'));
    if (f.notFuture) constraints.push('No future dates');
    if (f.showIf) constraints.push('Conditional: shown when ' + f.showIf.field.replace(/_/g, ' ') + ' = ' + f.showIf.equals);
    return '<div class="field" data-key="' + esc(f.key) + '"' + (opts.hidden ? ' hidden' : '') + '><label for="' + id + '">' + esc(f.label) + req + '</label>' + input +
      ((f.help || constraints.length) ? '<p class="hint" id="' + id + '-h">' + esc([f.help].concat(constraints).filter(Boolean).join(' · ')) + '</p>' : '') +
      '<p class="field-error" id="' + id + '-e"></p></div>';
  }
  GT.renderField = renderField;

  function collect(root, form, prefix) {
    const vals = {};
    form.fields.forEach((f) => {
      const el = root.querySelector('#' + (prefix || 'fld') + '-' + f.key);
      if (!el) return;
      if (f.type === 'checkbox') vals[f.key] = el.checked;
      else if (f.type === 'number') vals[f.key] = el.value === '' ? '' : Number(el.value);
      else vals[f.key] = el.value.trim();
      if (!S.isVisible(f, vals)) vals[f.key] = f.type === 'checkbox' ? false : '';
    });
    return vals;
  }
  function applyVisibility(root, form, prefix) {
    const vals = collect(root, form, prefix);
    form.fields.forEach((f) => {
      const w = root.querySelector('.field[data-key="' + f.key + '"]');
      if (w) w.hidden = !S.isVisible(f, vals);
    });
  }
  function showIssues(root, form, issues, prefix) {
    root.querySelectorAll('.field-error').forEach((e) => { e.textContent = ''; });
    root.querySelectorAll('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));
    root.querySelectorAll('.field.has-error, .field.has-warn').forEach((e) => e.classList.remove('has-error', 'has-warn'));
    issues.forEach((i) => {
      const el = root.querySelector('#' + (prefix || 'fld') + '-' + i.field);
      const er = root.querySelector('#' + (prefix || 'fld') + '-' + i.field + '-e');
      if (el && i.severity === 'error') el.setAttribute('aria-invalid', 'true');
      if (er) { er.textContent = (er.textContent ? er.textContent + ' ' : '') + i.msg; er.closest('.field').classList.add(i.severity === 'error' ? 'has-error' : 'has-warn'); }
    });
  }

  // =============== DATA ENTRY ===============
  V.entry = {
    render: function (p) {
      const forms = visibleForms();
      const st = S.get();
      if (!p.id) {
        return ui.pageHead('Data entry', 'Choose a configured collection form. Validation runs as you save; records that fail rules are blocked or flagged as exceptions.', '') +
          '<div class="form-cards">' + forms.map((f) => {
            const g = S.grant(f.grantId);
            const n = st.records.filter((r) => r.formId === f.id && !r.voided).length;
            return '<div class="card form-card"><div class="muted small">' + ui.divTag(g.division) + ' ' + esc(g.code) + '</div><h2 class="h3">' + esc(f.name) + '</h2><p class="small">' + esc(f.description) + '</p><p class="muted small">' + f.fields.length + ' fields · ' + (f.rules || []).length + ' cross-field rules · v' + f.version + ' · ' + n + ' records</p><a class="btn btn-primary" href="#/entry/' + f.id + '">Open form</a></div>';
          }).join('') + '</div>';
      }
      const form = S.form(p.id);
      if (!form || forms.indexOf(form) < 0) return ui.restricted('grants.viewAll');
      const g = S.grant(form.grantId);
      const can = S.can('data.enter');
      const recs = st.records.filter((r) => r.formId === form.id).slice(-12).reverse();
      return ui.pageHead('New record - ' + form.name, esc(g.code) + ' · Form v' + form.version + ' · Required fields marked <span class="req">*</span>', '', [{ label: 'Data entry', href: '#/entry' }, { label: form.name }]) +
        '<div class="grid-entry"><section class="card" aria-labelledby="entry-h"><h2 class="h3" id="entry-h">Record details</h2>' +
          (can ? '' : '<div class="callout warn">' + ui.icon('lock') + '<div>Your role can view this form but cannot save records. ' + ui.lockNote('data.enter') + '</div></div>') +
          '<div id="err-summary" class="error-summary" role="alert" tabindex="-1" hidden></div>' +
          '<form id="entry-form" novalidate><div class="form-grid">' + form.fields.map((f) => renderField(f, '', { hidden: !S.isVisible(f, {}), disabled: !can })).join('') + '</div>' +
          '<div class="form-actions">' + (can ? '<button type="submit" class="btn btn-primary">Validate & save record</button><button type="button" class="btn btn-ghost" id="btn-example">Load example with errors</button><button type="reset" class="btn btn-ghost">Clear</button>' : '') + '</div></form></section>' +
          '<aside class="card rules-panel" aria-labelledby="rules-h"><h2 class="h3" id="rules-h">Validation rules in effect</h2><ul class="rule-list" role="list">' +
            form.fields.filter((f) => f.required).map((f) => '<li><span class="rk">Required</span>' + esc(f.label) + (f.showIf ? ' <span class="muted">(when shown)</span>' : '') + '</li>').join('') +
            form.fields.filter((f) => f.type === 'number' && (f.min !== undefined || f.max !== undefined)).map((f) => '<li><span class="rk">Range</span>' + esc(f.label) + ': ' + f.min + '–' + f.max + '</li>').join('') +
            form.fields.filter((f) => f.pattern).map((f) => '<li><span class="rk">Format</span>' + esc(f.label) + (f.help ? ' (' + esc(f.help) + ')' : '') + '</li>').join('') +
            form.fields.filter((f) => f.notFuture).map((f) => '<li><span class="rk">Date</span>' + esc(f.label) + ' not in future</li>').join('') +
            (form.rules || []).map((r) => '<li><span class="rk">Cross-field</span>' + esc(r.msg) + '</li>').join('') +
            '<li><span class="rk">Duplicate</span>Same ' + esc(form.duplicateKey.map((k) => S.fieldLabel(form, k)).join(' + ')) + '</li>' +
            '<li><span class="rk">Timeliness</span>Enter within ' + form.timelinessDays + ' days of service</li>' +
          '</ul><a class="small" href="#/forms/' + form.id + '">View form configuration</a></aside></div>' +
        '<section class="card"><div class="card-head"><h2 class="h3">Recent records</h2><a class="small" href="#/quality?tab=exceptions&grant=' + g.id + '">Open exceptions</a></div>' + recordsTable(recs, form) + '</section>';
    },
    mount: function (p) {
      if (!p.id) return;
      const form = S.form(p.id);
      const root = document.getElementById('entry-form');
      if (!root) return;
      root.addEventListener('change', () => applyVisibility(root, form));
      root.addEventListener('input', U.debounce(() => applyVisibility(root, form), 150));
      root.addEventListener('reset', () => setTimeout(() => { applyVisibility(root, form); showIssues(root, form, []); document.getElementById('err-summary').hidden = true; }, 0));
      const ex = document.getElementById('btn-example');
      if (ex) ex.addEventListener('click', () => fillExample(root, form));
      root.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!S.can('data.enter')) return;
        const vals = collect(root, form);
        const issues = S.validate(form, vals, { records: S.get().records });
        showIssues(root, form, issues);
        const errs = issues.filter((i) => i.severity === 'error');
        const warns = issues.filter((i) => i.severity === 'warning');
        const sum = document.getElementById('err-summary');
        if (errs.length || warns.length) {
          sum.hidden = false;
          sum.className = 'error-summary' + (errs.length ? '' : ' warn');
          sum.innerHTML = '<h3>' + (errs.length ? errs.length + ' validation error' + (errs.length > 1 ? 's' : '') + ' - record not saved' : warns.length + ' warning' + (warns.length > 1 ? 's' : '') + ' - review before saving') + '</h3><ul>' + issues.map((i) => '<li><a href="#fld-' + i.field + '" data-focus="fld-' + i.field + '"><span class="rk rk-' + i.rule + '">' + esc(i.rule) + '</span> ' + esc(i.msg) + '</a></li>').join('') + '</ul>' + (!errs.length ? '<button type="button" class="btn btn-sm" id="btn-save-warn">Save with documented warning</button>' : '');
          sum.focus();
          sum.querySelectorAll('[data-focus]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); const t = document.getElementById(a.dataset.focus); if (t) t.focus(); }));
          const sw = document.getElementById('btn-save-warn');
          if (sw) sw.addEventListener('click', () => save(vals, warns));
          if (errs.length) return;
          return;
        }
        save(vals, []);
      });
      function save(vals, warns) {
        const st = S.get();
        const rec = { id: 'REC-' + (10000 + st.records.length + 1 + Math.floor(Math.random() * 50)), formId: form.id, grantId: form.grantId, values: vals, createdBy: S.user().id, createdAt: U.nowTs(), updatedAt: U.nowTs(), voided: false, corrections: [], ack: null };
        if (warns.length) { rec.ack = {}; warns.forEach((w) => { rec.ack[w.rule + ':' + w.field] = { by: S.user().id, ts: U.nowTs(), note: 'Saved with warning at entry' }; }); }
        st.records.push(rec);
        S.audit('Create', 'Record', rec.id, '', '', form.name, warns.length ? warns.length + ' warning(s) acknowledged' : 'Passed all validation rules');
        ui.toast('Record ' + rec.id + ' saved');
        GT.app.render();
      }
      bindRecordTable(document.getElementById('main'));
    }
  };

  function fillExample(root, form) {
    const ex = {
      F1: { client_id: 'C-2041', service_date: '2026-12-19', service_type: 'Intake assessment', age_group: 'Adult (18-64)', duration_min: 2, suicide_screen_done: 'Yes', cssrs_risk: '', phq9: 31, discharge_date: '2026-12-21', payer: '' },
      F2: { episode_id: 'MC-12', service_date: '2026-12-04', referral_source: '988 Lifeline', response_min: 540, disposition: '' },
      F3: { child_id: 'E-31002', service_date: '2026-10-02', referral_date: '2026-10-01', eval_date: '2026-09-28', ifsp_date: '2026-11-25', family_delay: 'No', delay_reason: '' },
      F4: { client_id: 'C-40001', service_date: '2026-12-01', release_date: '2026-08-01', diagnosis_group: 'Bipolar disorder', first_tx_date: '2026-07-20', housing: '' }
    }[form.id] || {};
    // Make the F1 example also trigger duplicate detection against an existing record
    form.fields.forEach((f) => {
      const el = root.querySelector('#fld-' + f.key);
      if (!el || !(f.key in ex)) return;
      if (f.type === 'checkbox') el.checked = !!ex[f.key]; else el.value = ex[f.key];
    });
    applyVisibility(root, form);
    root.querySelector('button[type=submit]').focus();
  }

  function recordsTable(recs, form) {
    return ui.table([
      { label: 'Record', html: (r) => '<button type="button" class="btn-link" data-rec="' + r.id + '">' + esc(r.id) + '</button>' },
      { label: form ? form.fields[0].label : 'Key', get: (r) => r.values[form.fields[0].key] },
      { label: 'Date', get: (r) => U.fmtDate(r.values.service_date) },
      { label: 'Entered', html: (r) => U.fmtTs(r.createdAt) + '<div class="muted small">' + esc(S.userName(r.createdBy)) + '</div>' },
      { label: 'Validation', html: (r) => { if (r.voided) return ui.statusPill('draft', 'Voided'); const is = S.recordIssues(r); const e = is.filter((i) => i.severity === 'error').length; return is.length ? ui.statusPill(e ? 'below' : 'near', is.length + ' issue' + (is.length > 1 ? 's' : '')) : ui.statusPill('met', 'Valid'); } },
      { label: 'Corrections', num: true, get: (r) => r.corrections.length || '' }
    ], recs, { label: 'Recent records' });
  }
  function bindRecordTable(root) {
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rec]');
      if (b) recordModal(S.get().records.find((r) => r.id === b.dataset.rec));
    });
  }

  // Record detail + documented correction
  function recordModal(rec, focusIssue) {
    const form = S.form(rec.formId);
    const issues = S.recordIssues(rec);
    const can = S.can('data.correct') && !rec.voided;
    ui.modal({
      title: rec.id + ' - ' + form.name, wide: true,
      body: (issues.length ? '<div class="error-summary"><h3>' + issues.length + ' issue(s) on this record</h3><ul>' + issues.map((i) => '<li><span class="rk rk-' + i.rule + '">' + esc(i.rule) + '</span> ' + esc(i.msg) + '</li>').join('') + '</ul></div>' : '<div class="callout ok">' + ui.icon('check') + '<div>Record passes all validation rules.</div></div>') +
        '<form id="corr-form" novalidate><div class="form-grid">' + form.fields.map((f) => renderField(f, rec.values[f.key], { prefix: 'cf', hidden: !S.isVisible(f, rec.values), disabled: !can })).join('') + '</div>' +
        (can ? '<div class="field"><label for="cf-reason">Reason for correction (required - documented in correction log and audit trail)</label><input id="cf-reason" placeholder="e.g., Verified against signed progress note dated 11/14"></div>' : '<p class="small">' + (rec.voided ? 'Voided records are read-only.' : ui.lockNote('data.correct')) + '</p>') + '</form>' +
        '<h3 class="h4">Correction history</h3>' + ui.table([{ label: 'When', get: (c) => U.fmtTs(c.ts) }, { label: 'By', get: (c) => S.userName(c.by) }, { label: 'Field', get: (c) => S.fieldLabel(form, c.field) }, { label: 'Old', get: (c) => c.old }, { label: 'New', get: (c) => c.new }, { label: 'Reason', get: (c) => c.reason }], rec.corrections, { label: 'Correction history', empty: 'No corrections recorded.' }) +
        '<p class="muted small">Entered ' + U.fmtTs(rec.createdAt) + ' by ' + esc(S.userName(rec.createdBy)) + (rec.voided ? ' · Voided: ' + esc(rec.voidReason || '') : '') + '</p>',
      onOpen: (root) => {
        const f = root.querySelector('#corr-form');
        f.addEventListener('change', () => applyVisibility(f, form, 'cf'));
        showIssues(f, form, issues, 'cf');
      },
      actions: can ? [{ label: 'Close' }, { label: 'Void as duplicate', cls: 'btn-danger-ghost', onClick: (c, root) => {
        const reason = root.querySelector('#cf-reason').value.trim();
        if (!reason) { ui.toast('Enter a reason to void this record', 'error'); root.querySelector('#cf-reason').focus(); return false; }
        rec.voided = true; rec.voidReason = reason;
        rec.corrections.push({ ts: U.nowTs(), by: S.user().id, field: '(record)', old: 'active', new: 'voided', reason });
        S.audit('Void', 'Record', rec.id, 'status', 'active', 'voided', reason);
        ui.toast(rec.id + ' voided');
        GT.app.render();
      } }, { label: 'Save correction', cls: 'btn-primary', onClick: (c, root) => {
        const reason = root.querySelector('#cf-reason').value.trim();
        const f = root.querySelector('#corr-form');
        const vals = collect(f, form, 'cf');
        if (!reason) { ui.toast('A reason is required for every correction', 'error'); root.querySelector('#cf-reason').focus(); return false; }
        const changed = {};
        Object.keys(vals).forEach((k) => { if (String(vals[k]) !== String(rec.values[k] === undefined ? '' : rec.values[k])) changed[k] = vals[k]; });
        if (!Object.keys(changed).length) { ui.toast('No changes to save', 'error'); return false; }
        S.correctRecord(rec, changed, reason);
        const remaining = S.recordIssues(rec);
        ui.toast('Correction saved' + (remaining.length ? ' - ' + remaining.length + ' issue(s) remain' : ' - record now valid'));
        GT.app.render();
      } }] : [{ label: 'Close', cls: 'btn-primary' }]
    });
    void focusIssue;
  }
  GT.recordModal = recordModal;

  // =============== FORM BUILDER ===============
  let draft = null, draftId = null, editKey = null;
  V.forms = {
    render: function (p) {
      const forms = visibleForms();
      const can = S.can('forms.build');
      if (!p.id) {
        draft = null; draftId = null;
        return ui.pageHead('Form builder', 'Configure grant-specific collection forms: standardized and user-defined fields, required controls, ranges, picklists, conditional logic, cross-field rules and duplicate keys.', ui.btn({ label: 'New form', id: 'btn-new-form', cls: 'btn-primary', icon: 'plus', perm: 'forms.build' })) +
          '<div class="card pad0">' + ui.table([
            { label: 'Form', html: (f) => '<a class="strong" href="#/forms/' + f.id + '">' + esc(f.name) + '</a><div class="muted small">' + esc(f.description) + '</div>' },
            { label: 'Grant', get: (f) => S.grant(f.grantId).code },
            { label: 'Fields', num: true, get: (f) => f.fields.length },
            { label: 'Rules', num: true, get: (f) => (f.rules || []).length + f.fields.filter((x) => x.required || x.pattern || x.min !== undefined).length },
            { label: 'Version', num: true, get: (f) => 'v' + f.version },
            { label: 'Updated', get: (f) => U.fmtDate(f.updated) },
            { label: 'Status', html: (f) => ui.statusPill(f.status === 'Published' ? 'met' : 'draft', f.status) }
          ], forms, { label: 'Forms' }) + '</div>';
      }
      const form = S.form(p.id);
      if (!form) return ui.pageHead('Form not found', '');
      if (draftId !== form.id) { draft = JSON.parse(JSON.stringify(form)); draftId = form.id; editKey = null; }
      const fieldsHtml = draft.fields.map((f, i) => {
        const meta = [TYPE_LABELS[f.type], f.required ? 'Required' : 'Optional'];
        if (f.min !== undefined && f.min !== '' || f.max !== undefined && f.max !== '') meta.push('Range ' + (f.min ?? '') + '–' + (f.max ?? ''));
        if (f.options) meta.push(f.options.length + ' options');
        if (f.pattern) meta.push('Format');
        if (f.showIf) meta.push('Conditional');
        if (draft.duplicateKey.indexOf(f.key) >= 0) meta.push('Duplicate key');
        return '<li class="fb-field' + (editKey === f.key ? ' editing' : '') + '"><div class="fb-row"><span class="fb-handle" aria-hidden="true">⋮⋮</span><div class="fb-main"><strong>' + esc(f.label) + '</strong> <code>' + esc(f.key) + '</code><div class="fb-meta">' + meta.map((m) => '<span class="tag">' + esc(m) + '</span>').join('') + '</div></div>' +
          (can ? '<div class="fb-btns"><button type="button" class="icon-btn sm" data-up="' + i + '" aria-label="Move ' + esc(f.label) + ' up"' + (i === 0 ? ' disabled' : '') + '>' + ui.icon('up') + '</button><button type="button" class="icon-btn sm" data-down="' + i + '" aria-label="Move ' + esc(f.label) + ' down"' + (i === draft.fields.length - 1 ? ' disabled' : '') + '>' + ui.icon('down') + '</button><button type="button" class="btn btn-ghost btn-sm" data-edit="' + esc(f.key) + '" aria-expanded="' + (editKey === f.key) + '">' + (editKey === f.key ? 'Close' : 'Edit') + '</button><button type="button" class="icon-btn sm" data-del="' + i + '" aria-label="Delete ' + esc(f.label) + '">' + ui.icon('trash') + '</button></div>' : '') +
          '</div>' + (editKey === f.key && can ? fieldEditor(f) : '') + '</li>';
      }).join('');
      const changed = JSON.stringify(draft) !== JSON.stringify(form);
      return ui.pageHead('Form builder - ' + form.name, esc(S.grant(form.grantId).code) + ' · Published v' + form.version + (changed ? ' · <strong class="txt-warn">Unpublished changes</strong>' : ''),
        can ? '<button type="button" class="btn" id="btn-discard"' + (changed ? '' : ' disabled') + '>Discard changes</button><button type="button" class="btn btn-primary" id="btn-publish"' + (changed ? '' : ' disabled') + '>Publish v' + (form.version + 1) + '</button>' : ui.lockNote('forms.build'),
        [{ label: 'Form builder', href: '#/forms' }, { label: form.name }]) +
        '<div class="grid-builder"><div>' +
          '<section class="card"><h2 class="h3">Form settings</h2><div class="form-grid"><div class="field span-2"><label for="fs-name">Form name</label><input id="fs-name" value="' + esc(draft.name) + '"' + (can ? '' : ' disabled') + '></div><div class="field span-2"><label for="fs-desc">Description</label><input id="fs-desc" value="' + esc(draft.description) + '"' + (can ? '' : ' disabled') + '></div><div class="field"><label for="fs-time">Timeliness standard (days)</label><input id="fs-time" type="number" min="0" value="' + draft.timelinessDays + '"' + (can ? '' : ' disabled') + '></div>' +
          '<fieldset class="field"><legend>Duplicate detection key</legend><div class="chk-wrap">' + draft.fields.map((f) => '<label class="check"><input type="checkbox" data-dup="' + esc(f.key) + '"' + (draft.duplicateKey.indexOf(f.key) >= 0 ? ' checked' : '') + (can ? '' : ' disabled') + '> ' + esc(f.label) + '</label>').join('') + '</div></fieldset></div></section>' +
          '<section class="card"><div class="card-head"><h2 class="h3">Fields (' + draft.fields.length + ')</h2>' + (can ? '<div class="add-field"><label for="add-type" class="sr-only">New field type</label><select id="add-type">' + Object.keys(TYPE_LABELS).map((t) => '<option value="' + t + '">' + TYPE_LABELS[t] + '</option>').join('') + '</select><button type="button" class="btn btn-sm" id="btn-add-field">' + ui.icon('plus') + 'Add field</button></div>' : '') + '</div><ol class="fb-list" role="list">' + fieldsHtml + '</ol></section>' +
          '<section class="card"><div class="card-head"><h2 class="h3">Cross-field validation rules (' + (draft.rules || []).length + ')</h2>' + (can ? '<button type="button" class="btn btn-sm" id="btn-add-rule">' + ui.icon('plus') + 'Add rule</button>' : '') + '</div>' +
            ui.table([{ label: 'Rule', get: (r) => RULE_LABELS[r.type] || r.type }, { label: 'Fields', get: (r) => [r.a, r.b, r.field, r.when, r.require].filter(Boolean).join(', ') + (r.days ? ' · ' + r.days + ' days' : '') + (r.equals ? ' = ' + r.equals : '') }, { label: 'Message', get: (r) => r.msg }, { label: '', html: (r, i) => can ? '<button type="button" class="icon-btn sm" data-delrule="' + r.id + '" aria-label="Delete rule">' + ui.icon('trash') + '</button>' : '' }], draft.rules || [], { label: 'Cross-field rules', empty: 'No cross-field rules.' }) + '</section>' +
        '</div><aside class="card preview" aria-labelledby="pv-h"><div class="card-head"><h2 class="h3" id="pv-h">Live preview</h2><span class="muted small">Test validation without saving</span></div><form id="pv-form" novalidate><div id="pv-sum" class="error-summary" role="alert" hidden></div>' + draft.fields.map((f) => renderField(f, '', { prefix: 'pv', hidden: !S.isVisible(f, {}) })).join('') + '<button type="submit" class="btn btn-block">Test validation</button></form></aside></div>';
    },
    mount: function (p) {
      const main = document.getElementById('main');
      if (!p.id) {
        const nb = document.getElementById('btn-new-form');
        if (nb) nb.addEventListener('click', newFormModal);
        return;
      }
      const form = S.form(p.id);
      const pv = document.getElementById('pv-form');
      pv.addEventListener('change', () => applyVisibility(pv, draft, 'pv'));
      pv.addEventListener('submit', (e) => {
        e.preventDefault();
        const vals = collect(pv, draft, 'pv');
        const issues = S.validate(draft, vals, { records: S.get().records });
        showIssues(pv, draft, issues, 'pv');
        const sum = document.getElementById('pv-sum');
        sum.hidden = false;
        sum.className = 'error-summary' + (issues.length ? '' : ' ok');
        sum.innerHTML = issues.length ? '<h3>' + issues.length + ' issue(s) found</h3><ul>' + issues.map((i) => '<li><span class="rk rk-' + i.rule + '">' + esc(i.rule) + '</span> ' + esc(i.msg) + '</li>').join('') + '</ul>' : '<h3>All validation rules passed</h3>';
      });
      const rerender = () => { GT.app.render(true); };
      const setVal = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('change', () => { fn(el.value); rerender(); }); };
      setVal('fs-name', (v) => { draft.name = v; });
      setVal('fs-desc', (v) => { draft.description = v; });
      setVal('fs-time', (v) => { draft.timelinessDays = +v; });
      main.querySelectorAll('[data-dup]').forEach((c) => c.addEventListener('change', () => {
        const k = c.dataset.dup;
        draft.duplicateKey = draft.duplicateKey.filter((x) => x !== k);
        if (c.checked) draft.duplicateKey.push(k);
        rerender();
      }));
      main.addEventListener('click', (e) => {
        const t = e.target.closest('button');
        if (!t) return;
        if (t.dataset.up) { const i = +t.dataset.up; draft.fields.splice(i - 1, 0, draft.fields.splice(i, 1)[0]); rerender(); }
        else if (t.dataset.down) { const i = +t.dataset.down; draft.fields.splice(i + 1, 0, draft.fields.splice(i, 1)[0]); rerender(); }
        else if (t.dataset.edit) { editKey = editKey === t.dataset.edit ? null : t.dataset.edit; rerender(); }
        else if (t.dataset.del) { const f = draft.fields[+t.dataset.del]; if (confirm('Delete field "' + f.label + '"? Existing records keep their values.')) { draft.fields.splice(+t.dataset.del, 1); draft.duplicateKey = draft.duplicateKey.filter((k) => k !== f.key); rerender(); } }
        else if (t.dataset.delrule) { draft.rules = draft.rules.filter((r) => r.id !== t.dataset.delrule); rerender(); }
        else if (t.id === 'btn-add-field') {
          const type = document.getElementById('add-type').value;
          let k = 'custom_field_' + (draft.fields.length + 1);
          draft.fields.push({ key: k, label: 'New ' + TYPE_LABELS[type].toLowerCase() + ' field', type, required: false, options: type === 'select' ? ['Option A', 'Option B'] : undefined });
          editKey = k; rerender();
        }
        else if (t.id === 'btn-apply-field') applyField();
        else if (t.id === 'btn-add-rule') ruleModal();
        else if (t.id === 'btn-discard') { draft = JSON.parse(JSON.stringify(form)); editKey = null; rerender(); }
        else if (t.id === 'btn-publish') publish(form);
      });
      function applyField() {
        const f = draft.fields.find((x) => x.key === editKey);
        const g = (id) => document.getElementById(id);
        const newKey = g('fe-key').value.trim().replace(/[^a-z0-9_]/gi, '_').toLowerCase();
        if (!newKey || !g('fe-label').value.trim()) { ui.toast('Label and key are required', 'error'); return; }
        if (newKey !== f.key && draft.fields.some((x) => x.key === newKey)) { ui.toast('Field key must be unique', 'error'); return; }
        draft.duplicateKey = draft.duplicateKey.map((k) => (k === f.key ? newKey : k));
        f.key = newKey;
        f.label = g('fe-label').value.trim();
        f.type = g('fe-type').value;
        f.required = g('fe-req').checked;
        f.help = g('fe-help').value.trim() || undefined;
        const mn = g('fe-min') ? g('fe-min').value : '', mx = g('fe-max') ? g('fe-max').value : '';
        f.min = mn === '' ? undefined : +mn; f.max = mx === '' ? undefined : +mx;
        f.pattern = g('fe-pat') && g('fe-pat').value.trim() ? g('fe-pat').value.trim() : undefined;
        f.notFuture = g('fe-nf') ? g('fe-nf').checked : undefined;
        f.options = f.type === 'select' ? g('fe-opts').value.split(/[\n,]/).map((s) => s.trim()).filter(Boolean) : undefined;
        const sf = g('fe-sif').value, se = g('fe-sie').value.trim();
        f.showIf = sf && se ? { field: sf, equals: se } : undefined;
        editKey = null;
        ui.toast('Field updated (unpublished)');
        GT.app.render(true);
      }
    }
  };

  function fieldEditor(f) {
    const others = draft.fields.filter((x) => x.key !== f.key);
    return '<div class="fb-editor"><div class="form-grid">' +
      '<div class="field"><label for="fe-label">Label</label><input id="fe-label" value="' + esc(f.label) + '"></div>' +
      '<div class="field"><label for="fe-key">Field key (data dictionary name)</label><input id="fe-key" value="' + esc(f.key) + '"></div>' +
      '<div class="field"><label for="fe-type">Type</label><select id="fe-type">' + Object.keys(TYPE_LABELS).map((t) => '<option value="' + t + '"' + (t === f.type ? ' selected' : '') + '>' + TYPE_LABELS[t] + '</option>').join('') + '</select></div>' +
      '<div class="field"><span class="lbl">Controls</span><label class="check"><input type="checkbox" id="fe-req"' + (f.required ? ' checked' : '') + '> Required</label>' + (f.type === 'date' ? '<label class="check"><input type="checkbox" id="fe-nf"' + (f.notFuture ? ' checked' : '') + '> Disallow future dates</label>' : '') + '</div>' +
      (f.type === 'number' ? '<div class="field"><label for="fe-min">Minimum</label><input id="fe-min" type="number" step="any" value="' + (f.min ?? '') + '"></div><div class="field"><label for="fe-max">Maximum</label><input id="fe-max" type="number" step="any" value="' + (f.max ?? '') + '"></div>' : '') +
      (f.type === 'text' ? '<div class="field"><label for="fe-pat">Format (regular expression)</label><input id="fe-pat" value="' + esc(f.pattern || '') + '" placeholder="^C-\\d{5}$"></div>' : '') +
      (f.type === 'select' ? '<div class="field span-2"><label for="fe-opts">Picklist options (one per line)</label><textarea id="fe-opts" rows="4">' + esc((f.options || []).join('\n')) + '</textarea></div>' : '') +
      '<div class="field"><label for="fe-sif">Show only when field…</label><select id="fe-sif"><option value="">(always shown)</option>' + others.map((o) => '<option value="' + esc(o.key) + '"' + (f.showIf && f.showIf.field === o.key ? ' selected' : '') + '>' + esc(o.label) + '</option>').join('') + '</select></div>' +
      '<div class="field"><label for="fe-sie">…equals value</label><input id="fe-sie" value="' + esc(f.showIf ? f.showIf.equals : '') + '"></div>' +
      '<div class="field span-2"><label for="fe-help">Help text</label><input id="fe-help" value="' + esc(f.help || '') + '"></div>' +
      '</div><div class="row-gap"><button type="button" class="btn btn-primary btn-sm" id="btn-apply-field">Apply</button></div></div>';
  }

  function ruleModal() {
    const opts = draft.fields.map((f) => '<option value="' + esc(f.key) + '">' + esc(f.label) + '</option>').join('');
    ui.modal({
      title: 'Add cross-field rule',
      body: '<div class="field"><label for="r-type">Rule type</label><select id="r-type">' + Object.keys(RULE_LABELS).map((k) => '<option value="' + k + '">' + RULE_LABELS[k] + '</option>').join('') + '</select></div><div class="form-grid"><div class="field"><label for="r-a">Field A</label><select id="r-a">' + opts + '</select></div><div class="field"><label for="r-b">Field B</label><select id="r-b">' + opts + '</select></div><div class="field"><label for="r-n">Days (N) or trigger value</label><input id="r-n"></div><div class="field"><label for="r-c">Field to require (conditional rules)</label><select id="r-c">' + opts + '</select></div></div><div class="field"><label for="r-msg">Error message shown to users</label><input id="r-msg" placeholder="e.g., Evaluation date cannot precede referral date."></div>',
      actions: [{ label: 'Cancel' }, { label: 'Add rule', cls: 'btn-primary', onClick: (c, root) => {
        const g = (id) => root.querySelector(id).value;
        const type = g('#r-type'), a = g('#r-a'), b = g('#r-b'), n = g('#r-n').trim(), msg = g('#r-msg').trim();
        if (!msg) { ui.toast('Message is required', 'error'); return false; }
        const rq = g('#r-c');
        const r = { id: 'X' + Date.now().toString(36), type, msg };
        if (type === 'requireIf') Object.assign(r, { when: a, equals: n, field: rq });
        else if (type === 'maxDaysRequire') Object.assign(r, { a, b, days: +n || 30, require: rq });
        else if (type === 'maxDaysWarn') Object.assign(r, { a, b, days: +n || 30 });
        else Object.assign(r, { a, b });
        draft.rules = (draft.rules || []).concat([r]);
        GT.app.render(true);
      } }]
    });
  }

  function publish(form) {
    const before = form.fields.map((f) => f.key).join(',');
    const after = draft.fields.map((f) => f.key).join(',');
    ui.modal({
      title: 'Publish form version ' + (form.version + 1),
      body: '<p>Publishing makes this configuration live for data entry and imports. Existing records are re-validated against the new rules; the previous version is retained for audit.</p><div class="field"><label for="pub-note">Change note (required)</label><input id="pub-note" placeholder="e.g., Added referral source field per HHSC data request"></div>',
      actions: [{ label: 'Cancel' }, { label: 'Publish', cls: 'btn-primary', onClick: (c, root) => {
        const note = root.querySelector('#pub-note').value.trim();
        if (!note) { ui.toast('Change note is required', 'error'); return false; }
        const st = S.get();
        const idx = st.forms.indexOf(form);
        const nf = JSON.parse(JSON.stringify(draft));
        nf.version = form.version + 1; nf.updated = GT.DEMO_TODAY;
        st.forms[idx] = nf;
        draftId = null;
        S.audit('Publish', 'Form', form.id, 'version', form.version, nf.version, note + (before !== after ? ' · fields: ' + after : ''));
        ui.toast(nf.name + ' v' + nf.version + ' published');
        GT.app.render();
      } }]
    });
  }

  function newFormModal() {
    ui.modal({
      title: 'New collection form',
      body: '<div class="field"><label for="nf-name">Form name</label><input id="nf-name" placeholder="e.g., Peer Recovery Contact Log"></div><div class="field"><label for="nf-g">Grant</label><select id="nf-g">' + ui.grantOptions('G4') + '</select></div><p class="muted small">Starts with standard fields (Client ID, Service date) which you can modify.</p>',
      actions: [{ label: 'Cancel' }, { label: 'Create', cls: 'btn-primary', onClick: (c, root) => {
        const name = root.querySelector('#nf-name').value.trim();
        if (!name) { ui.toast('Form name is required', 'error'); return false; }
        const st = S.get();
        const id = 'F' + (st.forms.length + 1);
        st.forms.push({ id, grantId: root.querySelector('#nf-g').value, name, version: 0, status: 'Draft', updated: GT.DEMO_TODAY, description: 'User-defined form.', duplicateKey: ['client_id', 'service_date'], timelinessDays: 5,
          fields: [{ key: 'client_id', label: 'Client ID', type: 'text', required: true, pattern: '^C-\\d{5}$', help: 'Synthetic format C-12345' }, { key: 'service_date', label: 'Service date', type: 'date', required: true, notFuture: true }], rules: [] });
        S.audit('Create', 'Form', id, '', '', name, 'Draft form created');
        location.hash = '#/forms/' + id;
      } }]
    });
  }

  // =============== CSV IMPORT ===============
  let imp = { formId: 'F1', text: '', map: null, report: null };
  function sampleCSV(form) {
    const st = S.get();
    const existing = st.records.find((r) => r.formId === form.id && !r.voided);
    if (form.id === 'F1') {
      return [
        'Client ID,Service Date,Service Type,Age Group,Minutes,Suicide Screen,CSSRS Risk,PHQ9,Discharge Date,Payer',
        'C-21001,2026-12-01,Individual therapy,Adult (18-64),50,Yes,Low,8,,Medicaid',
        'C-21002,2026-12-01,Intake assessment,Adult (18-64),90,Yes,Moderate,14,,Uninsured',
        'C-21003,2026-12-02,Care coordination,Child (0-17),30,No,,,,Medicaid',
        'C-21004,2026-12-02,Psychiatric evaluation,Older adult (65+),60,Yes,Low,6,,Medicare',
        'C-21005,2026-12-02,Intake assessment,Adult (18-64),75,Yes,High,,,Medicaid',
        'C-2106,2026-12-03,Peer support,Adult (18-64),45,Yes,Low,,,Uninsured',
        'C-21007,2026-12-03,Individual therapy,Adult (18-64),700,Yes,Low,11,,Commercial',
        'C-21008,2026-12-03,Crisis intervention,Adult (18-64),120,Yes,High,22,2026-12-06,Medicaid',
        'C-21009,2026-12-04,Individual therapy,Adult (18-64),50,Yes,Low,9,,Telehealth',
        existing.values.client_id + ',' + existing.values.service_date + ',' + existing.values.service_type + ',' + existing.values.age_group + ',' + existing.values.duration_min + ',' + existing.values.suicide_screen_done + ',' + (existing.values.cssrs_risk || '') + ',' + (existing.values.phq9 === '' ? '' : existing.values.phq9) + ',,' + existing.values.payer,
        'C-21011,2026-12-04,Care coordination,Adult (18-64),20,Yes,Low,,,Medicaid',
        'C-21012,2026-12-04,Individual therapy,Adult (18-64),50,Yes,Moderate,16,,Medicaid'
      ].join('\n');
    }
    const head = form.fields.map((f) => f.label);
    const rows = st.records.filter((r) => r.formId === form.id).slice(0, 6).map((r) => form.fields.map((f) => r.values[f.key] === undefined ? '' : String(r.values[f.key])));
    return [head.join(',')].concat(rows.map((r) => r.map((v) => (/,/.test(v) ? '"' + v + '"' : v)).join(','))).join('\n');
  }
  function autoMap(headers, form) {
    const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const alias = { minutes: 'duration_min', suicidescreen: 'suicide_screen_done', cssrsrisk: 'cssrs_risk', phq9: 'phq9' };
    return headers.map((h) => {
      const n = norm(h);
      if (alias[n] && form.fields.some((f) => f.key === alias[n])) return alias[n];
      const f = form.fields.find((x) => norm(x.label) === n || norm(x.key) === n || norm(x.label).indexOf(n) === 0);
      return f ? f.key : '';
    });
  }
  V.import = {
    render: function () {
      const forms = visibleForms();
      if (!forms.some((f) => f.id === imp.formId)) imp.formId = forms[0] && forms[0].id;
      const form = S.form(imp.formId);
      const rows = imp.text ? U.parseCSV(imp.text) : [];
      const headers = rows[0] || [];
      if (rows.length && (!imp.map || imp.map.length !== headers.length)) imp.map = autoMap(headers, form);
      const rep = imp.report;
      return ui.pageHead('Import data', 'Approved import of CSV files with column mapping, a full validation report before anything is saved, and an audited import log.', '') +
        '<ol class="steps" aria-label="Import steps"><li class="' + (imp.text ? 'done' : 'cur') + '">1. Select file</li><li class="' + (rep ? 'done' : imp.text ? 'cur' : '') + '">2. Map columns</li><li class="' + (rep ? 'cur' : '') + '">3. Validation report</li><li>4. Import</li></ol>' +
        '<section class="card"><div class="form-grid"><div class="field"><label for="imp-form">Target form</label><select id="imp-form">' + forms.map((f) => '<option value="' + f.id + '"' + (f.id === imp.formId ? ' selected' : '') + '>' + esc(f.name) + ' (' + esc(S.grant(f.grantId).code) + ')</option>').join('') + '</select></div>' +
        '<div class="field"><label for="imp-file">CSV file</label><input type="file" id="imp-file" accept=".csv,text/csv"></div></div>' +
        '<div class="row-gap"><button type="button" class="btn" id="btn-sample">Load sample file (12 rows, includes errors)</button><button type="button" class="btn btn-ghost" id="btn-template">' + ui.icon('download') + 'Download CSV template</button>' + (imp.text ? '<button type="button" class="btn btn-ghost" id="btn-clear-imp">Start over</button>' : '') + '</div></section>' +
        (rows.length ? '<section class="card"><div class="card-head"><h2 class="h3">Column mapping</h2><span class="muted small">' + (rows.length - 1) + ' data rows · ' + headers.length + ' columns · mapping auto-detected, adjust as needed</span></div>' +
          ui.table([{ label: 'CSV column', get: (r) => r.h }, { label: 'Sample value', get: (r) => r.s }, { label: 'Maps to field', html: (r) => '<label class="sr-only" for="map-' + r.i + '">Field for ' + esc(r.h) + '</label><select id="map-' + r.i + '" data-map="' + r.i + '"><option value="">(ignore)</option>' + form.fields.map((f) => '<option value="' + f.key + '"' + (imp.map[r.i] === f.key ? ' selected' : '') + '>' + esc(f.label) + '</option>').join('') + '</select>' }],
            headers.map((h, i) => ({ h, i, s: (rows[1] || [])[i] || '' })), { label: 'Column mapping' }) +
          '<div class="row-gap"><button type="button" class="btn btn-primary" id="btn-validate">Validate ' + (rows.length - 1) + ' rows</button></div></section>' : '') +
        (rep ? reportHtml(rep, form) : '');
    },
    mount: function () {
      const main = document.getElementById('main');
      const form = S.form(imp.formId);
      const sel = document.getElementById('imp-form');
      sel.addEventListener('change', () => { imp = { formId: sel.value, text: '', map: null, report: null }; GT.app.render(); });
      document.getElementById('imp-file').addEventListener('change', (e) => {
        const f = e.target.files[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => { imp.text = String(rd.result); imp.map = null; imp.report = null; GT.app.render(); };
        rd.readAsText(f);
      });
      document.getElementById('btn-sample').addEventListener('click', () => { imp.text = sampleCSV(form); imp.map = null; imp.report = null; GT.app.render(); });
      document.getElementById('btn-template').addEventListener('click', () => U.download(form.id + '_template.csv', form.fields.map((f) => f.label).join(',') + '\r\n', 'text/csv'));
      const clr = document.getElementById('btn-clear-imp');
      if (clr) clr.addEventListener('click', () => { imp = { formId: imp.formId, text: '', map: null, report: null }; GT.app.render(); });
      main.querySelectorAll('[data-map]').forEach((s) => s.addEventListener('change', () => { imp.map[+s.dataset.map] = s.value; imp.report = null; }));
      const vb = document.getElementById('btn-validate');
      if (vb) vb.addEventListener('click', () => { imp.report = runImportValidation(form); GT.app.render(); setTimeout(() => { const r = document.getElementById('imp-report'); if (r) { r.scrollIntoView({ behavior: 'smooth' }); r.focus(); } }, 50); });
      main.addEventListener('click', (e) => {
        const t = e.target.closest('button');
        if (!t) return;
        if (t.id === 'btn-imp-valid' || t.id === 'btn-imp-all') doImport(form, t.id === 'btn-imp-all');
        if (t.id === 'btn-imp-report') U.downloadCSV('import_validation_report.csv', imp.report.rows, [{ label: 'Row', key: 'n' }, { label: 'Status', key: 'status' }, { label: 'Issues', get: (r) => r.issues.map((i) => i.severity.toUpperCase() + ' ' + i.rule + ': ' + i.msg).join(' | ') }]);
      });
    }
  };
  function runImportValidation(form) {
    const rows = U.parseCSV(imp.text);
    const data = rows.slice(1);
    const pending = [];
    const out = data.map((r, idx) => {
      const vals = {};
      imp.map.forEach((k, i) => {
        if (!k) return;
        const f = form.fields.find((x) => x.key === k);
        let v = (r[i] || '').trim();
        if (f.type === 'number' && v !== '') v = Number(v);
        if (f.type === 'checkbox') v = /^(y|yes|true|1)$/i.test(v);
        vals[k] = v;
      });
      const issues = S.validate(form, vals, { records: S.get().records.concat(pending) });
      const rec = { id: 'IMPORT-' + idx, formId: form.id, values: vals, voided: false };
      pending.push(rec);
      const e = issues.filter((i) => i.severity === 'error').length;
      return { n: idx + 2, vals, issues, status: e ? 'Error' : issues.length ? 'Warning' : 'Valid' };
    });
    return { rows: out, valid: out.filter((r) => r.status === 'Valid').length, warn: out.filter((r) => r.status === 'Warning').length, err: out.filter((r) => r.status === 'Error').length, dup: out.filter((r) => r.issues.some((i) => i.rule === 'duplicate')).length };
  }
  function reportHtml(rep, form) {
    return '<section class="card" id="imp-report" tabindex="-1" aria-labelledby="rep-h"><div class="card-head"><h2 class="h3" id="rep-h">Validation report</h2><button type="button" class="btn btn-ghost btn-sm" id="btn-imp-report">' + ui.icon('download') + 'Download report (CSV)</button></div>' +
      '<div class="kpi-grid kpi-4">' + ui.kpi({ label: 'Rows checked', value: rep.rows.length }) + ui.kpi({ label: 'Valid', value: rep.valid, tone: 'good' }) + ui.kpi({ label: 'Warnings', value: rep.warn, tone: rep.warn ? 'warn' : '' }) + ui.kpi({ label: 'Errors (incl. duplicates)', value: rep.err, sub: rep.dup + ' duplicate(s)', tone: rep.err ? 'bad' : '' }) + '</div>' +
      ui.table([{ label: 'Row', num: true, get: (r) => r.n }, { label: form.fields[0].label, get: (r) => r.vals[form.fields[0].key] }, { label: 'Status', html: (r) => ui.statusPill(r.status === 'Valid' ? 'met' : r.status === 'Warning' ? 'near' : 'below', r.status) }, { label: 'Issues', html: (r) => r.issues.length ? '<ul class="issue-ul">' + r.issues.map((i) => '<li><span class="rk rk-' + i.rule + '">' + esc(i.rule) + '</span> ' + esc(i.msg) + '</li>').join('') + '</ul>' : '<span class="muted">-</span>' }], rep.rows, { label: 'Validation report rows' }) +
      '<div class="row-gap">' + ui.btn({ label: 'Import ' + (rep.valid + rep.warn) + ' valid rows (skip errors)', id: 'btn-imp-valid', cls: 'btn-primary', perm: 'data.import' }) + ui.btn({ label: 'Import all ' + rep.rows.length + ' rows and flag exceptions', id: 'btn-imp-all', perm: 'data.import' }) + '</div><p class="muted small">Rows with errors that are imported are flagged as exceptions in the Data quality report and must be corrected with a documented reason.</p></section>';
  }
  function doImport(form, all) {
    const st = S.get();
    let n = 0, skipped = 0;
    imp.report.rows.forEach((r) => {
      if (!all && r.status === 'Error') { skipped++; return; }
      n++;
      st.records.push({ id: 'REC-' + (20000 + st.records.length + n), formId: form.id, grantId: form.grantId, values: r.vals, createdBy: S.user().id, createdAt: U.nowTs(), updatedAt: U.nowTs(), voided: false, corrections: [], ack: null, source: 'CSV import' });
    });
    S.audit('Import', 'Records', form.id, '', '', n + ' rows', 'CSV import: ' + n + ' accepted, ' + skipped + ' rejected; ' + imp.report.err + ' error row(s), ' + imp.report.dup + ' duplicate(s)');
    ui.toast(n + ' rows imported' + (skipped ? ', ' + skipped + ' rejected' : ''));
    imp = { formId: imp.formId, text: '', map: null, report: null };
    location.hash = '#/quality?tab=exceptions&grant=' + form.grantId;
  }

  // =============== DATA QUALITY ===============
  V.quality = {
    render: function (p) {
      const q = p.q || {};
      const tab = q.tab || 'summary';
      const vis = S.visibleGrants();
      const gSel = q.grant && vis.some((g) => g.id === q.grant) ? q.grant : 'all';
      const ids = gSel === 'all' ? vis.map((g) => g.id) : [gSel];
      const Q = S.quality(ids);
      const tabs = [{ id: 'summary', label: 'Summary' }, { id: 'exceptions', label: 'Exceptions', count: Q.openExceptions.length }, { id: 'corrections', label: 'Correction log', count: Q.corrections.length }, { id: 'sampling', label: 'Sampling & reconciliation' }]
        .map((t) => Object.assign(t, { href: '#/quality?tab=' + t.id + (gSel !== 'all' ? '&grant=' + gSel : '') }));
      let body = '';
      if (tab === 'summary') body = qSummary(Q, ids, vis);
      if (tab === 'exceptions') body = qExceptions(Q, q);
      if (tab === 'corrections') body = qCorrections(Q);
      if (tab === 'sampling') body = qSampling(ids);
      return ui.pageHead('Data quality report', 'Completeness, accuracy, timeliness and consistency of grant data, with exceptions, documented corrections and sampling.',
        '<label class="ctl inline"><span>Grant</span><select id="q-grant">' + ui.grantOptions(gSel, true) + '</select></label><a class="btn" href="#/reports/dq' + (gSel !== 'all' ? '?grant=' + gSel : '') + '">' + ui.icon('print') + 'Printable report</a><button type="button" class="btn" id="btn-q-xlsx">' + ui.icon('download') + 'Excel</button>') +
        ui.tabs('Data quality sections', tabs, tab) + '<div class="tab-body">' + body + '</div>';
    },
    mount: function (p) {
      const q = p.q || {};
      const main = document.getElementById('main');
      const sel = document.getElementById('q-grant');
      sel.addEventListener('change', () => { location.hash = '#/quality?tab=' + (q.tab || 'summary') + (sel.value !== 'all' ? '&grant=' + sel.value : ''); });
      const vis = S.visibleGrants();
      const ids = sel.value === 'all' ? vis.map((g) => g.id) : [sel.value];
      const Q = S.quality(ids);
      document.getElementById('btn-q-xlsx').addEventListener('click', () => {
        U.downloadXLSX('GrantTrack_DataQuality_' + GT.DEMO_TODAY + '.xlsx', [
          { name: 'Scores', cols: [{ label: 'Grant', key: 'g' }, { label: 'Records', key: 'n' }, { label: 'Completeness %', key: 'c' }, { label: 'Accuracy %', key: 'a' }, { label: 'Timeliness %', key: 't' }, { label: 'Consistency %', key: 'k' }, { label: 'Score', key: 's' }], rows: ids.filter((id) => S.get().records.some((r) => r.grantId === id)).map((id) => { const x = S.quality([id]); return { g: S.grant(id).code, n: x.records, c: U.round(x.completeness, 1), a: U.round(x.accuracy, 1), t: U.round(x.timeliness, 1), k: U.round(x.consistency, 1), s: U.round(x.score, 1) }; }) },
          { name: 'Exceptions', cols: [{ label: 'Record', get: (e) => e.rec.id }, { label: 'Form', get: (e) => e.form.name }, { label: 'Field', get: (e) => e.issue.field }, { label: 'Rule', get: (e) => e.issue.rule }, { label: 'Category', get: (e) => e.issue.category }, { label: 'Severity', get: (e) => e.issue.severity }, { label: 'Message', get: (e) => e.issue.msg }, { label: 'Status', get: (e) => (e.acknowledged ? 'Documented' : 'Open') }], rows: Q.exceptions },
          { name: 'Corrections', cols: [{ label: 'When', key: 'ts' }, { label: 'Record', get: (c) => c.rec.id }, { label: 'Field', key: 'field' }, { label: 'Old', key: 'old' }, { label: 'New', key: 'new' }, { label: 'Reason', key: 'reason' }, { label: 'By', get: (c) => S.userName(c.by) }], rows: Q.corrections },
          { name: 'Definitions', cols: [{ label: 'Metric', key: 'k' }, { label: 'Definition', key: 'v' }], rows: Object.keys(S.QUALITY_DEFS).map((k) => ({ k, v: S.QUALITY_DEFS[k] })) }
        ]);
        S.audit('Export', 'Data quality report', sel.value, '', '', 'XLSX', '');
      });
      if ((q.tab || 'summary') === 'summary') {
        const gs = ids.filter((id) => S.get().records.some((r) => r.grantId === id));
        ui.makeChart('ch-q', {
          type: 'bar',
          data: { labels: gs.map((id) => S.grant(id).code), datasets: [['Completeness', 'completeness', '#1d4ed8'], ['Accuracy', 'accuracy', '#7c8db5'], ['Timeliness', 'timeliness', '#c9a227'], ['Consistency', 'consistency', '#5b57d6']].map(([l, k, c]) => ({ label: l, data: gs.map((id) => U.round(S.quality([id])[k], 1)), backgroundColor: c, borderRadius: 3, maxBarThickness: 22 })) },
          options: { scales: { y: { min: 80, max: 100, ticks: { callback: (v) => v + '%' } } } }
        });
      }
      main.addEventListener('click', (e) => {
        const t = e.target.closest('button');
        if (!t) return;
        if (t.dataset.fix) recordModal(S.get().records.find((r) => r.id === t.dataset.fix));
        if (t.dataset.ack) ackModal(t.dataset.ack, t.dataset.key);
        if (t.id === 'btn-draw') drawSample(ids);
        if (t.id === 'btn-save-sample') saveSample();
        if (t.id === 'btn-ex-csv') U.downloadCSV('exceptions.csv', Q.openExceptions, [{ label: 'Record', get: (x) => x.rec.id }, { label: 'Form', get: (x) => x.form.name }, { label: 'Rule', get: (x) => x.issue.rule }, { label: 'Severity', get: (x) => x.issue.severity }, { label: 'Message', get: (x) => x.issue.msg }, { label: 'Entered by', get: (x) => S.userName(x.rec.createdBy) }]);
      });
      main.querySelectorAll('[data-filter]').forEach((s) => s.addEventListener('change', () => {
        const cat = document.getElementById('ex-cat').value, sev = document.getElementById('ex-sev').value;
        main.querySelectorAll('tr[data-cat]').forEach((tr) => { tr.hidden = (cat && tr.dataset.cat !== cat) || (sev && tr.dataset.sev !== sev); });
      }));
    }
  };
  function scoreTone(v) { return v >= 95 ? 'good' : v >= 90 ? 'warn' : 'bad'; }
  function qSummary(Q, ids, vis) {
    const gs = ids.filter((id) => S.get().records.some((r) => r.grantId === id));
    const st = S.get();
    const missing = [];
    st.measures.filter((m) => ids.indexOf(m.grantId) >= 0).forEach((m) => Object.keys(m.data).forEach((ym) => { if (m.data[ym] === null) missing.push({ m, ym }); }));
    return '<div class="dq-hero card"><div class="dq-score tone-' + scoreTone(Q.score) + '"><span class="dq-num">' + Q.score.toFixed(1) + '</span><span class="dq-of">/ 100</span><span class="dq-lbl">Overall data quality score <button type="button" class="info-btn" data-def="' + esc(S.QUALITY_DEFS.score) + '" aria-label="How the overall score is calculated">' + ui.icon('info') + '</button></span></div>' +
      '<div class="dq-dims">' + ['completeness', 'accuracy', 'timeliness', 'consistency'].map((k) => '<div class="dq-dim"><div class="dq-dim-h">' + k[0].toUpperCase() + k.slice(1) + ' <button type="button" class="info-btn" data-def="' + esc(S.QUALITY_DEFS[k]) + '" aria-label="How ' + k + ' is calculated">' + ui.icon('info') + '</button></div><div class="dq-dim-v tone-' + scoreTone(Q[k]) + '">' + Q[k].toFixed(1) + '%</div><div class="meter"><span style="width:' + Q[k] + '%"></span></div></div>').join('') + '</div>' +
      '<div class="dq-meta"><div><strong>' + Q.records + '</strong><span class="muted small">active records</span></div><div><strong>' + Q.openExceptions.length + '</strong><span class="muted small">open exceptions</span></div><div><strong>' + Q.corrections.length + '</strong><span class="muted small">documented corrections</span></div><div><strong>' + Q.voided + '</strong><span class="muted small">voided duplicates</span></div><div><strong>' + Q.measureCompl.toFixed(1) + '%</strong><span class="muted small">measure completeness (FY27)</span></div></div></div>' +
      '<div class="grid-2"><div class="card">' + ui.chartFig('ch-q', 'Quality dimensions by grant', 'Grouped bars of completeness, accuracy, timeliness and consistency percentages for each grant with record-level data.', [{ label: 'Grant', get: (id) => S.grant(id).code }, { label: 'Completeness', num: true, get: (id) => S.quality([id]).completeness.toFixed(1) + '%' }, { label: 'Accuracy', num: true, get: (id) => S.quality([id]).accuracy.toFixed(1) + '%' }, { label: 'Timeliness', num: true, get: (id) => S.quality([id]).timeliness.toFixed(1) + '%' }, { label: 'Consistency', num: true, get: (id) => S.quality([id]).consistency.toFixed(1) + '%' }], gs, 260) + '</div>' +
      '<div class="card"><h2 class="h3">Score by grant</h2>' + ui.table([{ label: 'Grant', html: (id) => '<a href="#/quality?tab=exceptions&grant=' + id + '">' + esc(S.grant(id).code) + '</a>' }, { label: 'Records', num: true, get: (id) => S.quality([id]).records }, { label: 'Open exceptions', num: true, get: (id) => S.quality([id]).openExceptions.length }, { label: 'Score', num: true, html: (id) => { const s = S.quality([id]).score; return '<span class="txt-' + scoreTone(s) + '">' + s.toFixed(1) + '</span>'; } }], gs, { label: 'Score by grant' }) +
      '<p class="muted small">Grants reporting from source extracts only (no record-level forms) are assessed on measure completeness.</p></div></div>' +
      '<div class="card"><div class="card-head"><h2 class="h3">Missing monthly measure values (' + missing.length + ')</h2></div>' + ui.table([{ label: 'Grant', get: (x) => S.grant(x.m.grantId).code }, { label: 'Measure', get: (x) => x.m.name }, { label: 'Month', get: (x) => U.monthLabel(x.ym, true) }, { label: 'Source', get: (x) => x.m.source }, { label: 'Action', html: (x) => '<a href="#/grants/' + x.m.grantId + '?tab=measures">Enter value</a>' }], missing, { label: 'Missing values', empty: 'No missing values.' }) + '</div>';
  }
  function qExceptions(Q, q) {
    const can = S.can('data.correct');
    return '<div class="toolbar"><label class="ctl inline"><span>Category</span><select id="ex-cat" data-filter><option value="">All</option><option value="completeness">Completeness</option><option value="accuracy">Accuracy</option><option value="timeliness">Timeliness</option><option value="consistency">Consistency</option></select></label><label class="ctl inline"><span>Severity</span><select id="ex-sev" data-filter><option value="">All</option><option value="error">Error</option><option value="warning">Warning</option></select></label><button type="button" class="btn btn-ghost btn-sm" id="btn-ex-csv">' + ui.icon('download') + 'Export CSV</button>' + (can ? '' : ui.lockNote('data.correct')) + '</div>' +
      '<div class="card pad0">' + ui.table([
        { label: 'Record', html: (x) => '<button type="button" class="btn-link" data-fix="' + x.rec.id + '">' + esc(x.rec.id) + '</button><div class="muted small">' + esc(x.form.name) + '</div>' },
        { label: 'Category', get: (x) => x.issue.category },
        { label: 'Rule', html: (x) => '<span class="rk rk-' + x.issue.rule + '">' + esc(x.issue.rule) + '</span>' },
        { label: 'Issue', get: (x) => x.issue.msg },
        { label: 'Severity', html: (x) => ui.statusPill(x.issue.severity === 'error' ? 'below' : 'near', x.issue.severity) },
        { label: 'Entered', html: (x) => U.fmtDate(x.rec.createdAt.slice(0, 10)) + '<div class="muted small">' + esc(S.userName(x.rec.createdBy)) + '</div>' },
        { label: 'Actions', html: (x) => can ? '<div class="row-gap tight"><button type="button" class="btn btn-sm" data-fix="' + x.rec.id + '">' + (x.issue.rule === 'duplicate' ? 'Review / void' : 'Correct') + '</button>' + (x.issue.severity === 'warning' ? '<button type="button" class="btn btn-ghost btn-sm" data-ack="' + x.rec.id + '" data-key="' + esc(x.issue.rule + ':' + x.issue.field) + '">Document exception</button>' : '') + '</div>' : '' }
      ], Q.openExceptions, { label: 'Open exceptions', empty: 'No open exceptions.', rowAttr: (x) => 'data-cat="' + x.issue.category + '" data-sev="' + x.issue.severity + '"' }) + '</div>';
  }
  function qCorrections(Q) {
    return '<p class="small">Every change to a submitted record requires a reason and is retained with the original value. Corrections are also written to the immutable audit trail.</p><div class="card pad0">' + ui.table([{ label: 'When', get: (c) => U.fmtTs(c.ts) }, { label: 'Record', html: (c) => '<button type="button" class="btn-link" data-fix="' + c.rec.id + '">' + esc(c.rec.id) + '</button>' }, { label: 'Field', get: (c) => S.fieldLabel(S.form(c.rec.formId), c.field) }, { label: 'Original', get: (c) => c.old }, { label: 'Corrected', get: (c) => c.new }, { label: 'Reason / source', get: (c) => c.reason }, { label: 'By', get: (c) => S.userName(c.by) }], Q.corrections, { label: 'Correction log', empty: 'No corrections yet.' }) + '</div>';
  }
  let sample = null;
  function qSampling(ids) {
    const st = S.get();
    const sm = st.sampling;
    return '<div class="grid-2"><div class="card"><h2 class="h3">Sampling methodology</h2><ul class="bullets"><li>Each quarter a simple random sample of <strong>10% of active records (minimum 10, maximum 30)</strong> is drawn per grant using a recorded seed so the draw is reproducible.</li><li>Each sampled record is reconciled to source documentation (progress note, IFSP, dispatch log). Discrepancies are corrected with a documented reason and counted toward the accuracy finding.</li><li>Discrepancy rate above 5% triggers an expanded sample and a corrective action.</li><li>Results are reported in the quarterly data quality report and retained for audit and monitoring visits.</li></ul></div>' +
      '<div class="card"><h2 class="h3">Last sample</h2><dl class="facts"><dt>Drawn</dt><dd>' + U.fmtDate(sm.lastDrawn) + '</dd><dt>Sample size</dt><dd>' + sm.size + '</dd><dt>Reconciled</dt><dd>' + sm.reconciled + '</dd><dt>Discrepancies</dt><dd>' + sm.discrepancies + ' (' + (sm.size ? (sm.discrepancies / sm.size * 100).toFixed(0) : 0) + '%)</dd><dt>Note</dt><dd>' + esc(sm.note) + '</dd></dl>' + ui.btn({ label: 'Draw new sample', id: 'btn-draw', cls: 'btn-primary', perm: 'data.correct' }) + '</div></div>' +
      (sample ? '<div class="card"><div class="card-head"><h2 class="h3">Current sample - seed ' + sample.seed + ' · ' + sample.recs.length + ' records</h2></div>' + ui.table([{ label: 'Record', html: (r) => '<button type="button" class="btn-link" data-fix="' + r.id + '">' + esc(r.id) + '</button>' }, { label: 'Form', get: (r) => S.form(r.formId).name }, { label: 'Date', get: (r) => U.fmtDate(r.values.service_date) }, { label: 'Reconciliation result', html: (r) => '<label class="sr-only" for="sm-' + r.id + '">Result for ' + r.id + '</label><select id="sm-' + r.id + '" data-sm="' + r.id + '"><option>Matches source</option><option>Discrepancy</option><option>Source not located</option></select>' }], sample.recs, { label: 'Sample records' }) + '<div class="row-gap"><button type="button" class="btn btn-primary" id="btn-save-sample">Save reconciliation results</button></div></div>' : '');
  }
  function drawSample(ids) {
    const st = S.get();
    const pool = st.records.filter((r) => !r.voided && ids.indexOf(r.grantId) >= 0);
    const seed = Math.floor(Math.random() * 90000) + 10000;
    const rnd = U.rng(seed);
    const n = Math.min(30, Math.max(10, Math.round(pool.length * 0.1)));
    const copy = pool.slice();
    const recs = [];
    while (recs.length < n && copy.length) recs.push(copy.splice(Math.floor(rnd() * copy.length), 1)[0]);
    sample = { seed, recs };
    S.audit('Draw sample', 'Data quality', ids.join(','), 'seed', '', seed, n + ' records sampled for source reconciliation');
    GT.app.render();
  }
  function saveSample() {
    const st = S.get();
    let disc = 0;
    document.querySelectorAll('[data-sm]').forEach((s) => { if (s.value !== 'Matches source') disc++; });
    st.sampling = { lastDrawn: GT.DEMO_TODAY, size: sample.recs.length, reconciled: sample.recs.length, discrepancies: disc, note: 'Seed ' + sample.seed + '; ' + disc + ' discrepancy(ies) recorded by ' + S.user().name + '.' };
    S.audit('Reconcile sample', 'Data quality', 'seed ' + sample.seed, 'discrepancies', '', disc, sample.recs.length + ' records reconciled to source');
    sample = null;
    ui.toast('Reconciliation results saved');
    GT.app.render();
  }
  function ackModal(recId, key) {
    const rec = S.get().records.find((r) => r.id === recId);
    ui.modal({
      title: 'Document exception - ' + recId,
      body: '<p class="small">Warnings can be accepted as documented exceptions when the source record confirms the value is correct (e.g., a late entry with an approved reason).</p><div class="field"><label for="ack-note">Justification (required)</label><textarea id="ack-note" rows="3"></textarea></div>',
      actions: [{ label: 'Cancel' }, { label: 'Document exception', cls: 'btn-primary', onClick: (c, root) => {
        const note = root.querySelector('#ack-note').value.trim();
        if (!note) { ui.toast('Justification is required', 'error'); return false; }
        rec.ack = rec.ack || {};
        rec.ack[key] = { by: S.user().id, ts: U.nowTs(), note };
        S.audit('Document exception', 'Record', recId, key, 'open', 'documented', note);
        ui.toast('Exception documented');
        GT.app.render();
      } }]
    });
  }
})();
