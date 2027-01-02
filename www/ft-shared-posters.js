// BT FitTrack v2.3.3: Shared Transformation Posters & Trainer Opinions.
// Privacy-first: ONLY posters/collages explicitly shared by the client are stored in public.shared_posters.
// Client's 4-angle private Photo Gallery NEVER leaves the client's device and NEVER appears in Trainer App.
// Social media / marketing permission is a separate toggle (default FALSE = View Only in Trainer App).
(function () {
  'use strict';

  var CACHE_KEY = 'fit_shared_posters';
  var REACTIONS = ['🔥 Amazing', '💪 Strong', '👏 Great progress', '⭐ Inspiring', '💯 Keep going'];
  var jget = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  var jset = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var lc = function (s) { return String(s || '').trim().toLowerCase(); };
  function sess() { return jget('fit_session', null); }
  function api() { return window.FT_CLOUD_ON && window.FT_CLOUD_API ? window.FT_CLOUD_API : null; }
  function isRpcMissing(res) {
    if (!res) return false;
    var s = JSON.stringify(res.json || '');
    return res.status === 404 || /PGRST202|Could not find the function|does not exist/i.test(s);
  }
  function toast(msg, bad) {
    if (window.FT_PROFILE_SYNC && window.FT_PROFILE_SYNC.toast) return window.FT_PROFILE_SYNC.toast(msg, bad);
    var el = document.getElementById('sp_toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'sp_toast';
      el.style.cssText = 'position:fixed;left:50%;bottom:88px;transform:translateX(-50%);z-index:9999;max-width:92%;padding:10px 16px;border-radius:999px;font-size:13px;font-weight:700;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.3)';
      document.body.appendChild(el);
    }
    el.style.background = bad ? '#dc2626' : '#16a34a';
    el.textContent = msg; el.style.display = 'block';
    clearTimeout(el._t); el._t = setTimeout(function () { el.style.display = 'none'; }, bad ? 3800 : 2400);
  }

  function listCached(ownerEmail) {
    var all = jget(CACHE_KEY, {});
    return Array.isArray(all[lc(ownerEmail)]) ? all[lc(ownerEmail)] : [];
  }
  function setCached(ownerEmail, items) {
    var all = jget(CACHE_KEY, {});
    all[lc(ownerEmail)] = Array.isArray(items) ? items : [];
    jset(CACHE_KEY, all);
  }
  function clientEmailByCid(te, cid) {
    var list = (jget('fit_tclients', {})[te]) || [];
    var c = list.filter(function (x) { return x && x.id === cid; })[0];
    return c && c.email ? lc(c.email) : '';
  }

  var pulling = false;
  async function pull(clientEmail) {
    var s = sess(), A = api();
    if (!s || !s.email || !A || !A.authGet()) return { ok: false, items: listCached(s && s.email) };
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, offline: true, items: listCached(s.email) };
    if (pulling) return { ok: false, busy: true, items: listCached(s.email) };
    pulling = true;
    try {
      var r = await A.rpc('list_shared_posters', { p_client_email: clientEmail ? lc(clientEmail) : null });
      if (!r.ok || !r.json || r.json.ok === false) {
        return { ok: false, missing: isRpcMissing(r), items: listCached(s.email) };
      }
      var items = Array.isArray(r.json.items) ? r.json.items : [];
      if (!clientEmail) {
        setCached(s.email, items);
      } else {
        var em = lc(clientEmail);
        var rest = listCached(s.email).filter(function (x) { return lc(x.client_email) !== em; });
        setCached(s.email, items.concat(rest).sort(function (a, b) { return String(b.created_at || '').localeCompare(String(a.created_at || '')); }));
      }
      if (s.role !== 'trainer' && window.tNfPoll) try { window.tNfPoll(); } catch (e) {}
      return { ok: true, items: items };
    } catch (e) {
      return { ok: false, offline: true, items: listCached(s.email) };
    } finally { pulling = false; }
  }

  async function share(obj) {
    var s = sess(), A = api();
    if (!s || !s.email) return { ok: false, error: 'Please log in first.' };
    if (!A || !A.authGet()) return { ok: false, error: 'Cloud sign-in required to share with trainer.' };
    if (!obj || !obj.imageData || !/^data:image\//.test(obj.imageData)) return { ok: false, error: 'Poster image is missing.' };
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, error: 'No internet connection. Connect to share with your trainer.' };
    try {
      var id = obj.id || ('sp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7));
      var r = await A.rpc('share_transformation_poster', {
        p_id: id,
        p_kind: obj.kind === 'collage' ? 'collage' : 'poster',
        p_title: obj.title || 'Body Transformation',
        p_start_date: obj.startDate || '',
        p_end_date: obj.endDate || '',
        p_duration: obj.duration || '',
        p_weight_change: obj.weightChange || '',
        p_template_id: obj.templateId || '',
        p_size_ratio: obj.sizeRatio || '4:5',
        p_image_data: obj.imageData,
        p_allow_social: !!obj.allowSocial
      });
      if (!r.ok || !r.json || r.json.ok === false) {
        if (isRpcMissing(r)) return { ok: false, error: 'Run phase24_shared_posters.sql in Supabase first to enable sharing.' };
        return { ok: false, error: (r.json && r.json.error) || ('Could not share poster (HTTP ' + r.status + ').') };
      }
      await pull();
      toast('Shared with your trainer for opinion ✓');
      return { ok: true, id: id };
    } catch (e) {
      return { ok: false, error: 'Could not reach server. Please check your connection.' };
    }
  }

  async function setSocial(id, allow) {
    var s = sess(), A = api();
    if (!s || !A || !A.authGet()) return { ok: false };
    try {
      var r = await A.rpc('set_poster_social_permission', { p_id: id, p_allow_social: !!allow });
      if (!r.ok || !r.json || r.json.ok === false) {
        toast((r.json && r.json.error) || 'Could not update permission.', true);
        return { ok: false };
      }
      var list = listCached(s.email).map(function (x) { return x.id === id ? Object.assign({}, x, { allow_social: !!allow }) : x; });
      setCached(s.email, list);
      toast(allow ? 'Social media posting allowed' : 'Set to View Only (no social media)');
      return { ok: true };
    } catch (e) { toast('Offline — could not update permission.', true); return { ok: false }; }
  }

  async function unshare(id) {
    var s = sess(), A = api();
    if (!s || !A || !A.authGet()) return { ok: false };
    try {
      var r = await A.rpc('unshare_transformation_poster', { p_id: id });
      if (!r.ok || !r.json || r.json.ok === false) {
        toast((r.json && r.json.error) || 'Could not unshare poster.', true);
        return { ok: false };
      }
      setCached(s.email, listCached(s.email).filter(function (x) { return x.id !== id; }));
      toast('Removed from Trainer App ✓');
      return { ok: true };
    } catch (e) { toast('Offline — could not unshare poster.', true); return { ok: false }; }
  }

  async function sendOpinion(id, reaction, comment) {
    var s = sess(), A = api();
    if (!s || s.role !== 'trainer' || !A || !A.authGet()) return { ok: false };
    if (!reaction && !String(comment || '').trim()) { toast('Add a reaction or comment first.', true); return { ok: false }; }
    try {
      var r = await A.rpc('submit_poster_opinion', { p_id: id, p_reaction: reaction || '', p_comment: String(comment || '').trim() });
      if (!r.ok || !r.json || r.json.ok === false) {
        toast((r.json && r.json.error) || 'Could not send opinion.', true);
        return { ok: false };
      }
      var list = listCached(s.email).map(function (x) {
        return x.id === id ? Object.assign({}, x, { trainer_reaction: reaction || '', trainer_comment: String(comment || '').trim(), opinion_at: r.json.opinion_at || new Date().toISOString() }) : x;
      });
      setCached(s.email, list);
      toast('Opinion sent to client ✓');
      return { ok: true };
    } catch (e) { toast('Offline — could not send opinion.', true); return { ok: false }; }
  }

  function downloadDataUrl(dataUrl, fname, shareMode) {
    try {
      var parts = dataUrl.split(','), mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/jpeg';
      var bin = atob(parts[1]), arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      var blob = new Blob([arr], { type: mime });
      var fileName = String(fname || 'transformation_poster').replace(/[^A-Za-z0-9_-]+/g, '_') + (mime === 'image/png' ? '.png' : '.jpg');
      if (shareMode && navigator.share && navigator.canShare) {
        var file = new File([blob], fileName, { type: mime });
        if (navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: fname || 'Transformation Poster' }).catch(function () {});
          return;
        }
      }
      var url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      toast('Downloaded ' + fileName + ' ✓');
    } catch (e) { toast('Could not download poster.', true); }
  }

  function openFullViewer(item, isTrainer) {
    var old = document.getElementById('sp_viewer'); if (old) old.remove();
    var ov = document.createElement('div');
    ov.id = 'sp_viewer'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.style.cssText = 'position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,.94);display:flex;flex-direction:column;justify-content:space-between;padding:16px 14px calc(18px + env(safe-area-inset-bottom,0px))';
    var canDl = !isTrainer || !!item.allow_social;
    ov.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;color:#fff"><div><b style="font-size:16px">' + esc(item.title || 'Transformation Poster') + '</b><div style="font-size:12px;color:rgba(255,255,255,.72)">' + esc([item.start_date, item.end_date].filter(Boolean).join(' – ')) + (item.duration ? ' · ' + esc(item.duration) : '') + '</div></div><button type="button" data-spv="close" aria-label="Close" style="width:38px;height:38px;margin:0;padding:0;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;font-size:18px;border:0">✕</button></div>' +
      '<div style="flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden;margin:10px 0"><img src="' + esc(item.image_data) + '" alt="' + esc(item.title) + '" style="max-width:100%;max-height:100%;object-fit:contain;border-radius:10px"></div>' +
      (isTrainer && !canDl ? '<div style="text-align:center;color:#fbbf24;font-size:12.5px;font-weight:700;margin-bottom:8px">🔒 View only — client has not allowed social media posting.</div>' : '') +
      '<div style="display:flex;gap:8px">' +
        '<button type="button" data-spv="dl" style="flex:1;margin:0;padding:12px;border-radius:12px;background:' + (canDl ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.07)') + ';color:' + (canDl ? '#fff' : 'rgba(255,255,255,.4)') + ';font-weight:700;border:0"' + (canDl ? '' : ' disabled') + '>↓ Download</button>' +
        '<button type="button" data-spv="sh" style="flex:1;margin:0;padding:12px;border-radius:12px;background:' + (canDl ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.07)') + ';color:' + (canDl ? '#fff' : 'rgba(255,255,255,.4)') + ';font-weight:700;border:0"' + (canDl ? '' : ' disabled') + '>↗ Share</button>' +
        '<button type="button" data-spv="close" style="flex:1;margin:0;padding:12px;border-radius:12px;background:#ff6a00;color:#fff;font-weight:700;border:0">Close</button>' +
      '</div>';
    ov.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('[data-spv]');
      if (!b) { if (ev.target === ov) ov.remove(); return; }
      var k = b.dataset.spv;
      if (k === 'close') { ov.remove(); return; }
      if (k === 'dl' && canDl) downloadDataUrl(item.image_data, item.title || 'poster', false);
      if (k === 'sh' && canDl) downloadDataUrl(item.image_data, item.title || 'poster', true);
    });
    document.body.appendChild(ov);
  }

  // ---------- Trainer UI: Client > Body Transformation > Shared Posters ONLY ----------
  var T_OPEN = {}, T_REACT = {}, T_PULLED = {};
  function trainerCard(cid) {
    var s = sess(); if (!s || s.role !== 'trainer') return '';
    var em = clientEmailByCid(s.email, cid);
    if (!em) return '';
    var now = Date.now();
    if (!T_PULLED[em] || now - T_PULLED[em] > 20000) {
      T_PULLED[em] = now;
      pull(em).then(function (res) {
        if (res && res.ok && window.__draw) {
          var ae = document.activeElement;
          if (!(ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))) window.__draw();
        }
      });
    }
    var items = listCached(s.email).filter(function (x) { return lc(x.client_email) === em; });
    var isOpen = !!T_OPEN[cid];
    var h = '<div class="tcard sp-tcard"><div class="tsec"><h3 style="margin:0">🖼️ Shared Posters</h3><button type="button" class="va" data-sp="tog:' + esc(cid) + '">' + (isOpen ? 'Hide' : (items.length ? items.length + ' shared ›' : 'Open ›')) + '</button></div>' +
      '<div style="font-size:12px;color:var(--muted);margin-top:4px">Only posters explicitly shared by this client appear here. Their private Photo Gallery is never visible.</div>';
    if (!isOpen) return h + '</div>';
    if (!items.length) return h + '<div class="tempty" style="padding:12px 0">No transformation posters shared yet.</div></div>';

    h += items.map(function (it) {
      var canDl = !!it.allow_social, rx = T_REACT[it.id] !== undefined ? T_REACT[it.id] : (it.trainer_reaction || '');
      return '<div class="sp-item">' +
        '<div class="sp-head"><div><b>' + esc(it.title || 'Body Transformation') + '</b><small>' + esc([it.start_date, it.end_date].filter(Boolean).join(' – ')) + (it.duration ? ' · ' + esc(it.duration) : '') + (it.weight_change ? ' · ' + esc(it.weight_change) : '') + '</small></div>' +
          '<span class="sp-perm ' + (canDl ? 'yes' : 'no') + '">' + (canDl ? '✓ Social allowed' : '🔒 View only') + '</span></div>' +
        '<button type="button" class="sp-imgb" data-sp="view:' + esc(it.id) + '"><img src="' + esc(it.image_data) + '" alt="' + esc(it.title) + '"></button>' +
        '<div class="sp-acts">' +
          '<button type="button" class="sp-ab" data-sp="dl:' + esc(it.id) + '"' + (canDl ? '' : ' disabled title="Client has not allowed social media posting"') + '>↓ Download</button>' +
          '<button type="button" class="sp-ab" data-sp="sh:' + esc(it.id) + '"' + (canDl ? '' : ' disabled title="Client has not allowed social media posting"') + '>↗ Share</button>' +
        '</div>' +
        (!canDl ? '<div class="sp-note">View only — social media / download permission is turned off by client.</div>' : '') +
        '<div class="sp-opbox"><div class="sp-oplbl">Your reaction &amp; opinion</div>' +
          '<div class="sp-reacts">' + REACTIONS.map(function (r) { return '<button type="button" class="sp-rb' + (rx === r ? ' on' : '') + '" data-sp="rx:' + esc(it.id) + ':' + esc(r) + '">' + esc(r) + '</button>'; }).join('') + '</div>' +
          '<textarea id="sp_c_' + esc(it.id) + '" rows="2" maxlength="1000" placeholder="Write your opinion or encouragement…">' + esc(it.trainer_comment || '') + '</textarea>' +
          '<button type="button" class="tbtn" style="margin-top:8px" data-sp="send:' + esc(it.id) + '">Send Opinion</button>' +
          (it.opinion_at ? '<div class="sp-sent">✓ Opinion sent ' + esc(new Date(it.opinion_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })) + '</div>' : '') +
        '</div></div>';
    }).join('') + '</div>';
    return h;
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-sp]'); if (!b) return;
    var s = sess(); if (!s || s.role !== 'trainer') return;
    var raw = b.dataset.sp, idx = raw.indexOf(':'), k = idx < 0 ? raw : raw.slice(0, idx), rest = idx < 0 ? '' : raw.slice(idx + 1);
    if (k === 'tog') { T_OPEN[rest] = !T_OPEN[rest]; if (window.__draw) window.__draw(); return; }
    if (k === 'rx') {
      var i2 = rest.indexOf(':'), pid = rest.slice(0, i2), rval = rest.slice(i2 + 1);
      T_REACT[pid] = T_REACT[pid] === rval ? '' : rval;
      if (window.__draw) window.__draw(); return;
    }
    var item = listCached(s.email).filter(function (x) { return x.id === rest; })[0];
    if (!item) return;
    if (k === 'view') { openFullViewer(item, true); return; }
    if (k === 'dl' && item.allow_social) { downloadDataUrl(item.image_data, item.title || 'poster', false); return; }
    if (k === 'sh' && item.allow_social) { downloadDataUrl(item.image_data, item.title || 'poster', true); return; }
    if (k === 'send') {
      var ta = document.getElementById('sp_c_' + item.id);
      var txt = ta ? ta.value.trim() : '';
      var react = T_REACT[item.id] !== undefined ? T_REACT[item.id] : (item.trainer_reaction || '');
      sendOpinion(item.id, react, txt).then(function (res) { if (res.ok && window.__draw) window.__draw(); });
    }
  });

  // Client notifications hook: notifies client whenever trainer sends an opinion on a shared poster.
  function clientNotes(u) {
    if (!u || u.role === 'trainer') return [];
    return listCached(u.email).filter(function (x) { return x && x.opinion_at; }).map(function (x) {
      return {
        key: 'spop:' + x.id + ':' + x.opinion_at,
        t: Date.parse(x.opinion_at) || Date.now(),
        title: 'Trainer opinion on poster',
        body: 'Your trainer gave opinion on your transformation poster' + (x.trainer_reaction ? ' (' + x.trainer_reaction + ')' : '') + (x.trainer_comment ? ': “' + x.trainer_comment.slice(0, 100) + '”' : '')
      };
    });
  }

  // ---------- styles ----------
  var st = document.createElement('style');
  st.textContent =
    '.sp-item{border:1px solid var(--line,#e5e7eb);border-radius:14px;padding:12px;margin-top:10px;background:var(--bg,#f8fafc)}' +
    '.sp-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:8px}.sp-head b{display:block;font-size:14.5px}.sp-head small{color:var(--muted,#666);font-size:12px}' +
    '.sp-perm{font-size:11px;font-weight:700;padding:3px 8px;border-radius:999px;white-space:nowrap}.sp-perm.yes{background:rgba(34,197,94,.16);color:#16a34a}.sp-perm.no{background:rgba(245,158,11,.18);color:#d97706}' +
    '#trainer .sp-imgb{display:block;width:100%;padding:0;margin:0;border:0;border-radius:12px;overflow:hidden;background:#111}.sp-imgb img{display:block;width:100%;max-height:360px;object-fit:contain}' +
    '.sp-acts{display:flex;gap:8px;margin-top:8px}#trainer .sp-ab{flex:1;margin:0;padding:9px 10px;border-radius:10px;background:var(--card,#fff);border:1px solid var(--line,#ddd);font-weight:700;font-size:13px}#trainer .sp-ab:disabled{opacity:.45;cursor:not-allowed}' +
    '.sp-note{font-size:11.5px;color:#d97706;font-weight:600;margin-top:6px}.sp-opbox{margin-top:10px;padding-top:10px;border-top:1px solid var(--line,#e5e7eb)}.sp-oplbl{font-size:12px;font-weight:700;color:var(--muted,#666);margin-bottom:6px}' +
    '.sp-reacts{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}#trainer .sp-rb{margin:0;padding:5px 10px;border-radius:999px;background:var(--card,#fff);border:1px solid var(--line,#ddd);font-size:12px;font-weight:600}#trainer .sp-rb.on{background:rgba(255,106,0,.14);border-color:#ff6a00;color:#ea580c}' +
    '.sp-opbox textarea{width:100%;box-sizing:border-box;border-radius:10px;border:1px solid var(--line,#ddd);padding:8px 10px;font-size:13px;background:var(--card,#fff);color:var(--text,#111)}.sp-sent{font-size:11.5px;color:#16a34a;font-weight:700;margin-top:6px}';
  document.head.appendChild(st);

  window.FT_SHARED_POSTERS = {
    pull: pull,
    share: share,
    setSocial: setSocial,
    unshare: unshare,
    sendOpinion: sendOpinion,
    listCached: listCached,
    openFullViewer: openFullViewer,
    clientNotes: clientNotes
  };
  window.tSharedPostersCard = trainerCard;
})();
