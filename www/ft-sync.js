// BT Fit Track: shares plans, workouts, logs and check-ins between a client and their assigned trainer (step 2).
// Works on top of the app's existing localStorage data: each phone keeps working from its local copy, and this file
// copies changes to / from the Supabase table `shared_items` (see supabase/phase10_shared_data.sql for the access rules).
// Not shared yet: exercise VIDEOS (stored on the phone), photos, community, trainer profile/certificates.
(function () {
  'use strict';
  if (!window.FT_CLOUD_ON || !window.FT_CLOUD_API) return;
  var API = window.FT_CLOUD_API, lc = API.lc;
  var TRAINER_ONLY = { plan: 1, assign: 1, goals: 1, remind: 1, clientrec: 1, tprofile: 1, wsch: 1, ds: 1, dsset: 1, wimg: 1 };
  var CLIENT_ONLY = { cavatar: 1 };
  var ORDER = ['clientrec', 'tprofile', 'cavatar', 'dsset', 'wsch', 'ds', 'wimg', 'dslog', 'plan', 'assign', 'goals', 'remind', 'session', 'comp', 'wlog', 'wprog', 'wchk', 'prog'];
  var TRACKED = {}; ['fit_tclients', 'fit_wplans', 'fit_wassign', 'fit_wgoals', 'fit_treminders', 'fit_tsessions', 'fit_wacomp', 'fit_wlog', 'fit_wprog', 'fit_wprog_t', 'fit_wchk', 'fit_tprog', 'fit_tprofile', 'fit_avatar', 'fit_wsch', 'fit_ds', 'fit_dslog', 'fit_dsset', 'fit_wimg'].forEach(function (k) { TRACKED[k] = 1; });
  var MAXITEM = 200000, applying = false, running = false, again = false, timer = null, poll = null, wantRender = false, info = { last: null, error: null, skipped: 0, applied: 0, pushed: 0 };

  // ---------- small helpers ----------
  var jget = function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null') || {}; } catch (e) { return {}; } };
  function jset(k, v) { applying = true; try { localStorage.setItem(k, JSON.stringify(v)); } finally { applying = false; } }
  function canon(v) {
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    return '{' + Object.keys(v).filter(function (k) { return v[k] !== undefined; }).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
  }
  function hash(v) { var s = canon(v), a = 0x811c9dc5, b = 0x01000193 ^ s.length; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = Math.imul(b + c, 2246822519) >>> 0; } return a.toString(36) + b.toString(36) + s.length; }
  var idOf = function (x) { return x && (x.id != null ? String(x.id) : x.t != null ? String(x.t) : null); };
  function arrGet(key, te) { return (jget(key)[te] || []).slice(); }
  function arrSet(key, te, list) { var a = jget(key); a[te] = list; jset(key, a); }
  function upsertArr(key, te, id, data, del) {
    var l = arrGet(key, te), i = l.findIndex(function (x) { return idOf(x) === id; });
    if (del) { if (i >= 0) l.splice(i, 1); else return; } else if (i >= 0) l[i] = data; else l.push(data);
    arrSet(key, te, l);
  }
  var strip = function (o, drop) { var c = {}; Object.keys(o || {}).forEach(function (k) { if (drop.indexOf(k) < 0) c[k] = o[k]; }); return c; };

  // ---------- what each kind of shared data is, and how to read/write it locally ----------
  function listKind(key, pick) {
    return {
      read: function (c) { var m = {}; arrGet(key, c.te).forEach(function (x) { if (pick(x, c)) { var id = idOf(x); if (id) m[id] = x; } }); return m; },
      write: function (c, id, d, del) { upsertArr(key, c.te, id, d, del); }
    };
  }
  var cidIs = function (x, c) { return x.cid === c.cid(); };
  var KINDS = {
    clientrec: {
      read: function (c) { var r = arrGet('fit_tclients', c.te).filter(function (x) { return lc(x.email) === c.cEmail; })[0]; return r ? { rec: strip(r, ['cloud', 'cloudName', 'cloudGoal']) } : {}; },
      write: function (c, id, d, del) {
        if (del) return; var l = arrGet('fit_tclients', c.te), i = l.findIndex(function (x) { return lc(x.email) === c.cEmail; });
        var n = Object.assign({}, d);
        if (i >= 0) {
          if (l[i].cloud) n.cloud = true;
          if (l[i].cloudName) { n.cloudName = l[i].cloudName; n.name = l[i].cloudName; }
          if (l[i].cloudGoal) { n.cloudGoal = l[i].cloudGoal; n.goal = l[i].cloudGoal; }
          l[i] = n;
        } else { n.cloud = true; l.push(n); }
        arrSet('fit_tclients', c.te, l);
      }
    },
    tprofile: {   // the trainer's public profile as the client sees it (name, specialisations, experience, certifications, bio; photo only if small)
      read: function (c) { var p = jget('fit_tprofile')[c.te]; if (!p) return {}; var o = {}; ['name', 'specs', 'exp', 'qual', 'certs', 'gym', 'bio'].forEach(function (k) { if (p[k] !== undefined && p[k] !== '') o[k] = p[k]; }); if (Array.isArray(p.certItems)) o.certItems = p.certItems.map(function (x) { return { name: x.name, issuer: x.issuer || '', file: x.file || '', size: x.size || 0, date: x.date || '', path: x.path || '', mime: x.mime || '' }; }); if (p.photo && p.photo.length < 80000) o.photo = p.photo; return Object.keys(o).length ? { tp: o } : {}; },
      write: function (c, id, d, del) {
        if (del) return; var a = jget('fit_tprofile'); a[c.te] = Object.assign({}, a[c.te] || {}, d); jset('fit_tprofile', a);
        if (d.name) { var u = jget('fit_users'); if (u[c.te]) { u[c.te].name = d.name; jset('fit_users', u); } }
      }
    },
    cavatar: {  // client's profile picture (client -> trainer, compressed JPEG data URL)
      read: function (c) { var all = jget('fit_avatar'), p = all[c.cEmail]; if (!p) Object.keys(all).some(function (k) { if (lc(k) === c.cEmail) { p = all[k]; return true; } return false; }); return typeof p === 'string' && /^data:image\//.test(p) ? { av: { img: p } } : {}; },
      write: function (c, id, d, del) { var a = jget('fit_avatar'); if (del) { delete a[c.cEmail]; } else if (d && d.img) { a[c.cEmail] = d.img; } jset('fit_avatar', a); }
    },
    dsset: {  // trainer's Daily Workout display/feature settings
      read: function (c) { var p = jget('fit_dsset')[c.te]; return p && Object.keys(p).length ? { s: p } : {}; },
      write: function (c, id, d, del) { if (del) return; var a = jget('fit_dsset'); a[c.te] = d; jset('fit_dsset', a); }
    },
    wsch: listKind('fit_wsch', cidIs),   // V2 weekly schedules (trainer -> client)
    ds: listKind('fit_ds', cidIs),       // V2 date-wise daily workouts (trainer -> client)
    wimg: {   // V2 custom exercise photos referenced by this client's weekly schedules / daily workouts
      read: function (c) {
        var imgs = jget('fit_wimg')[c.te] || {}, m = {};
        var add = function (nm) { var k = String(nm || '').trim().toLowerCase(); if (k && k.length <= 200 && imgs[k]) m[k] = { img: imgs[k] }; };
        arrGet('fit_wsch', c.te).forEach(function (s) { if (s.cid !== c.cid()) return; (s.days || []).forEach(function (day) { (day || []).forEach(function (it) { add(it && it.name); }); }); });
        arrGet('fit_ds', c.te).forEach(function (s) { if (s.cid !== c.cid()) return; (s.items || []).forEach(function (it) { add(it && it.name); }); });
        return m;
      },
      write: function (c, id, d, del) { var a = jget('fit_wimg'); a[c.te] = a[c.te] || {}; if (del) delete a[c.te][id]; else if (d && d.img) a[c.te][id] = d.img; jset('fit_wimg', a); }
    },
    dslog: {  // V2 client workout logs for daily sessions (keyed by session id in fit_ds)
      read: function (c) { var m = {}, a = jget('fit_dslog'); Object.keys(KINDS.ds.read(c)).forEach(function (sid) { if (a[sid]) m[sid] = a[sid]; }); return m; },
      write: function (c, id, d, del) { var a = jget('fit_dslog'); if (del) delete a[id]; else a[id] = d; jset('fit_dslog', a); }
    },
    plan: listKind('fit_wplans', cidIs),
    assign: listKind('fit_wassign', cidIs),
    goals: listKind('fit_wgoals', cidIs),
    remind: listKind('fit_treminders', function (x, c) { return x.to === c.cid() || x.to === 'all'; }),
    session: listKind('fit_tsessions', cidIs),
    comp: {   // completion of each assigned workout. Video entries ("vids") live on the phone and are not shared yet.
      read: function (c) { var m = {}, a = jget('fit_wacomp'); Object.keys(KINDS.assign.read(c)).forEach(function (aid) { if (a[aid]) m[aid] = strip(a[aid], ['vids']); }); return m; },
      write: function (c, id, d, del) { var a = jget('fit_wacomp'); if (del) delete a[id]; else a[id] = Object.assign({}, d, { vids: (a[id] && a[id].vids) || {} }); jset('fit_wacomp', a); }
    },
    wlog: {   // a client's logged workouts: wlog[planId][sessionKey]
      read: function (c) { var m = {}, a = jget('fit_wlog'); Object.keys(KINDS.plan.read(c)).forEach(function (pid) { Object.keys(a[pid] || {}).forEach(function (k) { m[pid + '|' + k] = a[pid][k]; }); }); return m; },
      write: function (c, id, d, del) { var i = id.indexOf('|'), pid = id.slice(0, i), k = id.slice(i + 1), a = jget('fit_wlog'); a[pid] = a[pid] || {}; if (del) delete a[pid][k]; else a[pid][k] = d; jset('fit_wlog', a); }
    },
    wprog: {  // weekly-goal progress: wprog[goalId] and its timestamps wprog_t[goalId]
      read: function (c) { var m = {}, p = jget('fit_wprog'), t = jget('fit_wprog_t'); Object.keys(KINDS.goals.read(c)).forEach(function (gid) { if (p[gid] || t[gid]) m[gid] = { p: p[gid] || {}, t: t[gid] || {} }; }); return m; },
      write: function (c, id, d, del) { var p = jget('fit_wprog'), t = jget('fit_wprog_t'); if (del) { delete p[id]; delete t[id]; } else { p[id] = d.p || {}; t[id] = d.t || {}; } jset('fit_wprog', p); jset('fit_wprog_t', t); }
    },
    wchk: {   // the client's check-ins (weight, measurements...), keyed by the client's email
      read: function (c) { var m = {}; arrGet('fit_wchk', c.cEmail).forEach(function (x) { var id = idOf(x); if (id) m[id] = x; }); return m; },
      write: function (c, id, d, del) { upsertArr('fit_wchk', c.cEmail, id, d, del); }
    },
    prog: {   // the shared progress record: logs, comparisons, measurements, remarks and requests, one item each
      read: function (c) { var m = {}, r = (jget('fit_tprog')[c.te] || {})[c.cid()] || {}; Object.keys(r).forEach(function (s) { if (Array.isArray(r[s])) r[s].forEach(function (x) { var id = idOf(x); if (id) m[s + ':' + id] = Object.assign({ _s: s }, x); }); }); return m; },
      write: function (c, id, d, del) {
        var a = jget('fit_tprog'), cid = c.cid(); a[c.te] = a[c.te] || {}; var r = a[c.te][cid] = a[c.te][cid] || {}, s = id.slice(0, id.indexOf(':')), iid = id.slice(id.indexOf(':') + 1);
        r[s] = Array.isArray(r[s]) ? r[s] : []; var i = r[s].findIndex(function (x) { return idOf(x) === iid; });
        if (del) { if (i >= 0) r[s].splice(i, 1); }
        else {
          var n = strip(d, ['_s']);
          if (s === 'tseen' && i >= 0) {
            var prev = r[s][i] || {}, curItems = Object.assign({}, prev.items || {}, n.items || {});
            var pD = String(prev.maxD || ''), nD = String(n.maxD || '');
            r[s][i] = { id: iid, t: Math.max(prev.t || 0, n.t || 0), maxD: nD > pD ? nD : pD, items: curItems };
          } else if (i >= 0 && r[s][i] && r[s][i].rev && !n.rev && canon(r[s][i].x || r[s][i].data || {}) === canon(n.x || n.data || {})) {
            n.rev = r[s][i].rev;
            r[s][i] = n;
          } else if (i >= 0) r[s][i] = n;
          else r[s].push(n);
          if (s !== 'tseen') r[s].sort(function (x, y) { var dx = String(x.d || ''), dy = String(y.d || ''); return dx < dy ? -1 : dx > dy ? 1 : (x.t || 0) - (y.t || 0); });
        }
        jset('fit_tprog', a);
      }
    }
  };

  // ---------- sync state ----------
  var sKey = function (uid) { return 'ft_sync_state:' + uid; };
  var loadState = function (uid) { try { return JSON.parse(localStorage.getItem(sKey(uid)) || 'null') || { cursor: null, pairs: {} }; } catch (e) { return { cursor: null, pairs: {} }; } };
  var saveState = function (uid, s) { try { localStorage.setItem(sKey(uid), JSON.stringify(s)); } catch (e) { } };
  function session() { try { return JSON.parse(localStorage.getItem('fit_session') || 'null'); } catch (e) { return null; } }

  async function getPairs(role, uid, me) {
    if (role === 'client') {
      var r = await API.rpc('my_trainer'); if (!r.ok) throw new Error('pairs');
      return (r.json || []).map(function (t) { return { clientId: uid, trainerId: t.trainer_id, te: lc(t.email), cEmail: lc(me.email) }; });
    }
    var r2 = await API.rpc('my_clients'); if (!r2.ok) throw new Error('pairs');
    return (r2.json || []).map(function (c) { return { clientId: c.client_id, trainerId: uid, te: lc(me.email), cEmail: lc(c.email) }; });
  }
  async function pull(cursor) {
    var rows = [], cur = cursor;
    for (var n = 0; n < 50; n++) {
      var r = await API.call('/rest/v1/shared_items?select=client_id,trainer_id,kind,item_id,data,deleted,updated_at&order=updated_at.asc&limit=1000' + (cur ? '&updated_at=gte.' + encodeURIComponent(cur) : ''));
      if (!r.ok) throw new Error('pull'); rows = rows.concat(r.json || []); if ((r.json || []).length < 1000) break; cur = r.json[r.json.length - 1].updated_at;
    }
    return rows;
  }
  async function pullPair(p) {
    var r = await API.call('/rest/v1/shared_items?select=client_id,trainer_id,kind,item_id,data,deleted,updated_at&client_id=eq.' + p.clientId + '&trainer_id=eq.' + p.trainerId + '&limit=5000');
    if (!r.ok) throw new Error('pull'); return r.json || [];
  }

  var tokenOf = function (m, id) { return m[id] === undefined ? 'deleted' : hash(m[id]); };

  async function cycle() {
    if (running) { again = true; return; }
    running = true; var changed = false; info.error = null;
    try {
      var me = session(), a = API.authGet(); if (!me || !a) return;
      var role = me.role === 'trainer' ? 'trainer' : 'client', st = loadState(a.uid), pairs = await getPairs(role, a.uid, me);
      var fresh = pairs.filter(function (p) { return !st.pairs[p.trainerId + '|' + p.clientId]; });
      var rows = await pull(st.cursor), extra = [];
      for (var f = 0; f < fresh.length; f++) extra = extra.concat(await pullPair(fresh[f]));
      var maxT = st.cursor;
      rows.forEach(function (r) { if (!maxT || r.updated_at > maxT) maxT = r.updated_at; });
      for (var pi = 0; pi < pairs.length; pi++) {
        var p = pairs[pi], pk = p.trainerId + '|' + p.clientId, ps = st.pairs[pk] = st.pairs[pk] || {};
        var mine = rows.concat(extra).filter(function (r) { return r.client_id === p.clientId && r.trainer_id === p.trainerId; });
        var ctx = { te: p.te, cEmail: p.cEmail, cid: function () { var r = arrGet('fit_tclients', p.te).filter(function (x) { return lc(x.email) === p.cEmail; })[0]; return r ? r.id : null; } };
        var out = [];
        for (var ki = 0; ki < ORDER.length; ki++) {
          var kn = ORDER[ki], K = KINDS[kn], can = (role === 'trainer' && !CLIENT_ONLY[kn]) || (role === 'client' && !TRAINER_ONLY[kn]), S = ps[kn] = ps[kn] || {};
          if (!ctx.cid() && kn !== 'clientrec') continue;
          var L = K.read(ctx);
          mine.filter(function (r) { return r.kind === kn; }).forEach(function (r) {   // 1. changes made on the other phone
            var H = r.deleted ? 'deleted' : hash(r.data), have = S[r.item_id] === undefined ? 'deleted' : S[r.item_id];
            if (have === H) return;
            if (tokenOf(L, r.item_id) === have || !can) { K.write(ctx, r.item_id, r.deleted ? null : r.data, !!r.deleted); S[r.item_id] = H; changed = true; info.applied++; }
          });
          if (kn === 'clientrec' && role === 'client') continue;     // never pushed from the client's phone
          L = K.read(ctx);
          if (can) {                                                  // 2. changes made on this phone
            Object.keys(L).forEach(function (id) {
              var h = hash(L[id]); if (S[id] === h) return;
              if (canon(L[id]).length > MAXITEM) { info.skipped++; return; }
              out.push({ client_id: p.clientId, trainer_id: p.trainerId, kind: kn, item_id: id, data: L[id], deleted: false, _h: h });
            });
            Object.keys(S).forEach(function (id) { if (L[id] === undefined && S[id] !== 'deleted') out.push({ client_id: p.clientId, trainer_id: p.trainerId, kind: kn, item_id: id, data: {}, deleted: true, _h: 'deleted' }); });
          }
        }
        for (var o = 0; o < out.length; o += 100) {
          var chunk = out.slice(o, o + 100), r2 = await API.call('/rest/v1/shared_items?on_conflict=client_id,trainer_id,kind,item_id', 'POST',
            chunk.map(function (x) { return { client_id: x.client_id, trainer_id: x.trainer_id, kind: x.kind, item_id: x.item_id, data: x.data, deleted: x.deleted }; }), { Prefer: 'resolution=merge-duplicates,return=minimal' });
          if (!r2.ok) { info.error = 'push ' + r2.status; break; }
          chunk.forEach(function (x) { ps[x.kind][x.item_id] = x._h; info.pushed++; });
        }
      }
      if (maxT) { var d = new Date(maxT); d.setSeconds(d.getSeconds() - 5); st.cursor = d.toISOString(); }   // small overlap: rows that committed late are still picked up
      saveState(a.uid, st); info.last = Date.now();
    } catch (e) { info.error = String(e && e.message || e); }
    finally { running = false; }
    if (changed) wantRender = true;
    tryRender();
    if (again) { again = false; setTimeout(cycle, 300); }
  }
  // Redraw the screens after remote changes, but never while someone is typing.
  function tryRender() {
    if (!wantRender) return; var ae = document.activeElement;
    if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return;
    wantRender = false; try { if (typeof render === 'function') render(); } catch (e) { }
  }
  document.addEventListener('focusout', function () { setTimeout(tryRender, 400); });

  // Push immediately after the app changes any shared key (short 350ms debounce to coalesce multi-field saves).
  var origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    origSet.apply(this, arguments);
    if (!applying && TRACKED[k] && this === window.localStorage && poll) { clearTimeout(timer); timer = setTimeout(cycle, 350); }
  };
  window.addEventListener('pagehide', function () { if (poll && timer) { clearTimeout(timer); timer = null; cycle(); } });
  window.addEventListener('online', function () { if (poll) setTimeout(cycle, 500); });

  window.FT_SYNC_UTIL = { hash: hash, canon: canon };
  window.FT_SYNC = {
    start: function () { if (poll) return; poll = setInterval(function () { if (!document.hidden) cycle(); }, 20000); document.addEventListener('visibilitychange', onVis); cycle(); },
    stop: function () { clearInterval(poll); poll = null; clearTimeout(timer); document.removeEventListener('visibilitychange', onVis); },
    now: async function () { for (var i = 0; running && i < 100; i++) await new Promise(function (r) { setTimeout(r, 100); }); clearTimeout(timer); return cycle(); },
    status: function () { return Object.assign({}, info); }
  };
  function onVis() { if (!document.hidden) cycle(); }
})();
