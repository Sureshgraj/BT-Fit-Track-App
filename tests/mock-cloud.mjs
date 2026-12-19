// Tiny fake of the parts of Supabase the app uses (auth + a few tables + 3 RPCs) with the same rules as supabase/phase9_app_access.sql. Test use only.
import { createServer } from 'node:http';
export function mockCloud(port, { confirm = false } = {}) {
  const items = new Map(); let ts = Date.now(); const stamp = () => new Date(ts += 1 + Math.floor(Math.random() * 3)).toISOString();
  const users = new Map(), profiles = new Map(), trainers = new Map(), links = []; let n = 0; const down = { v: false };
  const id = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
  const byEmail = (e) => [...users.values()].find(u => u.email === e);
  const send = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' }); res.end(body === undefined ? '' : JSON.stringify(body)); };
  const tokenFor = (u) => ({ access_token: 'tok_' + u.id, refresh_token: 'ref_' + u.id, expires_in: 3600, user: { id: u.id, email: u.email, user_metadata: u.meta } });
  const stats = { writes: 0 }, certs = [], files = new Map(), flags = new Map(), posts = new Map(), comments = new Map(), likes = new Map(), reports = [];
  const sortKeys = (v) => Array.isArray(v) ? v.map(sortKeys) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).map(k => [k, sortKeys(v[k])])) : v;   // jsonb reorders keys
  const server = createServer((req, res) => {
    let b = ''; req.on('data', c => b += c); req.on('end', () => {
      if (req.method === 'OPTIONS') return send(res, 204);
      const url = new URL(req.url, 'http://x'), p = url.pathname, body = b && (/json/.test(req.headers['content-type'] || '') || p.startsWith('/__admin/')) ? JSON.parse(b) : {};
      if (down.v && !p.startsWith('/__admin/')) return send(res, 503, { message: 'down' });
      const bearer = (req.headers.authorization || '').replace('Bearer tok_', ''), me = users.get(bearer);
      if (p === '/auth/v1/signup') {
        if (byEmail(body.email)) return send(res, 200, { id: 'x', identities: [], user: { identities: [] } });   // Supabase hides duplicates when confirmation is on
        if (users.size > 50) return send(res, 429, {});
        const u = { id: id(), email: body.email, pw: body.password, meta: body.data || {} }; users.set(u.id, u);
        return send(res, 200, confirm ? { user: { id: u.id, identities: [{}] } } : tokenFor(u));
      }
      if (p === '/auth/v1/token') {
        if (url.searchParams.get('grant_type') === 'refresh_token') { const u = users.get(String(body.refresh_token).replace('ref_', '')); return u ? send(res, 200, tokenFor(u)) : send(res, 400, {}); }
        const u = byEmail(body.email); if (!u || u.pw !== body.password) return send(res, 400, { error_code: 'invalid_credentials' });
        if (confirm && !u.confirmed) return send(res, 400, { error_code: 'email_not_confirmed' });
        return send(res, 200, tokenFor(u));
      }
      if (p === '/auth/v1/logout') return send(res, 204);
      if (p.startsWith('/__admin/')) {
        if (p === '/__admin/link') { const c = byEmail(body.client), t = byEmail(body.trainer); links.push({ client: c.id, trainer: t.id, ended: false }); return send(res, 200, {}); }
        if (p === '/__admin/unlink') { links.forEach(l => { if (l.client === byEmail(body.client).id) l.ended = true; }); return send(res, 200, {}); }
        if (p === '/__admin/status') { profiles.get(byEmail(body.email).id).account_status = body.status; return send(res, 200, {}); }
        if (p === '/__admin/trainer') { Object.assign(trainers.get(byEmail(body.email).id), body.set); return send(res, 200, {}); }
        if (p === '/__admin/confirm') { byEmail(body.email).confirmed = true; return send(res, 200, {}); }
        if (p === '/__admin/down') { down.v = !!body.down; return send(res, 200, {}); }
        if (p === '/__admin/flag') { flags.set(body.key, body.value); return send(res, 200, {}); }
        if (p === '/__admin/removepost') { posts.get(body.id).status = 'removed'; return send(res, 200, {}); }
        if (p === '/__admin/community') { profiles.get(byEmail(body.email).id).community_status = body.status; return send(res, 200, {}); }
        if (p === '/__admin/dump') return send(res, 200, { profiles: [...profiles.values()], trainers: [...trainers.values()], items: [...items.values()], writes: stats.writes, patches: stats.patches || 0, cposts: stats.cposts || 0, posts: [...posts.values()], comments: [...comments.values()], likes: [...likes.values()], reports, certs, files: [...files.entries()] });
      }
      if (!me) return send(res, 401, { message: 'JWT' });
      const active = (uid) => profiles.get(uid)?.account_status === 'active';
      if (p === '/rest/v1/profiles' && req.method === 'POST') {
        if (body.id !== me.id) return send(res, 403, { code: '42501' });
        if (!['client', 'trainer'].includes(body.role)) return send(res, 400, { code: '23514' });
        if (!profiles.has(me.id)) profiles.set(me.id, { id: me.id, full_name: body.full_name, email: body.email, role: body.role, account_status: 'active' });
        return send(res, 201);
      }
      if (p === '/rest/v1/trainer_profiles' && req.method === 'POST') {
        if (body.user_id !== me.id || profiles.get(me.id)?.role !== 'trainer') return send(res, 403, { code: '42501' });
        if (!trainers.has(me.id)) trainers.set(me.id, { user_id: me.id, status: 'pending', is_active: false });   // forced, whatever the app sends
        return send(res, 201);
      }
      if (p === '/rest/v1/profiles' && req.method === 'GET') { const pr = profiles.get(me.id); return send(res, 200, pr && url.searchParams.get('id') === 'eq.' + me.id ? [{ full_name: pr.full_name }] : []); }
      if (p === '/rest/v1/rpc/my_account_state') { const pr = profiles.get(me.id); return send(res, 200, pr ? [{ account_status: pr.account_status, role: pr.role, trainer_status: trainers.get(me.id)?.status ?? null }] : []); }
      if (p === '/rest/v1/rpc/my_trainer') {
        const l = links.find(x => x.client === me.id && !x.ended), t = l && trainers.get(l.trainer);
        return send(res, 200, l && active(me.id) && t.status === 'verified' && t.is_active ? [{ trainer_id: l.trainer, full_name: profiles.get(l.trainer).full_name, email: profiles.get(l.trainer).email }] : []);
      }
      if (p === '/rest/v1/rpc/my_clients') {
        const t = trainers.get(me.id); if (!t || t.status !== 'verified' || !t.is_active) return send(res, 200, []);
        return send(res, 200, links.filter(l => l.trainer === me.id && !l.ended && active(l.client)).map(l => ({ client_id: l.client, full_name: profiles.get(l.client).full_name, email: profiles.get(l.client).email })));
      }
      if (p.startsWith('/storage/v1/object/trainer-certificates/') && req.method === 'POST') {
        const path = decodeURIComponent(p.replace('/storage/v1/object/trainer-certificates/', ''));
        if (!path.startsWith(me.id + '/') || !['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(req.headers['content-type'])) return send(res, 403, { message: 'denied' });
        if (files.has(path)) return send(res, 409, {});
        files.set(path, { type: req.headers['content-type'], bytes: b.length }); return send(res, 200, { Key: path });
      }
      if (p === '/rest/v1/trainer_certificates') {
        if (req.method === 'GET') return send(res, 200, certs.filter(c => c.trainer_id === me.id).sort((a, b2) => a.uploaded_at < b2.uploaded_at ? 1 : -1));
        if (req.method === 'POST') { if (body.trainer_id !== me.id || !String(body.storage_path).startsWith(me.id + '/') || !trainers.has(me.id)) return send(res, 403, { code: '42501' }); certs.push({ ...body, id: id(), uploaded_at: new Date().toISOString() }); return send(res, 201); }
      }
      if (p === '/rest/v1/trainer_profiles' && req.method === 'GET') { const t = trainers.get(me.id); return send(res, 200, t && url.searchParams.get('user_id') === 'eq.' + me.id ? [t] : []); }
      if (p === '/rest/v1/trainer_profiles' && req.method === 'PATCH') {
        const t = trainers.get(me.id); if (!t || url.searchParams.get('user_id') !== 'eq.' + me.id) return send(res, 200, []);
        if ('status' in body && !(t.status === 'resubmission_requested' && body.status === 'pending')) return send(res, 403, { code: '42501' });
        for (const k of Object.keys(body)) if (!['speciality', 'certification', 'phone', 'experience_years', 'bio', 'app_data', 'status'].includes(k)) return send(res, 400, {});
        if (JSON.stringify(body.app_data || {}).length > 100000) return send(res, 400, {});
        Object.assign(t, body); stats.patches = (stats.patches || 0) + 1; return send(res, 204);
      }
      if (p === '/rest/v1/profiles' && req.method === 'PATCH') { const pr = profiles.get(me.id); if (pr && url.searchParams.get('id') === 'eq.' + me.id && Object.keys(body).every(k => k === 'full_name')) Object.assign(pr, body); return send(res, 204); }
      if (p === '/rest/v1/app_flags') return send(res, 200, [...flags.entries()].map(([key, value]) => ({ key, value })));
      if (p === '/rest/v1/rpc/community_authors') {
        const pr = profiles.get(me.id); if (!(pr && pr.role === 'client' && pr.account_status === 'active' && (pr.community_status || 'active') === 'active')) return send(res, 200, []);
        return send(res, 200, (body.p_ids || []).map(i => profiles.get(i)).filter(x => x && x.role === 'client' && x.account_status === 'active' && (x.community_status || 'active') === 'active').map(x => ({ id: x.id, full_name: x.full_name })));
      }
      const comOk = () => { const pr = profiles.get(me.id); return !!pr && pr.role === 'client' && pr.account_status === 'active' && (pr.community_status || 'active') === 'active'; };
      const idList = (q) => { const m = /^in\.\((.*)\)$/.exec(q || ''); return m ? m[1].split(',') : null; };
      if (p === '/rest/v1/posts') {
        if (!comOk()) return send(res, req.method === 'GET' ? 200 : 403, req.method === 'GET' ? [] : { code: '42501' });
        if (req.method === 'GET') return send(res, 200, [...posts.values()].filter(x => (x.status === 'published' || x.author_id === me.id) && (x.status !== 'removed' || x.author_id === me.id)).filter(x => profiles.get(x.author_id)?.role === 'client').sort((a, b2) => a.created_at < b2.created_at ? 1 : -1).slice(0, +(url.searchParams.get('limit') || 100)));
        if (req.method === 'POST') { if (body.author_id !== me.id || (body.content || '').length > 10000 || JSON.stringify(body.meta || {}).length > 20000) return send(res, 403, { code: '42501' }); posts.set(body.id || id(), { id: body.id, author_id: me.id, content: body.content, status: 'published', created_at: stamp(), meta: body.meta || null, group_id: null }); stats.cposts = (stats.cposts || 0) + 1; return send(res, 201); }
        const pid = (url.searchParams.get('id') || '').replace('eq.', ''), row = posts.get(pid);
        if (req.method === 'PATCH') { if (!row || row.author_id !== me.id || row.status === 'removed') return send(res, 204); Object.assign(row, { content: body.content ?? row.content, meta: body.meta ?? row.meta }); return send(res, 204); }
        if (req.method === 'DELETE') { if (row && row.author_id === me.id && !reports.some(r => r.target_id === pid)) posts.delete(pid); return send(res, 204); }
      }
      if (p === '/rest/v1/post_comments') {
        if (!comOk()) return send(res, req.method === 'GET' ? 200 : 403, req.method === 'GET' ? [] : { code: '42501' });
        if (req.method === 'GET') { const ids = idList(url.searchParams.get('post_id')) || []; return send(res, 200, [...comments.values()].filter(c => ids.includes(c.post_id) && c.status === 'published' && posts.get(c.post_id)?.status === 'published').sort((a, b2) => a.created_at < b2.created_at ? -1 : 1)); }
        if (req.method === 'POST') { if (body.author_id !== me.id || !posts.has(body.post_id) || (body.content || '').length > 2000) return send(res, 403, { code: '42501' }); comments.set(body.id, { id: body.id, post_id: body.post_id, author_id: me.id, content: body.content, status: 'published', created_at: stamp() }); return send(res, 201); }
        const cid2 = (url.searchParams.get('id') || '').replace('eq.', ''), c2 = comments.get(cid2);
        if (req.method === 'PATCH') { if (c2 && c2.author_id === me.id) c2.content = body.content; return send(res, 204); }
        if (req.method === 'DELETE') { if (c2 && c2.author_id === me.id) comments.delete(cid2); return send(res, 204); }
      }
      if (p === '/rest/v1/post_likes') {
        if (!comOk()) return send(res, req.method === 'GET' ? 200 : 403, req.method === 'GET' ? [] : { code: '42501' });
        if (req.method === 'GET') { const ids = idList(url.searchParams.get('post_id')) || []; return send(res, 200, [...likes.values()].filter(l => ids.includes(l.post_id))); }
        if (req.method === 'POST') { if (body.user_id !== me.id || !posts.has(body.post_id)) return send(res, 403, { code: '42501' }); likes.set(body.post_id + '|' + me.id, { post_id: body.post_id, user_id: me.id }); return send(res, 201); }
        if (req.method === 'DELETE') { likes.delete((url.searchParams.get('post_id') || '').replace('eq.', '') + '|' + me.id); return send(res, 204); }
      }
      if (p === '/rest/v1/reports' && req.method === 'POST') { if (!comOk() || body.reporter_id !== me.id || (body.reason || '').length > 300) return send(res, 403, { code: '42501' }); reports.push({ ...body, id: id(), status: 'pending' }); return send(res, 201); }
      if (p === '/rest/v1/shared_items') {
        const live = (c, t) => { const l = links.find(x => x.client === c && x.trainer === t && !x.ended), tp = trainers.get(t); return !!l && profiles.get(c)?.account_status === 'active' && profiles.get(t)?.account_status === 'active' && tp?.status === 'verified' && tp.is_active; };
        const mineRow = (r) => (r.client_id === me.id || r.trainer_id === me.id) && live(r.client_id, r.trainer_id);
        const TO = ['plan', 'assign', 'goals', 'remind', 'clientrec', 'tprofile', 'wsch', 'ds', 'dsset', 'wimg'], CO = ['cavatar'], KINDS = ['plan', 'assign', 'goals', 'remind', 'session', 'clientrec', 'comp', 'wlog', 'wprog', 'wchk', 'prog', 'tprofile', 'wsch', 'ds', 'dslog', 'dsset', 'wimg', 'cavatar'];
        if (req.method === 'GET') {
          let rows = [...items.values()].filter(mineRow); const q = url.searchParams;
          if (q.get('updated_at')) rows = rows.filter(r => r.updated_at >= q.get('updated_at').replace('gte.', ''));
          if (q.get('client_id')) rows = rows.filter(r => r.client_id === q.get('client_id').replace('eq.', ''));
          if (q.get('trainer_id')) rows = rows.filter(r => r.trainer_id === q.get('trainer_id').replace('eq.', ''));
          rows.sort((a, b) => a.updated_at < b.updated_at ? -1 : 1);
          return send(res, 200, rows.slice(0, +(q.get('limit') || 1000)).map(r => ({ ...r, data: sortKeys(r.data) })));
        }
        if (req.method === 'POST') {
          const rows = Array.isArray(body) ? body : [body];
          for (const r of rows) {   // all-or-nothing, like one SQL statement
            if (!KINDS.includes(r.kind) || JSON.stringify(r.data || {}).length > 262144 || !mineRow(r) || (TO.includes(r.kind) && r.trainer_id !== me.id) || (CO.includes(r.kind) && r.client_id !== me.id)) return send(res, 403, { code: '42501' });
          }
          for (const r of rows) { const k = [r.client_id, r.trainer_id, r.kind, r.item_id].join('|'); items.set(k, { client_id: r.client_id, trainer_id: r.trainer_id, kind: r.kind, item_id: r.item_id, data: r.data ?? {}, deleted: !!r.deleted, updated_at: stamp(), updated_by: me.id }); stats.writes++; }
          return send(res, 201);
        }
      }
      send(res, 404, {});
    });
  });
  return new Promise(r => server.listen(port, () => r(server)));
}
