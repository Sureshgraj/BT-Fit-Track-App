// BT Fit Track: trainer profile saved in the cloud + certificate file uploads for admin verification (step 3a).
// - The trainer's profile (name, specialisations, experience, certifications, bio...) is copied to Supabase so the admin sees it and a new phone restores it.
// - A "Certificate files" box is added to Profile > Professional details. Files go to the PRIVATE bucket "trainer-certificates"; only the trainer and admins can open them.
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
  async function profileCycle() {
    if (busy) return; var u = me(), a = API.authGet(); if (!u || !a) return; busy = true;
    try {
      var r = await API.call('/rest/v1/trainer_profiles?select=app_data&user_id=eq.' + a.uid); if (!r.ok) return;
      var row = (r.json || [])[0]; if (!row) return;
      var all = jget('fit_tprofile'), cur = all[u.email] || {}, L = strip(cur), R = row.app_data || null;
      var S = localStorage.getItem(stKey(a.uid)), hL = hash(L), hR = R ? hash(R) : 'none', empty = !Object.keys(L).length;
      if (R && hR !== S && (hL === S || (S === null && empty))) {           // changed on another phone, nothing new here: take it
        all[u.email] = Object.assign({}, cur, R); applying = true; try { localStorage.setItem('fit_tprofile', JSON.stringify(all)); } finally { applying = false; }
        localStorage.setItem(stKey(a.uid), hR); var ae = document.activeElement; if (!(ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) && typeof render === 'function') render();
      } else if (!empty && hL !== S && hL !== hR) {                         // changed on this phone: upload
        var cols = { speciality: (L.specs || []).join(', ').slice(0, 200) || null, certification: (L.certs || []).join(', ').slice(0, 500) || null, phone: L.mobile ? String(L.mobile).slice(0, 30) : null, experience_years: L.exp !== '' && L.exp != null && isFinite(+L.exp) ? Math.round(+L.exp) : null, bio: L.bio ? String(L.bio).slice(0, 10000) : null, app_data: L };
        var p = await API.call('/rest/v1/trainer_profiles?user_id=eq.' + a.uid, 'PATCH', cols, { Prefer: 'return=minimal' });
        if (p.ok) { if (L.name) await API.call('/rest/v1/profiles?id=eq.' + a.uid, 'PATCH', { full_name: String(L.name).slice(0, 100) }, { Prefer: 'return=minimal' }); localStorage.setItem(stKey(a.uid), hL); }
      } else if (hL === hR) localStorage.setItem(stKey(a.uid), hL);
    } catch (e) { } finally { busy = false; }
  }
  var origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k) { origSet.apply(this, arguments); if (!applying && k === 'fit_tprofile' && this === window.localStorage && poll) { clearTimeout(timer); timer = setTimeout(profileCycle, 2000); } };
  var s0 = window.FT_SYNC && window.FT_SYNC.start, t0 = window.FT_SYNC && window.FT_SYNC.stop;
  if (s0) window.FT_SYNC.start = function () { s0(); if (!poll) { poll = setInterval(function () { if (!document.hidden) profileCycle(); }, 60000); } profileCycle(); };
  if (t0) window.FT_SYNC.stop = function () { t0(); clearInterval(poll); poll = null; clearTimeout(timer); };
  window.FT_TRAINER = { profileNow: profileCycle, refreshCerts: function () { return refresh(); } };

  // ---------- certificate files ----------
  var STATUS = { pending: ['Pending review', '#f59e0b'], verified: ['Verified ✓', '#10b981'], rejected: ['Not approved', '#ef4444'], suspended: ['Suspended', '#ef4444'], resubmission_requested: ['Please upload again', '#f59e0b'] };
  var last = { st: null, list: null, msg: '' };
  function draw() {
    var b = $('ftc_body'); if (!b) return;
    var st = last.st, h = '';
    if (st) { var m = STATUS[st.status] || [st.status, '#888']; h += '<div style="margin:4px 0 8px"><b>Verification:</b> <span style="color:' + m[1] + ';font-weight:700">' + esc(m[0]) + '</span>' + (st.review_note && st.status !== 'verified' ? '<div class="sub" style="margin-top:4px">Admin note: ' + esc(st.review_note) + '</div>' : '') + '</div>'; }
    h += last.list === null ? '<div class="sub">Loading…</div>' : last.list.length ? last.list.map(function (c) { return '<div style="padding:6px 0;border-top:1px solid var(--line,#ddd)">📄 <b>' + esc(c.title || c.file_name || 'Certificate') + '</b>' + (c.issuer ? ' · ' + esc(c.issuer) : '') + '<div class="sub">' + esc(c.file_name || '') + ' · ' + Math.max(1, Math.round((c.size_bytes || 0) / 1024)) + ' KB · ' + esc(String(c.uploaded_at || '').slice(0, 10)) + '</div></div>'; }).join('') : '<div class="sub">No certificate files uploaded yet.</div>';
    b.innerHTML = h; var m2 = $('ftc_msg'); if (m2) m2.textContent = last.msg;
  }
  async function refresh() {
    var a = API.authGet(); if (!a || !me()) return;
    var s = await API.call('/rest/v1/trainer_profiles?select=status,review_note&user_id=eq.' + a.uid), l = await API.call('/rest/v1/trainer_certificates?select=id,title,issuer,file_name,size_bytes,uploaded_at&trainer_id=eq.' + a.uid + '&order=uploaded_at.desc');
    if (s.ok) last.st = (s.json || [])[0] || null; if (l.ok) last.list = l.json || []; draw();
  }
  function inject() {
    var c = $('pr_certs'); if (!c || $('ftc_box')) return; var card = c.closest('.tcard'); if (!card) return;
    var box = document.createElement('div'); box.className = 'tcard'; box.id = 'ftc_box';
    box.innerHTML = '<div class="flab">Certificate files <small>(sent privately to the admin for verification)</small></div><div id="ftc_body"></div>' +
      '<label for="ftc_t">Certificate name</label><input id="ftc_t" maxlength="80" placeholder="e.g. ACE Certified Personal Trainer"><label for="ftc_i">Issued by (optional)</label><input id="ftc_i" maxlength="80" placeholder="e.g. ACE">' +
      '<label for="ftc_f">File (photo or PDF, up to 10 MB)</label><input id="ftc_f" type="file" accept="image/jpeg,image/png,image/webp,application/pdf">' +
      '<button type="button" class="tbtn" data-ftc="up" style="margin-top:10px">Upload certificate</button><div id="ftc_msg" class="sub" style="margin-top:6px;min-height:18px"></div>';
    card.parentNode.insertBefore(box, card.nextSibling); draw(); refresh();
  }
  var mo = new MutationObserver(function () { inject(); }); mo.observe(document.body, { childList: true, subtree: true });
  function say(m) { last.msg = m; var e = $('ftc_msg'); if (e) e.textContent = m; }
  async function upload() {
    var a = API.authGet(), f = $('ftc_f') && $('ftc_f').files[0], title = ($('ftc_t').value || '').trim();
    if (!a || !me()) return say('Please log in again.');
    if (!title) return say('Enter the certificate name.');
    if (!f) return say('Choose a file.');
    if (TYPES.indexOf(f.type) < 0) return say('Only JPG, PNG, WebP or PDF files.');
    if (f.size > MAXFILE) return say('That file is larger than 10 MB.');
    var btn = document.querySelector('[data-ftc=up]'); if (btn) btn.disabled = true; say('Uploading…');
    try {
      var safe = f.name.replace(/[^A-Za-z0-9._-]+/g, '_').slice(-60) || 'file', path = a.uid + '/' + Date.now() + '-' + safe, t = await API.token();
      if (!t) return say('Please log in again.');
      var up = await fetch(API.URL + '/storage/v1/object/trainer-certificates/' + path, { method: 'POST', headers: { apikey: API.KEY, Authorization: 'Bearer ' + t, 'Content-Type': f.type, 'x-upsert': 'false' }, body: f });
      if (!up.ok) return say('Upload failed (' + up.status + '). Try again.');
      var ins = await API.call('/rest/v1/trainer_certificates', 'POST', { trainer_id: a.uid, title: title.slice(0, 80), issuer: ($('ftc_i').value || '').trim().slice(0, 80) || null, storage_path: path, file_name: f.name.slice(0, 120), mime_type: f.type, size_bytes: f.size }, { Prefer: 'return=minimal' });
      if (!ins.ok) return say('The file was uploaded but could not be recorded (' + ins.status + '). Try again.');
      if (last.st && last.st.status === 'resubmission_requested') await API.call('/rest/v1/trainer_profiles?user_id=eq.' + a.uid, 'PATCH', { status: 'pending' }, { Prefer: 'return=minimal' });
      $('ftc_t').value = ''; $('ftc_i').value = ''; $('ftc_f').value = ''; say('Uploaded ✓ The admin will review it.'); await refresh();
    } catch (e) { say('Could not reach the server. Check your connection.'); }
    finally { if (btn) btn.disabled = false; }
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-ftc=up]'); if (b) { e.preventDefault(); upload(); } });
})();
