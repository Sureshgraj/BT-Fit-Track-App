// Community feed shared between two client phones. Fake Supabase. Run: node tests/community.test.mjs
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { mockCloud } from './mock-cloud.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const WWW = new URL('../www/', import.meta.url).pathname, MP = 5571, SP = 5570;
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m); };
const cfg = { url: `http://localhost:${MP}`, anonKey: 'anon-key-for-tests-0123456789' };
const web = createServer((q, r) => { const p = q.url.split('?')[0];
  if (p === '/ft-config.js') { r.writeHead(200, { 'Content-Type': 'text/javascript' }); return r.end(`window.FT_CLOUD=${JSON.stringify(cfg)};`); }
  const f = p === '/' ? 'index.html' : p.slice(1); try { r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(readFileSync(WWW + f)); } catch { r.writeHead(404); r.end(); } }).listen(SP);
const m1 = await mockCloud(MP);
const adm = (path, body) => fetch(`http://localhost:${MP}/__admin/${path}`, { method: 'POST', body: JSON.stringify(body || {}) }).then(r => r.json());
const br = await chromium.launch(); const errs = [];
async function phone(name) { const c = await br.newContext({ viewport: { width: 390, height: 844 } }), pg = await c.newPage();
  pg.on('pageerror', e => errs.push(name + ': ' + e)); pg.on('console', m => { if (m.type() === 'error' && !/fonts\.g|vibrate|ERR_|Failed to load resource|503|401|400|403|409/.test(m.text())) errs.push(name + ': ' + m.text()); });
  await pg.goto(`http://localhost:${SP}/`); await pg.waitForSelector('#go'); return pg; }
const ls = (pg, k) => pg.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k);
async function signup(pg, name, email, role) { await pg.fill('#name', name); await pg.fill('#email', email); await pg.fill('#pw', 'secret12'); await pg.click(`#roleRow [data-r=${role}]`); await pg.click('#go'); await pg.waitForTimeout(1200); }
async function login(pg, email) { if (await pg.$eval('#authTitle', e => e.textContent) !== 'Welcome back') await pg.click('#toggle'); await pg.fill('#email', email); await pg.fill('#pw', 'secret12'); await pg.click('#go'); await pg.waitForTimeout(1200); }
const openPro = async (pg) => { await pg.click('#tnav [data-tt=profile]'); await pg.waitForTimeout(400); await pg.click('[data-p="go:pro"]'); await pg.waitForSelector('#ftc_box'); await pg.waitForTimeout(700); };
const boxText = (pg) => pg.evaluate(() => document.getElementById('ftc_box').innerText);
const dump = () => adm('dump');

const setLs = (pg, k, v) => pg.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [k, v]);
const sync = (pg) => pg.evaluate(() => window.FT_COMMUNITY.now());
const posts = (pg) => ls(pg, 'fit_com_posts').then(a => a || []);
const E1 = 'asha@c.test', E2 = 'ravi@c.test', TR = 'tara@t.test';
console.log('two clients and a trainer sign up');
const A = await phone('A'), B = await phone('B'), C = await phone('C');
await signup(A, 'Asha Client', E1, 'client'); await signup(B, 'Ravi Client', E2, 'client'); await signup(C, 'Tara Trainer', TR, 'trainer');

console.log('community switch comes from the cloud');
ok(!(await ls(A, 'fit_flags_remote') || {}).community_enabled, 'off before the admin enables it');
await adm('flag', { key: 'community_enabled', value: true });
for (const p of [A, B, C]) { await p.evaluate(() => window.FT_COMMUNITY.now()); }
ok((await ls(A, 'fit_flags_remote')).community_enabled === true && (await ls(B, 'fit_flags_remote')).community_enabled === true, 'client phones receive community_enabled = true');
ok((await ls(C, 'fit_flags_remote')).community_enabled === true, 'the trainer phone receives it too (so its toggle shows the real state)');
await adm('flag', { key: 'community_enabled', value: false }); await sync(A);
ok((await ls(A, 'fit_flags_remote')).community_enabled === false, 'switching it off in the cloud locks it again');
await adm('flag', { key: 'community_enabled', value: true }); await sync(A);

console.log('posts');
const mk = (id, by, text, extra) => Object.assign({ id, by, t: Date.now(), text, tag: 'Progress Update', media: [], likes: [], comments: [], shares: 0, aud: '' }, extra || {});
await setLs(A, 'fit_com_posts', [mk('p-priv', E1, 'friends only secret', { aud: 'friends' }), mk('p-grp', E1, 'group post', { g: 'g1' }), mk('p-pub', E1, 'Hit a new squat PR today', { media: [{ mid: 'm1' }] }), mk('p-disc', E1, 'disc', { kind: 'disc', g: 'g1' })]);
await sync(A); let d = await dump();
ok(d.posts.length === 1 && d.posts[0].content === 'Hit a new squat PR today', 'only the public post is uploaded; friends-only, group and discussion posts stay on the phone');
ok(d.posts[0].meta && d.posts[0].meta.hasMedia === true && !JSON.stringify(d.posts[0]).includes('m1'), 'photos are not uploaded (only a "had a photo" flag)');
await sync(B); let pb = await posts(B);
ok(pb.length === 1 && pb[0].text === 'Hit a new squat PR today', 'the other phone sees the post after syncing');
ok(!/asha@c\.test/.test(JSON.stringify(pb)) && /@community\.fittrack$/.test(pb[0].by), 'the author appears under a made-up address, never the real e-mail');
ok((await ls(B, 'fit_users'))[pb[0].by].name === 'Asha Client', 'and under the real display name');
const w0 = (await dump()).cposts; await sync(A); ok((await dump()).cposts === w0, 'a second sync does not upload the same post again');

console.log('likes, comments, reports');
let l2 = await posts(B); l2[0].likes.push(E2); l2[0].comments.push({ id: 'c-b1', by: E2, t: Date.now(), x: 'Great lift!', rs: [] }); await setLs(B, 'fit_com_posts', l2); await sync(B);
d = await dump(); ok(d.likes.length === 1 && d.comments.length === 1 && d.comments[0].content === 'Great lift!', 'Ravi\'s like and comment are in the cloud');
await sync(A); let pa = (await posts(A)).find(x => x.id === 'p-pub');
ok(pa.likes.length === 1 && pa.comments.length === 1 && pa.comments[0].x === 'Great lift!' && /community\.fittrack/.test(pa.comments[0].by), 'Asha sees the like and the comment on her own post');
ok(!(await posts(A)).some(x => x.id !== 'p-pub' && x.text === 'Hit a new squat PR today'), 'her post is not duplicated');
pa = await posts(A); pa.find(x => x.id === 'p-pub').likes.push(E1); await setLs(A, 'fit_com_posts', pa); await sync(A); ok((await dump()).likes.length === 2, 'Asha liking her own post is sent');
pb = await posts(B); pb[0].likes = pb[0].likes.filter(x => x !== E2); await setLs(B, 'fit_com_posts', pb); await sync(B); ok((await dump()).likes.length === 1, 'un-liking removes the like in the cloud');
await setLs(B, 'fit_com_report', [{ id: 'r1', by: E2, kind: 'post', target: (await posts(B))[0].id, why: 'Spam', note: 'x', t: Date.now() }]); await sync(B); d = await dump();
ok(d.reports.length === 1 && d.reports[0].reason === 'Spam' && d.reports[0].target_type === 'post', 'a report reaches the admin reports queue');
await sync(B); ok((await dump()).reports.length === 1, 'the same report is not filed twice');

console.log('admin removal and blocking');
await adm('removepost', { id: d.posts[0].id }); await sync(B); await sync(A);
ok(!(await posts(B)).some(x => /squat/.test(x.text)) && !(await posts(A)).some(x => /squat/.test(x.text)), 'a post removed by admin disappears from both phones');
const n0 = (await dump()).cposts; await sync(A); ok((await dump()).cposts === n0 && (await dump()).posts[0].status === 'removed', 'and it is not re-uploaded by the author\'s phone');

console.log('private account + making a post private');
await setLs(B, 'fit_com_posts', [mk('p-b2', E2, 'Ravi public post')]); await sync(B); ok((await dump()).posts.some(p => p.content === 'Ravi public post'), 'new public post uploaded');
await sync(A); ok((await posts(A)).some(x => x.text === 'Ravi public post'), 'visible on Asha\'s phone');
let pbb = await posts(B); pbb[0].aud = 'friends'; await setLs(B, 'fit_com_posts', pbb); await sync(B);
ok(!(await dump()).posts.some(p => p.content === 'Ravi public post' && p.status !== 'removed'), 'changing it to friends-only takes it out of the cloud');
await setLs(B, 'fit_com_prof', { [E2]: { priv: true } }); await setLs(B, 'fit_com_posts', [mk('p-b3', E2, 'private account post')]); await sync(B);
ok(!(await dump()).posts.some(p => p.content === 'private account post'), 'posts of a private account are not uploaded');

console.log('trainer and failures');
ok(!(await posts(C)).length && !(await dump()).posts.some(p => p.author_id === (d.profiles.find(x => x.email === TR) || {}).id), 'the trainer phone neither uploads nor receives community posts');
await adm('down', { down: true }); await setLs(A, 'fit_com_posts', [mk('p-off', E1, 'written while offline')]); await sync(A);
ok((await posts(A)).some(x => x.text === 'written while offline'), 'when the cloud is down the local post is kept');
await adm('down', { down: false }); await sync(A); ok((await dump()).posts.some(p => p.content === 'written while offline'), 'and uploaded once it is back');
ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(`\n${pass} passed, ${fail} failed`); await br.close(); web.close(); m1.close(); process.exit(fail ? 1 : 0);
