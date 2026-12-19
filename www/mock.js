/* PREVIEW ONLY: fakes the Supabase backend in this browser so the certificate flow can be tried without the real server.
   Open index.html?role=trainer  or  index.html?role=client   (add &reset=1 to start fresh). Data is kept in this browser's localStorage. */
(function () {
  var q = new URLSearchParams(location.search), role = q.get('role') || 'trainer', L = localStorage, J = function (k, d) { try { return JSON.parse(L.getItem(k)) || d; } catch (e) { return d; } };
  if (q.get('reset')) ['mock_rows', 'fit_tprofile', 'fit_users', 'fit_tclients', 'fit_session', 'ft_cloud_auth'].forEach(function (k) { L.removeItem(k); });
  var users = J('fit_users', {}); users['coach@demo.com'] = { name: 'Coach Demo', role: 'trainer', pw: 'cloud' }; users['client@demo.com'] = { name: 'Client Demo', role: 'client', pw: 'cloud' }; L.setItem('fit_users', JSON.stringify(users));
  var tc = J('fit_tclients', {}); if (!tc['coach@demo.com']) { tc['coach@demo.com'] = [{ id: 'c1', email: 'client@demo.com', name: 'Client Demo', logs: [], startW: 78, goalW: 70, w: 78 }]; L.setItem('fit_tclients', JSON.stringify(tc)); }
  var tp = J('fit_tprofile', null); if (!tp) { L.setItem('fit_tprofile', JSON.stringify({ 'coach@demo.com': { name: 'Coach Demo', certs: ['Old CPT (name only)'] } })); }
  var rows = J('mock_rows', null); if (!rows) { rows = [{ id: 'r0', trainer_id: 'uid-t', title: 'Legacy upload (old flow)', issuer: 'NASM', file_name: 'nasm.pdf', size_bytes: 183000, uploaded_at: '2026-11-02T08:00:00Z', storage_path: 'uid-t/1-nasm.pdf', mime_type: 'application/pdf' }]; L.setItem('mock_rows', JSON.stringify(rows)); }
  L.setItem('fit_session', JSON.stringify(role === 'client' ? { name: 'Client Demo', email: 'client@demo.com', role: 'client' } : { name: 'Coach Demo', email: 'coach@demo.com', role: 'trainer' }));
  L.setItem('ft_cloud_auth', JSON.stringify({ access: 'a', refresh: 'r', exp: Date.now() + 36e5, uid: role === 'client' ? 'uid-c' : 'uid-t', meta: {} }));
  var save = function () { L.setItem('mock_rows', JSON.stringify(rows)); }, seq = rows.length + 1, realFetch = window.fetch;
  window.fetch = function (url, o) {
    url = String(url); if (url.indexOf('supabase.co') < 0) return realFetch.apply(this, arguments);
    var m = (o && o.method) || 'GET', res = function (b, s) { return Promise.resolve(new Response(JSON.stringify(b), { status: s || 200, headers: { 'Content-Type': 'application/json' } })); };
    if (url.indexOf('/storage/v1/object/sign/') > -1) return res({ signedURL: '/object/sign/mock?token=1' });
    if (url.indexOf('/storage/v1/object/') > -1) return res({ Key: 'mock' });
    if (url.indexOf('trainer_certificates') > -1) {
      if (m === 'POST') { var b = JSON.parse(o.body), r = Object.assign({ id: 'r' + seq++, uploaded_at: new Date().toISOString() }, b); rows.push(r); save(); return res([r], 201); }
      if (m === 'DELETE') { var id = (url.match(/[?&]id=eq\.([^&]+)/) || [])[1], p = (url.match(/storage_path=eq\.([^&]+)/) || [])[1], gone = rows.filter(function (r) { return r.id === decodeURIComponent(id || '') || (p && r.storage_path === decodeURIComponent(p)); }); rows = rows.filter(function (r) { return gone.indexOf(r) < 0; }); save(); return res(gone); }
      return res(rows.slice().reverse());
    }
    if (url.indexOf('trainer_profiles') > -1 && m === 'GET') return res([{ status: 'pending', review_note: null, app_data: null }]);
    return res(m === 'GET' ? [] : null);
  };
  window.open = function () { alert('PREVIEW: a PDF would open here in the real app.'); };
  var ph = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220"><rect width="100%" height="100%" fill="#eef2ff"/><text x="160" y="105" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#3d6be8">Certificate image</text><text x="160" y="130" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#666">(preview placeholder)</text></svg>');
  new MutationObserver(function () { document.querySelectorAll('img[src*="/object/sign/"]').forEach(function (i) { i.src = ph; }); }).observe(document, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', function () { var d = document.createElement('div'); d.textContent = 'PREVIEW · ' + role + ' · mock backend'; d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999;font:11px sans-serif;text-align:center;background:#111;color:#fff;padding:2px;opacity:.8;pointer-events:none'; document.body.appendChild(d); });
})();
