// BT FitTrack v2.3.1: Complete Owner-Scoped Cloud Persistence & Cross-Device Restore.
// Backed by Supabase table public.user_app_state via Phase 23 RPCs (phase23_full_cloud_persistence.sql).
//
// Guarantees:
//   - On login, app update, reinstall, cache clear, or new phone: restores EVERY saved key from cloud
//     (profile picture, trainer home banner photo & text, settings, notification preferences, clients,
//     exercise library, workouts & history, weekly check-ins, weekly goals, assessments, Today's Log,
//     Nutrition Log safety backup, achievements, streaks, and preferences).
//   - NEVER overwrites existing cloud data with empty/default local values.
//   - Every save/edit syncs immediately (~250ms debounce) and flushes on hide/pagehide/online.
//   - Offline edits are queued per key and flushed safely when connectivity returns.
//   - Explicit reset/remove actions call deleteKey() so cleared banners/photos stay cleared across devices.
(function () {
  'use strict';
  if (!window.FT_CLOUD_ON || !window.FT_CLOUD_API) return;
  var API = window.FT_CLOUD_API, lc = API.lc;

  var MAX_BYTES = 1950000;
  var jget = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? (d === undefined ? {} : d) : v; } catch (e) { return d === undefined ? {} : d; } };
  var applying = false;
  function jset(k, v) {
    applying = true;
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { }
    finally { applying = false; }
  }
  function sess() { return jget('fit_session', null); }
  function emailOf(s) { return s && s.email ? lc(s.email) : ''; }
  function hasVal(v) {
    if (v === null || v === undefined || v === '') return false;
    if (Array.isArray(v)) return v.length > 0;
    if (typeof v === 'object') return Object.keys(v).some(function (k) { return hasVal(v[k]); });
    return true;
  }
  function canon(v) {
    if (window.FT_SYNC_UTIL && window.FT_SYNC_UTIL.canon) return window.FT_SYNC_UTIL.canon(v);
    try { return JSON.stringify(v); } catch (e) { return ''; }
  }
  function hash(v) {
    if (window.FT_SYNC_UTIL && window.FT_SYNC_UTIL.hash) return window.FT_SYNC_UTIL.hash(v);
    var s = canon(v), h = 0; for (var i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0; return String(h) + '_' + s.length;
  }
  function isRpcMissing(res) {
    if (!res) return false;
    var s = JSON.stringify(res.json || '');
    return res.status === 404 || /PGRST202|Could not find the function|does not exist/i.test(s);
  }
  function toast(msg, bad) {
    if (window.FT_PROFILE_SYNC && window.FT_PROFILE_SYNC.toast) return window.FT_PROFILE_SYNC.toast(msg, bad);
  }

  // Helpers to read/write per-email slices cleanly (handling case differences).
  function getByEmail(lsKey, em) {
    var all = jget(lsKey, {});
    if (all[em] !== undefined) return all[em];
    var found;
    Object.keys(all).some(function (k) { if (lc(k) === em) { found = all[k]; return true; } return false; });
    return found;
  }
  function putByEmail(lsKey, em, val) {
    var all = jget(lsKey, {});
    var changed = false;
    if (val === undefined || val === null) {
      if (em in all) { delete all[em]; changed = true; }
    } else {
      if (canon(all[em]) !== canon(val)) { all[em] = val; changed = true; }
    }
    if (changed) jset(lsKey, all);
    return changed;
  }
  function packMap(keys, em) {
    var o = {};
    keys.forEach(function (k) { var v = getByEmail(k, em); if (hasVal(v)) o[k] = v; });
    return o;
  }
  function unpackMap(o, em) {
    var ch = false;
    if (!o || typeof o !== 'object') return false;
    Object.keys(o).forEach(function (k) { if (hasVal(o[k]) && putByEmail(k, em, o[k])) ch = true; });
    return ch;
  }
  function packFullMap(keys) {
    var o = {};
    keys.forEach(function (k) { var v = jget(k, {}); if (hasVal(v)) o[k] = v; });
    return o;
  }
  function unpackFullMap(o) {
    var ch = false;
    if (!o || typeof o !== 'object') return false;
    Object.keys(o).forEach(function (k) {
      if (!o[k] || typeof o[k] !== 'object') return;
      var cur = jget(k, {}), next = Object.assign({}, cur);
      var kch = false;
      Object.keys(o[k]).forEach(function (id) {
        if (canon(next[id]) !== canon(o[k][id])) { next[id] = o[k][id]; kch = true; }
      });
      if (kch) { jset(k, next); ch = true; }
    });
    return ch;
  }

  // Filter fit_dslog / fit_wlog / fit_wacomp / fit_wprog for a specific user's workouts so we don't leak across accounts.
  function trainerWorkIds(em) {
    var ids = { ds: {}, plan: {}, assign: {}, goal: {} };
    (getByEmail('fit_ds', em) || []).forEach(function (x) { if (x && x.id) ids.ds[x.id] = 1; });
    (getByEmail('fit_wplans', em) || []).forEach(function (x) { if (x && x.id) ids.plan[x.id] = 1; });
    (getByEmail('fit_wassign', em) || []).forEach(function (x) { if (x && x.id) ids.assign[x.id] = 1; });
    (getByEmail('fit_wgoals', em) || []).forEach(function (x) { if (x && x.id) ids.goal[x.id] = 1; });
    return ids;
  }
  function clientLinkedTrainers(em) {
    var out = [], tc = jget('fit_tclients', {});
    Object.keys(tc).forEach(function (te) {
      (tc[te] || []).forEach(function (c) {
        if (c && lc(c.email) === em) out.push({ te: lc(te), cid: c.id });
      });
    });
    return out;
  }
  function clientWorkPack(em) {
    var links = clientLinkedTrainers(em), o = { ds: {}, wsch: {}, wplans: {}, wassign: {}, wgoals: {}, dslog: {}, wlog: {}, wacomp: {}, wprog: {}, wprog_t: {} };
    var dsIds = {}, plIds = {}, asIds = {}, glIds = {};
    links.forEach(function (lk) {
      var ds = (getByEmail('fit_ds', lk.te) || []).filter(function (x) { return x && x.cid === lk.cid; });
      if (ds.length) { o.ds[lk.te] = ds; ds.forEach(function (x) { dsIds[x.id] = 1; }); }
      var ws = (getByEmail('fit_wsch', lk.te) || []).filter(function (x) { return x && x.cid === lk.cid; });
      if (ws.length) o.wsch[lk.te] = ws;
      var wp = (getByEmail('fit_wplans', lk.te) || []).filter(function (x) { return x && x.cid === lk.cid; });
      if (wp.length) { o.wplans[lk.te] = wp; wp.forEach(function (x) { plIds[x.id] = 1; }); }
      var wa = (getByEmail('fit_wassign', lk.te) || []).filter(function (x) { return x && x.cid === lk.cid; });
      if (wa.length) { o.wassign[lk.te] = wa; wa.forEach(function (x) { asIds[x.id] = 1; }); }
      var wg = (getByEmail('fit_wgoals', lk.te) || []).filter(function (x) { return x && x.cid === lk.cid; });
      if (wg.length) { o.wgoals[lk.te] = wg; wg.forEach(function (x) { glIds[x.id] = 1; }); }
    });
    var dsl = jget('fit_dslog', {}); Object.keys(dsIds).forEach(function (id) { if (dsl[id]) o.dslog[id] = dsl[id]; });
    var wl = jget('fit_wlog', {}); Object.keys(plIds).forEach(function (id) { if (wl[id]) o.wlog[id] = wl[id]; });
    var wac = jget('fit_wacomp', {}); Object.keys(asIds).forEach(function (id) { if (wac[id]) { var c = Object.assign({}, wac[id]); delete c.vids; o.wacomp[id] = c; } });
    var wp2 = jget('fit_wprog', {}), wpt = jget('fit_wprog_t', {});
    Object.keys(glIds).forEach(function (id) { if (wp2[id]) o.wprog[id] = wp2[id]; if (wpt[id]) o.wprog_t[id] = wpt[id]; });
    // Also preserve any standalone dslog entries if local link isn't hydrated yet
    return o;
  }
  function clientWorkUnpack(o) {
    if (!o || typeof o !== 'object') return false;
    var ch = false;
    var mergeArrMap = function (lsKey, map) {
      if (!map || typeof map !== 'object') return;
      var all = jget(lsKey, {}), mch = false;
      Object.keys(map).forEach(function (te) {
        var cur = Array.isArray(all[te]) ? all[te].slice() : [], byId = {};
        cur.forEach(function (x) { if (x && x.id) byId[x.id] = x; });
        (map[te] || []).forEach(function (x) {
          if (!x || !x.id) return;
          if (!byId[x.id] || canon(byId[x.id]) !== canon(x)) { byId[x.id] = x; mch = true; }
        });
        if (mch) all[te] = Object.keys(byId).map(function (k) { return byId[k]; });
      });
      if (mch) { jset(lsKey, all); ch = true; }
    };
    mergeArrMap('fit_ds', o.ds);
    mergeArrMap('fit_wsch', o.wsch);
    mergeArrMap('fit_wplans', o.wplans);
    mergeArrMap('fit_wassign', o.wassign);
    mergeArrMap('fit_wgoals', o.wgoals);
    if (unpackFullMap({ fit_dslog: o.dslog, fit_wlog: o.wlog, fit_wacomp: o.wacomp, fit_wprog: o.wprog, fit_wprog_t: o.wprog_t })) ch = true;
    return ch;
  }

  var NUT_KEYS = ['fit_nut', 'fit_nutg', 'fit_nutgh', 'fit_nutgmeta', 'fit_nutplan', 'fit_wat', 'fit_watg', 'fit_watrem', 'fit_watu', 'fit_sup', 'fit_hab'];
  var ACH_KEYS = ['fit_ach', 'fit_ach2', 'fit_awards'];
  var PREF_KEYS = ['fit_dsunit', 'fit_wunit', 'fit_mygoal', 'fit_tdee', 'fit_goalchg', 'fit_dsclr'];
  var ASSESS_KEYS = ['fit_comp2', 'fit_trk_comp', 'fit_trk_meas', 'fit_assess'];
  var TR_WORK_KEYS = ['fit_wsch', 'fit_ds', 'fit_wplans', 'fit_wassign', 'fit_wgoals', 'fit_treminders', 'fit_tsessions', 'fit_treports', 'fit_ttasks', 'fit_tplans', 'fit_wchk_req'];

  var SPECS = {
    avatar: {
      role: 'both',
      ls: ['fit_avatar', 'fit_tprofile'],
      read: function (em, role) {
        var img = getByEmail('fit_avatar', em);
        if (!img && role === 'trainer') {
          var tp = getByEmail('fit_tprofile', em);
          if (tp && typeof tp.photo === 'string' && /^data:image\//.test(tp.photo)) img = tp.photo;
        }
        return typeof img === 'string' && /^data:image\//.test(img) ? { img: img } : null;
      },
      write: function (em, role, d) {
        if (!d || typeof d.img !== 'string' || !/^data:image\//.test(d.img)) return false;
        var ch = putByEmail('fit_avatar', em, d.img);
        if (role === 'trainer') {
          var all = jget('fit_tprofile', {}), cur = all[em] || {};
          if (cur.photo !== d.img) { cur.photo = d.img; all[em] = cur; jset('fit_tprofile', all); ch = true; }
        }
        return ch;
      }
    },
    prefs: {
      role: 'both',
      ls: PREF_KEYS,
      read: function (em) { var p = packMap(PREF_KEYS, em); return hasVal(p) ? p : null; },
      write: function (em, role, d) { return unpackMap(d, em); }
    },
    ach: {
      role: 'both',
      ls: ACH_KEYS,
      read: function (em) { var p = packMap(ACH_KEYS, em); return hasVal(p) ? p : null; },
      write: function (em, role, d) { return unpackMap(d, em); }
    },
    nut_bak: {
      role: 'client',
      ls: NUT_KEYS,
      read: function (em) { var p = packMap(NUT_KEYS, em); return hasVal(p) ? p : null; },
      write: function (em, role, d) { return unpackMap(d, em); }
    },
    tbanner: {
      role: 'trainer',
      ls: ['fit_tbanner'],
      read: function (em) { var v = getByEmail('fit_tbanner', em); return v && typeof v === 'object' && (v.img || v.title || v.sub || v.show === false) ? v : null; },
      write: function (em, role, d) { return d && typeof d === 'object' ? putByEmail('fit_tbanner', em, d) : false; }
    },
    tprofile_full: {
      role: 'trainer',
      ls: ['fit_tprofile'],
      read: function (em) { var v = getByEmail('fit_tprofile', em); return hasVal(v) ? v : null; },
      write: function (em, role, d) {
        if (!d || typeof d !== 'object') return false;
        var all = jget('fit_tprofile', {}), cur = all[em] || {};
        var merged = Object.assign({}, cur, d);
        var ch = false;
        if (canon(cur) !== canon(merged)) { all[em] = merged; jset('fit_tprofile', all); ch = true; }
        if (d.photo && /^data:image\//.test(d.photo)) { if (putByEmail('fit_avatar', em, d.photo)) ch = true; }
        if (d.name) {
          var s = sess();
          if (s && lc(s.email) === em && s.name !== d.name) { s.name = d.name; jset('fit_session', s); ch = true; }
        }
        return ch;
      }
    },
    tsettings: {
      role: 'trainer',
      ls: ['fit_tsettings'],
      read: function (em) { var v = getByEmail('fit_tsettings', em); return hasVal(v) ? v : null; },
      write: function (em, role, d) { return d && typeof d === 'object' ? putByEmail('fit_tsettings', em, d) : false; }
    },
    dsset: {
      role: 'trainer',
      ls: ['fit_dsset'],
      read: function (em) { var v = getByEmail('fit_dsset', em); return hasVal(v) ? v : null; },
      write: function (em, role, d) { return d && typeof d === 'object' ? putByEmail('fit_dsset', em, d) : false; }
    },
    tclients: {
      role: 'trainer',
      ls: ['fit_tclients'],
      read: function (em) { var v = getByEmail('fit_tclients', em); return Array.isArray(v) && v.length ? { list: v } : null; },
      write: function (em, role, d) {
        if (!d || !Array.isArray(d.list)) return false;
        var all = jget('fit_tclients', {}), cur = Array.isArray(all[em]) ? all[em].slice() : [], byEmail = {}, ch = false;
        cur.forEach(function (c) { if (c && c.email) byEmail[lc(c.email)] = c; });
        d.list.forEach(function (c) {
          if (!c || !c.email) return;
          var ke = lc(c.email);
          if (!byEmail[ke]) { cur.push(c); byEmail[ke] = c; ch = true; }
        });
        if (ch) { all[em] = cur; jset('fit_tclients', all); }
        return ch;
      }
    },
    wlib: {
      role: 'trainer',
      ls: ['fit_wlib'],
      read: function (em) { var v = getByEmail('fit_wlib', em); return hasVal(v) ? v : null; },
      write: function (em, role, d) { return d && typeof d === 'object' ? putByEmail('fit_wlib', em, d) : false; }
    },
    wimg: {
      role: 'trainer',
      ls: ['fit_wimg'],
      read: function (em) { var v = getByEmail('fit_wimg', em); return hasVal(v) ? v : null; },
      write: function (em, role, d) { return d && typeof d === 'object' ? putByEmail('fit_wimg', em, d) : false; }
    },
    trainer_work: {
      role: 'trainer',
      ls: TR_WORK_KEYS,
      read: function (em) { var p = packMap(TR_WORK_KEYS, em); return hasVal(p) ? p : null; },
      write: function (em, role, d) { return unpackMap(d, em); }
    },
    tprog_bak: {
      role: 'trainer',
      ls: ['fit_tprog'],
      read: function (em) { var v = getByEmail('fit_tprog', em); return hasVal(v) ? v : null; },
      write: function (em, role, d) { return d && typeof d === 'object' ? putByEmail('fit_tprog', em, d) : false; }
    },
    tnotifs: {
      role: 'trainer',
      ls: ['fit_tnotifs'],
      read: function (em) { var v = getByEmail('fit_tnotifs', em); return Array.isArray(v) && v.length ? { list: v.slice(-250) } : null; },
      write: function (em, role, d) { return d && Array.isArray(d.list) ? putByEmail('fit_tnotifs', em, d.list) : false; }
    },
    basic: {
      role: 'client',
      ls: ['fit_profiles'],
      read: function (em) { var v = getByEmail('fit_profiles', em); return hasVal(v) ? v : null; },
      write: function (em, role, d) { return d && typeof d === 'object' ? putByEmail('fit_profiles', em, d) : false; }
    },
    life: {
      role: 'client',
      ls: ['fit_life'],
      read: function (em) { var v = getByEmail('fit_life', em); return hasVal(v) ? v : null; },
      write: function (em, role, d) { return d && typeof d === 'object' ? putByEmail('fit_life', em, d) : false; }
    },
    health: {
      role: 'client',
      ls: ['fit_health'],
      read: function (em) { var v = getByEmail('fit_health', em); return hasVal(v) ? v : null; },
      write: function (em, role, d) { return d && typeof d === 'object' ? putByEmail('fit_health', em, d) : false; }
    },
    goals: {
      role: 'client',
      ls: ['fit_goals'],
      read: function (em) { var v = getByEmail('fit_goals', em); return hasVal(v) ? v : null; },
      write: function (em, role, d) { return d && typeof d === 'object' ? putByEmail('fit_goals', em, d) : false; }
    },
    cset: {
      role: 'client',
      ls: ['fit_cset'],
      read: function (em) { var v = getByEmail('fit_cset', em); if (!hasVal(v)) return null; var c = Object.assign({}, v); delete c.soundFile; return c; },
      write: function (em, role, d) {
        if (!d || typeof d !== 'object') return false;
        var cur = getByEmail('fit_cset', em) || {};
        var merged = cur.soundFile ? Object.assign({}, d, { soundFile: cur.soundFile }) : Object.assign({}, d);
        return putByEmail('fit_cset', em, merged);
      }
    },
    wchk: {
      role: 'client',
      ls: ['fit_wchk'],
      read: function (em) { var v = getByEmail('fit_wchk', em); return Array.isArray(v) && v.length ? { list: v } : null; },
      write: function (em, role, d) { return d && Array.isArray(d.list) ? putByEmail('fit_wchk', em, d.list) : false; }
    },
    assess_bak: {
      role: 'client',
      ls: ASSESS_KEYS,
      read: function (em) { var p = packMap(ASSESS_KEYS, em); return hasVal(p) ? p : null; },
      write: function (em, role, d) { return unpackMap(d, em); }
    },
    log_bak: {
      role: 'client',
      ls: ['fit_log'],
      read: function (em) { var v = getByEmail('fit_log', em); return hasVal(v) ? v : null; },
      write: function (em, role, d) { return d && typeof d === 'object' ? putByEmail('fit_log', em, d) : false; }
    },
    wk_bak: {
      role: 'client',
      ls: ['fit_ds', 'fit_dslog', 'fit_wsch', 'fit_wplans', 'fit_wassign', 'fit_wacomp', 'fit_wlog', 'fit_wgoals', 'fit_wprog', 'fit_wprog_t'],
      read: function (em) { var p = clientWorkPack(em); return hasVal(p) ? p : null; },
      write: function (em, role, d) { return clientWorkUnpack(d); }
    }
  };

  // Reverse lookup: localStorage key -> list of state_keys affected.
  var LS_TO_KEYS = {};
  Object.keys(SPECS).forEach(function (sk) {
    SPECS[sk].ls.forEach(function (lk) {
      LS_TO_KEYS[lk] = LS_TO_KEYS[lk] || [];
      LS_TO_KEYS[lk].push(sk);
    });
  });

  // Sync metadata per Supabase user id.
  var metaKey = function (uid) { return 'ft_full_meta:' + uid; };
  var loadMeta = function (uid) { return jget(metaKey(uid), { hashes: {}, ts: {}, dirty: {}, dels: {} }); };
  var saveMeta = function (uid, m) { jset(metaKey(uid), m); };
  function allowed(sk, role) { var sp = SPECS[sk]; return sp && (sp.role === 'both' || sp.role === role); }

  var pulling = false, flushing = false, missingWarned = false, pushTimer = null, pendingKeys = {};

  async function pushOne(uid, em, role, sk, explicit) {
    if (!allowed(sk, role)) return { ok: true };
    var sp = SPECS[sk], payload = sp.read(em, role);
    if (!payload) return { ok: true };
    var sz = 0;
    try { sz = JSON.stringify(payload).length; } catch (e) { return { ok: false }; }
    if (sz > MAX_BYTES) {
      if (explicit) toast('Image or data is too large for cloud backup (over 2 MB). Try a smaller photo.', true);
      return { ok: false, tooBig: true };
    }
    var h = hash(payload), meta = loadMeta(uid);
    meta.hashes = meta.hashes || {}; meta.ts = meta.ts || {}; meta.dirty = meta.dirty || {}; meta.dels = meta.dels || {};
    if (!explicit && meta.hashes[sk] === h && !meta.dirty[sk]) return { ok: true, unchanged: true };
    var now = Date.now();
    meta.dirty[sk] = now;
    delete meta.dels[sk];
    saveMeta(uid, meta);

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { ok: false, offline: true };
    }
    try {
      var res = await API.rpc('save_my_app_state', { p_state_key: sk, p_payload: payload, p_client_ts: now });
      if (!res.ok || !res.json || res.json.ok === false) {
        if (isRpcMissing(res) && !missingWarned) {
          missingWarned = true;
          toast('Run phase23_full_cloud_persistence.sql in Supabase to enable full cloud backup & restore.', true);
        }
        return { ok: false, missing: isRpcMissing(res) };
      }
      var m2 = loadMeta(uid);
      m2.hashes = m2.hashes || {}; m2.ts = m2.ts || {}; m2.dirty = m2.dirty || {};
      m2.hashes[sk] = h;
      m2.ts[sk] = res.json.client_ts || now;
      if (m2.dirty[sk] <= now) delete m2.dirty[sk];
      saveMeta(uid, m2);
      return { ok: true };
    } catch (e) {
      return { ok: false, offline: true };
    }
  }

  async function deleteKey(sk) {
    var s = sess(), a = API.authGet();
    if (!s || !a || !a.uid || !SPECS[sk]) return { ok: false };
    var meta = loadMeta(a.uid);
    meta.hashes = meta.hashes || {}; meta.dirty = meta.dirty || {}; meta.dels = meta.dels || {};
    delete meta.hashes[sk];
    delete meta.dirty[sk];
    meta.dels[sk] = Date.now();
    saveMeta(a.uid, meta);
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, offline: true };
    try {
      var res = await API.rpc('delete_my_app_state', { p_state_key: sk });
      if (!res.ok || !res.json || res.json.ok === false) return { ok: false, missing: isRpcMissing(res) };
      var m2 = loadMeta(a.uid);
      if (m2.dels) { delete m2.dels[sk]; saveMeta(a.uid, m2); }
      return { ok: true };
    } catch (e) { return { ok: false, offline: true }; }
  }

  async function flushPending() {
    if (flushing) return;
    var s = sess(), a = API.authGet();
    if (!s || !a || !a.uid || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
    var em = emailOf(s), role = s.role === 'trainer' ? 'trainer' : 'client';
    var keys = Object.keys(pendingKeys); pendingKeys = {};
    var meta = loadMeta(a.uid);
    Object.keys(meta.dirty || {}).forEach(function (k) { if (keys.indexOf(k) < 0) keys.push(k); });
    var dels = Object.keys(meta.dels || {});
    if (!keys.length && !dels.length) return;
    flushing = true;
    try {
      for (var i = 0; i < dels.length; i++) await deleteKey(dels[i]);
      for (var j = 0; j < keys.length; j++) await pushOne(a.uid, em, role, keys[j], false);
    } finally { flushing = false; }
  }

  function schedulePush(sk) {
    var s = sess(), a = API.authGet();
    if (!s || !a || !a.uid) return;
    var role = s.role === 'trainer' ? 'trainer' : 'client';
    if (!allowed(sk, role)) return;
    pendingKeys[sk] = 1;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(flushPending, 250);
  }

  async function pull(opts) {
    if (pulling) return { ok: false, busy: true };
    var s = sess(), a = API.authGet();
    if (!s || !a || !a.uid) return { ok: false, error: 'not_signed_in' };
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, offline: true };
    var em = emailOf(s), role = s.role === 'trainer' ? 'trainer' : 'client';
    pulling = true;
    var changed = false;
    try {
      // Flush explicit deletions/offline edits first so we never resurrect a deleted banner/avatar.
      await flushPending();
      var r = await API.rpc('get_my_app_state');
      if (!r.ok || !r.json || r.json.ok === false) {
        if (isRpcMissing(r) && !missingWarned) {
          missingWarned = true;
          toast('Run phase23_full_cloud_persistence.sql in Supabase to enable full cloud backup & restore.', true);
        }
        return { ok: false, missing: isRpcMissing(r) };
      }
      var items = Array.isArray(r.json.items) ? r.json.items : [];
      var byKey = {};
      items.forEach(function (it) { if (it && it.state_key) byKey[it.state_key] = it; });
      var meta = loadMeta(a.uid);
      meta.hashes = meta.hashes || {}; meta.ts = meta.ts || {}; meta.dirty = meta.dirty || {}; meta.dels = meta.dels || {};

      var toPush = [];
      Object.keys(SPECS).forEach(function (sk) {
        if (!allowed(sk, role)) return;
        var sp = SPECS[sk], remote = byKey[sk], local = sp.read(em, role);
        var remoteTs = remote ? (remote.client_ts || (remote.updated_at ? Date.parse(remote.updated_at) : 0) || 0) : 0;
        var knownTs = +meta.ts[sk] || 0;
        var dirtyTs = +meta.dirty[sk] || 0;

        if (dirtyTs && local && (!remote || dirtyTs >= remoteTs)) {
          toPush.push(sk);
          return;
        }
        if (remote && hasVal(remote.payload)) {
          // Restore from cloud if local is empty (fresh device/reinstall/update), cloud is newer/equal, or never synced locally yet.
          var localEmpty = !hasVal(local);
          if (localEmpty || remoteTs >= knownTs || !knownTs) {
            if (sp.write(em, role, remote.payload)) changed = true;
            meta.hashes[sk] = hash(sp.read(em, role) || remote.payload);
            meta.ts[sk] = remoteTs || Date.now();
            delete meta.dirty[sk];
          }
        } else if (!remote && hasVal(local) && !meta.dels[sk]) {
          // One-time automatic backfill: local has real saved data not yet stored in cloud!
          toPush.push(sk);
        }
      });

      saveMeta(a.uid, meta);
      for (var i = 0; i < toPush.length; i++) {
        await pushOne(a.uid, em, role, toPush[i], false);
      }

      if (changed && !(opts && opts.noRender)) {
        try {
          var ae = document.activeElement;
          if (!(ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) && typeof render === 'function') render();
        } catch (e) { }
      }
      return { ok: true, changed: changed, count: items.length };
    } catch (e) {
      return { ok: false, offline: true };
    } finally { pulling = false; }
  }

  // Intercept every localStorage.setItem on tracked keys for immediate cloud backup.
  var origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k) {
    origSet.apply(this, arguments);
    if (!applying && this === window.localStorage && LS_TO_KEYS[k]) {
      var list = LS_TO_KEYS[k];
      for (var i = 0; i < list.length; i++) schedulePush(list[i]);
    }
  };

  window.addEventListener('online', function () { setTimeout(function () { pull({ noRender: false }); }, 600); });
  window.addEventListener('pagehide', function () { if (Object.keys(pendingKeys).length) flushPending(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { if (Object.keys(pendingKeys).length) flushPending(); }
    else { setTimeout(function () { pull({ noRender: false }); }, 400); }
  });

  window.FT_FULL_SYNC = {
    pull: pull,
    pushKey: function (sk) {
      var s = sess(), a = API.authGet();
      if (!s || !a || !a.uid) return Promise.resolve({ ok: false });
      return pushOne(a.uid, emailOf(s), s.role === 'trainer' ? 'trainer' : 'client', sk, true);
    },
    deleteKey: deleteKey,
    flush: flushPending
  };
})();
