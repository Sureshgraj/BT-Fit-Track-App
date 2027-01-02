// BT Fit Track: cloud accounts (Supabase Auth) + trainer/client link. Loaded after the main app script.
// Step 1 scope: sign-up, sign-in, sign-out, trainer registration, suspension lock-out, "my trainer" / "my clients".
// Everything else (plans, logs, workouts, community) is still stored on the phone. No library needed: plain fetch.
(function () {
  'use strict';
  var C = window.FT_CLOUD || {};
  var URLX = String(C.url || '').replace(/\/+$/, ''), KEY = String(C.anonKey || '');
  var ON = /^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)[:\/])/.test(URLX + '/') && KEY.length > 20 && !/YOUR-/.test(URLX + KEY);
  window.FT_CLOUD_ON = ON;
  if (!ON) return;
  var AK = 'ft_cloud_auth';
  var g = function (id) { return document.getElementById(id); };
  var lc = function (s) { return String(s || '').trim().toLowerCase(); };
  var authGet = function () { try { return JSON.parse(localStorage.getItem(AK) || 'null'); } catch (e) { return null; } };
  var authSet = function (a) { try { if (a) localStorage.setItem(AK, JSON.stringify(a)); else localStorage.removeItem(AK); } catch (e) { } };
  function sess(res) { return { access: res.access_token, refresh: res.refresh_token, exp: Date.now() + (res.expires_in || 3600) * 1000, uid: res.user && res.user.id, meta: (res.user && res.user.user_metadata) || {} }; }

  async function raw(path, method, body, token) {
    var h = { apikey: KEY, 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    var r = await fetch(URLX + path, { method: method || 'GET', headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
    var t = await r.text(), j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { }
    return { ok: r.ok, status: r.status, json: j };
  }
  async function token() {
    var a = authGet(); if (!a) return null;
    if (a.exp - Date.now() > 60000) return a.access;
    var r = await raw('/auth/v1/token?grant_type=refresh_token', 'POST', { refresh_token: a.refresh });
    if (!r.ok) { authSet(null); return null; }
    var n = sess(r.json); n.meta = a.meta; authSet(n); return n.access;
  }
  async function call(path, method, body, extra) {
    var t = await token(); if (!t) return { ok: false, status: 401, json: null };
    var h = { apikey: KEY, 'Content-Type': 'application/json', Authorization: 'Bearer ' + t };
    for (var k in (extra || {})) h[k] = extra[k];
    var r = await fetch(URLX + path, { method: method || 'GET', headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
    var tx = await r.text(), j = null; try { j = tx ? JSON.parse(tx) : null; } catch (e) { }
    return { ok: r.ok, status: r.status, json: j };
  }
  var rpc = function (name, args) { return call('/rest/v1/rpc/' + name, 'POST', args || {}); };
  var first = function (r) { return r.ok && Array.isArray(r.json) ? r.json[0] || null : null; };

  function setErr(m, ok) {
    if (window.FT_AUTH_UI && window.FT_AUTH_UI.setGlobal) { window.FT_AUTH_UI.setGlobal(m || '', !!ok); return; }
    var e = g('err'); if (e) { e.textContent = m || ''; e.classList.toggle('ok', !!ok); }
  }
  async function resetPassword(email) {
    var em = lc(email);
    if (!/^\S+@\S+\.\S+$/.test(em)) return { ok: false, error: 'Enter a valid email address.' };
    try {
      var r = await raw('/auth/v1/recover', 'POST', { email: em });
      if (!r.ok) return { ok: false, error: r.status === 429 ? 'Too many requests. Please wait a few minutes.' : ((r.json && (r.json.msg || r.json.error_description)) || 'Could not send reset email. Try again.') };
      return { ok: true };
    } catch (e) { return { ok: false, error: 'Could not reach the server. Check your internet connection.' }; }
  }
  function localSession(email, name, role) {
    var users = load('fit_users', {}), u = users[email] || {};
    users[email] = Object.assign({}, u, { name: name, role: role, pw: u.pw || 'cloud' }); save('fit_users', users);
    save('fit_session', { name: name, email: email, role: role });
  }
  async function signOutQuiet() { if (window.FT_SYNC) window.FT_SYNC.stop(); try { var t = await token(); if (t) await raw('/auth/v1/logout', 'POST', {}, t); } catch (e) { } authSet(null); }

  // The profile row is created on first sign-in (works whether or not the project asks for e-mail confirmation).
  async function ensureProfile(email) {
    var st = first(await rpc('my_account_state'));
    if (st) return st;
    var a = authGet(), meta = (a && a.meta) || {}, role = meta.role === 'trainer' ? 'trainer' : 'client', name = String(meta.name || email.split('@')[0]).slice(0, 100);
    var p = await call('/rest/v1/profiles?on_conflict=id', 'POST', { id: a.uid, full_name: name, email: email, role: role }, { Prefer: 'resolution=ignore-duplicates,return=minimal' });
    if (!p.ok) throw new Error('profile');
    if (role === 'trainer') { var t = await call('/rest/v1/trainer_profiles?on_conflict=user_id', 'POST', { user_id: a.uid }, { Prefer: 'resolution=ignore-duplicates,return=minimal' }); if (!t.ok) throw new Error('profile'); }
    return first(await rpc('my_account_state'));
  }
  function blocked(st) {
    if (!st) return 'Could not load your account. Try again.';
    if (st.account_status !== 'active') return 'This account is ' + st.account_status + '. Please contact support.';
    if (st.trainer_status === 'suspended') return 'This trainer account is suspended. Please contact support.';
    return '';
  }

  // Trainer <-> client link + direct connection requests. Each phone mirrors active links and request history into localStorage.
  var REQ_ST = { pending: 'pending', approved: 'accepted', rejected: 'declined', removed: 'removed', cancelled: 'cancelled' };
  function stub(id, name, email) { return { id: String(id).replace(/-/g, '').slice(0, 8), name: name || email, email: email, goal: 'Goal not set', start: 0, target: 0, joined: Date.now(), logs: [], planW: '', planD: '', cloud: true }; }
  function shortId(id) { return String(id || '').replace(/-/g, '').slice(0, 8); }
  async function syncRequests(s) {
    try {
      var r = await rpc('list_my_connection_requests');
      if (!r.ok || !Array.isArray(r.json)) return false;
      var oldArr = load('fit_treq', []); if (!Array.isArray(oldArr)) oldArr = [];
      var users = load('fit_users', {}), uChanged = false;
      var mapped = r.json.map(function (row) {
        var te = lc(row.trainer_email), ce = lc(row.client_email);
        if (s.role !== 'trainer' && te && row.trainer_name) {
          if (!users[te] || users[te].name !== row.trainer_name) {
            users[te] = Object.assign({}, users[te] || { role: 'trainer', pw: 'cloud' }, { name: row.trainer_name, role: 'trainer' });
            uChanged = true;
          }
        }
        return {
          id: row.id,
          cloudId: row.id,
          cloud: true,
          trainerId: row.trainer_id,
          clientId: row.client_id,
          cid: shortId(row.client_id),
          te: te,
          tname: row.trainer_name || te,
          email: ce,
          name: row.client_name || ce,
          st: REQ_ST[row.status] || row.status,
          t: Date.parse(row.created_at) || Date.now(),
          rt: row.responded_at ? Date.parse(row.responded_at) : (row.updated_at ? Date.parse(row.updated_at) : undefined),
          updatedAt: row.updated_at || row.created_at
        };
      });
      if (uChanged) save('fit_users', users);
      var keepLocal = oldArr.filter(function (x) { return x && !x.cloud; });
      var next = mapped.concat(keepLocal);
      var changed = JSON.stringify(next) !== JSON.stringify(oldArr);
      if (changed) save('fit_treq', next);
      return changed;
    } catch (e) { return false; }
  }
  async function syncLinks(s) {
    var reqChanged = await syncRequests(s);
    var all = load('fit_tclients', {}), users = load('fit_users', {}), changed = false;
    var reqs = load('fit_treq', []); if (!Array.isArray(reqs)) reqs = [];
    if (s.role === 'client') {
      var tr = first(await rpc('my_trainer')); if (!tr && !(await token())) return reqChanged;
      Object.keys(all).forEach(function (te) {
        all[te] = (all[te] || []).filter(function (c) {
          var isMe = lc(c.email) === s.email;
          var keep = !isMe || (tr && lc(tr.email) === te);
          if (!keep) changed = true;
          return keep;
        });
      });
      if (tr) {
        var te = lc(tr.email); all[te] = all[te] || [];
        var ex = all[te].filter(function (c) { return lc(c.email) === s.email; })[0];
        if (!ex) { all[te].push(stub(authGet().uid, s.name, s.email)); changed = true; }
        else if (ex.disconnected) { delete ex.disconnected; delete ex.removedAt; ex.cloud = true; changed = true; }
        if (!users[te] || users[te].name !== (tr.full_name || 'Your trainer')) {
          users[te] = Object.assign({}, users[te] || { role: 'trainer', pw: 'cloud' }, { name: tr.full_name || 'Your trainer', role: 'trainer' });
          save('fit_users', users); changed = true;
        }
      }
    } else if (s.role === 'trainer') {
      var r = await rpc('my_clients'); if (!r.ok) return reqChanged;
      var list = r.json || [], mine = (all[s.email] = all[s.email] || []);
      var liveMap = {}; list.forEach(function (c) { liveMap[lc(c.email)] = c; });
      var removedMap = {};
      reqs.forEach(function (rq) { if (rq.te === s.email && rq.st === 'removed' && rq.email && !liveMap[lc(rq.email)]) removedMap[lc(rq.email)] = rq; });
      list.forEach(function (c) {
        var ce = lc(c.email), ex = mine.filter(function (m) { return lc(m.email) === ce; })[0];
        if (!ex) { var ns = stub(c.client_id, c.full_name, ce); ns.cloudName = c.full_name || ce; mine.push(ns); changed = true; }
        else {
          if (ex.disconnected) { delete ex.disconnected; delete ex.removedAt; if (ex.goal === 'Disconnected') ex.goal = 'Goal not set'; changed = true; }
          if (!ex.cloud) { ex.cloud = true; changed = true; }
          if (c.full_name && (ex.name !== c.full_name || ex.cloudName !== c.full_name)) { ex.name = c.full_name; ex.cloudName = c.full_name; changed = true; }
        }
      });
      var tprogChanged = false, tprog = null;
      all[s.email] = mine.map(function (m) {
        var me2 = lc(m.email);
        if (liveMap[me2]) return m;
        if (m.cloud || removedMap[me2]) {
          if (!m.disconnected || (m.logs && m.logs.length) || m.planW || m.planD) {
            m.disconnected = true;
            m.removedAt = (removedMap[me2] && removedMap[me2].rt) || m.removedAt || Date.now();
            m.goal = 'Disconnected';
            m.logs = [];
            m.planW = '';
            m.planD = '';
            changed = true;
          }
          if (!tprog) tprog = load('fit_tprog', {});
          if (tprog[s.email] && tprog[s.email][m.id]) { delete tprog[s.email][m.id]; tprogChanged = true; }
        }
        return m;
      });
      if (tprogChanged) save('fit_tprog', tprog);
    }
    if (changed) save('fit_tclients', all);
    return changed || reqChanged;
  }

  async function searchClients(q) { return rpc('search_registered_clients', { p_query: String(q || '').trim() }); }
  async function sendClientRequest(clientId) { return rpc('send_client_connection_request', { p_client_id: clientId }); }
  async function cancelClientRequest(requestId) { return rpc('cancel_client_connection_request', { p_request_id: requestId }); }
  async function respondClientRequest(requestId, accept) { return rpc('respond_client_connection_request', { p_request_id: requestId, p_accept: !!accept }); }
  async function removeMyTrainer() { return rpc('remove_my_trainer'); }
  async function listConnectionRequests() { return rpc('list_my_connection_requests'); }
  async function refreshLinksNow() {
    var s = load('fit_session', null); if (!s) return false;
    var ch = await syncLinks(s);
    if (window.FT_SYNC && window.FT_SYNC.now) try { await window.FT_SYNC.now(); } catch (e) {}
    return ch;
  }

  // Notification status tracking helpers (Phase 17). Strictly forward-only: pending < sent < delivered < read.
  var NF_RANK = { pending: 1, sent: 2, delivered: 3, read: 4 };
  var NF_STATE_KEY = 'fit_nfstate';
  async function registerNotifications(items) {
    if (!Array.isArray(items) || !items.length) return { ok: true, json: [] };
    return rpc('register_notifications', { p_items: items });
  }
  async function listMyNotifications(limit, onlyUndelivered) {
    return rpc('list_my_notifications', { p_limit: limit || 200, p_only_undelivered: !!onlyUndelivered });
  }
  async function markNotificationsStatus(keys, status) {
    if (!Array.isArray(keys) || !keys.length) return { ok: true, json: 0 };
    return rpc('mark_notifications_status', { p_event_keys: keys, p_status: status });
  }
  async function markAllNotificationsRead() {
    return rpc('mark_all_notifications_read');
  }
  async function hydrateNotifications(s) {
    if (!s || !s.email) return false;
    try {
      var r = await listMyNotifications(300, false);
      if (!r.ok || !Array.isArray(r.json)) return false;
      var em = lc(s.email);
      var stAll = load(NF_STATE_KEY, {});
      var map = stAll[em] = stAll[em] || {};
      var seenAll = load('fit_nfseen', {});
      var seen = seenAll[em] = Array.isArray(seenAll[em]) ? seenAll[em].slice() : [];
      var nfAll = load('fit_tnotifs', {});
      var list = Array.isArray(nfAll[em]) ? nfAll[em].slice() : [];
      var stCh = false, seenCh = false, nfCh = false;
      r.json.forEach(function (row) {
        var ek = row && row.event_key; if (!ek) return;
        var sr = NF_RANK[row.status] || 0; if (!sr) return;
        var cur = map[ek];
        var cr = cur ? (NF_RANK[cur.st] || 0) : 0;
        if (sr > cr) {
          map[ek] = {
            st: row.status,
            t: row.created_at ? (Date.parse(row.created_at) || Date.now()) : Date.now(),
            stAt: row.sent_at ? Date.parse(row.sent_at) : (cur && cur.stAt || null),
            dt: row.delivered_at ? Date.parse(row.delivered_at) : (cur && cur.dt || null),
            rt: row.read_at ? Date.parse(row.read_at) : (cur && cur.rt || null),
            id: row.id || (cur && cur.id) || null
          };
          stCh = true;
        }
        if (sr >= 3) {
          if (seen.indexOf(ek) === -1) { seen.push(ek); seenCh = true; }
          if (window.FT_NOTIFY && window.FT_NOTIFY.markSent) window.FT_NOTIFY.markSent(ek);
        }
        if (sr === 4) {
          list.forEach(function (n) { if ((n.key === ek || n.id === ek) && !n.read) { n.read = true; n.status = 'read'; nfCh = true; } });
        } else if (sr >= 3) {
          list.forEach(function (n) { if ((n.key === ek || n.id === ek) && !n.status) { n.status = row.status; nfCh = true; } });
        }
      });
      if (stCh) save(NF_STATE_KEY, stAll);
      if (seenCh) { seenAll[em] = seen.slice(-1500); save('fit_nfseen', seenAll); }
      if (nfCh) { nfAll[em] = list; save('fit_tnotifs', nfAll); }
      return stCh || nfCh;
    } catch (e) { return false; }
  }

  // Saved Workout Library (Phase 18): trainer-only reusable templates separate from assigned client workouts.
  var SW_KEY = 'fit_saved_wo';
  async function pullSavedWorkouts() {
    var a = authGet(); if (!a || !a.uid) return { ok: false, json: [] };
    return call('/rest/v1/saved_workouts?select=id,kind,title,muscles,notes,payload,fingerprint,deleted,created_at,updated_at&trainer_id=eq.' + a.uid + '&order=updated_at.desc&limit=500');
  }
  async function upsertSavedWorkout(tpl) {
    var a = authGet(); if (!a || !a.uid || !tpl || !tpl.id) return { ok: false };
    var payload = tpl.kind === 'weekly'
      ? { days: tpl.days || [], dl: tpl.dl || [], durDays: tpl.durDays || 28 }
      : { items: tpl.items || [] };
    var body = {
      id: String(tpl.id),
      trainer_id: a.uid,
      kind: tpl.kind === 'weekly' ? 'weekly' : 'workout',
      title: String(tpl.title || '').slice(0, 120),
      muscles: Array.isArray(tpl.muscles) ? tpl.muscles : [],
      notes: String(tpl.notes || '').slice(0, 2000),
      payload: payload,
      fingerprint: String(tpl.fp || '').slice(0, 128),
      deleted: !!tpl.deleted
    };
    return call('/rest/v1/saved_workouts?on_conflict=id', 'POST', body, { Prefer: 'resolution=merge-duplicates,return=minimal' });
  }
  async function deleteSavedWorkout(id) {
    var a = authGet(); if (!a || !a.uid || !id) return { ok: false };
    return call('/rest/v1/saved_workouts?id=eq.' + encodeURIComponent(id) + '&trainer_id=eq.' + a.uid, 'PATCH', { deleted: true }, { Prefer: 'return=minimal' });
  }
  async function syncSavedWorkouts(s) {
    if (!s || s.role !== 'trainer' || !s.email) return false;
    try {
      var r = await pullSavedWorkouts();
      if (!r.ok || !Array.isArray(r.json)) return false;
      var em = lc(s.email), all = load(SW_KEY, {}), local = Array.isArray(all[em]) ? all[em].slice() : [];
      var byId = {}, ch = false;
      local.forEach(function (t) { if (t && t.id) byId[t.id] = t; });
      r.json.forEach(function (row) {
        if (!row || !row.id) return;
        var rt = row.updated_at ? Date.parse(row.updated_at) : 0;
        var ex = byId[row.id];
        if (row.deleted) {
          if (ex && (rt >= (ex.updated || 0))) { delete byId[row.id]; ch = true; }
          return;
        }
        var pl = row.payload || {};
        var norm = {
          id: row.id,
          kind: row.kind === 'weekly' ? 'weekly' : 'workout',
          title: row.title || 'Workout',
          muscles: Array.isArray(row.muscles) ? row.muscles : [],
          notes: row.notes || '',
          fp: row.fingerprint || '',
          created: row.created_at ? (Date.parse(row.created_at) || Date.now()) : Date.now(),
          updated: rt || Date.now()
        };
        if (norm.kind === 'weekly') { norm.days = Array.isArray(pl.days) ? pl.days : [[], [], [], [], [], [], []]; norm.dl = Array.isArray(pl.dl) ? pl.dl : ['', '', '', '', '', '', '']; norm.durDays = pl.durDays || 28; }
        else { norm.items = Array.isArray(pl.items) ? pl.items : []; }
        if (!ex || rt > (ex.updated || 0)) { byId[row.id] = norm; ch = true; }
      });
      if (ch) {
        all[em] = Object.keys(byId).map(function (k) { return byId[k]; }).sort(function (a, b) { return (b.updated || 0) - (a.updated || 0); });
        save(SW_KEY, all);
      }
      return ch;
    } catch (e) { return false; }
  }

  window.FT_CLOUD_API = {
    call: call, rpc: rpc, authGet: authGet, lc: lc, first: first, URL: URLX, KEY: KEY, token: token,
    searchClients: searchClients,
    sendClientRequest: sendClientRequest,
    cancelClientRequest: cancelClientRequest,
    respondClientRequest: respondClientRequest,
    removeMyTrainer: removeMyTrainer,
    listConnectionRequests: listConnectionRequests,
    refreshLinksNow: refreshLinksNow,
    registerNotifications: registerNotifications,
    listMyNotifications: listMyNotifications,
    markNotificationsStatus: markNotificationsStatus,
    markAllNotificationsRead: markAllNotificationsRead,
    hydrateNotifications: hydrateNotifications,
    pullSavedWorkouts: pullSavedWorkouts,
    upsertSavedWorkout: upsertSavedWorkout,
    deleteSavedWorkout: deleteSavedWorkout,
    syncSavedWorkouts: syncSavedWorkouts,
    resetPassword: resetPassword
  };
  window.FT_CONN = window.FT_CLOUD_API;
  window.FT_NOTIF_CLOUD = window.FT_CLOUD_API;
  window.FT_WLIB = window.FT_CLOUD_API;
  var busy = false;
  async function go() {
    if (busy) return;
    var isSignup = mode === 'signup';
    var ui = window.FT_AUTH_UI;
    var name = '', email = '', phone = '', pw = '';
    if (ui && ui.validate) {
      var v = ui.validate(isSignup);
      if (!v.ok) return;
      name = v.name; email = v.email; phone = v.phone; pw = v.pw;
    } else {
      name = (g('name') && g('name').value || '').trim();
      email = lc(g('email') && g('email').value);
      phone = (g('phone') && g('phone').value || '').trim();
      pw = (g('pw') && g('pw').value) || '';
      if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter a valid email.');
      if (pw.length < 6) return setErr('Password must be at least 6 characters.');
      if (isSignup && !name) return setErr('Enter your name.');
      setErr('');
    }
    busy = true;
    var btn = g('go');
    if (ui && ui.setLoading) ui.setLoading(true);
    else if (btn) btn.disabled = true;
    try {
      var r;
      if (isSignup) {
        var meta = { name: name, role: roleSel };
        if (phone) meta.phone = phone;
        r = await raw('/auth/v1/signup', 'POST', { email: email, password: pw, data: meta });
        if (!r.ok) return setErr(/registered|exists/i.test(JSON.stringify(r.json)) ? 'That email already has an account.' : /password/i.test(JSON.stringify(r.json)) ? 'Choose a stronger password.' : 'Could not create the account. Try again.');
        if (ui && ui.saveSignupPhone && phone) ui.saveSignupPhone(email, phone);
        if (!r.json || !r.json.access_token) {
          if (r.json && r.json.user && r.json.user.identities && !r.json.user.identities.length) return setErr('That email already has an account.');
          mode = 'login'; render(); setErr('Account created. Check your email to confirm it, then sign in.', true); return;
        }
      } else {
        r = await raw('/auth/v1/token?grant_type=password', 'POST', { email: email, password: pw });
        if (!r.ok) return setErr(/confirm/i.test(JSON.stringify(r.json)) ? 'Please confirm your email first (check your inbox).' : r.status === 429 ? 'Too many attempts. Try again in a few minutes.' : 'Wrong email or password.');
        if (ui && ui.saveRemember) ui.saveRemember(email);
      }
      authSet(sess(r.json));
      var users = load('fit_users', {});
      if (users[email] && users[email].tfa) {          // local two-step code still applies
        var code = g('tfa').value.trim();
        if (!code) { await signOutQuiet(); g('tfaRow').classList.remove('hidden'); return setErr('Enter the 6-digit code from your authenticator app.'); }
        if (!(window.tVerify && await window.tVerify(users[email].tfa, code))) { await signOutQuiet(); return setErr('Invalid code.'); }
      }
      var st = await ensureProfile(email), why = blocked(st);
      if (why) { await signOutQuiet(); return setErr(why); }
      var aNow = authGet(), metaNow = (aNow && aNow.meta) || {};
      var cachedNm = (users[email] && users[email].name) || '';
      var nm = name || metaNow.name || metaNow.full_name || cachedNm || email.split('@')[0];
      localSession(email, nm, st.role);
      g('pw').value = '';
      if (g('pw2')) g('pw2').value = '';
      if (window.logLogin) window.logLogin(email);
      var sNow = load('fit_session', null) || { email: email, name: nm, role: st.role };
      var isFresh = st.role === 'trainer'
        ? !(load('fit_tprofile', {})[email] && Object.keys(load('fit_tprofile', {})[email]).length)
        : !(load('fit_profiles', {})[email] && Object.keys(load('fit_profiles', {})[email]).length);
      var pProf = (window.FT_PROFILE_SYNC && window.FT_PROFILE_SYNC.pull ? window.FT_PROFILE_SYNC.pull({ noRender: true }) : Promise.resolve(null)).catch(function () { return null; });
      var pFull = (window.FT_FULL_SYNC && window.FT_FULL_SYNC.pull ? window.FT_FULL_SYNC.pull({ noRender: true }) : Promise.resolve(null)).catch(function () { return null; });
      if (isFresh) {
        try { await Promise.race([Promise.all([pProf, pFull]), new Promise(function (res) { setTimeout(res, 1800); })]); } catch (e) {}
      }
      render();
      // Hydrate all remaining cloud stores in parallel WITHOUT blocking Home load.
      (async function () {
        try {
          if (isSignup && phone && window.FT_PROFILE_SYNC && window.FT_PROFILE_SYNC.saveSection) {
            try {
              var bpAll = load('fit_profiles', {});
              if (bpAll[email]) await window.FT_PROFILE_SYNC.saveSection('basic', bpAll[email], { fullName: nm, silent: true });
            } catch (e) {}
          }
          if (window.FT_SYNC) window.FT_SYNC.start();
          var tasks = [
            (call('/rest/v1/profiles?select=full_name&id=eq.' + (authGet() && authGet().uid))).then(function (pr) {
              var fn = (first(pr) || {}).full_name;
              if (fn && fn !== nm) {
                var cur = load('fit_session', null);
                if (cur && lc(cur.email) === email) { cur.name = fn; save('fit_session', cur); }
                var us2 = load('fit_users', {});
                if (us2[email]) { us2[email].name = fn; save('fit_users', us2); }
                return { changed: true };
              }
              return { changed: false };
            }).catch(function () { return { changed: false }; }),
            pProf,
            (st.role !== 'trainer' && window.FT_PROGRESS_SYNC && window.FT_PROGRESS_SYNC.pullMine ? window.FT_PROGRESS_SYNC.pullMine({ noRender: true }) : Promise.resolve(null)).catch(function () { return null; }),
            (st.role !== 'trainer' && window.FT_TRANS_SYNC && window.FT_TRANS_SYNC.pullAll ? window.FT_TRANS_SYNC.pullAll() : Promise.resolve(null)).catch(function () { return null; }),
            syncLinks(sNow).catch(function () { return false; }),
            hydrateNotifications(sNow).catch(function () { return false; }),
            (st.role === 'trainer' ? syncSavedWorkouts(sNow) : Promise.resolve(false)).catch(function () { return false; }),
            pFull,
            (st.role === 'trainer' && window.FT_TRAINER && window.FT_TRAINER.profileNow ? window.FT_TRAINER.profileNow() : Promise.resolve(null)).catch(function () { return null; }),
            (window.tSync && window.tSync.now ? window.tSync.now() : Promise.resolve(null)).catch(function () { return null; }),
            (window.btAwardsSync ? window.btAwardsSync() : Promise.resolve(null)).catch(function () { return null; }),
            (window.FT_SHARED_POSTERS && window.FT_SHARED_POSTERS.pull ? window.FT_SHARED_POSTERS.pull() : Promise.resolve(null)).catch(function () { return null; })
          ];
          var res = await Promise.all(tasks);
          window.FT_NF_HYDRATED = true;
          if ((res[4] || res[5]) && window.tNfPoll) try { window.tNfPoll(); } catch (e) {}
          var needDraw = !!((res[0] && res[0].changed) || (res[1] && res[1].ok && res[1].changed) || (res[2] && res[2].ok && res[2].changed) || (res[3] && res[3].ok && res[3].changed) || res[4] || res[6] || (res[7] && res[7].ok && res[7].changed));
          if (needDraw) {
            var ae = document.activeElement;
            if (!(ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))) render();
          }
        } catch (e) { window.FT_NF_HYDRATED = true; }
      })();
    } catch (e) { setErr('Could not reach the server. Check your internet connection.'); await signOutQuiet(); }
    finally {
      busy = false;
      if (ui && ui.setLoading) ui.setLoading(false);
      else if (btn) btn.disabled = false;
    }
  }
  g('go').onclick = go;

  var rmItem = Storage.prototype.removeItem;
  Storage.prototype.removeItem = function (k) { rmItem.apply(this, arguments); if (k === 'fit_session' && this === window.localStorage && authGet()) signOutQuiet(); };
  var origOut = g('out').onclick;
  g('out').onclick = async function () { await signOutQuiet(); if (origOut) origOut.call(this); };

  // On start and every minute: a suspended or removed account is signed out; links are refreshed.
  var booted = false;
  function finishBoot() {
    if (booted) return;
    booted = true;
    if (typeof window.FT_BOOT_DONE === 'function') window.FT_BOOT_DONE();
  }
  async function forceOut(msg) { await signOutQuiet(); try { localStorage.removeItem('fit_session'); } catch (e) { } mode = 'login'; render(); setErr(msg); }
  async function watch(isBoot) {
    var s = load('fit_session', null);
    if (!s) {
      window.FT_NF_HYDRATED = true;
      if (isBoot) { render(); finishBoot(); }
      return;
    }
    if (!authGet()) {
      await forceOut('Please log in again.');
      window.FT_NF_HYDRATED = true;
      if (isBoot) finishBoot();
      return;
    }
    try {
      var r = await rpc('my_account_state');
      if (r.status === 401 || r.status === 403) { await forceOut('Please log in again.'); return; }
      if (!r.ok) return;                                    // offline / server hiccup: keep working
      var st = first(r), why = blocked(st);
      if (why && st) { await forceOut(why); return; }
      var roleChanged = false;
      if (st && st.role && s.role !== st.role) {
        s.role = st.role;
        save('fit_session', s);
        roleChanged = true;
      }
      if (window.FT_SYNC) window.FT_SYNC.start();
      var pProfB = (window.FT_PROFILE_SYNC && window.FT_PROFILE_SYNC.pull ? window.FT_PROFILE_SYNC.pull({ noRender: true }) : Promise.resolve(null)).catch(function () { return null; });
      var pFullB = (window.FT_FULL_SYNC && window.FT_FULL_SYNC.pull ? window.FT_FULL_SYNC.pull({ noRender: true }) : Promise.resolve(null)).catch(function () { return null; });
      if (isBoot) {
        var isFreshB = s.role === 'trainer'
          ? !(load('fit_tprofile', {})[s.email] && Object.keys(load('fit_tprofile', {})[s.email]).length)
          : !(load('fit_profiles', {})[s.email] && Object.keys(load('fit_profiles', {})[s.email]).length);
        if (isFreshB) {
          try { await Promise.race([Promise.all([pProfB, pFullB]), new Promise(function (res) { setTimeout(res, 1800); })]); } catch (e) {}
        }
        render(); finishBoot();
      }
      var bgTasks = [
        pProfB,
        (s.role !== 'trainer' && window.FT_PROGRESS_SYNC && window.FT_PROGRESS_SYNC.pullMine ? window.FT_PROGRESS_SYNC.pullMine({ noRender: true }) : Promise.resolve(null)).catch(function () { return null; }),
        (s.role !== 'trainer' && window.FT_TRANS_SYNC && window.FT_TRANS_SYNC.pullAll ? window.FT_TRANS_SYNC.pullAll() : Promise.resolve(null)).catch(function () { return null; }),
        syncLinks(s).catch(function () { return false; }),
        hydrateNotifications(s).catch(function () { return false; }),
        (s.role === 'trainer' ? syncSavedWorkouts(s) : Promise.resolve(false)).catch(function () { return false; }),
        pFullB,
        (s.role === 'trainer' && window.FT_TRAINER && window.FT_TRAINER.profileNow ? window.FT_TRAINER.profileNow() : Promise.resolve(null)).catch(function () { return null; }),
        (window.tSync && window.tSync.now ? window.tSync.now() : Promise.resolve(null)).catch(function () { return null; }),
        (window.btAwardsSync ? window.btAwardsSync() : Promise.resolve(null)).catch(function () { return null; }),
        (window.FT_SHARED_POSTERS && window.FT_SHARED_POSTERS.pull ? window.FT_SHARED_POSTERS.pull() : Promise.resolve(null)).catch(function () { return null; })
      ];
      var bg = await Promise.all(bgTasks);
      var profChanged = !!((bg[0] && bg[0].ok && bg[0].changed) || (bg[1] && bg[1].ok && bg[1].changed) || (bg[2] && bg[2].ok && bg[2].changed) || (bg[6] && bg[6].ok && bg[6].changed));
      var linksChanged = !!bg[3], nfChanged = !!bg[4], swChanged = !!bg[5];
      window.FT_NF_HYDRATED = true;
      if ((linksChanged || nfChanged) && window.tNfPoll) try { window.tNfPoll(); } catch (e) {}
      if (roleChanged || profChanged || linksChanged || swChanged) {
        var ae2 = document.activeElement;
        if (!(ae2 && /^(INPUT|TEXTAREA|SELECT)$/.test(ae2.tagName))) render();
      }
    } catch (e) { }
    finally {
      window.FT_NF_HYDRATED = true;
      if (isBoot) finishBoot();
    }
  }
  watch(true); setInterval(function () { watch(false); }, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) watch(false); });
})();
