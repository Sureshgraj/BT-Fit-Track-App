// BT FitTrack v2.2.1: Permanent Cloud Storage & Cross-Device Sync for Profiles & Settings.
// Keeps Client App (Basic Update, Lifestyle, Health, Daily Goals, Client Settings) and
// Trainer App (Trainer Settings, Daily Workout Settings) permanently backed by Supabase
// public.user_profile_data + public.profiles.full_name via Phase 20 RPCs.
//
// Core guarantees:
//   - Supabase is the source of truth on login, fresh device, cache clear, or reinstall.
//   - Never overwrites existing cloud data with empty or default local values during login/init.
//   - Saving one section updates ONLY that section and its timestamp.
//   - Full name changes in Basic Update atomically update public.profiles.full_name so
//     Trainer App -> My Clients automatically shows the latest name with the same client ID.
//   - Never silently claims cloud sync succeeded when offline or when Supabase returns an error.
(function () {
  'use strict';
  if (!window.FT_CLOUD_ON || !window.FT_CLOUD_API) return;
  var API = window.FT_CLOUD_API, lc = API.lc;

  var SECTIONS = {
    basic:            { ls: 'fit_profiles',  ts: 'basic_at',            drop: ['photo'] },
    lifestyle:        { ls: 'fit_life',      ts: 'lifestyle_at',        drop: [] },
    health:           { ls: 'fit_health',    ts: 'health_at',           drop: [] },
    goals:            { ls: 'fit_goals',     ts: 'goals_at',            drop: [] },
    trainer_settings: { ls: 'fit_tsettings', ts: 'trainer_settings_at', drop: [] },
    client_settings:  { ls: 'fit_cset',      ts: 'client_settings_at',  drop: ['soundFile'] },
    ds_settings:      { ls: 'fit_dsset',     ts: 'ds_settings_at',      drop: [] }
  };

  var jget = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? (d === undefined ? {} : d) : v; } catch (e) { return d === undefined ? {} : d; } };
  var jset = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  var sess = function () { return jget('fit_session', null); };
  var metaKey = function (uid) { return 'ft_prof_meta:' + uid; };
  var loadMeta = function (uid) { return jget(metaKey(uid), { ts: {}, dirty: {} }); };
  var saveMeta = function (uid, m) { jset(metaKey(uid), m); };

  function cleanObj(obj, drop) {
    var out = {};
    if (!obj || typeof obj !== 'object') return out;
    Object.keys(obj).forEach(function (k) {
      if (drop && drop.indexOf(k) >= 0) return;
      if (obj[k] !== undefined) out[k] = obj[k];
    });
    return out;
  }

  function hasData(obj) {
    if (!obj || typeof obj !== 'object') return false;
    return Object.keys(obj).some(function (k) {
      var v = obj[k];
      if (v === '' || v === null || v === undefined) return false;
      if (Array.isArray(v)) return v.length > 0;
      if (typeof v === 'object') return hasData(v);
      return true;
    });
  }

  function isRpcMissing(res) {
    if (!res) return false;
    var s = JSON.stringify(res.json || '');
    return res.status === 404 || /PGRST202|Could not find the function|does not exist/i.test(s);
  }

  function errText(res) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return 'No internet connection. Saved on this device only — will sync when online.';
    }
    if (isRpcMissing(res)) {
      return 'Cloud profile sync not enabled yet on Supabase (run phase20_profile_storage_sync.sql).';
    }
    if (res && res.status === 401) return 'Session expired. Please log in again to sync.';
    if (res && res.json && res.json.error) return String(res.json.error);
    if (res && res.json && res.json.message) return String(res.json.message);
    return 'Could not sync to cloud' + (res && res.status ? ' (HTTP ' + res.status + ')' : '') + '. Saved on this device only.';
  }

  var syncing = false, lastPull = 0;

  function applyName(email, fullName) {
    var nm = String(fullName || '').trim();
    if (!email || !nm) return false;
    var changed = false;
    var s = sess();
    if (s && lc(s.email) === email && s.name !== nm) {
      s.name = nm;
      jset('fit_session', s);
      changed = true;
    }
    var users = jget('fit_users', {});
    if (users[email] && users[email].name !== nm) {
      users[email].name = nm;
      jset('fit_users', users);
      changed = true;
    }
    return changed;
  }

  // Pull-first hydration: NEVER overwrites cloud data with empty/default local values.
  async function pull(opts) {
    if (syncing) return { ok: false, busy: true };
    var s = sess(), a = API.authGet();
    if (!s || !s.email || !a || !a.uid) return { ok: false, error: 'not_signed_in' };
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { ok: false, offline: true, error: 'Offline' };
    }
    syncing = true;
    var changed = false, email = lc(s.email);
    try {
      var r = await API.rpc('get_my_profile_data');
      if (!r.ok || !r.json || r.json.ok === false) {
        return { ok: false, missing: isRpcMissing(r), error: errText(r) };
      }
      var row = r.json;
      var meta = loadMeta(a.uid);
      meta.ts = meta.ts || {};
      meta.dirty = meta.dirty || {};

      // Keep authoritative full_name synced from public.profiles
      if (row.full_name && !meta.dirty.basic) {
        if (applyName(email, row.full_name)) changed = true;
      }

      var pushLater = [];
      Object.keys(SECTIONS).forEach(function (sec) {
        var cfg = SECTIONS[sec];
        var remote = cleanObj(row[sec] || {}, cfg.drop);
        var remoteAt = row[cfg.ts] ? (Date.parse(row[cfg.ts]) || 0) : 0;
        var localAll = jget(cfg.ls, {});
        var localRaw = localAll[email] || {};
        var local = cleanObj(localRaw, cfg.drop);
        var localHas = hasData(local);
        var remoteHas = hasData(remote);
        var dirty = meta.dirty[sec];
        var knownAt = +meta.ts[sec] || 0;

        if (dirty && typeof dirty === 'object' && dirty.at > remoteAt && localHas) {
          // Explicit unsynced edit made offline on this device newer than cloud: queue push.
          pushLater.push({ sec: sec, data: local, fullName: dirty.fullName || null });
          return;
        }

        if (remoteHas && (!localHas || !knownAt || remoteAt >= knownAt || (dirty && remoteAt >= dirty.at))) {
          // Cloud has data and either local is empty (fresh device/reinstall/cache clear) or cloud is newer/equal.
          var merged = sec === 'client_settings' && localRaw.soundFile
            ? Object.assign({}, remote, { soundFile: localRaw.soundFile })
            : Object.assign({}, remote);
          if (JSON.stringify(localAll[email] || {}) !== JSON.stringify(merged)) {
            localAll[email] = merged;
            jset(cfg.ls, localAll);
            changed = true;
          }
          meta.ts[sec] = remoteAt || Date.now();
          if (dirty) delete meta.dirty[sec];
        } else if (!remoteHas && localHas && dirty) {
          // User explicitly saved locally before cloud had this section (e.g. saved while offline).
          pushLater.push({ sec: sec, data: local, fullName: dirty.fullName || null });
        } else if (remoteAt && remoteAt > knownAt) {
          meta.ts[sec] = remoteAt;
        }
      });

      // If client's Basic Update has a non-empty name & cloud profiles.full_name is empty, keep UI consistent.
      if (row.role === 'client') {
        var bp = (jget('fit_profiles', {}))[email];
        if (bp && row.full_name && !bp.fname && !bp.lname) {
          var nm = String(row.full_name).trim(), sp = nm.indexOf(' ');
          bp.fname = sp < 0 ? nm : nm.slice(0, sp);
          bp.lname = sp < 0 ? '' : nm.slice(sp + 1);
          var allP = jget('fit_profiles', {});
          allP[email] = bp;
          jset('fit_profiles', allP);
          changed = true;
        }
      }

      saveMeta(a.uid, meta);
      lastPull = Date.now();

      // Flush any explicitly queued offline edits now that we're online and checked cloud timestamps.
      for (var i = 0; i < pushLater.length; i++) {
        var item = pushLater[i];
        await pushRaw(a.uid, email, item.sec, item.data, item.fullName);
      }

      if (changed && !(opts && opts.noRender)) {
        try {
          var ae = document.activeElement;
          if (!(ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) && typeof render === 'function') render();
        } catch (e) { }
      }
      return { ok: true, changed: changed, row: row };
    } catch (e) {
      return { ok: false, offline: true, error: errText(null) };
    } finally {
      syncing = false;
    }
  }

  async function pushRaw(uid, email, sec, data, fullName) {
    var cfg = SECTIONS[sec];
    if (!cfg) return { ok: false, error: 'Invalid section' };
    var clean = cleanObj(data, cfg.drop);
    var meta = loadMeta(uid);
    meta.ts = meta.ts || {};
    meta.dirty = meta.dirty || {};
    var now = Date.now();
    meta.dirty[sec] = { at: now, fullName: fullName || null };
    saveMeta(uid, meta);

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { ok: false, offline: true, error: 'No internet connection. Saved on this device only — will sync when online.' };
    }
    try {
      var res = await API.rpc('save_my_profile_section', {
        p_section: sec,
        p_data: clean,
        p_full_name: fullName ? String(fullName).trim().slice(0, 100) : null
      });
      if (!res.ok || !res.json || res.json.ok === false) {
        return { ok: false, missing: isRpcMissing(res), error: errText(res) };
      }
      var ts = res.json.updated_at ? (Date.parse(res.json.updated_at) || now) : now;
      var m2 = loadMeta(uid);
      m2.ts = m2.ts || {};
      m2.dirty = m2.dirty || {};
      m2.ts[sec] = ts;
      delete m2.dirty[sec];
      saveMeta(uid, m2);
      if (fullName) applyName(email, fullName);
      return { ok: true, updated_at: res.json.updated_at };
    } catch (e) {
      return { ok: false, offline: true, error: errText(null) };
    }
  }

  async function saveSection(sec, data, opts) {
    var s = sess(), a = API.authGet();
    if (!s || !s.email || !a || !a.uid) {
      return { ok: false, error: 'Not signed in. Saved on this device only.' };
    }
    var fullName = opts && opts.fullName ? String(opts.fullName).trim() : null;
    var res = await pushRaw(a.uid, lc(s.email), sec, data, fullName);
    if (!res.ok && !(opts && opts.silent)) showToast(res.error || 'Could not sync to cloud.', true);
    return res;
  }

  async function updateFullName(fullName) {
    var s = sess(), a = API.authGet();
    var nm = String(fullName || '').trim().slice(0, 100);
    if (!nm) return { ok: false, error: 'Name cannot be empty.' };
    if (!s || !s.email || !a || !a.uid) return { ok: false, error: 'Not signed in.' };
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { ok: false, offline: true, error: 'Offline — name saved on this device only.' };
    }
    try {
      var res = await API.rpc('update_my_full_name', { p_full_name: nm });
      if (!res.ok || !res.json || res.json.ok === false) {
        return { ok: false, missing: isRpcMissing(res), error: errText(res) };
      }
      applyName(lc(s.email), nm);
      return { ok: true, full_name: nm };
    } catch (e) {
      return { ok: false, offline: true, error: errText(null) };
    }
  }

  // Toast helper for honest background/offline sync feedback without altering existing UI layouts.
  function showToast(msg, bad) {
    var el = document.getElementById('ft_ps_toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ft_ps_toast';
      el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:500;max-width:92%;padding:10px 14px;border-radius:12px;font-size:13px;font-weight:600;line-height:1.35;box-shadow:0 6px 20px rgba(0,0,0,.28);transition:opacity .2s';
      document.body.appendChild(el);
    }
    el.style.background = bad ? '#dc2626' : '#16a34a';
    el.style.color = '#fff';
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.style.display = 'none'; }, bad ? 4500 : 2500);
  }

  // Automatically flush queued edits when internet comes back.
  window.addEventListener('online', function () {
    setTimeout(function () { pull({ noRender: false }); }, 800);
  });

  // Trainer helper: pull a connected client's basic profile (e.g. Fitness Goal) from Supabase.
  var clientBasicCache = {};
  async function pullClientBasic(cEmail, force) {
    var s = sess(), a = API.authGet();
    if (!s || s.role !== 'trainer' || !a || !a.uid || !cEmail) return { ok: false };
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, offline: true };
    var em = lc(cEmail), now = Date.now();
    if (!force && clientBasicCache[em] && now - clientBasicCache[em] < 15000) return { ok: true, cached: true };
    clientBasicCache[em] = now;
    try {
      var uRes = await API.rpc('get_my_client_uuid', { p_client_email: em });
      var uid = uRes && uRes.ok && typeof uRes.json === 'string' && uRes.json.length > 20 ? uRes.json : null;
      if (!uid) return { ok: false };
      var r = await API.rpc('get_client_profile_data', { p_client_id: uid });
      if (!r.ok || !r.json || r.json.ok === false) return { ok: false, missing: isRpcMissing(r) };
      var basic = r.json.basic || {};
      var fg = basic.fitnessGoal === 'Other (Specify)'
        ? String(basic.fitnessGoalOther || '').trim() || 'Other (Specify)'
        : String(basic.fitnessGoal || '').trim();
      if (basic.goalDisplay && String(basic.goalDisplay).trim()) fg = String(basic.goalDisplay).trim();

      var ch = false;
      var tcAll = jget('fit_tclients', {}), mine = tcAll[lc(s.email)] || [];
      mine.forEach(function (c) {
        if (!c || lc(c.email) !== em) return;
        if (fg && (c.goal !== fg || c.cloudGoal !== fg)) { c.goal = fg; c.cloudGoal = fg; ch = true; }
        if (basic.fitnessGoal !== undefined && c.fitnessGoal !== basic.fitnessGoal) { c.fitnessGoal = basic.fitnessGoal; ch = true; }
        if (basic.fitnessGoalOther !== undefined && c.fitnessGoalOther !== basic.fitnessGoalOther) { c.fitnessGoalOther = basic.fitnessGoalOther; ch = true; }
      });
      if (ch) {
        tcAll[lc(s.email)] = mine;
        jset('fit_tclients', tcAll);
        try {
          var ae = document.activeElement;
          if (!(ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) && typeof window.__draw === 'function') window.__draw();
        } catch (e) { }
      }
      return { ok: true, changed: ch, basic: basic, goal: fg };
    } catch (e) {
      return { ok: false, offline: true };
    }
  }

  window.FT_PROFILE_SYNC = {
    pull: pull,
    pullClientBasic: pullClientBasic,
    saveSection: saveSection,
    updateFullName: updateFullName,
    toast: showToast,
    lastPull: function () { return lastPull; },
    isOnline: function () { return typeof navigator === 'undefined' || navigator.onLine !== false; }
  };
})();
