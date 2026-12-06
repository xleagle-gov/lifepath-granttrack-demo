/* GrantTrack demo - shared utilities (no dependencies) */
(function () {
  'use strict';
  const GT = (window.GT = window.GT || {});

  // Fixed "as of" date so the demo storyline (due dates, overdue items) is stable.
  GT.DEMO_TODAY = '2026-12-05';

  const U = (GT.util = {});

  U.esc = function (s) {
    if (s === null || s === undefined) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  // Deterministic PRNG (mulberry32) so sample data is identical on every reset.
  U.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  U.uid = function (prefix) {
    return (prefix || 'id') + '-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  };

  // ---------- dates ----------
  U.parseDate = function (s) {
    if (!s) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (!m) return null;
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  };
  U.iso = function (d) {
    return d.toISOString().slice(0, 10);
  };
  U.addDays = function (s, n) {
    const d = U.parseDate(s);
    d.setUTCDate(d.getUTCDate() + n);
    return U.iso(d);
  };
  U.daysBetween = function (a, b) {
    const da = U.parseDate(a), db = U.parseDate(b);
    if (!da || !db) return null;
    return Math.round((db - da) / 86400000);
  };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  U.MON = MON;
  U.MONTHS_LONG = MONTHS_LONG;
  U.fmtDate = function (s) {
    const d = U.parseDate(s);
    if (!d) return '';
    return MON[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear();
  };
  U.fmtTs = function (ts) {
    if (!ts) return '';
    const d = new Date(ts);
    if (isNaN(d)) return ts;
    const p = (n) => String(n).padStart(2, '0');
    return MON[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  };
  U.monthLabel = function (ym, long) {
    const [y, m] = ym.split('-').map(Number);
    return (long ? MONTHS_LONG : MON)[m - 1] + ' ' + (long ? y : String(y).slice(2));
  };
  U.monthRange = function (from, to) {
    const out = [];
    let [y, m] = from.split('-').map(Number);
    const [ty, tm] = to.split('-').map(Number);
    while (y < ty || (y === ty && m <= tm)) {
      out.push(y + '-' + String(m).padStart(2, '0'));
      m++;
      if (m > 12) { m = 1; y++; }
    }
    return out;
  };
  // Center fiscal year runs Sep 1 - Aug 31 (Texas state FY).
  U.fyOf = function (ym) {
    const [y, m] = ym.split('-').map(Number);
    return m >= 9 ? y + 1 : y;
  };
  U.fyQuarterOf = function (ym) {
    const m = +ym.split('-')[1];
    const idx = (m - 9 + 12) % 12; // Sep=0
    return Math.floor(idx / 3) + 1;
  };
  U.fyQuarterMonths = function (fy, q) {
    const startMonthIdx = (q - 1) * 3; // from Sep
    const out = [];
    for (let i = 0; i < 3; i++) {
      const k = startMonthIdx + i; // 0..11 from Sep
      const m = ((8 + k) % 12) + 1;
      const y = m >= 9 ? fy - 1 : fy;
      out.push(y + '-' + String(m).padStart(2, '0'));
    }
    return out;
  };
  U.nowTs = function () {
    // Demo clock: fixed demo date + the real time of day, so new events sort after seed history.
    const n = new Date();
    const p = (x) => String(x).padStart(2, '0');
    return GT.DEMO_TODAY + 'T' + p(n.getHours()) + ':' + p(n.getMinutes()) + ':' + p(n.getSeconds());
  };

  // ---------- numbers ----------
  U.fmtNum = function (v, unit, digits) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    if (unit === '%') return (+v).toFixed(digits === undefined ? 1 : digits) + '%';
    if (unit === 'USD') return '$' + Math.round(v).toLocaleString('en-US');
    const d = digits === undefined ? (Math.abs(v) < 100 && v % 1 !== 0 ? 1 : 0) : digits;
    return (+v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) + (unit && unit !== 'count' ? ' ' + unit : '');
  };
  U.pct = function (n, d) {
    return d ? (n / d) * 100 : 0;
  };
  U.round = function (v, d) {
    const f = Math.pow(10, d || 0);
    return Math.round(v * f) / f;
  };

  // ---------- CSV ----------
  U.toCSV = function (rows, cols) {
    const q = (v) => {
      if (v === null || v === undefined) return '';
      const s = String(v);
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const header = cols.map((c) => q(c.label || c.key)).join(',');
    const body = rows.map((r) => cols.map((c) => q(typeof c.get === 'function' ? c.get(r) : r[c.key])).join(','));
    return [header].concat(body).join('\r\n');
  };
  U.parseCSV = function (text) {
    const rows = [];
    let row = [], field = '', i = 0, inQ = false;
    text = text.replace(/^﻿/, '');
    while (i < text.length) {
      const c = text[i];
      if (inQ) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false;
        } else field += c;
      } else if (c === '"') inQ = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.length > 1 || row[0] !== '') rows.push(row);
        row = [];
      } else field += c;
      i++;
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    return rows;
  };

  U.download = function (filename, content, mime) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
  };
  U.downloadCSV = function (filename, rows, cols) {
    U.download(filename, '﻿' + U.toCSV(rows, cols), 'text/csv;charset=utf-8');
  };
  // Multi-sheet Excel export via vendored SheetJS.
  U.downloadXLSX = function (filename, sheets) {
    if (!window.XLSX) { GT.ui && GT.ui.toast('Excel library unavailable', 'error'); return; }
    const wb = XLSX.utils.book_new();
    sheets.forEach((s) => {
      const aoa = [s.cols.map((c) => c.label || c.key)].concat(
        s.rows.map((r) => s.cols.map((c) => (typeof c.get === 'function' ? c.get(r) : r[c.key])))
      );
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      ws['!cols'] = s.cols.map((c) => ({ wch: Math.min(60, Math.max(10, (c.label || c.key).length + 4)) }));
      XLSX.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
    });
    XLSX.writeFile(wb, filename);
  };

  U.debounce = function (fn, ms) {
    let t;
    return function () {
      const args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(() => fn.apply(self, args), ms);
    };
  };

  U.qs = function (hash) {
    const i = hash.indexOf('?');
    const out = {};
    if (i < 0) return out;
    hash.slice(i + 1).split('&').forEach((p) => {
      const [k, v] = p.split('=');
      if (k) out[decodeURIComponent(k)] = decodeURIComponent(v || '');
    });
    return out;
  };
})();
