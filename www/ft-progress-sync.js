// BT FitTrack v2.2.3: Permanent Historical Records & Permanent Trainer Review Status Sync.
// Backed by Supabase tables public.progress_records + public.progress_reviews (phase21_permanent_history_and_reviews.sql).
//
// Core guarantees:
//   - ONE latest entry per day per section (log, life, health, comp, meas, assess).
//   - Permanent retention in Supabase until explicitly deleted by the client.
//   - Permanent trainer review status keyed by (client_id, section, record_date) + submission_sig.
//     Same submission NEVER reverts to Pending across restarts, logout/login, or devices.
//   - Restores missing local history automatically on fresh logins / cache clears / device switches.
//   - Queues offline writes and flushes cleanly when back online without overwriting newer cloud entries.
(function () {
  'use strict';
  if (!window.FT_CLOUD_ON || !window.FT_CLOUD_API) return;
  var API = window.FT_CLOUD_API, lc = API.lc;

  var jget = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? (d === undefined ? {} : d) : v; } catch (e) { return d === undefined ? {} : d; } };
  var jset = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  var sess = function () { return jget('fit_session', null); };
  var todayK = function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  function canon(v) {
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    return '{' + Object.keys(v).filter(function (k) { return v[k] !== undefined; }).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
  }
  function sigOf(v) {
    var s = canon(v), a = 0x811c9dc5, b = 0x01000193 ^ s.length;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = Math.imul(b + c, 2246822519) >>> 0; }
    return 's' + a.toString(36) + b.toString(36) + s.length;
  }
  function isRpcMissing(res) {
    if (!res) return false;
    var s = JSON.stringify(res.json || '');
    return res.status === 404 || /PGRST202|Could not find the function|does not exist/i.test(s);
  }
  function toast(msg, bad) {
    if (window.FT_PROFILE_SYNC && window.FT_PROFILE_SYNC.toast) return window.FT_PROFILE_SYNC.toast(msg, bad);
    var el = document.getElementById('ft_ps_toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ft_ps_toast';
      el.style.cssText = 'position:fixed;left:50%;bottom:84px;transform:translateX(-50%);z-index:500;max-width:92%;padding:10px 14px;border-radius:12px;font-size:13px;font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,.28)';
      document.body.appendChild(el);
    }
    el.style.background = bad ? '#dc2626' : '#16a34a';
    el.style.color = '#fff';
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.style.display = 'none'; }, bad ? 4500 : 2500);
  }

  // Dedupe any array to one latest entry per date d (retains all distinct dates permanently).
  function onePerDay(list) {
    var byDate = {};
    (list || []).forEach(function (x) {
      if (!x || !x.d) return;
      var k = String(x.d).slice(0, 10);
      var prev = byDate[k];
      var xt = x.at || x.t || (typeof x.id === 'number' ? x.id : 0);
      var pt = prev ? (prev.at || prev.t || (typeof prev.id === 'number' ? prev.id : 0)) : -1;
      if (!prev || xt >= pt) byDate[k] = x;
    });
    return Object.keys(byDate).sort().map(function (k) { return byDate[k]; });
  }

  // Offline queue for progress saves & trainer reviews.
  var qKey = function (uid) { return 'ft_prog_q:' + uid; };
  var loadQ = function (uid) { return jget(qKey(uid), []); };
  var saveQ = function (uid, q) { jset(qKey(uid), (q || []).slice(-200)); };
  function enqueue(uid, item) {
    var q = loadQ(uid).filter(function (x) {
      return !(x.kind === item.kind && x.sec === item.sec && x.d === item.d && x.cid === item.cid);
    });
    q.push(item);
    saveQ(uid, q);
  }

  var clientUuidCache = {};
  async function resolveClientUuid(cEmail) {
    var em = lc(cEmail);
    if (!em) return null;
    if (clientUuidCache[em]) return clientUuidCache[em];
    var r = await API.rpc('get_my_client_uuid', { p_client_email: em });
    if (r.ok && typeof r.json === 'string' && r.json.length > 20) {
      clientUuidCache[em] = r.json;
      return r.json;
    }
    return null;
  }

  // Review lookup cache: revKey(sec, d) -> { sig, note, t, trainer_id }
  var revCacheKey = function (email) { return 'ft_prog_revs:' + lc(email); };
  function getStoredRevs(email) { return jget(revCacheKey(email), {}); }
  function putStoredRevs(email, revsArr) {
    var map = getStoredRevs(email), ch = false;
    (revsArr || []).forEach(function (v) {
      if (!v || !v.section || !v.record_date) return;
      var k = v.section + ':' + String(v.record_date).slice(0, 10);
      var rt = v.reviewed_at ? (Date.parse(v.reviewed_at) || Date.now()) : Date.now();
      var prev = map[k];
      if (!prev || prev.sig !== v.submission_sig || rt > (prev.t || 0)) {
        map[k] = { sig: v.submission_sig, note: v.note || '', t: rt, trainer_id: v.trainer_id || '' };
        ch = true;
      }
    });
    if (ch) jset(revCacheKey(email), map);
    return ch;
  }

  // Apply cloud permanent records into client's localStorage stores (preserving latest per date).
  function mergeClientStores(email, records) {
    if (!email || !Array.isArray(records) || !records.length) return false;
    var ch = false;
    var logsAll = jget('fit_log', {}), logs = logsAll[email] || {};
    var compAll = jget('fit_comp2', {}), comps = Array.isArray(compAll[email]) ? compAll[email].slice() : [];
    var measAll = jget('fit_trk_meas', {}), meass = Array.isArray(measAll[email]) ? measAll[email].slice() : [];
    var asAll = jget('fit_assess', {}), asses = Array.isArray(asAll[email]) ? asAll[email].slice() : [];
    var lifeAll = jget('fit_life', {}), life = lifeAll[email] || {};
    var healthAll = jget('fit_health', {}), health = healthAll[email] || {};
    var lifeDate = life._d || '', healthDate = health._d || '';
    var logCh = false, compCh = false, measCh = false, asCh = false, lifeCh = false, healthCh = false;

    records.forEach(function (row) {
      if (!row || !row.section || !row.record_date || !row.payload) return;
      var d = String(row.record_date).slice(0, 10);
      var p = row.payload || {};
      var rt = row.updated_at ? (Date.parse(row.updated_at) || 0) : 0;

      if (row.section === 'log') {
        var cur = logs[d];
        var ct = cur ? (cur.t || cur.updated || 0) : -1;
        if (!cur || rt >= ct) {
          var next = Object.assign({}, p, { t: Math.max(rt, p.t || 0) || Date.now() });
          if (JSON.stringify(cur || {}) !== JSON.stringify(next)) { logs[d] = next; logCh = true; }
        }
      } else if (row.section === 'comp') {
        if (!p.in && !p.res) return;
        var normC = Object.assign({}, p, { d: d, id: p.id || rt || Date.parse(d), at: p.at || rt || Date.parse(d) });
        var ci = -1; comps.some(function (x, i) { if (x && x.d === d) { ci = i; return true; } return false; });
        var ct2 = ci >= 0 ? (comps[ci].at || comps[ci].id || 0) : -1;
        if (ci < 0) { comps.push(normC); compCh = true; }
        else if ((normC.at || 0) >= ct2 && JSON.stringify(comps[ci]) !== JSON.stringify(normC)) { comps[ci] = normC; compCh = true; }
      } else if (row.section === 'meas') {
        var normM = Object.assign({}, p, { d: d, id: p.id || rt || Date.parse(d), t: p.t || rt || Date.parse(d) });
        var mi = -1; meass.some(function (x, i) { if (x && x.d === d) { mi = i; return true; } return false; });
        var mt2 = mi >= 0 ? (meass[mi].t || meass[mi].id || 0) : -1;
        if (mi < 0) { meass.push(normM); measCh = true; }
        else if ((normM.t || 0) >= mt2 && JSON.stringify(meass[mi]) !== JSON.stringify(normM)) { meass[mi] = normM; measCh = true; }
      } else if (row.section === 'assess') {
        var normA = Object.assign({}, p, { d: d, id: p.id || rt || Date.parse(d), at: p.at || rt || Date.parse(d) });
        var ai = -1; asses.some(function (x, i) { if (x && x.d === d) { ai = i; return true; } return false; });
        var at2 = ai >= 0 ? (asses[ai].at || asses[ai].id || 0) : -1;
        if (ai < 0) { asses.push(normA); asCh = true; }
        else if ((normA.at || 0) >= at2 && JSON.stringify(asses[ai]) !== JSON.stringify(normA)) { asses[ai] = normA; asCh = true; }
      } else if (row.section === 'life') {
        if ((!lifeDate || d >= lifeDate) && (!life.updated || rt >= life.updated)) {
          var nl = Object.assign({}, p, { _d: d, updated: rt || p.updated || Date.now() });
          if (JSON.stringify(life) !== JSON.stringify(nl)) { life = nl; lifeDate = d; lifeCh = true; }
        }
      } else if (row.section === 'health') {
        if ((!healthDate || d >= healthDate) && (!health.updated || rt >= health.updated)) {
          var nh = Object.assign({}, p, { _d: d, updated: rt || p.updated || Date.now() });
          if (JSON.stringify(health) !== JSON.stringify(nh)) { health = nh; healthDate = d; healthCh = true; }
        }
      }
    });

    if (logCh) { logsAll[email] = logs; jset('fit_log', logsAll); ch = true; }
    if (compCh) { compAll[email] = onePerDay(comps); jset('fit_comp2', compAll); ch = true; }
    if (measCh) { measAll[email] = onePerDay(meass); jset('fit_trk_meas', measAll); ch = true; }
    if (asCh) { asAll[email] = onePerDay(asses); jset('fit_assess', asAll); ch = true; }
    if (lifeCh) { lifeAll[email] = life; jset('fit_life', lifeAll); ch = true; }
    if (healthCh) { healthAll[email] = health; jset('fit_health', healthAll); ch = true; }
    return ch;
  }

  // Merge permanent review statuses into fit_tprog[te][cid] for both client & trainer views.
  function applyReviewsToTProg(te, cid, clientEmail) {
    if (!te || !cid || !clientEmail) return false;
    var map = getStoredRevs(clientEmail);
    var keys = Object.keys(map);
    if (!keys.length) return false;
    var tpAll = jget('fit_tprog', {});
    var rec = (tpAll[te] && tpAll[te][cid]) || null;
    if (!rec) return false;
    var ch = false;
    ['log', 'life', 'health', 'comp', 'meas', 'assess'].forEach(function (sec) {
      var arr = rec[sec];
      if (!Array.isArray(arr)) return;
      arr.forEach(function (it) {
        if (!it || !it.d || it.by !== 'client') return;
        var d = String(it.d).slice(0, 10);
        var rv = map[sec + ':' + d];
        if (!rv) return;
        var itemSig = sigOf(it.x || it.data || {});
        if (rv.sig === itemSig || (!it.rev && rv.sig && !rv.checked)) {
          if (rv.sig === itemSig) {
            if (!it.rev || it.rev.sig !== rv.sig || (it.rev.note || '') !== (rv.note || '')) {
              it.rev = { t: rv.t, note: rv.note || '', sig: rv.sig };
              ch = true;
            }
          }
        }
      });
    });
    if (ch) {
      tpAll[te][cid] = rec;
      jset('fit_tprog', tpAll);
    }
    return ch;
  }

  // Backfill any pre-existing local-only historical records into Supabase once so nothing is lost.
  var backfilled = {};
  async function backfillLocal(uid, email, existingRows) {
    var bk = 'ft_prog_bf:' + uid;
    if (backfilled[uid] || localStorage.getItem(bk) === '1') return;
    backfilled[uid] = true;
    var have = {};
    (existingRows || []).forEach(function (r) { if (r && r.section && r.record_date) have[r.section + ':' + String(r.record_date).slice(0, 10)] = 1; });
    var jobs = [];
    var push = function (sec, d, id, payload) { var k = sec + ':' + String(d).slice(0, 10); if (!have[k] && /^\d{4}-\d{2}-\d{2}$/.test(String(d).slice(0, 10))) jobs.push([sec, String(d).slice(0, 10), id, payload]); };
    var logs = (jget('fit_log', {}))[email] || {};
    Object.keys(logs).forEach(function (d) { push('log', d, 'd_log_' + d, logs[d]); });
    onePerDay((jget('fit_comp2', {}))[email] || []).forEach(function (r) { if (r && r.d) push('comp', r.d, 'd_comp_' + r.d, r); });
    onePerDay((jget('fit_trk_meas', {}))[email] || []).forEach(function (r) { if (r && r.d) push('meas', r.d, 'd_meas_' + r.d, r); });
    onePerDay((jget('fit_assess', {}))[email] || []).forEach(function (r) { if (r && r.d) push('assess', r.d, 'd_assess_' + r.d, r); });
    var lf = (jget('fit_life', {}))[email]; if (lf && Object.keys(lf).length) { var ld = lf._d || todayK(); push('life', ld, 'd_life_' + ld, lf); }
    var hl = (jget('fit_health', {}))[email]; if (hl && Object.keys(hl).length) { var hd = hl._d || todayK(); push('health', hd, 'd_health_' + hd, hl); }

    var okAll = true;
    for (var i = 0; i < jobs.length; i++) {
      var j = jobs[i];
      var r = await API.rpc('save_progress_record', {
        p_section: j[0],
        p_record_date: j[1],
        p_record_id: j[2],
        p_payload: j[3],
        p_submitted_at: null
      });
      if (!r.ok || !r.json || r.json.ok === false) { okAll = false; break; }
    }
    if (okAll) localStorage.setItem(bk, '1');
  }

  // Merge remote permanent records directly into trainer's fit_tprog[te][cid] for immediate display.
  function mergeTrainerTProg(te, cid, clientEmail, records, reviews) {
    if (!te || !cid || !clientEmail) return false;
    var tpAll = jget('fit_tprog', {});
    tpAll[te] = tpAll[te] || {};
    var rec = tpAll[te][cid] || {};
    ['log', 'life', 'health', 'comp', 'meas', 'assess', 'remarks', 'reqs'].forEach(function (k) { if (!Array.isArray(rec[k])) rec[k] = []; });
    var ch = false;
    var revMap = {};
    (reviews || []).forEach(function (v) {
      if (v && v.section && v.record_date) revMap[v.section + ':' + String(v.record_date).slice(0, 10)] = v;
    });

    (records || []).forEach(function (row) {
      if (!row || !row.section || !row.record_date || !row.payload) return;
      var sec = row.section, d = String(row.record_date).slice(0, 10), p = row.payload || {};
      var rt = row.updated_at ? (Date.parse(row.updated_at) || Date.now()) : Date.now();
      var item = null;
      if (p && Array.isArray(p.x) && p.data) {
        item = { id: 'd_' + sec + '_' + d, d: d, t: rt, by: 'client', data: p.data, x: p.x, src: 'cloud' };
      } else if (typeof window.tProgFormatOne === 'function') {
        item = window.tProgFormatOne(sec, d, p, rt);
      }
      if (!item || !item.x || !item.x.length) return;
      var isig = sigOf(item.x);
      var rv = revMap[sec + ':' + d];
      item.rev = (rv && rv.submission_sig === isig)
        ? { t: rv.reviewed_at ? (Date.parse(rv.reviewed_at) || rt) : rt, note: rv.note || '', sig: rv.submission_sig }
        : null;

      var arr = rec[sec];
      var idx = -1;
      arr.some(function (x, i) { if (x && String(x.d).slice(0, 10) === d) { idx = i; return true; } return false; });
      if (idx < 0) { arr.push(item); ch = true; }
      else {
        var cur = arr[idx];
        // Never lose a matching permanent review status or overwrite a newer local edit.
        var curSig = sigOf(cur.x || cur.data || {});
        if (rv && rv.submission_sig === curSig && (!cur.rev || cur.rev.sig !== rv.submission_sig)) {
          cur.rev = { t: rv.reviewed_at ? (Date.parse(rv.reviewed_at) || rt) : rt, note: rv.note || '', sig: rv.submission_sig };
          ch = true;
        }
        if (rt >= (cur.t || 0) && (curSig !== isig || (!cur.rev && item.rev))) {
          if (item.rev || curSig !== isig) {
            arr[idx] = item;
            ch = true;
          }
        }
      }
      arr.sort(function (a, b) { return String(a.d) < String(b.d) ? -1 : String(a.d) > String(b.d) ? 1 : (a.t || 0) - (b.t || 0); });
    });

    if (ch) { tpAll[te][cid] = rec; jset('fit_tprog', tpAll); }
    return ch;
  }

  var pullingMine = false;
  async function pullMine(opts) {
    if (pullingMine) return { ok: false, busy: true };
    var s = sess(), a = API.authGet();
    if (!s || !s.email || s.role === 'trainer' || !a || !a.uid) return { ok: false };
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, offline: true };
    pullingMine = true;
    try {
      await flushQueue();
      var r = await API.rpc('get_my_progress_records', { p_section: null });
      if (!r.ok || !r.json || r.json.ok === false) return { ok: false, missing: isRpcMissing(r) };
      var email = lc(s.email);
      var recs = r.json.records || [], revs = r.json.reviews || [];
      var rCh = mergeClientStores(email, recs);
      var vCh = putStoredRevs(email, revs);

      // Keep local fit_tprog review badges matched if client is linked to a trainer.
      var tcAll = jget('fit_tclients', {});
      Object.keys(tcAll).forEach(function (te) {
        (tcAll[te] || []).forEach(function (c) {
          if (c && lc(c.email) === email) {
            if (applyReviewsToTProg(te, c.id, email)) vCh = true;
          }
        });
      });

      // One-time backfill of any older local-only history not yet in Supabase so nothing is ever lost.
      await backfillLocal(a.uid, email, recs);

      if ((rCh || vCh) && !(opts && opts.noRender)) {
        try {
          var ae = document.activeElement;
          if (!(ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) && typeof render === 'function') render();
        } catch (e) { }
      }
      return { ok: true, changed: rCh || vCh };
    } catch (e) {
      return { ok: false, offline: true };
    } finally { pullingMine = false; }
  }

  var lastClientPull = {};
  async function pullClient(cid, cEmail, force) {
    var s = sess(), a = API.authGet();
    if (!s || s.role !== 'trainer' || !a || !a.uid || !cid || !cEmail) return { ok: false };
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, offline: true };
    var em = lc(cEmail), now = Date.now();
    if (!force && lastClientPull[em] && now - lastClientPull[em] < 12000) return { ok: true, cached: true };
    lastClientPull[em] = now;
    try {
      await flushQueue();
      var uid = await resolveClientUuid(em);
      if (!uid) return { ok: false };
      var r = await API.rpc('get_client_progress_records', { p_client_id: uid, p_section: null });
      if (!r.ok || !r.json || r.json.ok === false) return { ok: false, missing: isRpcMissing(r) };
      var revs = r.json.reviews || [];
      putStoredRevs(em, revs);
      var ch = mergeTrainerTProg(lc(s.email), cid, em, r.json.records || [], revs);
      if (ch) {
        try {
          var ae = document.activeElement;
          if (!(ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) && typeof window.__draw === 'function') window.__draw();
        } catch (e) { }
      }
      return { ok: true, changed: ch };
    } catch (e) {
      return { ok: false, offline: true };
    }
  }

  async function saveRecord(sec, d, recId, payload) {
    var s = sess(), a = API.authGet();
    if (!s || !s.email || !a || !a.uid || !sec || !d || !payload) return { ok: false };
    var dateStr = String(d).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return { ok: false };
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      enqueue(a.uid, { kind: 'rec', sec: sec, d: dateStr, recId: recId || ('d_' + sec + '_' + dateStr), payload: payload, t: Date.now() });
      toast('Offline — saved on this device, will sync to cloud when online.', true);
      return { ok: false, offline: true };
    }
    try {
      var r = await API.rpc('save_progress_record', {
        p_section: sec,
        p_record_date: dateStr,
        p_record_id: String(recId || ('d_' + sec + '_' + dateStr)),
        p_payload: payload,
        p_submitted_at: new Date().toISOString()
      });
      if (!r.ok || !r.json || r.json.ok === false) {
        if (!isRpcMissing(r)) {
          enqueue(a.uid, { kind: 'rec', sec: sec, d: dateStr, recId: recId || ('d_' + sec + '_' + dateStr), payload: payload, t: Date.now() });
          toast('Could not sync history to cloud — will retry when online.', true);
        } else {
          toast('Run phase21_permanent_history_and_reviews.sql in Supabase to enable permanent cloud history.', true);
        }
        return { ok: false, missing: isRpcMissing(r) };
      }
      return { ok: true };
    } catch (e) {
      enqueue(a.uid, { kind: 'rec', sec: sec, d: dateStr, recId: recId || ('d_' + sec + '_' + dateStr), payload: payload, t: Date.now() });
      toast('Offline — saved on this device, will sync when online.', true);
      return { ok: false, offline: true };
    }
  }

  async function deleteRecord(sec, d) {
    var s = sess(), a = API.authGet();
    if (!s || !s.email || !a || !a.uid || !sec || !d) return { ok: false };
    var dateStr = String(d).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return { ok: false };
    // Clear cached review locally so UI stays consistent.
    var rm = getStoredRevs(s.email), rk = sec + ':' + dateStr;
    if (rm[rk]) { delete rm[rk]; jset(revCacheKey(s.email), rm); }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      enqueue(a.uid, { kind: 'del', sec: sec, d: dateStr, t: Date.now() });
      return { ok: false, offline: true };
    }
    try {
      var r = await API.rpc('delete_progress_record', { p_section: sec, p_record_date: dateStr });
      if (!r.ok || !r.json || r.json.ok === false) {
        if (!isRpcMissing(r)) enqueue(a.uid, { kind: 'del', sec: sec, d: dateStr, t: Date.now() });
        return { ok: false, missing: isRpcMissing(r) };
      }
      return { ok: true };
    } catch (e) {
      enqueue(a.uid, { kind: 'del', sec: sec, d: dateStr, t: Date.now() });
      return { ok: false, offline: true };
    }
  }

  async function markReviewed(cEmail, sec, d, submissionSig, note) {
    var s = sess(), a = API.authGet();
    if (!s || s.role !== 'trainer' || !a || !a.uid) return { ok: false };
    var em = lc(cEmail), dateStr = String(d || '').slice(0, 10);
    if (!em || !sec || !dateStr || !submissionSig) return { ok: false };
    // Optimistically store review locally so UI never flickers back to Pending.
    putStoredRevs(em, [{ section: sec, record_date: dateStr, submission_sig: submissionSig, note: note || '', reviewed_at: new Date().toISOString(), trainer_id: a.uid }]);

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      enqueue(a.uid, { kind: 'rev', cid: em, sec: sec, d: dateStr, sig: submissionSig, note: note || '', t: Date.now() });
      toast('Offline — review saved locally, will sync to Supabase when online.', true);
      return { ok: false, offline: true };
    }
    try {
      var uid = await resolveClientUuid(em);
      if (!uid) {
        enqueue(a.uid, { kind: 'rev', cid: em, sec: sec, d: dateStr, sig: submissionSig, note: note || '', t: Date.now() });
        toast('Could not verify client connection for cloud review sync.', true);
        return { ok: false };
      }
      var r = await API.rpc('mark_progress_reviewed', {
        p_client_id: uid,
        p_section: sec,
        p_record_date: dateStr,
        p_submission_sig: submissionSig,
        p_note: note || ''
      });
      if (!r.ok || !r.json || r.json.ok === false) {
        if (isRpcMissing(r)) {
          toast('Run phase21_permanent_history_and_reviews.sql in Supabase to save permanent reviews.', true);
        } else {
          enqueue(a.uid, { kind: 'rev', cid: em, sec: sec, d: dateStr, sig: submissionSig, note: note || '', t: Date.now() });
          toast('Could not sync review status — will retry when online.', true);
        }
        return { ok: false, missing: isRpcMissing(r) };
      }
      return { ok: true, reviewed_at: r.json.reviewed_at };
    } catch (e) {
      enqueue(a.uid, { kind: 'rev', cid: em, sec: sec, d: dateStr, sig: submissionSig, note: note || '', t: Date.now() });
      toast('Offline — review will sync when online.', true);
      return { ok: false, offline: true };
    }
  }

  var flushing = false;
  async function flushQueue() {
    if (flushing) return;
    var a = API.authGet();
    if (!a || !a.uid || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
    var q = loadQ(a.uid);
    if (!q.length) return;
    flushing = true;
    var left = [];
    try {
      for (var i = 0; i < q.length; i++) {
        var it = q[i];
        if (it.kind === 'rec') {
          var r = await API.rpc('save_progress_record', {
            p_section: it.sec, p_record_date: it.d, p_record_id: it.recId, p_payload: it.payload, p_submitted_at: null
          });
          if (!r.ok || !r.json || r.json.ok === false) { if (!isRpcMissing(r)) left.push(it); }
        } else if (it.kind === 'del') {
          var rd = await API.rpc('delete_progress_record', { p_section: it.sec, p_record_date: it.d });
          if (!rd.ok || !rd.json || rd.json.ok === false) { if (!isRpcMissing(rd)) left.push(it); }
        } else if (it.kind === 'rev') {
          var uid = await resolveClientUuid(it.cid);
          if (!uid) { left.push(it); continue; }
          var r2 = await API.rpc('mark_progress_reviewed', {
            p_client_id: uid, p_section: it.sec, p_record_date: it.d, p_submission_sig: it.sig, p_note: it.note || ''
          });
          if (!r2.ok || !r2.json || r2.json.ok === false) { if (!isRpcMissing(r2)) left.push(it); }
        }
      }
      saveQ(a.uid, left);
    } finally { flushing = false; }
  }

  window.addEventListener('online', function () {
    setTimeout(function () {
      flushQueue();
      var s = sess();
      if (s && s.role !== 'trainer') pullMine();
    }, 1000);
  });

  window.FT_PROGRESS_SYNC = {
    pullMine: pullMine,
    pullClient: pullClient,
    saveRecord: saveRecord,
    deleteRecord: deleteRecord,
    markReviewed: markReviewed,
    flushQueue: flushQueue,
    onePerDay: onePerDay,
    sigOf: sigOf,
    getStoredRevs: getStoredRevs
  };
})();
