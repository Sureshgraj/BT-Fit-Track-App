// BT Fit Track: community feed shared between clients (step 3b): public posts, comments, likes and reports.
// Uses the tables the admin site moderates (posts, post_comments, post_likes, reports), so admin actions (remove, block) reach every phone.
// NOT shared (stay on the phone): photos/videos, stories, messages, follows/friends, groups, challenges, "friends only" posts, posts from private accounts.
// Other members appear under a made-up address (m123abc...@community.fittrack) + their display name: real e-mail addresses are never shared.
(function () {
  'use strict';
  if (!window.FT_CLOUD_ON || !window.FT_CLOUD_API || !window.FT_SYNC_UTIL) return;
  var API = window.FT_CLOUD_API, hash = window.FT_SYNC_UTIL.hash, lc = API.lc;
  var applying = false, running = false, again = false, timer = null, poll = null, wantRender = false, info = { last: null, error: null };
  var jget = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  function jset(k, v) { applying = true; try { localStorage.setItem(k, JSON.stringify(v)); } finally { applying = false; } }
  var session = function () { return jget('fit_session', null); };
  var uuid = function () { return (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return (Math.random() * 16 | 0).toString(16); })); };
  var isUuid = function (s) { return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s)); };
  var sKey = function (uid) { return 'ft_com_state:' + uid; };
  function loadState(uid) { var s = jget(sKey(uid), null) || {}; ['posts', 'comments', 'mylikes', 'reports', 'map', 'dir'].forEach(function (k) { s[k] = s[k] || {}; }); return s; }
  var saveState = function (uid, s) { try { localStorage.setItem(sKey(uid), JSON.stringify(s)); } catch (e) { } };
  var rev = function (map, v) { return Object.keys(map).filter(function (k) { return map[k] === v; })[0]; };

  var aliasOf = function (id) { return 'm' + id.replace(/-/g, '').slice(0, 12) + '@community.fittrack'; };
  function member(S, id, name) {   // make a member known to the app (name + @username), under the alias address
    var al = aliasOf(id), users = jget('fit_users', {}), prof = jget('fit_com_prof', {}), ch = false;
    S.dir[id] = { alias: al, name: name || (S.dir[id] || {}).name || 'Member' };
    if (!users[al] || users[al].name !== S.dir[id].name) { users[al] = Object.assign({}, users[al] || {}, { name: S.dir[id].name, role: 'client', pw: 'cloud' }); jset('fit_users', users); ch = true; }
    if (!prof[al] || !prof[al].user) { prof[al] = Object.assign({}, prof[al] || {}, { user: (S.dir[id].name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 12) || 'member') + id.slice(0, 4) }); jset('fit_com_prof', prof); }
    return ch;
  }
  var meta = function (p) { return { tag: p.tag || '', prog: p.prog || null, kind: p.kind || 'post', title: p.title || '', pin: p.pin || 0, shares: p.shares || 0, hasMedia: !!(p.media && p.media.length) }; };
  var postHash = function (p) { return hash({ c: p.text || '', m: meta(p) }); };

  async function flags() {
    var r = await API.call('/rest/v1/app_flags?select=key,value'); if (!r.ok) return false;
    var o = {}; (r.json || []).forEach(function (x) { if (typeof x.value === 'boolean') o[x.key] = x.value; });
    if (JSON.stringify(jget('fit_flags_remote', {})) === JSON.stringify(o)) return false; jset('fit_flags_remote', o); return true;
  }
  async function cycle() {
    if (running) { again = true; return; } running = true; info.error = null; var changed = false;
    try {
      var me = session(), a = API.authGet(); if (!me || !a) return;
      if (await flags()) changed = true;                                  // platform switches (e.g. community_enabled) for every account
      if (me.role === 'trainer') { if (changed) { wantRender = true; setTimeout(tryRender, 0); } return; }
      var myUid = a.uid, myEmail = lc(me.email), S = loadState(myUid), prof = jget('fit_com_prof', {}), myPriv = !!(prof[myEmail] && prof[myEmail].priv);
      // ---- 1. read everything visible to me ----
      var pr = await API.call('/rest/v1/posts?select=id,author_id,content,status,created_at,meta&group_id=is.null&order=created_at.desc&limit=100'); if (!pr.ok) throw new Error('posts ' + pr.status);
      var rp = pr.json || [], ids = rp.map(function (r) { return r.id; }), rc = [], rl = [];
      if (ids.length) {
        var inl = '(' + ids.join(',') + ')';
        var c1 = await API.call('/rest/v1/post_comments?select=id,post_id,author_id,content,status,created_at&status=eq.published&post_id=in.' + inl + '&order=created_at.asc&limit=1000'); if (!c1.ok) throw new Error('comments');
        var l1 = await API.call('/rest/v1/post_likes?select=post_id,user_id&post_id=in.' + inl + '&limit=5000'); if (!l1.ok) throw new Error('likes');
        rc = c1.json || []; rl = l1.json || [];
      }
      var need = {}; rp.concat(rc).forEach(function (r) { if (r.author_id && r.author_id !== myUid && !(S.dir[r.author_id] && S.dir[r.author_id].name !== 'Member')) need[r.author_id] = 1; }); rl.forEach(function (r) { if (r.user_id !== myUid && !S.dir[r.user_id]) need[r.user_id] = 1; });
      var nid = Object.keys(need);
      if (nid.length) { var dr = await API.call('/rest/v1/rpc/community_authors', 'POST', { p_ids: nid.slice(0, 300) }); var got = {}; if (dr.ok) (dr.json || []).forEach(function (x) { got[x.id] = x.full_name; }); nid.forEach(function (id) { if (member(S, id, got[id])) changed = true; }); }
      var emailOf = function (id) { if (id === myUid) return myEmail; if (!S.dir[id]) member(S, id, null); return S.dir[id].alias; };

      // ---- 2. remote -> this phone ----
      var L = jget('fit_com_posts', []), oldest = rp.length === 100 ? rp[rp.length - 1].created_at : null, seen = {};
      rp.forEach(function (r) {
        var lid = rev(S.map, r.id) || r.id; seen[r.id] = 1;
        var lp = L.filter(function (x) { return x.id === lid; })[0], mine = r.author_id === myUid;
        if (r.status === 'removed') { if (lp) { L = L.filter(function (x) { return x !== lp; }); changed = true; } delete S.posts[r.id]; return; }
        var m = r.meta || {}, want = { by: emailOf(r.author_id), t: Date.parse(r.created_at), text: r.content, tag: m.tag || '', kind: m.kind || 'post', title: m.title || '', pin: m.pin || 0, shares: m.shares || 0 }; if (m.prog) want.prog = m.prog;
        if (!lp) { lp = Object.assign({ id: lid, media: [], likes: [], comments: [] }, want); L.unshift(lp); changed = true; S.map[lid] = r.id; S.posts[r.id] = postHash(lp); return; }
        if (!mine && S.posts[r.id] !== hash({ c: r.content, m: Object.assign(meta(lp), { tag: want.tag, kind: want.kind, title: want.title, pin: want.pin, shares: want.shares, prog: want.prog || null }) })) { Object.keys(want).forEach(function (k) { lp[k] = want[k]; }); S.posts[r.id] = postHash(lp); changed = true; }
        else if (mine && S.posts[r.id] === undefined) S.posts[r.id] = hash({ c: r.content, m: Object.assign(meta(lp), { tag: m.tag || '', title: m.title || '', pin: m.pin || 0, shares: m.shares || 0, kind: m.kind || 'post', prog: m.prog || null }) });
        // likes: others come from the cloud, my own stays as I set it on this phone
        var likers = rl.filter(function (x) { return x.post_id === r.id; }).map(function (x) { return x.user_id; }), others = likers.filter(function (u) { return u !== myUid; }).map(emailOf), mineL = (lp.likes || []).indexOf(myEmail) >= 0;
        if (S.mylikes[r.id] === undefined) { S.mylikes[r.id] = likers.indexOf(myUid) >= 0; if (S.mylikes[r.id] !== mineL && !mineL) { mineL = S.mylikes[r.id]; } }
        var nl = others.concat(mineL ? [myEmail] : []); if (JSON.stringify((lp.likes || []).slice().sort()) !== JSON.stringify(nl.slice().sort())) { lp.likes = nl; changed = true; }
        // comments: others' come from the cloud; mine stay as written here
        var rcs = rc.filter(function (x) { return x.post_id === r.id; }), cur = lp.comments || [], next = [];
        rcs.forEach(function (c) { var cid = rev(S.map, c.id) || c.id, ex = cur.filter(function (x) { return x.id === cid; })[0];
          if (ex) { if (c.author_id !== myUid && ex.x !== c.content) { ex.x = c.content.slice(0, 300); changed = true; } if (S.comments[c.id] === undefined) S.comments[c.id] = hash({ x: ex.x }); next.push(ex); }
          else { S.map[cid] = c.id; var n = { id: cid, by: emailOf(c.author_id), t: Date.parse(c.created_at), x: c.content.slice(0, 300), rs: [] }; S.comments[c.id] = hash({ x: n.x }); next.push(n); changed = true; } });
        cur.forEach(function (x) { if (next.some(function (y) { return y.id === x.id; })) return; var cu = S.map[x.id]; if (cu && S.comments[cu] !== undefined && S.comments[cu] !== 'gone') { changed = true; return; } next.push(x); });   // gone from the cloud: drop; never uploaded yet: keep
        next.sort(function (p, q) { return (p.t || 0) - (q.t || 0); }); if (JSON.stringify(next.map(function (x) { return x.id; })) !== JSON.stringify(cur.map(function (x) { return x.id; }))) { lp.comments = next; changed = true; }
      });
      L = L.filter(function (p) { var u = S.map[p.id]; if (!u || seen[u]) return true; if (oldest && p.t && p.t < Date.parse(oldest)) return true; changed = true; delete S.posts[u]; return false; });   // deleted in the cloud (only checked inside the window we fetched)

      // ---- 3. this phone -> cloud ----
      var pushedPosts = [];
      for (var i = 0; i < L.length; i++) {
        var p = L[i]; if (p.by !== myEmail || p.g || (p.kind && p.kind !== 'post')) continue;
        var pub = p.aud !== 'friends' && !myPriv, u = S.map[p.id] || (isUuid(p.id) ? p.id : null);
        if (!pub) { if (u && S.posts[u] && S.posts[u] !== 'gone') { var d = await API.call('/rest/v1/posts?id=eq.' + u, 'DELETE', undefined, { Prefer: 'return=minimal' }); if (d.ok) { S.posts[u] = 'gone'; } } continue; }   // made private: take it down
        var h = postHash(p), r2;
        if (!u) { u = uuid(); r2 = await API.call('/rest/v1/posts', 'POST', { id: u, author_id: myUid, content: p.text || '', meta: meta(p) }, { Prefer: 'return=minimal' }); if (!r2.ok) { info.error = 'post ' + r2.status; continue; } S.map[p.id] = u; S.posts[u] = h; }
        else if (S.posts[u] === 'gone') continue;
        else if (S.posts[u] !== h) { r2 = await API.call('/rest/v1/posts?id=eq.' + u, 'PATCH', { content: p.text || '', meta: meta(p) }, { Prefer: 'return=minimal' }); if (!r2.ok) { info.error = 'post ' + r2.status; continue; } S.posts[u] = h; }
      }
      // my posts deleted on this phone
      for (var pu in S.posts) { if (S.posts[pu] === 'gone') continue; var lid2 = rev(S.map, pu); if (lid2 && !L.some(function (x) { return x.id === lid2; })) { var rm = rp.filter(function (x) { return x.id === pu && x.author_id === myUid; })[0]; if (rm) { var d2 = await API.call('/rest/v1/posts?id=eq.' + pu, 'DELETE', undefined, { Prefer: 'return=minimal' }); S.posts[pu] = d2.ok ? 'gone' : S.posts[pu]; } } }
      for (var j = 0; j < L.length; j++) {
        var q = L[j], pu2 = S.map[q.id] || (isUuid(q.id) ? q.id : null); if (!pu2 || S.posts[pu2] === undefined || S.posts[pu2] === 'gone') continue;
        // my like
        var liked = (q.likes || []).indexOf(myEmail) >= 0; if (S.mylikes[pu2] !== undefined && S.mylikes[pu2] !== liked) { var lr = liked ? await API.call('/rest/v1/post_likes?on_conflict=post_id,user_id', 'POST', { post_id: pu2, user_id: myUid }, { Prefer: 'resolution=ignore-duplicates,return=minimal' }) : await API.call('/rest/v1/post_likes?post_id=eq.' + pu2 + '&user_id=eq.' + myUid, 'DELETE', undefined, { Prefer: 'return=minimal' }); if (lr.ok) S.mylikes[pu2] = liked; else info.error = 'like ' + lr.status; }
        // my comments
        var cm = q.comments || [];
        for (var k = 0; k < cm.length; k++) { var c = cm[k]; if (c.by !== myEmail) continue; var cu = S.map[c.id] || (isUuid(c.id) ? c.id : null), ch2 = hash({ x: c.x });
          if (!cu) { cu = uuid(); var cr = await API.call('/rest/v1/post_comments', 'POST', { id: cu, post_id: pu2, author_id: myUid, content: String(c.x || '').slice(0, 2000) }, { Prefer: 'return=minimal' }); if (cr.ok) { S.map[c.id] = cu; S.comments[cu] = ch2; } else info.error = 'comment ' + cr.status; }
          else if (S.comments[cu] !== ch2 && S.comments[cu] !== 'gone') { var cr2 = await API.call('/rest/v1/post_comments?id=eq.' + cu, 'PATCH', { content: String(c.x || '').slice(0, 2000) }, { Prefer: 'return=minimal' }); if (cr2.ok) S.comments[cu] = ch2; } }
        for (var cu2 in S.comments) { var cl = rev(S.map, cu2); if (S.comments[cu2] === 'gone' || !cl || cm.some(function (x) { return x.id === cl; })) continue; var mine2 = rc.filter(function (x) { return x.id === cu2 && x.author_id === myUid && x.post_id === pu2; })[0]; if (mine2) { var dc = await API.call('/rest/v1/post_comments?id=eq.' + cu2, 'DELETE', undefined, { Prefer: 'return=minimal' }); if (dc.ok) S.comments[cu2] = 'gone'; } }
      }
      // reports I filed
      var reps = jget('fit_com_report', []);
      for (var n2 = 0; n2 < reps.length; n2++) {
        var rep = reps[n2]; if (rep.by !== myEmail || S.reports[rep.id]) continue; var row = null;
        if (rep.kind === 'post') { var tu = S.map[rep.target] || (isUuid(rep.target) ? rep.target : null); if (!tu) continue; var tp = rp.filter(function (x) { return x.id === tu; })[0]; row = { reporter_id: myUid, target_type: 'post', target_id: tu, reason: String(rep.why || '').slice(0, 300), details: rep.note ? String(rep.note).slice(0, 1000) : null, target_user_id: tp ? tp.author_id : null }; }
        else if (rep.kind === 'user') { var tid = rev(Object.keys(S.dir).reduce(function (o, k2) { o[k2] = S.dir[k2].alias; return o; }, {}), rep.target); if (!tid) continue; row = { reporter_id: myUid, target_type: 'user', target_id: tid, reason: String(rep.why || '').slice(0, 300), details: rep.note ? String(rep.note).slice(0, 1000) : null, target_user_id: tid }; }
        if (!row) continue; var rr = await API.call('/rest/v1/reports', 'POST', row, { Prefer: 'return=minimal' }); if (rr.ok) S.reports[rep.id] = true; else info.error = 'report ' + rr.status;
      }
      if (changed) { jset('fit_com_posts', L); }
      saveState(myUid, S); info.last = Date.now();
    } catch (e) { info.error = String(e && e.message || e); }
    finally { running = false; }
    if (changed) wantRender = true; tryRender();
    if (again) { again = false; setTimeout(cycle, 300); }
  }
  function tryRender() { if (!wantRender) return; var ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return; wantRender = false; try { if (typeof render === 'function') render(); } catch (e) { } }
  document.addEventListener('focusout', function () { setTimeout(tryRender, 400); });
  var origSet = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k) { origSet.apply(this, arguments); if (!applying && (k === 'fit_com_posts' || k === 'fit_com_report') && this === window.localStorage && poll) { clearTimeout(timer); timer = setTimeout(cycle, 1500); } };
  var s0 = window.FT_SYNC && window.FT_SYNC.start, t0 = window.FT_SYNC && window.FT_SYNC.stop;
  if (s0) window.FT_SYNC.start = function () { s0(); if (!poll) poll = setInterval(function () { if (!document.hidden) cycle(); }, 30000); cycle(); };
  if (t0) window.FT_SYNC.stop = function () { t0(); clearInterval(poll); poll = null; clearTimeout(timer); };
  window.FT_COMMUNITY = { now: async function () { for (var i = 0; running && i < 100; i++) await new Promise(function (r) { setTimeout(r, 100); }); clearTimeout(timer); return cycle(); }, status: function () { return Object.assign({}, info); } };
})();
