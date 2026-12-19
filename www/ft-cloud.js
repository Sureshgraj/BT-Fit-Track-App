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
  var rpc = function (name) { return call('/rest/v1/rpc/' + name, 'POST', {}); };
  var first = function (r) { return r.ok && Array.isArray(r.json) ? r.json[0] || null : null; };

  function setErr(m) { var e = g('err'); if (e) e.textContent = m || ''; }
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

  // Trainer <-> client link. The admin creates links; each phone mirrors them into the app's existing client list.
  function stub(id, name, email) { return { id: String(id).replace(/-/g, '').slice(0, 8), name: name || email, email: email, goal: 'Goal not set', start: 0, target: 0, joined: Date.now(), logs: [], planW: '', planD: '', cloud: true }; }
  async function syncLinks(s) {
    var all = load('fit_tclients', {}), users = load('fit_users', {}), changed = false;
    if (s.role === 'client') {
      var tr = first(await rpc('my_trainer')); if (!tr && !(await token())) return false;
      Object.keys(all).forEach(function (te) { all[te] = (all[te] || []).filter(function (c) { var drop = c.cloud && lc(c.email) === s.email && !(tr && lc(tr.email) === te) && !c.logs.length && !c.planW && !c.planD; if (drop) changed = true; return !drop; }); });
      if (tr) {
        var te = lc(tr.email); all[te] = all[te] || [];
        if (!all[te].some(function (c) { return lc(c.email) === s.email; })) { all[te].push(stub(authGet().uid, s.name, s.email)); changed = true; }
        if (!users[te]) { users[te] = { name: tr.full_name || 'Your trainer', role: 'trainer', pw: 'cloud' }; save('fit_users', users); changed = true; }
      }
    } else if (s.role === 'trainer') {
      var r = await rpc('my_clients'); if (!r.ok) return false;
      var list = r.json || [], mine = (all[s.email] = all[s.email] || []);
      list.forEach(function (c) { if (!mine.some(function (m) { return lc(m.email) === lc(c.email); })) { mine.push(stub(c.client_id, c.full_name, lc(c.email))); changed = true; } });
      all[s.email] = mine.filter(function (m) { var drop = m.cloud && !list.some(function (c) { return lc(c.email) === lc(m.email); }) && !m.logs.length && !m.planW && !m.planD; if (drop) changed = true; return !drop; });
    }
    if (changed) save('fit_tclients', all);
    return changed;
  }

  window.FT_CLOUD_API = { call: call, rpc: rpc, authGet: authGet, lc: lc, first: first, URL: URLX, KEY: KEY, token: token };
  var busy = false;
  async function go() {
    if (busy) return; busy = true; var btn = g('go'); btn.disabled = true;
    try {
      var name = g('name').value.trim(), email = lc(g('email').value), pw = g('pw').value;
      if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Enter a valid email.');
      if (pw.length < 6) return setErr('Password must be at least 6 characters.');
      setErr('');
      var r;
      if (mode === 'signup') {
        if (!name) return setErr('Enter your name.');
        r = await raw('/auth/v1/signup', 'POST', { email: email, password: pw, data: { name: name, role: roleSel } });
        if (!r.ok) return setErr(/registered|exists/i.test(JSON.stringify(r.json)) ? 'That email already has an account.' : /password/i.test(JSON.stringify(r.json)) ? 'Choose a stronger password.' : 'Could not create the account. Try again.');
        if (!r.json || !r.json.access_token) {
          if (r.json && r.json.user && r.json.user.identities && !r.json.user.identities.length) return setErr('That email already has an account.');
          mode = 'login'; render(); setErr('Account created. Check your email to confirm it, then log in.'); return;
        }
      } else {
        r = await raw('/auth/v1/token?grant_type=password', 'POST', { email: email, password: pw });
        if (!r.ok) return setErr(/confirm/i.test(JSON.stringify(r.json)) ? 'Please confirm your email first (check your inbox).' : r.status === 429 ? 'Too many attempts. Try again in a few minutes.' : 'Wrong email or password.');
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
      var nm = (first(await call('/rest/v1/profiles?select=full_name&id=eq.' + authGet().uid)) || {}).full_name || name || email.split('@')[0];
      localSession(email, nm, st.role);
      await syncLinks({ email: email, name: nm, role: st.role });
      if (window.FT_SYNC) window.FT_SYNC.start();
      g('pw').value = '';
      if (window.logLogin) window.logLogin(email);
      render();
    } catch (e) { setErr('Could not reach the server. Check your internet connection.'); await signOutQuiet(); }
    finally { busy = false; btn.disabled = false; }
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
      if (isBoot) { render(); finishBoot(); }
      return;
    }
    if (!authGet()) {
      await forceOut('Please log in again.');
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
      var linksChanged = await syncLinks(s);
      if (roleChanged || linksChanged) render();
      if (window.FT_SYNC) window.FT_SYNC.start();
    } catch (e) { }
    finally { if (isBoot) finishBoot(); }
  }
  watch(true); setInterval(function () { watch(false); }, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) watch(false); });
})();
