// BT FitTrack v2.3.2: Offline Transformation Photo Gallery, Four-Angle Comparison & Automatic Poster Module.
// Pure on-device offline storage using IndexedDB (raw Blob/File storage — ZERO compression or alteration, ZERO cloud upload).
// Integrates cleanly inside Client App -> Body Transformation without changing or removing any existing feature.
(function () {
  'use strict';

  var DB_NAME = 'bt_fittrack_tg_db';
  var DB_VER = 1;
  var ANGLES = [
    { id: 'front', num: 1, label: 'Front', full: 'Straight / Front View' },
    { id: 'back',  num: 2, label: 'Back',  full: 'Back View' },
    { id: 'right', num: 3, label: 'Right Side', full: 'Right Side View' },
    { id: 'left',  num: 4, label: 'Left Side',  full: 'Left Side View' }
  ];
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var TEMPLATES = [
    { id: 'black_orange', name: 'Premium Black & Orange', bg: '#0c0c0f', fg: '#ffffff', acc: '#ff6a00', acc2: '#ff9033', mut: 'rgba(255,255,255,.72)', card: '#18181d', light: false },
    { id: 'pro_white',    name: 'Professional White',     bg: '#f8fafc', fg: '#111827', acc: '#ff6a00', acc2: '#ea580c', mut: '#64748b', card: '#ffffff', light: true  },
    { id: 'minimal',      name: 'Minimal',                bg: '#141518', fg: '#f4f4f5', acc: '#f97316', acc2: '#fb923c', mut: '#a1a1aa', card: '#1e2024', light: false }
  ];
  var SIZES = [
    { id: '4:5',  name: '4:5 Portrait', w: 1080, h: 1350 },
    { id: '9:16', name: '9:16 Story',   w: 1080, h: 1920 },
    { id: '1:1',  name: '1:1 Square',   w: 1080, h: 1080 }
  ];

  // ---------- IndexedDB (raw Blob storage, zero compression) ----------
  var _dbP = null;
  function openDB() {
    if (_dbP) return _dbP;
    _dbP = new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
      var req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = function (ev) {
        var db = ev.target.result;
        if (!db.objectStoreNames.contains('sessions')) {
          var s = db.createObjectStore('sessions', { keyPath: 'id' });
          s.createIndex('clientKey', 'clientKey', { unique: false });
          s.createIndex('date', 'date', { unique: false });
        }
        if (!db.objectStoreNames.contains('photos')) {
          db.createObjectStore('photos', { keyPath: 'key' }); // key = sessionId + ':' + angle
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { _dbP = null; reject(req.error || new Error('DB open failed')); };
    });
    return _dbP;
  }
  function idbTx(storeName, mode, fn) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(storeName, mode);
        var st = tx.objectStore(storeName);
        var out;
        try { out = fn(st); } catch (e) { reject(e); return; }
        tx.oncomplete = function () { resolve(out && 'result' in out ? out.result : out); };
        tx.onerror = function () { reject(tx.error || new Error('DB tx failed')); };
        tx.onabort = function () { reject(tx.error || new Error('DB tx aborted')); };
      });
    });
  }
  function dbListSessions(clientKey) {
    return openDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('sessions', 'readonly');
        var st = tx.objectStore('sessions');
        var req = clientKey ? st.index('clientKey').getAll(IDBKeyRange.only(clientKey)) : st.getAll();
        req.onsuccess = function () { resolve(req.result || []); };
        req.onerror = function () { reject(req.error); };
      });
    }).catch(function () { return []; });
  }
  function dbPutSession(rec) { return idbTx('sessions', 'readwrite', function (st) { return st.put(rec); }); }
  function dbDelSession(id) {
    return idbTx('sessions', 'readwrite', function (st) { return st.delete(id); }).then(function () {
      return Promise.all(ANGLES.map(function (a) { return dbDelPhoto(id, a.id); }));
    });
  }
  function dbPutPhoto(sid, angle, blob, meta) {
    var rec = { key: sid + ':' + angle, sid: sid, angle: angle, blob: blob, name: (meta && meta.name) || (angle + '.jpg'), type: (blob && blob.type) || 'image/jpeg', size: (blob && blob.size) || 0, savedAt: Date.now() };
    return idbTx('photos', 'readwrite', function (st) { return st.put(rec); });
  }
  function dbGetPhoto(sid, angle) {
    return openDB().then(function (db) {
      return new Promise(function (resolve) {
        var req = db.transaction('photos', 'readonly').objectStore('photos').get(sid + ':' + angle);
        req.onsuccess = function () { resolve(req.result || null); };
        req.onerror = function () { resolve(null); };
      });
    }).catch(function () { return null; });
  }
  function dbDelPhoto(sid, angle) {
    return idbTx('photos', 'readwrite', function (st) { return st.delete(sid + ':' + angle); }).catch(function () {});
  }

  // ---------- object URL cache ----------
  var _urls = {};
  function revokeAllUrls() {
    Object.keys(_urls).forEach(function (k) { try { URL.revokeObjectURL(_urls[k]); } catch (e) {} });
    _urls = {};
  }
  function blobUrl(key, blob) {
    if (!blob) return '';
    if (_urls[key]) return _urls[key];
    try { var u = URL.createObjectURL(blob); _urls[key] = u; return u; } catch (e) { return ''; }
  }
  async function loadSessionUrls(sid) {
    var out = {};
    for (var i = 0; i < ANGLES.length; i++) {
      var a = ANGLES[i].id, p = await dbGetPhoto(sid, a);
      if (p && p.blob) out[a] = { url: blobUrl(sid + ':' + a, p.blob), blob: p.blob, type: p.type, size: p.size, name: p.name };
    }
    return out;
  }

  // ---------- helpers ----------
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function todayK() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function uid() { return 'tgs_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7); }
  function r1(n) { return Math.round(n * 10) / 10; }
  function fmtDate(k) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(k || ''))) return k || '';
    var d = new Date(k + 'T12:00:00');
    return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function fmtMonth(ym) {
    var p = String(ym || '').split('-');
    if (p.length >= 2 && +p[1] >= 1 && +p[1] <= 12) return MON[+p[1] - 1] + ' ' + p[0];
    return ym || '';
  }
  function durLabel(d1, d2) {
    if (!d1 || !d2) return '—';
    var a = new Date(d1 + 'T12:00:00'), b = new Date(d2 + 'T12:00:00');
    var days = Math.max(0, Math.round((b - a) / 864e5));
    if (days >= 45) { var mo = Math.max(1, Math.round(days / 30.4375)); return mo + (mo === 1 ? ' Month' : ' Months'); }
    if (days >= 14) { var wk = Math.round(days / 7); return wk + (wk === 1 ? ' Week' : ' Weeks'); }
    return days + (days === 1 ? ' Day' : ' Days');
  }
  function curUser() { return jget('fit_session', null) || { name: 'Client', email: 'local@device', role: 'client' }; }
  function trainerNameFor(u) {
    if (!u) return '';
    if (u.role === 'trainer') return u.name || 'Trainer';
    var tc = jget('fit_tclients', {}), users = jget('fit_users', {}), found = '';
    var em = String(u.email || '').trim().toLowerCase();
    Object.keys(tc).forEach(function (te) {
      if (found) return;
      (tc[te] || []).forEach(function (c) {
        if (!found && c && String(c.email || '').trim().toLowerCase() === em) {
          var tp = (jget('fit_tprofile', {})[te]) || {};
          found = tp.name || (users[te] && users[te].name) || te;
        }
      });
    });
    return found || 'Suresh G';
  }
  function clientOptions() {
    var u = curUser();
    // Private gallery is strictly scoped to the signed-in client account.
    return [{ key: String(u.email || 'local@device').trim().toLowerCase(), name: String(u.name || 'Client').trim() }];
  }
  function missingAnglesOf(rec) {
    var p = (rec && rec.angles) || {};
    return ANGLES.filter(function (a) { return !p[a.id]; });
  }
  function countAngles(rec) { return 4 - missingAnglesOf(rec).length; }
  function toast(msg, bad) {
    var el = document.getElementById('tg_toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'tg_toast';
      el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:50%;bottom:88px;transform:translateX(-50%);z-index:9999;max-width:92%;padding:10px 16px;border-radius:999px;font-size:13px;font-weight:700;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.3);pointer-events:none;transition:opacity .18s';
      document.body.appendChild(el);
    }
    el.style.background = bad ? '#dc2626' : '#16a34a';
    el.textContent = msg;
    el.style.opacity = '1';
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.style.opacity = '0'; }, bad ? 3600 : 2200);
  }
  function bytesTxt(b) {
    if (!b) return '';
    return b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  }
  function convW(v, fromU, toU) {
    if (v == null || v === '' || !isFinite(+v)) return null;
    var n = +v;
    if (fromU === toU) return r1(n);
    return toU === 'lbs' ? r1(n * 2.20462) : r1(n / 2.20462);
  }

  // ---------- module state ----------
  var S = {
    view: '',          // '' | 'gallery' | 'session' | 'compare' | 'poster' | 'timeline' | 'shared'
    clientKey: '',
    clientName: '',
    sessions: [],
    thumbs: {},        // sid -> { front: url, back: url, right: url, left: url }
    edit: null,        // { id, isNew, clientKey, clientName, date, weight, wunit, note, photos: { front:{blob,url,isNew,del,name,size,type}... }, err }
    cmp: { beforeId: '', afterId: '', mode: 'side', angle: 'front', slider: 50, drag: false, shareMode: 'private', allowSocial: false, sharing: false },
    poster: { beforeId: '', afterId: '', tpl: 'black_orange', size: '4:5', headline: 'BODY TRANSFORMATION', tagline: 'CONSISTENCY CREATES CHANGE', client: '', trainer: '', wunit: 'kg', editOpen: false, showW: true, showT: true, showBrand: true, customW: '', shareMode: 'private', allowSocial: false, sharing: false }
  };

  function ensureClient() {
    var opts = clientOptions();
    if (!S.clientKey || !opts.some(function (o) { return o.key === S.clientKey; })) {
      S.clientKey = opts[0].key;
      S.clientName = opts[0].name;
    } else {
      var m = opts.filter(function (o) { return o.key === S.clientKey; })[0];
      if (m) S.clientName = m.name;
    }
    return opts;
  }

  async function refreshSessions(loadThumbs) {
    ensureClient();
    var all = await dbListSessions(S.clientKey);
    all.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : (b.updatedAt || 0) - (a.updatedAt || 0); });
    S.sessions = all;
    if (loadThumbs) {
      for (var i = 0; i < all.length; i++) {
        var sid = all[i].id;
        var pm = await loadSessionUrls(sid);
        S.thumbs[sid] = {};
        Object.keys(pm).forEach(function (ang) { S.thumbs[sid][ang] = pm[ang].url; });
      }
    }
    return all;
  }

  function container() { return document.getElementById('tr_main'); }
  function inTrans() { return typeof tool !== 'undefined' && tool === 'trans'; }

  // ---------- inject dashboard entry cards (matches reference screen 1) ----------
  function injectDashCards() {
    var root = container();
    if (!root || S.view) return;
    if (document.getElementById('tg_dash_cards')) return;
    var addBtn = root.querySelector('[data-tr="new"]');
    if (!addBtn) return;
    var wrap = document.createElement('div');
    wrap.id = 'tg_dash_cards';
    wrap.className = 'tg-dwrap';
    wrap.innerHTML =
      '<button type="button" class="tg-dcard" data-tg="open:gallery">' +
        '<span class="tg-dico g" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg></span>' +
        '<span class="tg-dtxt"><b>Photo Gallery</b><small>Capture &amp; manage four-angle photos</small></span>' +
        '<span class="tg-dchv">›</span>' +
      '</button>' +
      '<button type="button" class="tg-dcard" data-tg="open:compare">' +
        '<span class="tg-dico b" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg></span>' +
        '<span class="tg-dtxt"><b>Compare Transformation</b><small>Auto generate comparison collage</small></span>' +
        '<span class="tg-dchv">›</span>' +
      '</button>' +
      '<button type="button" class="tg-dcard" data-tg="open:poster">' +
        '<span class="tg-dico o" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h8M8 12h5M8 16h3"/><circle cx="15.5" cy="15.5" r="2"/></svg></span>' +
        '<span class="tg-dtxt"><b>Create Transformation Poster</b><small>Generate professional poster</small></span>' +
        '<span class="tg-dchv">›</span>' +
      '</button>';
    addBtn.insertAdjacentElement('afterend', wrap);
    // Also populate subtle offline session count pill right inside the cards
    refreshSessions(false).then(function (list) {
      if (!document.getElementById('tg_dash_cards') || !list.length) return;
      var totalPhotos = list.reduce(function (n, s) { return n + countAngles(s); }, 0);
      var sub = wrap.querySelector('.tg-dtxt small');
      if (sub) sub.textContent = list.length + ' session' + (list.length === 1 ? '' : 's') + ' · ' + totalPhotos + ' original photo' + (totalPhotos === 1 ? '' : 's') + ' saved offline';
    });
  }

  // ---------- full-screen image viewer ----------
  function openViewer(url, title, sub, onReplace, onDelete) {
    var old = document.getElementById('tg_viewer');
    if (old) old.remove();
    var ov = document.createElement('div');
    ov.id = 'tg_viewer';
    ov.className = 'tg-viewer';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.innerHTML =
      '<div class="tg-vtop"><div><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div><button type="button" class="tg-vx" data-tgv="close" aria-label="Close">✕</button></div>' +
      '<div class="tg-vimg"><img src="' + esc(url) + '" alt="' + esc(title) + '"></div>' +
      '<div class="tg-vbar">' +
        (onReplace ? '<button type="button" class="tg-vbtn" data-tgv="rep">Replace</button>' : '') +
        (onDelete ? '<button type="button" class="tg-vbtn red" data-tgv="del">Delete</button>' : '') +
        '<button type="button" class="tg-vbtn pri" data-tgv="close">Close</button>' +
      '</div>';
    ov.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('[data-tgv]');
      if (!b) { if (ev.target === ov) ov.remove(); return; }
      var k = b.dataset.tgv;
      ov.remove();
      if (k === 'rep' && onReplace) onReplace();
      if (k === 'del' && onDelete) onDelete();
    });
    document.body.appendChild(ov);
  }

  // ---------- Canvas helpers (for Collage & Poster — rendered on device) ----------
  function loadImg(src) {
    if (!src) return Promise.resolve(null);
    return new Promise(function (res) {
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { res(null); };
      im.src = src;
    });
  }
  function rrect(g, x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  }
  function drawPhotoCover(g, im, x, y, w, h, rad, missingText, darkBg) {
    g.save();
    rrect(g, x, y, w, h, rad);
    g.clip();
    if (im && im.naturalWidth && im.naturalHeight) {
      var s = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / s, sh = h / s;
      g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
    } else {
      g.fillStyle = darkBg ? '#1c1d22' : '#e5e7eb';
      g.fillRect(x, y, w, h);
      g.strokeStyle = darkBg ? 'rgba(255,255,255,.25)' : 'rgba(15,23,42,.2)';
      g.lineWidth = 3;
      g.setLineDash([10, 8]);
      rrect(g, x + 12, y + 12, w - 24, h - 24, Math.max(6, rad - 6));
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = darkBg ? 'rgba(255,255,255,.65)' : 'rgba(15,23,42,.55)';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = 'bold ' + Math.max(16, Math.round(Math.min(w, h) * 0.08)) + 'px sans-serif';
      g.fillText('MISSING PHOTO', x + w / 2, y + h / 2 - 12);
      g.font = Math.max(13, Math.round(Math.min(w, h) * 0.06)) + 'px sans-serif';
      g.fillText(missingText || '', x + w / 2, y + h / 2 + 16);
    }
    g.restore();
  }
  function saveCanvas(cv, name, mime, share) {
    return new Promise(function (resolve) {
      cv.toBlob(async function (blob) {
        if (!blob) { toast('Could not generate image.', true); resolve(false); return; }
        var ext = mime === 'image/jpeg' ? '.jpg' : '.png';
        var fname = String(name || 'transformation').replace(/[^A-Za-z0-9_-]+/g, '_') + ext;
        if (share && navigator.share && navigator.canShare) {
          try {
            var file = new File([blob], fname, { type: mime });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({ files: [file], title: name || 'Body Transformation' });
              resolve(true); return;
            }
          } catch (e) { if (e && e.name === 'AbortError') { resolve(false); return; } }
        }
        try {
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url; a.download = fname;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
          toast('Saved ' + fname + ' ✓');
          resolve(true);
        } catch (e2) { toast('Download failed.', true); resolve(false); }
      }, mime, mime === 'image/jpeg' ? 0.92 : undefined);
    });
  }

  // ---------- Views ----------
  function clientPickerHtml() {
    var opts = ensureClient();
    if (opts.length <= 1) return '';
    return '<label class="tg-lbl">Client<select class="tg-sel" data-tgsel="client">' + opts.map(function (o) {
      return '<option value="' + esc(o.key) + '"' + (o.key === S.clientKey ? ' selected' : '') + '>' + esc(o.name) + '</option>';
    }).join('') + '</select></label>';
  }

  function renderSummaryBox(asc) {
    if (!asc.length) return '';
    var first = asc[0], last = asc[asc.length - 1];
    var wu = last.wunit || 'kg';
    var w1 = first.weight != null ? convW(first.weight, first.wunit || 'kg', wu) : null;
    var w2 = last.weight != null ? convW(last.weight, last.wunit || 'kg', wu) : null;
    var wd = (w1 != null && w2 != null && asc.length > 1) ? (r1(w2 - w1) > 0 ? '+' : '') + r1(w2 - w1) + ' ' + wu : '—';
    var dur = asc.length > 1 ? durLabel(first.date, last.date) : '1 Session';
    var totalPhotos = asc.reduce(function (n, s) { return n + countAngles(s); }, 0);
    return '<div class="tg-sumcard"><h4>Transformation Summary</h4><div class="tg-sumg">' +
      '<div><b>' + esc(wd) + '</b><span>Weight Change</span></div>' +
      '<div><b>' + esc(dur) + '</b><span>Duration</span></div>' +
      '<div><b>' + totalPhotos + '/' + (asc.length * 4) + '</b><span>Angles Logged</span></div>' +
    '</div></div>';
  }

  function renderGallery() {
    var root = container(); if (!root) return;
    var opts = ensureClient();
    var list = S.sessions;
    var totalPhotos = list.reduce(function (n, s) { return n + countAngles(s); }, 0);
    var asc = list.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var h = '<div class="tg-wrap">' +
      '<div class="tg-hdr"><button type="button" class="back2 tg-back" data-tg="back">‹ Body Transformation</button><h2>Photo Gallery</h2></div>' +
      '<div class="tg-stats"><div><b>' + list.length + '</b><span>Sessions</span></div><div><b>' + totalPhotos + '</b><span>Photos</span></div><div><b>' + esc(asc.length > 1 ? durLabel(asc[0].date, asc[asc.length - 1].date) : (list.length ? '1st' : '—')) + '</b><span>Span</span></div><div><b>' + esc(S.clientName.split(' ')[0] || 'Client') + '</b><span>Client</span></div></div>' +
      clientPickerHtml() +
      '<div class="tg-actrow"><button type="button" class="tg-pri" data-tg="new">＋ Add 4-Angle Session</button>' +
      (list.length >= 2 ? '<button type="button" class="tg-sec" data-tg="open:compare">⊞ Compare</button>' : '') + '</div>' +
      '<div class="tg-tabs3"><button type="button" class="on" data-tg="open:gallery">Gallery</button><button type="button" data-tg="open:timeline">Timeline</button><button type="button" data-tg="open:shared">Shared</button></div>';

    if (!list.length) {
      h += '<div class="tg-empty"><div style="font-size:36px">📸</div><b>No transformation sessions yet</b><p>Capture Front, Back, Right Side, and Left Side photos. All original photos stay saved offline on this device with zero compression.</p></div>';
    } else {
      var groups = {}, order = [];
      list.forEach(function (s) {
        var ym = String(s.date || '').slice(0, 7);
        if (!groups[ym]) { groups[ym] = []; order.push(ym); }
        groups[ym].push(s);
      });
      order.forEach(function (ym) {
        h += '<div class="tg-mh">' + esc(fmtMonth(ym)) + '</div>';
        groups[ym].forEach(function (s) {
          var miss = missingAnglesOf(s), ok = miss.length === 0, th = S.thumbs[s.id] || {};
          h += '<div class="tg-scard"><div class="tg-shd"><div><b>' + esc(fmtDate(s.date)) + '</b>' + (s.weight != null ? ' <small>· ' + esc(s.weight + ' ' + (s.wunit || 'kg')) + '</small>' : '') + '<div class="tg-ssub">' + countAngles(s) + '/4 angles' + (miss.length ? ' · Missing: ' + esc(miss.map(function (m) { return m.label; }).join(', ')) : '') + '</div></div>' +
            '<span class="tg-badge ' + (ok ? 'ok' : 'warn') + '">' + (ok ? 'Completed' : 'Incomplete') + '</span></div>' +
            '<div class="tg-strip">' + ANGLES.map(function (a) {
              var u = th[a.id];
              return '<button type="button" class="tg-th' + (u ? '' : ' miss') + '" data-tg="' + (u ? 'view:' + esc(s.id) + ':' + a.id : 'edit:' + esc(s.id)) + '">' +
                (u ? '<img src="' + esc(u) + '" alt="' + esc(a.label) + '">' : '<span>Missing Photo</span>') +
                '<i>' + esc(a.label) + '</i></button>';
            }).join('') + '</div>' +
            (s.note ? '<div class="tg-snote">' + esc(s.note) + '</div>' : '') +
            '<div class="tg-sacts"><button type="button" data-tg="edit:' + esc(s.id) + '">Edit / Replace</button><button type="button" class="red" data-tg="dels:' + esc(s.id) + '">Delete</button></div></div>';
        });
      });
      h += renderSummaryBox(asc);
    }
    h += '<div class="tg-off">🔒 Stored offline on this device (original quality, no cloud upload).</div></div>';
    root.innerHTML = h;
  }

  function renderTimeline() {
    var root = container(); if (!root) return;
    var asc = S.sessions.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var h = '<div class="tg-wrap">' +
      '<div class="tg-hdr"><button type="button" class="back2 tg-back" data-tg="open:gallery">‹ Photo Gallery</button><h2>Transformation Progress</h2></div>' +
      '<div class="tg-tabs3"><button type="button" data-tg="open:gallery">Gallery</button><button type="button" class="on" data-tg="open:timeline">Timeline</button><button type="button" data-tg="open:shared">Shared</button></div>';
    if (!asc.length) {
      h += '<div class="tg-empty"><b>No sessions recorded yet.</b></div>';
    } else {
      h += '<div class="tg-tl">' + asc.map(function (s, idx) {
        var miss = missingAnglesOf(s), ok = miss.length === 0, th = S.thumbs[s.id] || {};
        var tag = idx === 0 ? 'Initial' : (idx === asc.length - 1 ? 'Latest' : ('Session ' + (idx + 1)));
        return '<div class="tg-tli"><span class="tg-tldot" aria-hidden="true"></span><div class="tg-tlcard"><div class="tg-shd"><div><b>' + esc(fmtMonth(String(s.date).slice(0, 7))) + '</b><div class="tg-ssub">' + esc(fmtDate(s.date)) + ' (' + tag + ') · ' + countAngles(s) + '/4 angles' + (s.weight != null ? ' · ' + s.weight + ' ' + (s.wunit || 'kg') : '') + '</div></div><span class="tg-badge ' + (ok ? 'ok' : 'warn') + '">' + (ok ? 'Completed' : miss.length + ' Missing') + '</span></div>' +
          '<div class="tg-strip">' + ANGLES.map(function (a) {
            var u = th[a.id];
            return '<button type="button" class="tg-th sm' + (u ? '' : ' miss') + '" data-tg="' + (u ? 'view:' + esc(s.id) + ':' + a.id : 'edit:' + esc(s.id)) + '">' +
              (u ? '<img src="' + esc(u) + '" alt="' + esc(a.label) + '">' : '<span>—</span>') +
              '<i>' + esc(a.label) + '</i></button>';
          }).join('') + '</div></div></div>';
      }).join('') + '</div>' + renderSummaryBox(asc);
    }
    h += '</div>';
    root.innerHTML = h;
  }

  function renderSessionEditor() {
    var root = container(); if (!root || !S.edit) return;
    var E = S.edit, opts = ensureClient();
    var h = '<div class="tg-wrap">' +
      '<div class="tg-hdr"><button type="button" class="back2 tg-back" data-tg="open:gallery">‹ Photo Gallery</button><h2>' + (E.isNew ? 'New 4-Angle Session' : 'Edit Session') + '</h2></div>' +
      '<div class="tg-banner"><span class="tg-bico">📷</span><div><b>Capture Four-Angle Photos</b><small>Front, Back, Right &amp; Left Side · Original quality</small></div></div>' +
      (E.err ? '<div class="tg-err" role="alert">' + esc(E.err) + '</div>' : '') +
      '<div class="tg-fcard"><div class="tg-g2">' +
        (opts.length > 1 ? '<label class="tg-lbl">Client<select class="tg-sel" data-tge="clientKey">' + opts.map(function (o) { return '<option value="' + esc(o.key) + '"' + (o.key === E.clientKey ? ' selected' : '') + '>' + esc(o.name) + '</option>'; }).join('') + '</select></label>' : '<label class="tg-lbl">Client<input class="tg-in" value="' + esc(E.clientName) + '" disabled></label>') +
        '<label class="tg-lbl">Session Date<input class="tg-in" type="date" data-tge="date" value="' + esc(E.date) + '"></label>' +
      '</div><div class="tg-g2">' +
        '<label class="tg-lbl">Weight (optional)<input class="tg-in" type="number" inputmode="decimal" step="0.1" min="0" max="500" placeholder="e.g. 74.5" data-tge="weight" value="' + esc(E.weight) + '"></label>' +
        '<label class="tg-lbl">Unit<select class="tg-sel" data-tge="wunit"><option value="kg"' + (E.wunit === 'kg' ? ' selected' : '') + '>kg</option><option value="lbs"' + (E.wunit === 'lbs' ? ' selected' : '') + '>lbs</option></select></label>' +
      '</div>' +
      '<label class="tg-lbl">Notes (optional)<input class="tg-in" maxlength="200" placeholder="Lighting, pump, progress notes…" data-tge="note" value="' + esc(E.note) + '"></label></div>' +
      '<div class="tg-grid4">' + ANGLES.map(function (a) {
        var ph = E.photos[a.id];
        return '<div class="tg-slot' + (ph && !ph.del ? ' has' : '') + '">' +
          (ph && !ph.del
            ? '<button type="button" class="tg-sprev" data-tg="eprev:' + a.id + '"><img src="' + esc(ph.url) + '" alt="' + esc(a.full) + '"><span class="tg-slbl">' + a.num + '. ' + esc(a.label) + ' <i class="ok">✓</i></span></button>' +
              '<div class="tg-sbtns"><label class="tg-sm">📷 Cam<input type="file" accept="image/*" capture="environment" data-tgf="' + a.id + '" hidden></label><label class="tg-sm">🖼️ File<input type="file" accept="image/*" data-tgf="' + a.id + '" hidden></label><button type="button" class="tg-sm red" data-tg="erm:' + a.id + '">✕</button></div>'
            : '<div class="tg-sempty"><div class="tg-slbltop">' + a.num + '. ' + esc(a.full) + '</div><div class="tg-sico">👤</div><div class="tg-sbtns col"><label class="tg-sm pri">📷 Capture Photo<input type="file" accept="image/*" capture="environment" data-tgf="' + a.id + '" hidden></label><label class="tg-sm">🖼️ Upload Gallery<input type="file" accept="image/*" data-tgf="' + a.id + '" hidden></label></div></div>') +
        '</div>';
      }).join('') + '</div>' +
      '<div class="tg-botrow"><button type="button" class="tg-sec" data-tg="retakeall">↺ Retake All</button><button type="button" class="tg-pri" data-tg="savesess">Save Session</button></div>' +
      '<div class="tg-off">Original files are stored byte-for-byte in local device storage without compression.</div></div>';
    root.innerHTML = h;
  }

  function renderSharedList() {
    var root = container(); if (!root) return;
    var u = curUser();
    var items = (window.FT_SHARED_POSTERS && window.FT_SHARED_POSTERS.listCached(u.email)) || [];
    var h = '<div class="tg-wrap">' +
      '<div class="tg-hdr"><button type="button" class="back2 tg-back" data-tg="open:gallery">‹ Photo Gallery</button><h2>Shared Posters</h2></div>' +
      '<div class="tg-tabs3"><button type="button" data-tg="open:gallery">Gallery</button><button type="button" data-tg="open:timeline">Timeline</button><button type="button" class="on" data-tg="open:shared">Shared</button></div>' +
      '<div class="tg-off" style="margin:0 0 10px">Only posters you explicitly share appear in your trainer’s app. Your private Photo Gallery is never shared.</div>';
    if (!items.length) {
      h += '<div class="tg-empty"><div style="font-size:36px">🔒</div><b>No shared posters yet</b><p>Create a Transformation Poster or 4-Angle Collage and choose “Share with Trainer” to get your trainer’s opinion.</p></div>';
    } else {
      h += items.map(function (it) {
        var allow = !!it.allow_social;
        return '<div class="tg-scard"><div class="tg-shd"><div><b>' + esc(it.title || 'Body Transformation') + '</b><div class="tg-ssub">' + esc([it.start_date, it.end_date].filter(Boolean).join(' – ')) + (it.duration ? ' · ' + esc(it.duration) : '') + '</div></div><span class="tg-badge ' + (allow ? 'ok' : 'warn') + '">' + (allow ? 'Social: Yes' : 'Social: No') + '</span></div>' +
          '<button type="button" style="display:block;width:100%;padding:0;margin:0;border:0;border-radius:12px;overflow:hidden;background:#111" data-tg="spview:' + esc(it.id) + '"><img src="' + esc(it.image_data) + '" alt="' + esc(it.title) + '" style="width:100%;max-height:320px;object-fit:contain;display:block"></button>' +
          (it.opinion_at ? '<div class="tg-opview"><b>Trainer Opinion' + (it.trainer_reaction ? ' · ' + esc(it.trainer_reaction) : '') + '</b>' + (it.trainer_comment ? '<p>' + esc(it.trainer_comment) + '</p>' : '') + '<small>' + esc(new Date(it.opinion_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })) + '</small></div>' : '<div class="tg-snote">Waiting for trainer opinion…</div>') +
          '<div class="tg-srow"><label class="tg-chk"><input type="checkbox" data-tgsoc="' + esc(it.id) + '"' + (allow ? ' checked' : '') + '> Allow Trainer to Post on Social Media</label></div>' +
          '<div class="tg-sacts"><button type="button" class="red" data-tg="spunshare:' + esc(it.id) + '">Unshare / Delete</button></div></div>';
      }).join('');
    }
    h += '</div>';
    root.innerHTML = h;
  }
  function sharePanelHtml(prefix, stObj, kindLabel) {
    var sh = stObj.shareMode === 'share';
    return '<div class="tg-fcard tg-sharebox"><div class="tg-lbl" style="margin-bottom:6px">Share ' + kindLabel + ' with Trainer</div>' +
      '<div class="tg-modes" style="grid-template-columns:1fr 1fr">' +
        '<button type="button" class="' + (!sh ? 'on' : '') + '" data-tg="' + prefix + 'sm:private"><span>🔒 Keep Private</span></button>' +
        '<button type="button" class="' + (sh ? 'on' : '') + '" data-tg="' + prefix + 'sm:share"><span>📤 Share with Trainer</span></button>' +
      '</div>' +
      (sh ? '<label class="tg-chk" style="margin-top:10px"><input type="checkbox" data-tg="' + prefix + 'soc"' + (stObj.allowSocial ? ' checked' : '') + '> Allow Trainer to Post on Social Media (Yes/No — default No)</label>' +
        '<div class="tg-snote" style="margin:4px 0 10px">Sharing for opinion does NOT grant social media or marketing permission unless checked. Your private gallery stays hidden.</div>' +
        '<button type="button" class="tg-pri" style="width:100%" data-tg="' + prefix + 'sharego"' + (stObj.sharing ? ' disabled' : '') + '>' + (stObj.sharing ? 'Sharing…' : 'Send to Trainer for Opinion') + '</button>' : '') +
      '</div>';
  }
  function renderCompare() {
    var root = container(); if (!root) return;
    var asc = S.sessions.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var h = '<div class="tg-wrap">' +
      '<div class="tg-hdr"><button type="button" class="back2 tg-back" data-tg="back">‹ Body Transformation</button><h2>Compare Transformation</h2></div>' +
      clientPickerHtml();
    if (asc.length < 2) {
      h += '<div class="tg-empty"><div style="font-size:36px">⊞</div><b>Save at least 2 sessions to compare</b><p>Capture transformation sessions with Front, Back, Right Side, and Left Side views to automatically match angles and generate collages.</p><button type="button" class="tg-pri" data-tg="new" style="margin-top:10px">＋ Add Session</button></div></div>';
      root.innerHTML = h; return;
    }
    if (!S.cmp.beforeId || !asc.some(function (s) { return s.id === S.cmp.beforeId; })) S.cmp.beforeId = asc[0].id;
    if (!S.cmp.afterId || !asc.some(function (s) { return s.id === S.cmp.afterId; })) S.cmp.afterId = asc[asc.length - 1].id;
    var bS = asc.filter(function (s) { return s.id === S.cmp.beforeId; })[0];
    var aS = asc.filter(function (s) { return s.id === S.cmp.afterId; })[0];
    var bP = S.thumbs[bS.id] || {}, aP = S.thumbs[aS.id] || {};
    var optsH = function (sel) { return asc.map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === sel ? ' selected' : '') + '>' + esc(fmtDate(s.date)) + (s.weight != null ? ' (' + s.weight + ' ' + (s.wunit || 'kg') + ')' : '') + ' · ' + countAngles(s) + '/4</option>'; }).join(''); };

    h += '<div class="tg-fcard"><div class="tg-g2"><label class="tg-lbl">Before<select class="tg-sel" data-tgcmp="beforeId">' + optsH(S.cmp.beforeId) + '</select></label><label class="tg-lbl">After<select class="tg-sel" data-tgcmp="afterId">' + optsH(S.cmp.afterId) + '</select></label></div>' +
      '<div class="tg-lbl" style="margin-top:8px">Comparison Styles</div><div class="tg-modes">' +
      [['side', '◫', 'Side-by-Side'], ['slider', '⇆', 'Interactive Slider'], ['collage', '⊞', 'Four-Angle Collage']].map(function (m) {
        return '<button type="button" class="' + (S.cmp.mode === m[0] ? 'on' : '') + '" data-tg="cmode:' + m[0] + '"><i>' + m[1] + '</i><span>' + m[2] + '</span></button>';
      }).join('') + '</div></div>';

    if (S.cmp.mode === 'side') {
      h += ANGLES.map(function (a) {
        var bu = bP[a.id], au = aP[a.id];
        return '<div class="tg-ccard"><div class="tg-chd"><b>' + esc(a.full) + '</b><small>' + esc(fmtDate(bS.date)) + ' → ' + esc(fmtDate(aS.date)) + '</small></div>' +
          '<div class="tg-pair">' +
            '<div class="tg-pbox">' + (bu ? '<img src="' + esc(bu) + '" alt="Before ' + esc(a.label) + '" data-tg="cview:' + esc(bS.id) + ':' + a.id + '">' : '<div class="tg-miss">Missing ' + esc(a.label) + ' photo<small>' + esc(fmtDate(bS.date)) + '</small></div>') + '<span>BEFORE · ' + esc(fmtDate(bS.date)) + '</span></div>' +
            '<div class="tg-pbox">' + (au ? '<img src="' + esc(au) + '" alt="After ' + esc(a.label) + '" data-tg="cview:' + esc(aS.id) + ':' + a.id + '">' : '<div class="tg-miss">Missing ' + esc(a.label) + ' photo<small>' + esc(fmtDate(aS.date)) + '</small></div>') + '<span>AFTER · ' + esc(fmtDate(aS.date)) + '</span></div>' +
          '</div></div>';
      }).join('');
    } else if (S.cmp.mode === 'slider') {
      var ang = ANGLES.filter(function (x) { return x.id === S.cmp.angle; })[0] || ANGLES[0];
      var bu2 = bP[ang.id], au2 = aP[ang.id];
      h += '<div class="tg-atabs">' + ANGLES.map(function (a) { return '<button type="button" class="' + (a.id === ang.id ? 'on' : '') + '" data-tg="cang:' + a.id + '">' + esc(a.label) + '</button>'; }).join('') + '</div>';
      if (bu2 && au2) {
        h += '<div class="tg-ccard"><div class="tg-chd"><b>' + esc(ang.full) + '</b><small>Drag slider to compare</small></div>' +
          '<div class="tg-slbox" id="tg_slbox"><img src="' + esc(au2) + '" alt="After" class="tg-slimg"><img src="' + esc(bu2) + '" alt="Before" class="tg-slimg" id="tg_slclip" style="clip-path:inset(0 ' + (100 - S.cmp.slider) + '% 0 0)"><div class="tg-slbar" id="tg_slbar" style="left:' + S.cmp.slider + '%"><span>⇆</span></div><i class="tg-sltag l">BEFORE · ' + esc(fmtDate(bS.date)) + '</i><i class="tg-sltag r">AFTER · ' + esc(fmtDate(aS.date)) + '</i></div></div>';
      } else {
        h += '<div class="tg-ccard"><div class="tg-miss lg">Missing ' + esc(ang.full) + ' photo in ' + (!bu2 && !au2 ? 'both sessions' : (!bu2 ? 'Before session (' + esc(fmtDate(bS.date)) + ')' : 'After session (' + esc(fmtDate(aS.date)) + ')')) + '.<small>Select another angle or upload the missing photo. Different angles are never substituted.</small></div></div>';
      }
    } else {
      h += '<div class="tg-ccard" style="padding:10px"><canvas id="tg_collage_cv" style="width:100%;height:auto;border-radius:12px;display:block;background:#111"></canvas></div>' +
        '<div class="tg-botrow"><button type="button" class="tg-sec" data-tg="dlcollage:share">↗ Share Collage</button><button type="button" class="tg-pri" data-tg="dlcollage:save">↓ Download Collage</button></div>' +
        sharePanelHtml('c', S.cmp, '4-Angle Collage');
    }
    h += '<button type="button" class="tg-sec" style="width:100%;margin-top:10px" data-tg="toposter">📝 Create Transformation Poster from these sessions ›</button></div>';
    root.innerHTML = h;
    if (S.cmp.mode === 'collage') drawCollageCanvas(bS, aS);
  }

  async function drawCollageCanvas(bS, aS) {
    var cv = document.getElementById('tg_collage_cv');
    if (!cv || !bS || !aS) return;
    var W = 1280, H = 980, g = cv.getContext('2d');
    cv.width = W; cv.height = H;
    // Background
    var bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0e0f12'); bg.addColorStop(1, '#1b1d23');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // Orange top glow
    var gl = g.createRadialGradient(W / 2, 0, 20, W / 2, 0, 520);
    gl.addColorStop(0, 'rgba(255,106,0,.32)'); gl.addColorStop(1, 'rgba(255,106,0,0)');
    g.fillStyle = gl; g.fillRect(0, 0, W, 240);
    // Header
    g.textAlign = 'center';
    g.fillStyle = '#ff6a00'; g.font = 'bold 42px sans-serif';
    g.fillText('TRANSFORMATION PROGRESS', W / 2, 62);
    g.fillStyle = '#ffffff'; g.font = 'bold 20px sans-serif';
    g.fillText('CONSISTENCY CREATES CHANGE  ·  ' + (S.clientName || 'CLIENT').toUpperCase() + '  ·  ' + durLabel(bS.date, aS.date).toUpperCase(), W / 2, 96);

    var bP = S.thumbs[bS.id] || {}, aP = S.thumbs[aS.id] || {};
    var padX = 28, gap = 14, colW = (W - padX * 2 - gap * 3) / 4;
    var topY = 128, rowH = 355, midGap = 24;
    for (var i = 0; i < ANGLES.length; i++) {
      var a = ANGLES[i], x = padX + i * (colW + gap);
      // Angle header bar
      g.fillStyle = '#ff6a00';
      rrect(g, x, topY, colW, 38, 8); g.fill();
      g.fillStyle = '#fff'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(a.label.toUpperCase(), x + colW / 2, topY + 19);

      var bIm = await loadImg(bP[a.id]);
      var aIm = await loadImg(aP[a.id]);
      var y1 = topY + 48;
      drawPhotoCover(g, bIm, x, y1, colW, rowH, 12, a.label, true);
      g.fillStyle = 'rgba(0,0,0,.72)'; rrect(g, x + 8, y1 + rowH - 36, colW - 16, 28, 6); g.fill();
      g.fillStyle = '#fff'; g.font = 'bold 14px sans-serif'; g.fillText('BEFORE · ' + fmtDate(bS.date), x + colW / 2, y1 + rowH - 22);

      var y2 = y1 + rowH + midGap;
      drawPhotoCover(g, aIm, x, y2, colW, rowH, 12, a.label, true);
      g.fillStyle = 'rgba(255,106,0,.9)'; rrect(g, x + 8, y2 + rowH - 36, colW - 16, 28, 6); g.fill();
      g.fillStyle = '#fff'; g.font = 'bold 14px sans-serif'; g.fillText('AFTER · ' + fmtDate(aS.date), x + colW / 2, y2 + rowH - 22);
    }
    g.textBaseline = 'alphabetic';
    g.fillStyle = 'rgba(255,255,255,.55)'; g.font = 'bold 16px sans-serif'; g.textAlign = 'center';
    g.fillText('BODYFIT TRANSFORMERS  ·  ' + fmtDate(bS.date) + '  →  ' + fmtDate(aS.date), W / 2, H - 22);
  }

  function renderPoster() {
    var root = container(); if (!root) return;
    var asc = S.sessions.slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var h = '<div class="tg-wrap">' +
      '<div class="tg-hdr"><button type="button" class="back2 tg-back" data-tg="back">‹ Body Transformation</button><h2>Transformation Poster</h2></div>' +
      clientPickerHtml();
    if (asc.length < 2) {
      h += '<div class="tg-empty"><div style="font-size:36px">🖼️</div><b>Need 2 sessions with Front photos</b><p>Add a Before and After session with Straight / Front View photos to automatically generate a transformation poster.</p><button type="button" class="tg-pri" data-tg="new" style="margin-top:10px">＋ Add Session</button></div></div>';
      root.innerHTML = h; return;
    }
    if (!S.poster.beforeId || !asc.some(function (s) { return s.id === S.poster.beforeId; })) S.poster.beforeId = asc[0].id;
    if (!S.poster.afterId || !asc.some(function (s) { return s.id === S.poster.afterId; })) S.poster.afterId = asc[asc.length - 1].id;
    if (!S.poster.client) S.poster.client = S.clientName || curUser().name || 'Client';
    if (!S.poster.trainer) S.poster.trainer = trainerNameFor(curUser()) || 'Suresh G';

    var bS = asc.filter(function (s) { return s.id === S.poster.beforeId; })[0];
    var aS = asc.filter(function (s) { return s.id === S.poster.afterId; })[0];
    var optsH = function (sel) { return asc.map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === sel ? ' selected' : '') + '>' + esc(fmtDate(s.date)) + (s.angles && s.angles.front ? ' · Front ✓' : ' · Missing Photo') + '</option>'; }).join(''); };
    var hasBF = !!(S.thumbs[bS.id] && S.thumbs[bS.id].front);
    var hasAF = !!(S.thumbs[aS.id] && S.thumbs[aS.id].front);

    h += '<div class="tg-fcard"><div class="tg-g2"><label class="tg-lbl">Before Session<select class="tg-sel" data-tgpos="beforeId">' + optsH(S.poster.beforeId) + '</select></label><label class="tg-lbl">After Session<select class="tg-sel" data-tgpos="afterId">' + optsH(S.poster.afterId) + '</select></label></div>' +
      (!hasBF || !hasAF ? '<div class="tg-err">Missing Photo — Straight / Front View is missing in ' + (!hasBF && !hasAF ? 'both sessions' : !hasBF ? 'Before session' : 'After session') + '. Other angles are never substituted.</div>' : '') +
      '<div class="tg-lbl" style="margin-top:8px">Choose a template</div><div class="tg-tpls">' + TEMPLATES.map(function (t) {
        var on = S.poster.tpl === t.id;
        return '<button type="button" class="' + (on ? 'on' : '') + '" data-tg="ptpl:' + t.id + '"><span class="tg-tsw" style="background:' + t.bg + ';border-color:' + t.acc + '"><i style="background:' + t.acc + '"></i><em style="color:' + t.fg + '">' + (t.light ? 'LIGHT' : 'DARK') + '</em></span><b>' + esc(t.name) + '</b></button>';
      }).join('') + '</div>' +
      '<div class="tg-lbl" style="margin-top:10px">Poster size</div><div class="tg-modes">' + SIZES.map(function (sz) {
        return '<button type="button" class="' + (S.poster.size === sz.id ? 'on' : '') + '" data-tg="psize:' + sz.id + '"><span>' + esc(sz.name) + '</span></button>';
      }).join('') + '</div></div>';

    h += '<div class="tg-ccard" style="padding:10px;text-align:center"><canvas id="tg_poster_cv" style="width:100%;max-height:70vh;object-fit:contain;border-radius:12px;display:block;margin:0 auto"></canvas></div>';

    if (S.poster.editOpen) {
      h += '<div class="tg-fcard"><div class="tg-g2"><label class="tg-lbl">Client Name<input class="tg-in" data-tgp="client" value="' + esc(S.poster.client) + '"></label><label class="tg-lbl">Trainer Name<input class="tg-in" data-tgp="trainer" value="' + esc(S.poster.trainer) + '" placeholder="Suresh G"></label></div>' +
        '<label class="tg-lbl">Headline<input class="tg-in" data-tgp="headline" value="' + esc(S.poster.headline) + '"></label>' +
        '<label class="tg-lbl">Tagline<input class="tg-in" data-tgp="tagline" value="' + esc(S.poster.tagline) + '"></label>' +
        '<div class="tg-g2"><label class="tg-lbl">Weight Unit<select class="tg-sel" data-tgpos="wunit"><option value="kg"' + (S.poster.wunit === 'kg' ? ' selected' : '') + '>kg</option><option value="lbs"' + (S.poster.wunit === 'lbs' ? ' selected' : '') + '>lbs</option></select></label><label class="tg-lbl">Custom Weight Change<input class="tg-in" data-tgp="customW" value="' + esc(S.poster.customW) + '" placeholder="Auto if left blank"></label></div>' +
        '<button type="button" class="tg-pri" style="width:100%;margin-top:8px" data-tg="pregen">↻ Regenerate Poster</button></div>';
    }

    h += '<div class="tg-botrow3"><button type="button" class="tg-sec" data-tg="pedit">' + (S.poster.editOpen ? 'Done' : '✎ Edit') + '</button><button type="button" class="tg-sec" data-tg="dlp:share">↗ Share</button><button type="button" class="tg-pri" data-tg="dlp:png">↓ PNG</button><button type="button" class="tg-sec" data-tg="dlp:jpg">JPG</button></div>' +
      sharePanelHtml('p', S.poster, 'Poster') + '</div>';
    root.innerHTML = h;
    drawPosterCanvas(bS, aS);
  }

  async function drawPosterCanvas(bS, aS) {
    var cv = document.getElementById('tg_poster_cv');
    if (!cv || !bS || !aS) return;
    var T = TEMPLATES.filter(function (x) { return x.id === S.poster.tpl; })[0] || TEMPLATES[0];
    var SZ = SIZES.filter(function (x) { return x.id === S.poster.size; })[0] || SIZES[0];
    var W = SZ.w, H = SZ.h, g = cv.getContext('2d');
    cv.width = W; cv.height = H;
    // Background
    g.fillStyle = T.bg; g.fillRect(0, 0, W, H);
    if (!T.light) {
      var gl1 = g.createRadialGradient(W * 0.5, H * 0.08, 20, W * 0.5, H * 0.08, W * 0.72);
      gl1.addColorStop(0, T.acc + '44'); gl1.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gl1; g.fillRect(0, 0, W, H * 0.55);
      // Decorative orange diagonal slash
      g.fillStyle = T.acc;
      g.beginPath(); g.moveTo(W, H * 0.62); g.lineTo(W, H * 0.8); g.lineTo(W * 0.76, H); g.lineTo(W * 0.62, H); g.closePath(); g.fill();
      g.globalAlpha = 0.28;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(W * 0.34, 0); g.lineTo(0, H * 0.16); g.closePath(); g.fill();
      g.globalAlpha = 1;
    } else {
      g.fillStyle = T.acc; g.fillRect(0, 0, W, 14);
      g.fillRect(0, H - 14, W, 14);
    }

    var isSq = SZ.id === '1:1', isSt = SZ.id === '9:16';
    var topPad = isSt ? 150 : (isSq ? 58 : 78);
    // Branding header
    g.textAlign = 'center';
    g.fillStyle = T.acc; g.font = 'bold ' + (isSq ? 22 : 26) + 'px sans-serif';
    g.fillText('BODYFIT TRANSFORMERS', W / 2, topPad);
    // Headline
    g.fillStyle = T.fg; g.font = '900 ' + (isSq ? 54 : isSt ? 76 : 66) + 'px sans-serif';
    g.fillText((S.poster.headline || 'BODY TRANSFORMATION').toUpperCase(), W / 2, topPad + (isSq ? 62 : isSt ? 88 : 76));
    if (S.poster.tagline) {
      g.fillStyle = T.mut; g.font = 'bold ' + (isSq ? 20 : 24) + 'px sans-serif';
      g.fillText(S.poster.tagline.toUpperCase(), W / 2, topPad + (isSq ? 96 : isSt ? 128 : 114));
    }

    // Photos (strictly STRAIGHT / FRONT view only!)
    var bIm = await loadImg((S.thumbs[bS.id] || {}).front);
    var aIm = await loadImg((S.thumbs[aS.id] || {}).front);
    var px = isSq ? 46 : 52, gap = 28, pw = (W - px * 2 - gap) / 2;
    var py = topPad + (isSq ? 126 : isSt ? 176 : 148);
    var ph = isSq ? 520 : isSt ? 940 : 660;
    // Frame border
    g.strokeStyle = T.acc; g.lineWidth = 4;
    rrect(g, px - 2, py - 2, pw + 4, ph + 4, 18); g.stroke();
    rrect(g, px + pw + gap - 2, py - 2, pw + 4, ph + 4, 18); g.stroke();
    drawPhotoCover(g, bIm, px, py, pw, ph, 16, 'FRONT VIEW', !T.light);
    drawPhotoCover(g, aIm, px + pw + gap, py, pw, ph, 16, 'FRONT VIEW', !T.light);
    // BEFORE / AFTER badges
    g.fillStyle = 'rgba(0,0,0,.78)';
    rrect(g, px + pw / 2 - 92, py + ph - 58, 184, 44, 10); g.fill();
    g.fillStyle = T.acc;
    rrect(g, px + pw + gap + pw / 2 - 88, py + ph - 58, 176, 44, 10); g.fill();
    g.fillStyle = '#fff'; g.font = '900 24px sans-serif'; g.textBaseline = 'middle';
    g.fillText('BEFORE', px + pw / 2, py + ph - 36);
    g.fillText('AFTER', px + pw + gap + pw / 2, py + ph - 36);
    g.textBaseline = 'alphabetic';

    // Center chevron arrow
    g.fillStyle = T.acc;
    g.beginPath(); g.arc(W / 2, py + ph / 2, 28, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.font = '900 32px sans-serif'; g.textBaseline = 'middle';
    g.fillText('»', W / 2, py + ph / 2 + 1);
    g.textBaseline = 'alphabetic';

    // Weight change + Client + Duration + Dates
    var wu = S.poster.wunit || 'kg', wTxt = S.poster.customW.trim();
    if (!wTxt && bS.weight != null && aS.weight != null) {
      var w1 = convW(bS.weight, bS.wunit || 'kg', wu), w2 = convW(aS.weight, aS.wunit || 'kg', wu);
      var diff = r1(w2 - w1);
      wTxt = (diff > 0 ? '+' : diff < 0 ? '-' : '') + Math.abs(diff) + ' ' + wu.toUpperCase();
    }
    var curY = py + ph + (isSq ? 76 : isSt ? 120 : 92);
    if (wTxt) {
      g.fillStyle = T.acc; g.font = '900 ' + (isSq ? 66 : isSt ? 104 : 88) + 'px sans-serif';
      g.fillText(wTxt.toUpperCase(), W / 2, curY);
      curY += isSq ? 46 : isSt ? 64 : 56;
    }
    g.fillStyle = T.fg; g.font = '900 ' + (isSq ? 36 : isSt ? 52 : 44) + 'px sans-serif';
    g.fillText((S.poster.client || S.clientName || 'CLIENT').toUpperCase(), W / 2, curY);
    curY += isSq ? 36 : 46;
    g.fillStyle = T.mut; g.font = 'bold ' + (isSq ? 20 : 25) + 'px sans-serif';
    g.fillText(fmtDate(bS.date).toUpperCase() + '  –  ' + fmtDate(aS.date).toUpperCase() + '  |  ' + durLabel(bS.date, aS.date).toUpperCase(), W / 2, curY);

    // Footer branding & Trainer name
    var fy = H - (isSq ? 46 : isSt ? 100 : 66);
    if (S.poster.trainer) {
      g.fillStyle = T.fg; g.font = 'bold ' + (isSq ? 19 : 24) + 'px sans-serif';
      g.fillText('TRAINER: ' + S.poster.trainer.toUpperCase(), W / 2, fy - (isSq ? 28 : 38));
    }
    g.fillStyle = T.acc; g.font = 'bold ' + (isSq ? 20 : 24) + 'px sans-serif';
    g.fillText('YOUR TRANSFORMATION. OUR MISSION.', W / 2, fy);
  }

  function renderCurrent() {
    if (S.view === 'gallery') renderGallery();
    else if (S.view === 'timeline') renderTimeline();
    else if (S.view === 'shared') renderSharedList();
    else if (S.view === 'session') renderSessionEditor();
    else if (S.view === 'compare') renderCompare();
    else if (S.view === 'poster') renderPoster();
  }

  async function openView(v, opts) {
    S.view = v;
    if (v === 'shared' && window.FT_SHARED_POSTERS && window.FT_SHARED_POSTERS.pull) {
      await window.FT_SHARED_POSTERS.pull();
    } else {
      await refreshSessions(true);
    }
    if (opts && opts.beforeId) S.cmp.beforeId = opts.beforeId;
    if (opts && opts.afterId) S.cmp.afterId = opts.afterId;
    if (opts && opts.pBeforeId) S.poster.beforeId = opts.pBeforeId;
    if (opts && opts.pAfterId) S.poster.afterId = opts.pAfterId;
    renderCurrent();
    window.scrollTo(0, 0);
  }

  async function startNewSession() {
    await refreshSessions(false);
    ensureClient();
    S.edit = { id: uid(), isNew: true, clientKey: S.clientKey, clientName: S.clientName, date: todayK(), weight: '', wunit: 'kg', note: '', photos: {}, err: '' };
    S.view = 'session';
    renderSessionEditor();
    window.scrollTo(0, 0);
  }
  async function startEditSession(sid) {
    await refreshSessions(false);
    var rec = S.sessions.filter(function (s) { return s.id === sid; })[0];
    if (!rec) return;
    var pm = await loadSessionUrls(sid);
    var photos = {};
    Object.keys(pm).forEach(function (a) { photos[a] = Object.assign({ isNew: false, del: false }, pm[a]); });
    S.edit = { id: rec.id, isNew: false, clientKey: rec.clientKey, clientName: rec.clientName, date: rec.date, weight: rec.weight != null ? String(rec.weight) : '', wunit: rec.wunit || 'kg', note: rec.note || '', photos: photos, err: '' };
    S.view = 'session';
    renderSessionEditor();
    window.scrollTo(0, 0);
  }
  async function saveSession() {
    var E = S.edit; if (!E) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(E.date)) { E.err = 'Please choose a valid session date.'; renderSessionEditor(); return; }
    // Prevent duplicate session for the same client + date
    var existing = await dbListSessions(E.clientKey);
    var dup = existing.filter(function (s) { return s.date === E.date && s.id !== E.id; })[0];
    if (dup) { E.err = 'A session for ' + E.clientName + ' already exists on ' + fmtDate(E.date) + '. Edit that session or choose a different date.'; renderSessionEditor(); return; }
    var angles = {};
    ANGLES.forEach(function (a) { var p = E.photos[a.id]; if (p && !p.del && (p.blob || p.url)) angles[a.id] = 1; });
    if (!Object.keys(angles).length) { E.err = 'Please capture or upload at least one angle photo.'; renderSessionEditor(); return; }
    var wNum = E.weight !== '' && isFinite(+E.weight) && +E.weight > 0 ? r1(+E.weight) : null;
    try {
      for (var i = 0; i < ANGLES.length; i++) {
        var ang = ANGLES[i].id, p = E.photos[ang];
        if (!p) continue;
        if (p.del) await dbDelPhoto(E.id, ang);
        else if (p.isNew && p.blob) await dbPutPhoto(E.id, ang, p.blob, { name: p.name });
      }
      var rec = { id: E.id, clientKey: E.clientKey, clientName: E.clientName, date: E.date, weight: wNum, wunit: E.wunit || 'kg', note: String(E.note || '').trim(), angles: angles, updatedAt: Date.now() };
      await dbPutSession(rec);
      S.clientKey = E.clientKey; S.clientName = E.clientName;
      S.edit = null;
      toast('Session saved offline (original quality) ✓');
      await openView('gallery');
    } catch (e) {
      E.err = 'Could not save session to local storage. Check available device space.';
      renderSessionEditor();
    }
  }

  // ---------- event delegation ----------
  document.addEventListener('click', async function (e) {
    if (!inTrans()) return;
    var b = e.target.closest && e.target.closest('[data-tg]');
    if (!b) return;
    var raw = b.dataset.tg, p = raw.split(':'), k = p[0], v = p[1], v2 = p[2];
    if (k === 'back') { S.view = ''; S.edit = null; if (typeof trDash === 'function') trDash(); injectDashCards(); window.scrollTo(0, 0); return; }
    if (k === 'open') { openView(v); return; }
    if (k === 'new') { startNewSession(); return; }
    if (k === 'edit') { startEditSession(v); return; }
    if (k === 'savesess') { saveSession(); return; }
    if (k === 'retakeall' && S.edit) {
      if (!confirm('Clear all 4 photos in this draft to retake them?')) return;
      ANGLES.forEach(function (a) { if (S.edit.photos[a.id]) S.edit.photos[a.id].del = true; });
      renderSessionEditor(); return;
    }
    if (k === 'erm' && S.edit) {
      if (S.edit.photos[v]) S.edit.photos[v].del = true;
      renderSessionEditor(); return;
    }
    if (k === 'eprev' && S.edit) {
      var ep = S.edit.photos[v], angObj = ANGLES.filter(function (x) { return x.id === v; })[0];
      if (!ep || ep.del) return;
      openViewer(ep.url, (angObj ? angObj.full : v), fmtDate(S.edit.date) + (ep.size ? ' · ' + bytesTxt(ep.size) + ' original' : ''), null, function () { if (S.edit && S.edit.photos[v]) { S.edit.photos[v].del = true; renderSessionEditor(); } });
      return;
    }
    if (k === 'view' || k === 'cview') {
      var rec = S.sessions.filter(function (x) { return x.id === v; })[0];
      var pm = await dbGetPhoto(v, v2);
      if (!pm || !pm.blob) return;
      var angObj2 = ANGLES.filter(function (x) { return x.id === v2; })[0];
      openViewer(blobUrl(v + ':' + v2, pm.blob), (angObj2 ? angObj2.full : v2), (rec ? fmtDate(rec.date) : '') + ' · ' + bytesTxt(pm.size) + ' original');
      return;
    }
    if (k === 'dels') {
      var sDel = S.sessions.filter(function (x) { return x.id === v; })[0];
      if (!sDel || !confirm('Delete session from ' + fmtDate(sDel.date) + ' and all its original photos?')) return;
      await dbDelSession(v);
      delete S.thumbs[v];
      toast('Session deleted');
      await openView('gallery'); return;
    }
    if (k === 'cmode') { S.cmp.mode = v; renderCompare(); return; }
    if (k === 'cang') { S.cmp.angle = v; renderCompare(); return; }
    if (k === 'toposter') { S.poster.beforeId = S.cmp.beforeId; S.poster.afterId = S.cmp.afterId; openView('poster'); return; }
    if (k === 'dlcollage') {
      var cv = document.getElementById('tg_collage_cv');
      if (cv) saveCanvas(cv, 'BT_FitTrack_4Angle_Comparison', 'image/png', v === 'share');
      return;
    }
    if (k === 'ptpl') { S.poster.tpl = v; renderPoster(); return; }
    if (k === 'psize') { S.poster.size = v; renderPoster(); return; }
    if (k === 'pedit') { S.poster.editOpen = !S.poster.editOpen; renderPoster(); return; }
    if (k === 'pregen') { S.poster.editOpen = false; renderPoster(); return; }
    if (k === 'psm') { S.poster.shareMode = v; renderPoster(); return; }
    if (k === 'csm') { S.cmp.shareMode = v; renderCompare(); return; }
    if (k === 'psharego' || k === 'csharego') {
      if (!window.FT_SHARED_POSTERS) { toast('Sharing module unavailable.', true); return; }
      var isP = k === 'psharego', stObj = isP ? S.poster : S.cmp;
      var cvS = document.getElementById(isP ? 'tg_poster_cv' : 'tg_collage_cv');
      if (!cvS) { toast('Generate the ' + (isP ? 'poster' : 'collage') + ' first.', true); return; }
      var bId = isP ? S.poster.beforeId : S.cmp.beforeId, aId = isP ? S.poster.afterId : S.cmp.afterId;
      var bS2 = S.sessions.filter(function (x) { return x.id === bId; })[0];
      var aS2 = S.sessions.filter(function (x) { return x.id === aId; })[0];
      var q = 0.86, dataUrl = cvS.toDataURL('image/jpeg', q);
      while (dataUrl.length > 1800000 && q > 0.4) { q -= 0.08; dataUrl = cvS.toDataURL('image/jpeg', q); }
      stObj.sharing = true; renderCurrent();
      var wCh = '';
      if (bS2 && aS2 && bS2.weight != null && aS2.weight != null) {
        var wu2 = S.poster.wunit || 'kg', dw = r1(convW(aS2.weight, aS2.wunit || 'kg', wu2) - convW(bS2.weight, bS2.wunit || 'kg', wu2));
        wCh = (dw > 0 ? '+' : dw < 0 ? '-' : '') + Math.abs(dw) + ' ' + wu2;
      }
      var res = await window.FT_SHARED_POSTERS.share({
        kind: isP ? 'poster' : 'collage',
        title: isP ? (S.poster.headline || 'Body Transformation Poster') : '4-Angle Comparison Collage',
        startDate: bS2 ? fmtDate(bS2.date) : '',
        endDate: aS2 ? fmtDate(aS2.date) : '',
        duration: (bS2 && aS2) ? durLabel(bS2.date, aS2.date) : '',
        weightChange: wCh,
        templateId: isP ? S.poster.tpl : 'collage',
        sizeRatio: isP ? S.poster.size : '4:3',
        imageData: dataUrl,
        allowSocial: !!stObj.allowSocial
      });
      stObj.sharing = false;
      if (res && res.ok) { stObj.shareMode = 'private'; stObj.allowSocial = false; openView('shared'); }
      else { toast((res && res.error) || 'Could not share.', true); renderCurrent(); }
      return;
    }
    if (k === 'spview' && window.FT_SHARED_POSTERS) {
      var u0 = curUser(), spIt = window.FT_SHARED_POSTERS.listCached(u0.email).filter(function (x) { return x.id === v; })[0];
      if (spIt) window.FT_SHARED_POSTERS.openFullViewer(spIt, false);
      return;
    }
    if (k === 'spunshare' && window.FT_SHARED_POSTERS) {
      if (!confirm('Remove this shared poster from your trainer’s app?')) return;
      await window.FT_SHARED_POSTERS.unshare(v);
      renderSharedList(); return;
    }
    if (k === 'dlp') {
      var pcv = document.getElementById('tg_poster_cv');
      if (!pcv) return;
      var isShare = v === 'share', mime = v === 'jpg' ? 'image/jpeg' : 'image/png';
      saveCanvas(pcv, 'Bodyfit_Transformers_' + (S.poster.client || 'Poster'), mime, isShare);
    }
  });

  document.addEventListener('change', async function (e) {
    if (!inTrans()) return;
    var t = e.target; if (!t) return;
    if (t.dataset && t.dataset.tgf && S.edit) {
      var file = t.files && t.files[0]; t.value = '';
      if (!file) return;
      if (!/^image\//.test(file.type)) { toast('Please select an image file.', true); return; }
      var ang = t.dataset.tgf;
      // Preserve exact original File blob — ZERO compression or alteration!
      var u = URL.createObjectURL(file);
      S.edit.photos[ang] = { blob: file, url: u, isNew: true, del: false, name: file.name || (ang + '.jpg'), type: file.type, size: file.size };
      S.edit.err = '';
      renderSessionEditor();
      return;
    }
    if (t.dataset && t.dataset.tgsel === 'client') {
      S.clientKey = t.value;
      var opts = ensureClient();
      var m = opts.filter(function (x) { return x.key === t.value; })[0];
      S.clientName = m ? m.name : t.value;
      S.poster.client = S.clientName;
      await refreshSessions(true);
      renderCurrent(); return;
    }
    if (t.dataset && t.dataset.tge && S.edit) {
      var fk = t.dataset.tge;
      if (fk === 'clientKey') {
        S.edit.clientKey = t.value;
        var mo = clientOptions().filter(function (x) { return x.key === t.value; })[0];
        if (mo) S.edit.clientName = mo.name;
      } else S.edit[fk] = t.value;
      return;
    }
    if (t.dataset && t.dataset.tgcmp) { S.cmp[t.dataset.tgcmp] = t.value; renderCompare(); return; }
    if (t.dataset && t.dataset.tgpos) { S.poster[t.dataset.tgpos] = t.value; renderPoster(); return; }
    if (t.dataset && t.dataset.tg === 'psoc') { S.poster.allowSocial = !!t.checked; return; }
    if (t.dataset && t.dataset.tg === 'csoc') { S.cmp.allowSocial = !!t.checked; return; }
    if (t.dataset && t.dataset.tgsoc && window.FT_SHARED_POSTERS) {
      await window.FT_SHARED_POSTERS.setSocial(t.dataset.tgsoc, !!t.checked);
      renderSharedList(); return;
    }
  });

  document.addEventListener('input', function (e) {
    if (!inTrans()) return;
    var t = e.target; if (!t || !t.dataset) return;
    if (t.dataset.tge && S.edit) S.edit[t.dataset.tge] = t.value;
    if (t.dataset.tgp) { S.poster[t.dataset.tgp] = t.value; }
  });

  // Interactive before/after slider drag
  function setSliderFromEvent(ev) {
    var box = document.getElementById('tg_slbox'); if (!box) return;
    var rc = box.getBoundingClientRect(); if (!rc.width) return;
    var x = Math.max(0, Math.min(100, ((ev.clientX - rc.left) / rc.width) * 100));
    S.cmp.slider = x;
    var cl = document.getElementById('tg_slclip'), br = document.getElementById('tg_slbar');
    if (cl) cl.style.clipPath = 'inset(0 ' + (100 - x) + '% 0 0)';
    if (br) br.style.left = x + '%';
  }
  document.addEventListener('pointerdown', function (e) {
    if (!inTrans() || !e.target.closest || !e.target.closest('#tg_slbox')) return;
    S.cmp.drag = true;
    try { document.getElementById('tg_slbox').setPointerCapture(e.pointerId); } catch (x) {}
    setSliderFromEvent(e);
  });
  document.addEventListener('pointermove', function (e) { if (S.cmp.drag) setSliderFromEvent(e); });
  ['pointerup', 'pointercancel'].forEach(function (ev) { document.addEventListener(ev, function () { S.cmp.drag = false; }); });

  // Reset gallery sub-view when leaving Body Transformation
  var mo = new MutationObserver(function () {
    if (!inTrans()) { if (S.view) { S.view = ''; S.edit = null; } return; }
    if (!S.view) injectDashCards();
  });
  mo.observe(document.body, { childList: true, subtree: true });

  // ---------- styles (white & coral-orange theme matching existing app) ----------
  var st = document.createElement('style');
  st.textContent =
    '.tg-dwrap{display:flex;flex-direction:column;gap:10px;margin:12px 0 14px}' +
    '.tg-dcard{display:flex;align-items:center;gap:12px;width:100%;margin:0;padding:12px 14px;border-radius:16px;background:var(--card,#fff);border:1px solid var(--line,#ece7e2);box-shadow:0 4px 14px rgba(0,0,0,.05);color:var(--text,#111);text-align:left;cursor:pointer}' +
    '.tg-dico{flex:none;width:44px;height:44px;border-radius:14px;display:flex;align-items:center;justify-content:center}' +
    '.tg-dico.g{background:linear-gradient(135deg,#16a34a,#22c55e)}.tg-dico.b{background:linear-gradient(135deg,#2563eb,#38bdf8)}.tg-dico.o{background:linear-gradient(135deg,#ff6a00,#ff9a3c)}' +
    '.tg-dtxt{flex:1;min-width:0;display:flex;flex-direction:column}.tg-dtxt b{font-size:15px;font-weight:700}.tg-dtxt small{font-size:12px;color:var(--mut,#78716c)}' +
    '.tg-dchv{font-size:22px;color:var(--mut,#a1a1aa);font-weight:600}' +
    '.tg-wrap{padding-bottom:24px}.tg-hdr{display:flex;flex-direction:column;align-items:flex-start;gap:4px;margin-bottom:10px}.tg-hdr h2{margin:0;font-size:22px;font-weight:800}.tg-back{width:auto;margin:0;padding:4px 0;background:none;border:0;box-shadow:none;color:var(--accent,#ff6a00);font-weight:700;font-size:14px;cursor:pointer}' +
    '.tg-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:12px}.tg-stats div{background:var(--card,#fff);border:1px solid var(--line,#eee);border-radius:14px;padding:10px 4px;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.04)}.tg-stats b{display:block;font-size:16px;color:var(--accent,#ff6a00)}.tg-stats span{font-size:11px;color:var(--mut,#777)}' +
    '.tg-actrow{display:flex;gap:8px;margin-bottom:10px}.tg-pri,.tg-sec{margin:0;padding:12px 14px;border-radius:14px;font-weight:700;font-size:14px;cursor:pointer;box-shadow:none;border:0}.tg-pri{flex:1;background:linear-gradient(135deg,#ff5722,#ff8a24);color:#fff}.tg-sec{background:var(--card,#fff);color:var(--text,#111);border:1.5px solid var(--line,#e2e8f0)}' +
    '.tg-tabs3{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:12px}.tg-tabs3 button{margin:0;padding:10px 4px;border-radius:12px;background:var(--card,#fff);border:1px solid var(--line,#e5e7eb);color:var(--text,#111);font-weight:700;font-size:13px;box-shadow:none}.tg-tabs3 button.on{background:linear-gradient(135deg,#ff5722,#ff8a24);color:#fff;border-color:transparent}' +
    '.tg-opview{margin-top:8px;padding:10px 12px;border-radius:12px;background:rgba(255,106,0,.09);border:1px solid rgba(255,106,0,.3)}.tg-opview b{font-size:13px;color:#ea580c}.tg-opview p{margin:4px 0;font-size:13px}.tg-opview small{color:var(--mut,#666);font-size:11px}' +
    '.tg-chk{display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;color:var(--text,#111);cursor:pointer}.tg-chk input{width:18px;height:18px;margin:0;accent-color:#ff6a00}.tg-srow{margin-top:8px}' +
    '.tg-tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}.tg-tabs button{margin:0;padding:10px;border-radius:12px;background:var(--card,#fff);border:1px solid var(--line,#e5e7eb);color:var(--text,#111);font-weight:700;box-shadow:none}.tg-tabs button.on{background:linear-gradient(135deg,#ff5722,#ff8a24);color:#fff;border-color:transparent}' +
    '.tg-mh{font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:var(--mut,#666);margin:14px 2px 6px}' +
    '.tg-scard,.tg-fcard,.tg-ccard,.tg-sumcard,.tg-tlcard{background:var(--card,#fff);border:1px solid var(--line,#eee);border-radius:16px;padding:12px;margin-bottom:10px;box-shadow:0 4px 12px rgba(0,0,0,.04)}' +
    '.tg-shd,.tg-chd{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.tg-shd b,.tg-chd b{font-size:15px}.tg-ssub,.tg-chd small{font-size:12px;color:var(--mut,#777)}' +
    '.tg-badge{font-size:11px;font-weight:700;padding:3px 9px;border-radius:999px;white-space:nowrap}.tg-badge.ok{background:rgba(34,197,94,.16);color:#16a34a}.tg-badge.warn{background:rgba(245,158,11,.18);color:#d97706}' +
    '.tg-strip{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.tg-th{position:relative;margin:0;padding:0;border:0;border-radius:10px;overflow:hidden;background:#f1f5f9;aspect-ratio:3/4;cursor:pointer;box-shadow:none}.tg-th.sm{aspect-ratio:1/1}.tg-th img{width:100%;height:100%;object-fit:cover;display:block}.tg-th.miss{border:1.5px dashed #cbd5e1;display:flex;align-items:center;justify-content:center;color:#64748b;font-size:10px;font-weight:700}.tg-th i{position:absolute;left:0;right:0;bottom:0;background:rgba(0,0,0,.62);color:#fff;font-style:normal;font-size:9.5px;font-weight:700;padding:2px 0;text-align:center}' +
    '.tg-snote{font-size:12.5px;color:var(--mut,#666);margin-top:8px}.tg-sacts{display:flex;gap:8px;margin-top:8px}.tg-sacts button{flex:1;margin:0;padding:8px;border-radius:10px;background:var(--lo,#f8f5f2);color:var(--text,#111);border:0;font-weight:700;font-size:12.5px;box-shadow:none}.tg-sacts button.red{color:#dc2626}' +
    '.tg-banner{display:flex;align-items:center;gap:10px;background:linear-gradient(135deg,rgba(255,87,34,.14),rgba(255,152,0,.1));border-radius:14px;padding:12px;margin-bottom:10px}.tg-bico{width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#ff5722,#ff8a24);color:#fff;display:flex;align-items:center;justify-content:center;font-size:20px;flex:none}.tg-banner b{display:block;font-size:14.5px}.tg-banner small{color:var(--mut,#666);font-size:12px}' +
    '.tg-err{background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.4);color:#dc2626;padding:10px 12px;border-radius:12px;font-size:13px;font-weight:600;margin-bottom:10px}' +
    '.tg-lbl{display:flex;flex-direction:column;font-size:12px;font-weight:700;color:var(--mut,#666);gap:4px;margin-bottom:8px}.tg-in,.tg-sel{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1px solid var(--line,#ddd);background:var(--card,#fff);color:var(--text,#111);font-size:14px;margin:0}' +
    '.tg-g2{display:grid;grid-template-columns:1fr 1fr;gap:8px}' +
    '.tg-grid4{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}.tg-slot{background:var(--card,#fff);border:1.5px dashed var(--line,#cbd5e1);border-radius:16px;overflow:hidden;display:flex;flex-direction:column}.tg-slot.has{border-style:solid;border-color:#22c55e}' +
    '.tg-sprev{position:relative;margin:0;padding:0;border:0;width:100%;aspect-ratio:3/4;background:#111;cursor:pointer;box-shadow:none}.tg-sprev img{width:100%;height:100%;object-fit:cover;display:block}.tg-slbl{position:absolute;left:6px;right:6px;bottom:6px;background:rgba(0,0,0,.72);color:#fff;font-size:11.5px;font-weight:700;padding:4px 8px;border-radius:999px;display:flex;align-items:center;justify-content:center;gap:4px}.tg-slbl i.ok{color:#22c55e;font-style:normal}' +
    '.tg-sempty{padding:12px 10px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;min-height:190px;text-align:center}.tg-slbltop{font-size:12px;font-weight:700}.tg-sico{font-size:44px;opacity:.25;margin:8px 0}' +
    '.tg-sbtns{display:flex;gap:4px;padding:6px;width:100%;box-sizing:border-box}.tg-sbtns.col{flex-direction:column;padding:0}.tg-sm{flex:1;margin:0;padding:7px 4px;border-radius:9px;background:var(--lo,#f1f5f9);color:var(--text,#111);font-size:11.5px;font-weight:700;text-align:center;cursor:pointer;border:0;box-shadow:none}.tg-sm.pri{background:linear-gradient(135deg,#ff5722,#ff8a24);color:#fff}.tg-sm.red{flex:none;width:30px;color:#dc2626}' +
    '.tg-botrow{display:flex;gap:8px;margin-top:10px}.tg-botrow button{flex:1}.tg-botrow3{display:flex;gap:6px;margin-top:10px}.tg-botrow3 .tg-pri{flex:1.4}.tg-botrow3 .tg-sec{flex:1;padding:12px 8px}' +
    '.tg-modes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:6px}.tg-modes button{margin:0;padding:10px 6px;border-radius:14px;border:1.5px solid var(--line,#e2e8f0);background:var(--card,#fff);color:var(--text,#111);font-size:11.5px;font-weight:700;display:flex;flex-direction:column;align-items:center;gap:4px;box-shadow:none}.tg-modes button i{font-style:normal;font-size:20px}.tg-modes button.on{border-color:#ff6a00;background:rgba(255,106,0,.09);color:#ea580c}' +
    '.tg-pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}.tg-pbox{position:relative;border-radius:12px;overflow:hidden;background:#111;aspect-ratio:3/4}.tg-pbox img{width:100%;height:100%;object-fit:cover;display:block;cursor:pointer}.tg-pbox>span{position:absolute;left:0;right:0;bottom:0;background:rgba(0,0,0,.72);color:#fff;font-size:10px;font-weight:700;padding:4px 0;text-align:center}' +
    '.tg-miss{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;height:100%;padding:12px;text-align:center;color:#94a3b8;font-size:12px;font-weight:700;background:rgba(148,163,184,.12);box-sizing:border-box}.tg-miss small{font-weight:500;font-size:11px;opacity:.85}.tg-miss.lg{min-height:180px;border-radius:14px;border:1.5px dashed #cbd5e1}' +
    '.tg-atabs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px}.tg-atabs button{margin:0;padding:8px 4px;border-radius:10px;background:var(--card,#fff);border:1px solid var(--line,#e2e8f0);color:var(--text,#111);font-size:12px;font-weight:700;box-shadow:none}.tg-atabs button.on{background:#ff6a00;color:#fff;border-color:transparent}' +
    '.tg-slbox{position:relative;width:100%;aspect-ratio:3/4;border-radius:14px;overflow:hidden;touch-action:none;background:#111;user-select:none}.tg-slimg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}.tg-slbar{position:absolute;top:0;bottom:0;width:3px;background:#fff;transform:translateX(-1.5px);display:flex;align-items:center;justify-content:center;pointer-events:none}.tg-slbar span{width:34px;height:34px;border-radius:50%;background:#ff6a00;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;box-shadow:0 3px 12px rgba(0,0,0,.4)}.tg-sltag{position:absolute;bottom:8px;padding:4px 8px;border-radius:8px;background:rgba(0,0,0,.72);color:#fff;font-size:10px;font-weight:700;font-style:normal}.tg-sltag.l{left:8px}.tg-sltag.r{right:8px;background:rgba(255,106,0,.9)}' +
    '.tg-tpls{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.tg-tpls button{margin:0;padding:6px;border-radius:12px;border:2px solid var(--line,#e2e8f0);background:var(--card,#fff);color:var(--text,#111);font-size:10.5px;display:flex;flex-direction:column;align-items:center;gap:4px;box-shadow:none}.tg-tpls button.on{border-color:#ff6a00;box-shadow:0 0 0 2px rgba(255,106,0,.2)}.tg-tsw{width:100%;aspect-ratio:4/3;border-radius:8px;border:2px solid transparent;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden}.tg-tsw i{position:absolute;top:0;left:0;right:0;height:6px}.tg-tsw em{font-style:normal;font-size:12px;font-weight:900}' +
    '.tg-sumcard h4{margin:0 0 8px;font-size:15px}.tg-sumg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center}.tg-sumg div{background:var(--lo,#fff3eb);border-radius:12px;padding:10px 4px}.tg-sumg b{display:block;font-size:16px;color:#ea580c}.tg-sumg span{font-size:11px;color:var(--mut,#666)}' +
    '.tg-tl{position:relative;padding-left:20px}.tg-tl::before{content:"";position:absolute;left:7px;top:12px;bottom:12px;width:2px;background:#ff8a24;opacity:.4}.tg-tli{position:relative;margin-bottom:10px}.tg-tldot{position:absolute;left:-19px;top:16px;width:12px;height:12px;border-radius:50%;background:#ff6a00;border:2px solid #fff;box-shadow:0 0 0 2px rgba(255,106,0,.25)}' +
    '.tg-empty{background:var(--card,#fff);border:1px solid var(--line,#eee);border-radius:16px;padding:24px 16px;text-align:center;color:var(--mut,#666)}.tg-empty b{display:block;color:var(--text,#111);font-size:15px;margin:6px 0}.tg-empty p{font-size:13px;margin:0}' +
    '.tg-off{text-align:center;font-size:11.5px;color:var(--mut,#777);margin-top:12px}' +
    '.tg-viewer{position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.95);display:flex;flex-direction:column;justify-content:space-between;padding:16px 14px calc(18px + env(safe-area-inset-bottom,0px))}.tg-vtop{display:flex;align-items:center;justify-content:space-between;color:#fff}.tg-vtop b{display:block;font-size:16px}.tg-vtop small{color:rgba(255,255,255,.7);font-size:12px}.tg-vx{width:38px;height:38px;margin:0;padding:0;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;font-size:18px;border:0;box-shadow:none}.tg-vimg{flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden;margin:10px 0}.tg-vimg img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px}.tg-vbar{display:flex;gap:8px}.tg-vbtn{flex:1;margin:0;padding:12px;border-radius:12px;background:rgba(255,255,255,.16);color:#fff;font-weight:700;border:0;box-shadow:none}.tg-vbtn.pri{background:#ff6a00}.tg-vbtn.red{background:#dc2626}';
  document.head.appendChild(st);

  window.FT_TRANS_GALLERY = { open: openView, refresh: refreshSessions };
})();
