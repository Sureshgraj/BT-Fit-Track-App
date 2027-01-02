// BT Fit Track: trainer profile saved in the cloud + certificate file uploads for admin verification (step 3a).
// - The trainer's profile (name, specialisations, experience, certifications, bio...) is copied to Supabase so the admin sees it and a new phone restores it.
// - Profile > Professional details > Certifications > Add: name + issuer + file(s) in one sheet. Files go to the PRIVATE bucket "trainer-certificates"; the trainer, admins, and (after phase13) the trainer's actively linked clients can open them.
(function () {
  'use strict';
  if (!window.FT_CLOUD_ON || !window.FT_CLOUD_API || !window.FT_SYNC_UTIL) return;
  var API = window.FT_CLOUD_API, hash = window.FT_SYNC_UTIL.hash;
  var PRIVATE = ['photo', 'soundFile', 'accent'];          // never uploaded
  var MAXFILE = 10 * 1024 * 1024, TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function me() { try { var u = JSON.parse(localStorage.getItem('fit_session') || 'null'); return u && u.role === 'trainer' ? u : null; } catch (e) { return null; } }
  function jget(k) { try { return JSON.parse(localStorage.getItem(k) || 'null') || {}; } catch (e) { return {}; } }
  var applying = false, busy = false, timer = null, poll = null;
  var stKey = function (uid) { return 'ft_tprof_state:' + uid; };
  function strip(p) { var o = {}; Object.keys(p || {}).forEach(function (k) { if (PRIVATE.indexOf(k) < 0 && p[k] !== undefined) o[k] = p[k]; }); return o; }

  // ---------- profile <-> cloud ----------
  function tHasData(o) {
    if (!o || typeof o !== 'object') return false;
    return Object.keys(o).some(function (k) {
      var v = o[k];
      if (v === '' || v === null || v === undefined) return false;
      if (Array.isArray(v)) return v.length > 0;
      return true;
    });
  }
  function notifySyncErr(msg) {
    if (window.FT_PROFILE_SYNC && window.FT_PROFILE_SYNC.toast) window.FT_PROFILE_SYNC.toast(msg, true);
  }
  function syncLocalName(email, nm) {
    nm = String(nm || '').trim(); if (!email || !nm) return;
    try {
      var s = JSON.parse(localStorage.getItem('fit_session') || 'null');
      if (s && s.email === email && s.name !== nm) { s.name = nm; localStorage.setItem('fit_session', JSON.stringify(s)); }
      var us = jget('fit_users');
      if (us[email] && us[email].name !== nm) { us[email].name = nm; localStorage.setItem('fit_users', JSON.stringify(us)); }
    } catch (e) { }
  }
  var dirtyKey = function (uid) { return 'ft_tprof_dirty:' + uid; };
  async function pushProfile(u, a, L, explicit) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      var msg = 'No internet connection. Saved on this device only — will sync when online.';
      localStorage.setItem(dirtyKey(a.uid), '1');
      if (explicit) notifySyncErr(msg);
      return { ok: false, offline: true, error: msg };
    }
    var cols = {
      speciality: (L.specs || []).join(', ').slice(0, 200) || null,
      certification: (L.certs || []).join(', ').slice(0, 500) || null,
      phone: L.mobile ? String(L.mobile).slice(0, 30) : null,
      experience_years: L.exp !== '' && L.exp != null && isFinite(+L.exp) ? Math.round(+L.exp) : null,
      bio: L.bio ? String(L.bio).slice(0, 10000) : null,
      app_data: L
    };
    var p = await API.call('/rest/v1/trainer_profiles?user_id=eq.' + a.uid, 'PATCH', cols, { Prefer: 'return=minimal' });
    if (!p.ok) {
      localStorage.setItem(dirtyKey(a.uid), '1');
      var err = 'Could not sync trainer profile to cloud (HTTP ' + p.status + '). Saved on this device only.';
      if (explicit) notifySyncErr(err);
      return { ok: false, error: err };
    }
    if (L.name) {
      var nmRes = window.FT_PROFILE_SYNC && window.FT_PROFILE_SYNC.updateFullName
        ? await window.FT_PROFILE_SYNC.updateFullName(L.name)
        : await API.call('/rest/v1/profiles?id=eq.' + a.uid, 'PATCH', { full_name: String(L.name).slice(0, 100) }, { Prefer: 'return=minimal' });
      if (!nmRes || !nmRes.ok) {
        await API.call('/rest/v1/profiles?id=eq.' + a.uid, 'PATCH', { full_name: String(L.name).slice(0, 100) }, { Prefer: 'return=minimal' });
      }
      syncLocalName(u.email, L.name);
    }
    localStorage.setItem(stKey(a.uid), hash(L));
    localStorage.removeItem(dirtyKey(a.uid));
    return { ok: true };
  }
  async function profileCycle(explicit) {
    if (busy) return { ok: false, busy: true }; var u = me(), a = API.authGet(); if (!u || !a) return { ok: false }; busy = true;
    try {
      var all = jget('fit_tprofile'), cur = all[u.email] || {}, L = strip(cur);
      if (explicit) {
        if (!tHasData(L)) return { ok: true };
        return await pushProfile(u, a, L, true);
      }
      var r = await API.call('/rest/v1/trainer_profiles?select=app_data&user_id=eq.' + a.uid);
      if (!r.ok) return { ok: false, status: r.status };
      var row = (r.json || [])[0]; if (!row) return { ok: false };
      var R = row.app_data || null, hasR = tHasData(R), hasL = tHasData(L);
      var S = localStorage.getItem(stKey(a.uid)), dirty = localStorage.getItem(dirtyKey(a.uid)) === '1';
      var hL = hash(L), hR = R ? hash(R) : 'none';
      if (dirty && hasL) {                                                       // explicit offline edit pending upload
        return await pushProfile(u, a, L, false);
      } else if (hasR && hR !== S && (hL === S || S === null || !hasL)) {       // fresh device/login or changed remotely: pull cloud first, never overwrite with defaults!
        all[u.email] = Object.assign({}, cur, R);
        applying = true; try { localStorage.setItem('fit_tprofile', JSON.stringify(all)); } finally { applying = false; }
        if (R.name) syncLocalName(u.email, R.name);
        localStorage.setItem(stKey(a.uid), hR);
        var ae = document.activeElement; if (!(ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) && typeof render === 'function') render();
      } else if (hasL && hL !== S && hL !== hR && (S !== null || !hasR)) {      // changed on this phone after baseline synced
        return await pushProfile(u, a, L, false);
      } else if (hL === hR) {
        localStorage.setItem(stKey(a.uid), hL);
      }
      return { ok: true };
    } catch (e) {
      if (explicit) notifySyncErr('Could not reach the server. Saved on this device only.');
      return { ok: false, offline: true };
    } finally { busy = false; }
  }
  var origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k) { origSet.apply(this, arguments); if (!applying && k === 'fit_tprofile' && this === window.localStorage && poll) { clearTimeout(timer); timer = setTimeout(function () { profileCycle(false); }, 350); } };
  window.addEventListener('online', function () { setTimeout(function () { profileCycle(false); }, 600); });
  window.addEventListener('pagehide', function () { if (timer) { clearTimeout(timer); timer = null; profileCycle(false); } });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && poll) setTimeout(function () { profileCycle(false); }, 500); });
  var s0 = window.FT_SYNC && window.FT_SYNC.start, t0 = window.FT_SYNC && window.FT_SYNC.stop;
  if (s0) window.FT_SYNC.start = function () { s0(); if (!poll) { poll = setInterval(function () { if (!document.hidden) profileCycle(false); }, 60000); } profileCycle(false); };
  if (t0) window.FT_SYNC.stop = function () { t0(); clearInterval(poll); poll = null; clearTimeout(timer); };
  window.FT_TRAINER = { profileNow: function () { return profileCycle(false); }, saveNow: function () { return profileCycle(true); }, refreshCerts: function () { return refresh(); } };

  // ---------- certificates: one flow (Professional details > Certifications > Add) ----------
  // Each certificate = name + issuer + file. The file goes to the private bucket and a row to trainer_certificates (what the admin reviews);
  // the card is kept in the trainer's profile (certs = names, certItems = details) so "Save changes" syncs it to the client's My Trainer page.
  var STATUS = { pending: ['Pending review', '#f59e0b'], verified: ['Verified ✓', '#10b981'], rejected: ['Not approved', '#ef4444'], suspended: ['Suspended', '#ef4444'], resubmission_requested: ['Please upload again', '#f59e0b'] };
  var last = { st: null, list: null }, queue = [], working = false;
  var ext = function (n) { return String(n || '').replace(/\.[^.]*$/, ''); };
  var kb = function (b) { return b >= 1048576 ? (b / 1048576).toFixed(1).replace(/\.0$/, '') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; };
  function drawStatus() {
    var b = $('ftc_status'); if (!b) return; var st = last.st, h = '';
    if (st) { var m = STATUS[st.status] || [st.status, '#888']; h = '<div style="margin:4px 0 8px"><b>Verification:</b> <span style="color:' + m[1] + ';font-weight:700">' + esc(m[0]) + '</span>' + (st.review_note && st.status !== 'verified' ? '<div class="sub" style="margin-top:4px">Admin note: ' + esc(st.review_note) + '</div>' : '') + '</div>'; }
    b.innerHTML = h;
  }
  function mergeRows() {            // files uploaded earlier (before this change) become cards too
    var D = window.FT_CERT_DRAFT; if (!D || !$('pr_certs') || !last.list) return; var list = D.list(), changed = false;
    last.list.slice().reverse().forEach(function (r) {
      if (list.some(function (c) { return (c.id && c.id === r.id) || (c.path && c.path === r.storage_path); })) return;
      var item = { id: r.id, name: r.title || ext(r.file_name) || 'Certificate', issuer: r.issuer || '', file: r.file_name || '', size: r.size_bytes || 0, date: String(r.uploaded_at || '').slice(0, 10), path: r.storage_path, mime: r.mime_type || '' };
      var j = -1; list.some(function (c, k) { if (!c.path && String(c.name).toLowerCase() === String(item.name).toLowerCase()) { j = k; return true; } return false; });
      if (j > -1) list[j] = item; else list.push(item); changed = true;
    });
    if (changed) D.redraw();
  }
  async function refresh() {
    var a = API.authGet(); if (!a || !me()) return;
    var s = await API.call('/rest/v1/trainer_profiles?select=status,review_note&user_id=eq.' + a.uid), l = await API.call('/rest/v1/trainer_certificates?select=id,title,issuer,file_name,size_bytes,uploaded_at,storage_path,mime_type&trainer_id=eq.' + a.uid + '&order=uploaded_at.desc');
    if (s.ok) last.st = (s.json || [])[0] || null; if (l.ok) last.list = l.json || []; drawStatus(); mergeRows();
  }
  function inject() {
    var c = $('pr_certs'); if (!c || $('ftc_status')) return;
    var d = document.createElement('div'); d.id = 'ftc_status'; c.parentNode.insertBefore(d, c); drawStatus(); refresh();
  }
  var mo = new MutationObserver(function () { inject(); }); mo.observe(document.body, { childList: true, subtree: true });

  // ---------- Add sheet ----------
  function say(m, bad) { var e = $('ftc_msg'); if (e) { e.textContent = m || ''; e.style.color = bad ? 'var(--err,#dc2626)' : ''; } }
  function drawQueue() {
    var q = $('ftc_q'); if (!q) return; var multi = queue.length > 1;
    q.innerHTML = queue.map(function (it, i) {
      return '<div style="display:flex;gap:8px;align-items:center;margin-top:8px"><div style="flex:1;min-width:0">' + (multi ? '<input data-ftcn="' + i + '" maxlength="80" value="' + esc(it.name) + '" aria-label="Certificate name" style="margin:0">' : '') +
        '<div class="sub" style="overflow-wrap:anywhere">📄 ' + esc(it.file.name) + ' · ' + kb(it.file.size) + '</div></div><button type="button" data-ftc="rm:' + i + '" aria-label="Remove file" style="font-size:16px;padding:4px 8px">✕</button></div>';
    }).join('');
    var t = $('ftc_t'); if (t) { t.style.display = multi ? 'none' : ''; var lb = document.querySelector('label[for=ftc_t]'); if (lb) lb.style.display = multi ? 'none' : ''; }
  }
  function openAdd() {
    if (!me()) return; closeAdd(); queue = [];
    var ov = document.createElement('div'); ov.id = 'ftc_ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.style.cssText = 'position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center';
    ov.innerHTML = '<div style="background:var(--card,#fff);color:var(--text,#222);width:100%;max-width:440px;max-height:92vh;overflow-y:auto;border-radius:20px 20px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom,0px))">' +
      '<div class="flab">Add certification <small>(sent privately to the admin for verification)</small></div>' +
      '<label for="ftc_t">Certificate name</label><input id="ftc_t" maxlength="80" placeholder="e.g. ACE Certified Personal Trainer"><label for="ftc_i">Issued by (optional)</label><input id="ftc_i" maxlength="80" placeholder="e.g. ACE">' +
      '<label for="ftc_f">File (photo or PDF, up to 10 MB). You can pick several.</label><input id="ftc_f" type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf"><div id="ftc_q"></div>' +
      '<button type="button" class="tbtn" data-ftc="up" style="margin-top:12px">Upload</button><button type="button" class="tbtn ghost" data-ftc="close">Cancel</button><div id="ftc_msg" class="sub" role="status" style="margin-top:6px;min-height:18px"></div></div>';
    ($('trainer') || document.body).appendChild(ov); var t = $('ftc_t'); if (t) t.focus();
  }
  function closeAdd() { var o = $('ftc_ov'); if (o) o.remove(); queue = []; }
  function addFiles(files) {
    var bad = [];
    Array.prototype.forEach.call(files, function (f) {
      if (TYPES.indexOf(f.type) < 0) return bad.push(f.name + ' (only JPG, PNG, WebP or PDF)');
      if (f.size > MAXFILE) return bad.push(f.name + ' (larger than 10 MB)');
      queue.push({ file: f, name: ext(f.name).slice(0, 80) });
    });
    drawQueue(); say(bad.length ? 'Skipped: ' + bad.join(', ') : '', !!bad.length);
  }
  async function putOne(a, t, it, name, issuer) {
    var f = it.file, safe = f.name.replace(/[^A-Za-z0-9._-]+/g, '_').slice(-60) || 'file', path = a.uid + '/' + Date.now() + '-' + safe;
    var up = await fetch(API.URL + '/storage/v1/object/trainer-certificates/' + path, { method: 'POST', headers: { apikey: API.KEY, Authorization: 'Bearer ' + t, 'Content-Type': f.type, 'x-upsert': 'false' }, body: f });
    if (!up.ok) return { err: 'Upload failed (' + up.status + '). Try again.' };
    var ins = await API.call('/rest/v1/trainer_certificates', 'POST', { trainer_id: a.uid, title: name.slice(0, 80), issuer: issuer || null, storage_path: path, file_name: f.name.slice(0, 120), mime_type: f.type, size_bytes: f.size }, { Prefer: 'return=representation' });
    if (!ins.ok) { try { await fetch(API.URL + '/storage/v1/object/trainer-certificates/' + path, { method: 'DELETE', headers: { apikey: API.KEY, Authorization: 'Bearer ' + t } }); } catch (e) { } return { err: 'The file was uploaded but could not be recorded (' + ins.status + '). Try again.' }; }
    var row = (ins.json || [])[0] || {};
    return { item: { id: row.id, name: name.slice(0, 80), issuer: issuer || '', file: f.name.slice(0, 120), size: f.size, date: String(row.uploaded_at || new Date().toISOString()).slice(0, 10), path: path, mime: f.type } };
  }
  async function upload() {
    if (working) return; var a = API.authGet(); if (!a || !me()) return say('Please log in again.', 1);
    if (!queue.length) return say('Choose a file.', 1);
    var issuer = ($('ftc_i').value || '').trim().slice(0, 80), single = queue.length === 1, names = queue.map(function (it, i) { return (single ? ($('ftc_t').value || '') : (document.querySelector('[data-ftcn="' + i + '"]') || {}).value || it.name).trim(); });
    if (names.some(function (n) { return !n; })) return say('Enter the certificate name.', 1);
    var btn = document.querySelector('[data-ftc=up]'); working = true; if (btn) btn.disabled = true;
    try {
      var t = await API.token(); if (!t) return say('Please log in again.', 1);
      var D = window.FT_CERT_DRAFT, done = 0, total = queue.length;
      while (queue.length) {
        say('Uploading ' + (done + 1) + ' of ' + total + '…');
        var r = await putOne(a, t, queue[0], names[done], issuer); if (r.err) { drawQueue(); return say(r.err, 1); }
        if (D) { D.list().push(r.item); D.redraw(); } queue.shift(); done++;
        if (last.st && last.st.status === 'resubmission_requested') { await API.call('/rest/v1/trainer_profiles?user_id=eq.' + a.uid, 'PATCH', { status: 'pending' }, { Prefer: 'return=minimal' }); last.st.status = 'pending'; drawStatus(); }
      }
      closeAdd(); var n = $('pf_msg'); if (n) { n.textContent = (done > 1 ? done + ' certificates added' : 'Certificate added') + '. Tap Save changes to finish.'; n.style.color = 'var(--tacc)'; }
      refresh();
    } catch (e) { say('Could not reach the server. Check your connection.', 1); }
    finally { working = false; if (btn) btn.disabled = false; }
  }
  async function removeCert(c) {
    var a = API.authGet(), t = await API.token(); if (!a || !t) { alert('Please log in again.'); return false; }
    try {
      var q = c.id ? 'id=eq.' + encodeURIComponent(c.id) : 'storage_path=eq.' + encodeURIComponent(c.path);
      var d = await API.call('/rest/v1/trainer_certificates?' + q + '&trainer_id=eq.' + a.uid, 'DELETE', undefined, { Prefer: 'return=representation' });
      if (!d.ok || !Array.isArray(d.json) || !d.json.length) { alert('Could not delete this certificate (' + d.status + '). Try again.'); return false; }
      try { await fetch(API.URL + '/storage/v1/object/trainer-certificates/' + c.path, { method: 'DELETE', headers: { apikey: API.KEY, Authorization: 'Bearer ' + t } }); } catch (e) { }
      if (last.list) last.list = last.list.filter(function (r) { return r.storage_path !== c.path; });
      return true;
    } catch (e) { alert('Could not reach the server. Check your connection.'); return false; }
  }
  var urlCache = {};
  var encPath = function (p) { return String(p || '').split('/').map(encodeURIComponent).join('/'); };
  var isImgCert = function (c) { return /^image\//.test((c && c.mime) || '') || /\.(jpe?g|png|webp)$/i.test((c && (c.file || c.path)) || ''); };
  async function signCert(path) {
    if (!path) return { ok: false, status: 400 };
    var hit = urlCache[path];
    if (hit && hit.exp > Date.now()) return { ok: true, url: hit.url };
    var t = await API.token(); if (!t) return { ok: false, status: 401 };
    var r = await fetch(API.URL + '/storage/v1/object/sign/trainer-certificates/' + encPath(path), { method: 'POST', headers: { apikey: API.KEY, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: 300 }) });
    var j = await r.json().catch(function () { return null; });
    if (!r.ok || !j || !j.signedURL) return { ok: false, status: r.status };
    var url = API.URL + '/storage/v1' + j.signedURL;
    urlCache[path] = { url: url, exp: Date.now() + 240000 };
    return { ok: true, url: url };
  }
  async function viewCert(c) {
    if (!c || !c.path) return alert('Certificate file is not available yet.');
    try {
      var s = await signCert(c.path);
      if (!s.ok) return alert(s.status === 401 ? 'Please log in again.' : 'Could not open this file (' + s.status + ').');
      if (isImgCert(c)) {
        var old = $('ftc_view'); if (old) old.remove();
        var ov = document.createElement('div'); ov.id = 'ftc_view'; ov.style.cssText = 'position:fixed;inset:0;z-index:310;background:rgba(0,0,0,.9);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px';
        ov.innerHTML = '<div style="color:#fff;font-weight:600;margin-bottom:10px;text-align:center;max-width:100%;overflow-wrap:anywhere">' + esc(c.name || 'Certificate') + '</div>' +
          '<img src="' + esc(s.url) + '" alt="' + esc(c.name || 'Certificate') + '" style="max-width:100%;max-height:76vh;border-radius:8px;object-fit:contain;background:#111">' +
          '<button type="button" data-ftc="vclose" style="margin-top:14px;width:auto;min-width:120px;color:#fff;font-size:16px;font-weight:600;padding:10px 24px">Close</button>';
        ov.addEventListener('click', function (ev) { if (ev.target === ov) ov.remove(); });
        document.body.appendChild(ov);
      } else window.open(s.url, '_blank');
    } catch (e) { alert('Could not reach the server. Check your connection.'); }
  }
  function hydratePreviews(root) {
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll('[data-ftc-img]'), function (box) {
      if (box.dataset.ftcState) return;
      var path = box.dataset.ftcImg; if (!path) return;
      box.dataset.ftcState = 'loading';
      signCert(path).then(function (s) {
        if (!box.isConnected) return;
        if (!s.ok) {
          box.dataset.ftcState = 'err';
          box.innerHTML = '<div class="sub" style="padding:18px 12px;text-align:center">' + (s.status === 403 || s.status === 400 ? 'Preview not enabled yet (ask admin to apply phase13 storage policy).' : 'Could not load image (' + s.status + ').') + '</div>';
          return;
        }
        var img = document.createElement('img');
        img.src = s.url;
        img.alt = box.dataset.ftcAlt || 'Certificate';
        img.style.cssText = 'display:block;width:100%;max-height:220px;object-fit:cover;border-radius:10px;background:#111';
        img.onerror = function () {
          delete urlCache[path];
          box.dataset.ftcState = 'err';
          box.innerHTML = '<div class="sub" style="padding:18px 12px;text-align:center">Could not display image.</div>';
        };
        box.innerHTML = '';
        box.appendChild(img);
        box.dataset.ftcState = 'done';
      }).catch(function () {
        if (!box.isConnected) return;
        box.dataset.ftcState = 'err';
        box.innerHTML = '<div class="sub" style="padding:18px 12px;text-align:center">Offline — could not load preview.</div>';
      });
    });
  }
  window.FT_CERT_UI = { open: openAdd, view: viewCert, remove: removeCert, hydrate: hydratePreviews, isImg: isImgCert };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ftc]'); if (!b) return; var k = b.dataset.ftc; e.preventDefault();
    if (k === 'up') upload(); else if (k === 'close') closeAdd(); else if (k === 'vclose') { var v = $('ftc_view'); if (v) v.remove(); }
    else if (k.indexOf('rm:') === 0) { queue.splice(+k.slice(3), 1); drawQueue(); }
  });
  document.addEventListener('change', function (e) { if (e.target && e.target.id === 'ftc_f') { addFiles(e.target.files); e.target.value = ''; } });
  document.addEventListener('input', function (e) { var i = e.target && e.target.dataset && e.target.dataset.ftcn; if (i !== undefined && queue[+i]) queue[+i].name = e.target.value; });
})();
