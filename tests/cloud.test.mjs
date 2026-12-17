// Two-phone test against a fake Supabase (tests/mock-cloud.mjs). Needs Playwright. Run: node tests/cloud.test.mjs
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { mockCloud } from './mock-cloud.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const WWW = new URL('../www/', import.meta.url).pathname, MP = 5531, MP2 = 5532, SP = 5530;
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m); };
let cfg = { url: `http://localhost:${MP}`, anonKey: 'anon-key-for-tests-0123456789' };
const web = createServer((q, r) => { const p = q.url.split('?')[0];
  if (p === '/ft-config.js') { r.writeHead(200, { 'Content-Type': 'text/javascript' }); return r.end(cfg ? `window.FT_CLOUD=${JSON.stringify(cfg)};` : readFileSync(WWW + 'ft-config.js')); }
  const f = p === '/' ? 'index.html' : p.slice(1); try { r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(readFileSync(WWW + f)); } catch { r.writeHead(404); r.end(); } }).listen(SP);
const m1 = await mockCloud(MP), m2 = await mockCloud(MP2, { confirm: true });
const adm = (port, path, body) => fetch(`http://localhost:${port}/__admin/${path}`, { method: 'POST', body: JSON.stringify(body || {}) }).then(r => r.json());
const dump = (port) => adm(port, 'dump');
const br = await chromium.launch(); const errs = [];
async function phone(name) { const c = await br.newContext({ viewport: { width: 390, height: 844 } }), pg = await c.newPage();
  pg.on('pageerror', e => errs.push(name + ': ' + e)); pg.on('console', m => { if (m.type() === 'error' && !/fonts\.g|vibrate|ERR_|Failed to load resource|503|401|400/.test(m.text())) errs.push(name + ': ' + m.text()); });
  await pg.goto(`http://localhost:${SP}/`); await pg.waitForSelector('#go'); return pg; }
const ls = (pg, k) => pg.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k);
async function signup(pg, name, email, role, pw = 'secret12') {
  if (await pg.$eval('#authTitle', e => e.textContent) !== 'Create account') await pg.click('#toggle');
  await pg.fill('#name', name); await pg.fill('#email', email); await pg.fill('#pw', pw);
  await pg.click(`#roleRow [data-r=${role}]`); await pg.click('#go'); await pg.waitForTimeout(900); }
async function login(pg, email, pw = 'secret12') {
  if (await pg.$eval('#authTitle', e => e.textContent) !== 'Welcome back') await pg.click('#toggle');
  await pg.fill('#email', email); await pg.fill('#pw', pw); await pg.click('#go'); await pg.waitForTimeout(900); }
const errText = (pg) => pg.$eval('#err', e => e.textContent);

console.log('config is read');
const A = await phone('A-trainer'), B = await phone('B-client');
ok(await A.evaluate(() => window.FT_CLOUD_ON === true), 'cloud mode is on when a real url/key is configured');

console.log('sign-up on two different phones');
await signup(A, 'Tara Trainer', 'tara@t.test', 'trainer');
let sa = await ls(A, 'fit_session'); ok(sa && sa.email === 'tara@t.test' && sa.role === 'trainer' && sa.name === 'Tara Trainer', 'phone A: trainer signed up and is signed in');
ok(await A.isVisible('#trainer'), 'phone A shows the trainer screens');
await signup(B, 'Nina Client', 'nina@t.test', 'client');
let sb = await ls(B, 'fit_session'); ok(sb && sb.email === 'nina@t.test' && sb.role === 'client', 'phone B: client signed up and is signed in');
let d = await dump(MP);
ok(d.profiles.length === 2 && d.profiles.find(p => p.email === 'tara@t.test').role === 'trainer' && d.profiles.find(p => p.email === 'nina@t.test').role === 'client', 'both accounts exist in the shared database with the right roles');
ok(d.trainers.length === 1 && d.trainers[0].status === 'pending' && d.trainers[0].is_active === false, 'the trainer registration is waiting for admin approval');
ok(!(await ls(A, 'fit_users'))['tara@t.test'].pw.match(/^[0-9a-f]{64}$/), 'no password hash is stored on the phone for cloud accounts');

console.log('sign-in from another phone');
const A2 = await phone('A2-second-phone'); await login(A2, 'tara@t.test');
ok((await ls(A2, 'fit_session'))?.role === 'trainer', 'the same trainer account signs in on a second phone');
await A2.evaluate(() => document.getElementById('out').click()); await A2.waitForTimeout(500);
ok(!(await ls(A2, 'fit_session')) && !(await ls(A2, 'ft_cloud_auth')), 'logout clears the session and the cloud token');
await login(A2, 'tara@t.test', 'wrong-pass'); ok(/Wrong email or password/.test(await errText(A2)) && !(await ls(A2, 'fit_session')), 'wrong password is refused');
await signup(A2, 'Tara Again', 'tara@t.test', 'trainer'); ok(/already has an account/.test(await errText(A2)) && !(await ls(A2, 'fit_session')), 'duplicate sign-up is refused');
await A2.fill('#pw', 'abc'); await A2.click('#go'); ok(/at least 6/.test(await errText(A2)), 'short password is refused before any request');

console.log('trainer and client link (admin approves, then links)');
await adm(MP, 'trainer', { email: 'tara@t.test', set: { status: 'verified', is_active: true } });
await adm(MP, 'link', { client: 'nina@t.test', trainer: 'tara@t.test' });
await A.evaluate(() => document.getElementById('out').click()); await A.waitForTimeout(400); await login(A, 'tara@t.test');
let cl = (await ls(A, 'fit_tclients'))['tara@t.test'] || [];
ok(cl.length === 1 && cl[0].email === 'nina@t.test' && cl[0].name === 'Nina Client', 'phone A: the trainer\'s client list now contains the linked client');
await B.reload(); await B.waitForTimeout(1500);
const tc = (await ls(B, 'fit_tclients')) || {};
ok(((tc['tara@t.test'] || [])[0] || {}).email === 'nina@t.test' && ((await ls(B, 'fit_users'))['tara@t.test'] || {}).name === 'Tara Trainer', 'phone B: client now has "My trainer" = Tara Trainer after reopening the app');
ok(cl[0].id === tc['tara@t.test'][0].id, 'both phones use the same client id for the link');

console.log('unlink and suspension');
await adm(MP, 'unlink', { client: 'nina@t.test' }); await B.reload(); await B.waitForTimeout(1500);
ok(!((await ls(B, 'fit_tclients')) || {})['tara@t.test']?.length, 'admin unlinks: the client no longer has that trainer');
await adm(MP, 'link', { client: 'nina@t.test', trainer: 'tara@t.test' });
await adm(MP, 'status', { email: 'nina@t.test', status: 'suspended' }); await B.reload(); await B.waitForTimeout(1500);
ok(!(await ls(B, 'fit_session')) && !(await ls(B, 'ft_cloud_auth')) && /suspended/.test(await errText(B)), 'suspended client is signed out on the next open, with a message');
await login(B, 'nina@t.test'); ok(!(await ls(B, 'fit_session')) && /suspended/.test(await errText(B)), 'suspended client cannot sign back in');
await A.reload(); await A.waitForTimeout(1500);
ok(((await ls(A, 'fit_tclients'))['tara@t.test'] || []).length === 0, 'trainer no longer sees the suspended client');
await adm(MP, 'status', { email: 'nina@t.test', status: 'active' }); await login(B, 'nina@t.test'); ok((await ls(B, 'fit_session'))?.email === 'nina@t.test', 'reactivated client can sign in again');
await adm(MP, 'trainer', { email: 'tara@t.test', set: { status: 'suspended' } });
await A.evaluate(() => document.getElementById('out').click()); await A.waitForTimeout(400); await login(A, 'tara@t.test');
ok(!(await ls(A, 'fit_session')) && /suspended/.test(await errText(A)), 'suspended trainer cannot sign in');

console.log('connection problems');
await adm(MP, 'trainer', { email: 'tara@t.test', set: { status: 'verified' } });
await adm(MP, 'down', { down: true }); await B.reload(); await B.waitForTimeout(1200);
ok((await ls(B, 'fit_session'))?.email === 'nina@t.test', 'server down: a signed-in user stays signed in and keeps working');
await B.evaluate(() => document.getElementById('out').click()); await B.waitForTimeout(500);
await login(B, 'nina@t.test'); ok(!(await ls(B, 'fit_session')) && /Could not reach|Wrong email/.test(await errText(B)), 'server down: sign-in shows an error, no session created');
await adm(MP, 'down', { down: false });

console.log('projects that require e-mail confirmation');
cfg = { url: `http://localhost:${MP2}`, anonKey: 'anon-key-for-tests-0123456789' };
const C = await phone('C-confirm'); await signup(C, 'Cara', 'cara@t.test', 'client');
ok(/confirm/i.test(await errText(C)) && !(await ls(C, 'fit_session')), 'sign-up asks the user to confirm their email first');
await login(C, 'cara@t.test'); ok(/confirm/i.test(await errText(C)) && !(await ls(C, 'fit_session')), 'sign-in is refused until confirmed');
await adm(MP2, 'confirm', { email: 'cara@t.test' }); await login(C, 'cara@t.test');
ok((await ls(C, 'fit_session'))?.role === 'client' && (await dump(MP2)).profiles.length === 1, 'after confirming, sign-in works and the profile is created');

console.log('not configured: app works exactly as before');
cfg = null; const L = await phone('L-local');
ok(await L.evaluate(() => window.FT_CLOUD_ON === false), 'placeholder config keeps cloud mode off');
await signup(L, 'Local Lee', 'lee@t.test', 'client'); ok((await ls(L, 'fit_session'))?.email === 'lee@t.test' && (await ls(L, 'fit_users'))['lee@t.test'].pw.length === 64, 'local sign-up still works (data stays on the phone)');
ok(!errs.length, 'no script errors on any phone' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await br.close(); m1.close(); m2.close(); web.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
