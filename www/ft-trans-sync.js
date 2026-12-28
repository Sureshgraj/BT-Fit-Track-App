// BT FitTrack: Client App Body Transformations permanent Supabase Storage + DB sync & native Android Save/Share.
// Backed by private bucket 'body-transformations' + table 'public.body_transformations' (phase22_body_transformations.sql).
// Keeps cropped Before/After photos, auto-saved Poster, months, measurements, units, and note across logout/login/devices.
(function () {
  'use strict';
  var BUCKET = 'body-transformations';
  var urlCache = {};
  var encPath = function (p) { return String(p || '').split('/').map(encodeURIComponent).join('/'); };
  var jget = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? (d === undefined ? {} : d) : v; } catch (e) { return d === undefined ? {} : d; } };
  var jset = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  var sess = function () { return jget('fit_session', null); };

  function capPlugins() {
    var C = window.Capacitor;
    if (!C || !C.Plugins) return { native: false, fs: null, share: null };
    var isNat = false;
    try { isNat = !!(C.isNativePlatform && C.isNativePlatform()); } catch (e) { }
    return { native: isNat, fs: C.Plugins.Filesystem || null, share: C.Plugins.Share || null };
  }

  function dataUrlToBlob(dataUrl) {
    var parts = String(dataUrl || '').split(',');
    if (parts.length < 2) return null;
    var mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/jpeg';
    var bin = atob(parts[1]), n = bin.length, u8 = new Uint8Array(n);
    for (var i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
    return new Blob([u8], { type: mime });
  }

  function blobToBase64(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onerror = rej;
      fr.onload = function () {
        var s = String(fr.result || '');
        var idx = s.indexOf(',');
        res(idx >= 0 ? s.slice(idx + 1) : s);
      };
      fr.readAsDataURL(blob);
    });
  }

  function isMissingBackend(res) {
    if (!res) return false;
    var s = JSON.stringify(res.json || '');
    return res.status === 404 || /does not exist|PGRST205|Bucket not found/i.test(s);
  }

  // ---------- Native Android & Web Save / Share Poster ----------
  async function savePosterBlob(blob, filename, mime) {
    var P = capPlugins();
    if (P.native && P.fs) {
      try {
        var b64 = await blobToBase64(blob);
        var relPath = 'BT FitTrack/' + filename;
        await P.fs.writeFile({
          path: relPath,
          data: b64,
          directory: 'DOCUMENTS',
          recursive: true
        });
        return 'Saved to Documents/' + relPath + ' ✓';
      } catch (e) {
        // Fallback to standard blob download if Filesystem fails.
      }
    }
    var a = document.createElement('a');
    var u = URL.createObjectURL(blob);
    a.href = u;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { try { URL.revokeObjectURL(u); } catch (e) { } }, 4000);
    return 'Saved ' + filename + ' ✓';
  }

  async function sharePosterBlob(blob, filename, mime, title) {
    var P = capPlugins();
    if (P.native && P.fs && P.share) {
      try {
        var b64 = await blobToBase64(blob);
        var cachePath = 'bt-posters/' + filename;
        var wr = await P.fs.writeFile({
          path: cachePath,
          data: b64,
          directory: 'CACHE',
          recursive: true
        });
        if (wr && wr.uri) {
          await P.share.share({
            title: title || 'BT FitTrack Transformation',
            text: 'My Body Transformation created with BT FitTrack',
            url: wr.uri,
            dialogTitle: 'Share Transformation Poster'
          });
          return 'Shared ✓';
        }
      } catch (e) {
        var msg = String((e && e.message) || e || '');
        if (/cancel/i.test(msg)) return 'Sharing cancelled.';
      }
    }
    try {
      var f = new File([blob], filename, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        await navigator.share({
          files: [f],
          title: title || 'BT FitTrack Transformation',
          text: 'My Body Transformation created with BT FitTrack'
        });
        return 'Shared ✓';
      }
    } catch (e2) {
      if (e2 && e2.name === 'AbortError') return 'Sharing cancelled.';
    }
    return await savePosterBlob(blob, filename, mime) + ' (direct share unavailable on this device)';
  }

  // ---------- Cloud Storage & DB helpers ----------
  function cloudReady() { return !!(window.FT_CLOUD_ON && window.FT_CLOUD_API); }
  function api() { return window.FT_CLOUD_API; }

  async function uploadDataUrl(uid, token, path, dataUrl) {
    var blob = dataUrlToBlob(dataUrl);
    if (!blob) return { ok: false, status: 400 };
    var API = api();
    var r = await fetch(API.URL + '/storage/v1/object/' + BUCKET + '/' + encPath(path), {
      method: 'POST',
      headers: {
        apikey: API.KEY,
        Authorization: 'Bearer ' + token,
        'Content-Type': blob.type || 'image/jpeg',
        'x-upsert': 'true'
      },
      body: blob
    });
    if (r.ok) delete urlCache[path];
    return { ok: r.ok, status: r.status };
  }

  async function deleteStorage(token, paths) {
    var API = api();
    for (var i = 0; i < (paths || []).length; i++) {
      var p = paths[i]; if (!p) continue;
      delete urlCache[p];
      try {
        await fetch(API.URL + '/storage/v1/object/' + BUCKET + '/' + encPath(p), {
          method: 'DELETE',
          headers: { apikey: API.KEY, Authorization: 'Bearer ' + token }
        });
      } catch (e) { }
    }
  }

  async function signUrl(path) {
    if (!cloudReady() || !path) return null;
    if (/^data:image\//.test(path)) return path;
    var hit = urlCache[path];
    if (hit && hit.exp > Date.now()) return hit.url;
    var API = api(), t = await API.token(); if (!t) return null;
    try {
      var r = await fetch(API.URL + '/storage/v1/object/sign/' + BUCKET + '/' + encPath(path), {
        method: 'POST',
        headers: { apikey: API.KEY, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' },
        body: JSON.stringify({ expiresIn: 3600 })
      });
      var j = await r.json().catch(function () { return null; });
      if (!r.ok || !j || !j.signedURL) return null;
      var url = API.URL + '/storage/v1' + j.signedURL;
      urlCache[path] = { url: url, exp: Date.now() + 3000000 };
      return url;
    } catch (e) { return null; }
  }

  async function saveCloud(rec, opts) {
    if (!cloudReady()) return { ok: false, offline: true };
    var API = api(), a = API.authGet();
    if (!a || !a.uid) return { ok: false, error: 'Please log in again to sync.' };
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { ok: false, offline: true, error: 'Offline — saved on this device only.' };
    }
    try {
      var t = await API.token(); if (!t) return { ok: false, error: 'Session expired. Please log in again.' };
      var bpPath = rec.beforePath || (a.uid + '/' + rec.id + '-before.jpg');
      var apPath = rec.afterPath || (a.uid + '/' + rec.id + '-after.jpg');
      var poPath = rec.posterPath || (a.uid + '/' + rec.id + '-poster.jpg');

      if (rec.bp && /^data:image\//.test(rec.bp) && (!opts || opts.uploadBefore !== false)) {
        var u1 = await uploadDataUrl(a.uid, t, bpPath, rec.bp);
        if (!u1.ok) return { ok: false, status: u1.status, error: u1.status === 404 || u1.status === 400 ? 'Run phase22_body_transformations.sql in Supabase to enable cloud photo storage.' : 'Could not upload before photo (HTTP ' + u1.status + ').' };
      }
      if (rec.ap && /^data:image\//.test(rec.ap) && (!opts || opts.uploadAfter !== false)) {
        var u2 = await uploadDataUrl(a.uid, t, apPath, rec.ap);
        if (!u2.ok) return { ok: false, status: u2.status, error: 'Could not upload after photo (HTTP ' + u2.status + ').' };
      }
      if (opts && opts.posterDataUrl && /^data:image\//.test(opts.posterDataUrl)) {
        await uploadDataUrl(a.uid, t, poPath, opts.posterDataUrl);
      }

      var mClean = Object.assign({}, rec.m || {});
      if (rec.tpl) mClean.__tpl = String(rec.tpl);
      var body = {
        user_id: a.uid,
        id: String(rec.id),
        client_name: String(rec.client || '').slice(0, 120),
        title: String(rec.title || '').slice(0, 160),
        before_month: String(rec.startYm || String(rec.start || '').slice(0, 7)),
        after_month: String(rec.endYm || String(rec.end || '').slice(0, 7)),
        weight_unit: rec.wunit === 'lbs' ? 'lbs' : 'kg',
        length_unit: rec.unit === 'in' ? 'in' : 'cm',
        measurements: mClean,
        note: String(rec.note || '').slice(0, 1000),
        before_path: bpPath,
        after_path: apPath,
        poster_path: (opts && opts.posterDataUrl) || rec.posterPath ? poPath : null,
        before_w: Math.round(+rec.bw || 0),
        before_h: Math.round(+rec.bh || 0),
        after_w: Math.round(+rec.aw || 0),
        after_h: Math.round(+rec.ah || 0),
        deleted: false,
        updated_at: new Date().toISOString()
      };
      var ins = await API.call('/rest/v1/body_transformations?on_conflict=user_id,id', 'POST', body, { Prefer: 'resolution=merge-duplicates,return=minimal' });
      if (!ins.ok) {
        return { ok: false, status: ins.status, error: isMissingBackend(ins) ? 'Run phase22_body_transformations.sql in Supabase to save transformations in the cloud.' : 'Could not save transformation to cloud (HTTP ' + ins.status + ').' };
      }
      return { ok: true, beforePath: bpPath, afterPath: apPath, posterPath: body.poster_path };
    } catch (e) {
      return { ok: false, offline: true, error: 'Could not reach Supabase. Saved on this device only.' };
    }
  }

  async function deleteCloud(rec) {
    if (!cloudReady() || !rec || !rec.id) return { ok: false };
    var API = api(), a = API.authGet();
    if (!a || !a.uid) return { ok: false };
    try {
      var t = await API.token();
      var r = await API.call('/rest/v1/body_transformations?user_id=eq.' + a.uid + '&id=eq.' + encodeURIComponent(rec.id), 'DELETE', undefined, { Prefer: 'return=minimal' });
      if (t) await deleteStorage(t, [rec.beforePath, rec.afterPath, rec.posterPath]);
      return { ok: r.ok };
    } catch (e) { return { ok: false }; }
  }

  var pulling = false;
  async function pullAll() {
    if (!cloudReady() || pulling) return { ok: false };
    var s = sess(), API = api(), a = API.authGet();
    if (!s || !s.email || s.role === 'trainer' || !a || !a.uid) return { ok: false };
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, offline: true };
    pulling = true;
    try {
      var r = await API.call('/rest/v1/body_transformations?select=*&user_id=eq.' + a.uid + '&deleted=eq.false&order=updated_at.desc&limit=200');
      if (!r.ok || !Array.isArray(r.json)) return { ok: false, missing: isMissingBackend(r) };
      var all = jget('fit_trans', {}), local = Array.isArray(all[s.email]) ? all[s.email].slice() : [];
      var byId = {};
      local.forEach(function (x) { if (x && x.id) byId[x.id] = x; });
      var ch = false;
      for (var i = 0; i < r.json.length; i++) {
        var row = r.json[i]; if (!row || !row.id) continue;
        var rt = row.updated_at ? (Date.parse(row.updated_at) || 0) : 0;
        var ex = byId[row.id];
        var bUrl = await signUrl(row.before_path);
        var aUrl = await signUrl(row.after_path);
        var pUrl = row.poster_path ? await signUrl(row.poster_path) : '';
        var startYm = row.before_month || '';
        var endYm = row.after_month || '';
        var mRaw = Object.assign({}, row.measurements || {});
        var tplId = mRaw.__tpl || (ex && ex.tpl) || 'orange_slash';
        delete mRaw.__tpl;
        var norm = {
          id: row.id,
          cid: String(row.client_name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'client',
          client: row.client_name || '',
          title: row.title || 'My Transformation',
          tpl: tplId,
          startYm: startYm,
          endYm: endYm,
          start: startYm ? startYm + '-01' : '',
          end: endYm ? endYm + '-01' : '',
          wunit: row.weight_unit === 'lbs' ? 'lbs' : 'kg',
          unit: row.length_unit === 'in' ? 'in' : 'cm',
          m: mRaw,
          note: row.note || '',
          bw: row.before_w || 0,
          bh: row.before_h || 0,
          aw: row.after_w || 0,
          ah: row.after_h || 0,
          beforePath: row.before_path || '',
          afterPath: row.after_path || '',
          posterPath: row.poster_path || '',
          bp: (ex && /^data:image\//.test(ex.bp || '') && (ex.updated || 0) >= rt) ? ex.bp : (bUrl || (ex && ex.bp) || ''),
          ap: (ex && /^data:image\//.test(ex.ap || '') && (ex.updated || 0) >= rt) ? ex.ap : (aUrl || (ex && ex.ap) || ''),
          poster: pUrl || (ex && ex.poster) || '',
          created: row.created_at ? (Date.parse(row.created_at) || rt) : rt,
          updated: rt
        };
        if (!ex || rt >= (ex.updated || 0) || !ex.beforePath || (pUrl && ex.poster !== pUrl)) {
          byId[row.id] = norm;
          ch = true;
        }
      }
      if (ch) {
        all[s.email] = Object.keys(byId).map(function (k) { return byId[k]; }).sort(function (a2, b2) { return (b2.created || 0) - (a2.created || 0); });
        // Store compact cloud copy if full base64 hits localStorage quota.
        if (!jset('fit_trans', all)) {
          all[s.email] = all[s.email].map(function (x) {
            var c = Object.assign({}, x);
            if (c.beforePath && /^data:/.test(c.bp || '')) c.bp = '';
            if (c.afterPath && /^data:/.test(c.ap || '')) c.ap = '';
            if (c.posterPath && /^data:/.test(c.poster || '')) c.poster = '';
            return c;
          });
          jset('fit_trans', all);
        }
      }
      return { ok: true, changed: ch, count: r.json.length };
    } catch (e) {
      return { ok: false, offline: true };
    } finally { pulling = false; }
  }

  window.FT_TRANS_SYNC = {
    savePosterBlob: savePosterBlob,
    sharePosterBlob: sharePosterBlob,
    saveCloud: saveCloud,
    deleteCloud: deleteCloud,
    pullAll: pullAll,
    signUrl: signUrl,
    cloudReady: cloudReady
  };
})();
