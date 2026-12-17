// Plans / workout logs shared between a trainer's phone and a client's phone, against a fake Supabase. Run: node tests/sync.test.mjs
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { mockCloud } from './mock-cloud.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const WWW = new URL('../www/', import.meta.url).pathname, MP = 5541, SP = 5540;
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ✓ ' : '  ✗ ') + m); };
let cfg = { url: `http://localhost:${MP}`, anonKey: 'anon-key-for-tests-0123456789' };
const web = createServer((q, r) => { const p = q.url.split('?')[0];
  if (p === '/ft-config.js') { r.writeHead(200, { 'Content-Type': 'text/javascript' }); return r.end(cfg ? `window.FT_CLOUD=${JSON.stringify(cfg)};` : readFileSync(WWW + 'ft-config.js')); }
  const f = p === '/' ? 'index.html' : p.slice(1); try { r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(readFileSync(WWW + f)); } catch { r.writeHead(404); r.end(); } }).listen(SP);
const m1 = await mockCloud(MP);
const adm = (path, body) => fetch(`http://localhost:${MP}/__admin/${path}`, { method: 'POST', body: JSON.stringify(body || {}) }).then(r => r.json());
const br = await chromium.launch(); const errs = [];
async function phone(name) { const c = await br.newContext({ viewport: { width: 390, height: 844 } }), pg = await c.newPage();
  pg.on('pageerror', e => errs.push(name + ': ' + e)); pg.on('console', m => { if (m.type() === 'error' && !/fonts\.g|vibrate|ERR_|Failed to load resource|503|401|400|403/.test(m.text())) errs.push(name + ': ' + m.text()); });
  await pg.goto(`http://localhost:${SP}/`); await pg.waitForSelector('#go'); return pg; }
const ls = (pg, k) => pg.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k);
const put = (pg, k, v) => pg.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [k, v]);   // goes through the app's normal storage path
async function signup(pg, name, email, role) { if (await pg.$eval('#authTitle', e => e.textContent) !== 'Create account') await pg.click('#toggle');
  await pg.fill('#name', name); await pg.fill('#email', email); await pg.fill('#pw', 'secret12'); await pg.click(`#roleRow [data-r=${role}]`); await pg.click('#go'); await pg.waitForTimeout(900); }
async function login(pg, email) { if (await pg.$eval('#authTitle', e => e.textContent) !== 'Welcome back') await pg.click('#toggle');
  await pg.fill('#email', email); await pg.fill('#pw', 'secret12'); await pg.click('#go'); await pg.waitForTimeout(900); }
const out = async (pg) => { await pg.evaluate(() => document.getElementById('out').click()); await pg.waitForTimeout(500); };
const sync = async (...pgs) => { for (const p of pgs) { await p.evaluate(() => window.FT_SYNC.now()); await p.waitForTimeout(250); } };
const recId = async (pg, te, email) => ((await ls(pg, 'fit_tclients'))?.[te] || []).find(c => c.email === email)?.id;
const T = 'tara@t.test';

console.log('setup: trainer Tara, clients Nina and Omar (Omar already exists in Tara\'s list under a manual id)');
const pT = await phone('trainer'), pN = await phone('nina'), pO = await phone('omar');
await signup(pT, 'Tara Trainer', T, 'trainer'); await signup(pN, 'Nina Client', 'nina@t.test', 'client'); await signup(pO, 'Omar Client', 'omar@t.test', 'client');
await adm('trainer', { email: T, set: { status: 'verified', is_active: true } });
await adm('link', { client: 'nina@t.test', trainer: T }); await adm('link', { client: 'omar@t.test', trainer: T });
await put(pT, 'fit_tclients', { [T]: [{ id: 'manual1', name: 'Omar (manual)', email: 'omar@t.test', goal: 'Lose 5kg', start: 80, target: 75, joined: 1, logs: [{ t: 5, w: 79 }], planW: '', planD: '' }] });
await out(pT); await login(pT, T); await pN.reload(); await pO.reload(); await pN.waitForTimeout(1500); await pO.waitForTimeout(1500);
const nid = await recId(pT, T, 'nina@t.test');
ok(nid && nid === await recId(pN, T, 'nina@t.test'), 'Nina has the same client id on both phones');
ok(await recId(pT, T, 'omar@t.test') === 'manual1', 'the trainer\'s existing record for Omar is kept (same id, nothing duplicated)');
ok((await ls(pT, 'fit_tclients'))[T].length === 2, 'trainer list: exactly two clients');
await sync(pT, pO);
ok(await recId(pO, T, 'omar@t.test') === 'manual1', 'Omar\'s phone adopts the trainer\'s client id');
ok(((await ls(pO, 'fit_tclients'))[T].find(c => c.email === 'omar@t.test') || {}).goal === 'Lose 5kg', 'Omar\'s phone shows the goal the trainer set');

console.log('trainer -> client: plans, workouts, goals, reminders');
const plan = { id: 'pl1', cid: nid, title: 'Push day', status: 'assigned', rev: 1, assignedAt: 1000, days: [{ id: 'd1', name: 'Day 1', items: [{ id: 'e1', name: 'Bench press', sets: 3 }] }] };
const wa = { id: 'a1', cid: nid, title: 'Leg workout', status: 'assigned', date: 2000, items: [{ id: 'i1', name: 'Squat' }] };
const goal = { id: 'g1', cid: nid, label: 'Week 1 goals', start: '2030-01-01' };
await put(pT, 'fit_wplans', { [T]: [plan, { ...plan, id: 'plOmar', cid: 'manual1', title: 'Omar plan' }] });
await put(pT, 'fit_wassign', { [T]: [wa] }); await put(pT, 'fit_wgoals', { [T]: [goal] });
await put(pT, 'fit_treminders', { [T]: [{ id: 'r1', t: 1, to: nid, msg: 'Drink water' }, { id: 'r2', t: 2, to: 'all', msg: 'Gym closed Monday' }, { id: 'r3', t: 3, to: 'manual1', msg: 'Only Omar' }] });
await pT.waitForTimeout(2600);   // the app's own saves trigger a sync by themselves (no manual call)
await sync(pN, pO);
const np = (await ls(pN, 'fit_wplans'))?.[T] || [];
ok(np.length === 1 && np[0].id === 'pl1' && np[0].title === 'Push day' && np[0].cid === nid, 'Nina receives her plan, tied to her own client id (and not Omar\'s plan)');
ok(((await ls(pN, 'fit_wassign'))?.[T] || []).length === 1 && ((await ls(pN, 'fit_wgoals'))?.[T] || []).length === 1, 'Nina receives the assigned workout and weekly goals');
ok((((await ls(pN, 'fit_treminders'))?.[T]) || []).map(r => r.id).sort().join() === 'r1,r2', 'Nina gets her reminder and the "all clients" one, not Omar\'s');
ok((((await ls(pO, 'fit_treminders'))?.[T]) || []).map(r => r.id).sort().join() === 'r2,r3', 'Omar gets his reminder and the "all clients" one');
ok(((await ls(pO, 'fit_wplans'))?.[T] || []).map(p => p.id).join() === 'plOmar' && (await ls(pO, 'fit_wplans'))[T][0].cid === 'manual1', 'Omar receives only his plan');

console.log('client -> trainer: workout logs, completion, check-ins');
const log = { submitted: true, st: 5000, ex: { e1: { done: true, w: 60 } } };
await put(pN, 'fit_wlog', { pl1: { 'w1:d1': log } });
await put(pN, 'fit_wacomp', { a1: { done: { i1: true }, at: { i1: 7 }, completedAt: 7000, vids: { i1: { vid: 'only-on-this-phone', st: 'pending', t: 9 } } } });
await put(pN, 'fit_wchk', { 'nina@t.test': [{ id: 'c1', t: 11, d: '2030-01-02', weight: 64.5 }] });
await sync(pN, pT);
ok(((await ls(pT, 'fit_wlog')) || {}).pl1?.['w1:d1']?.submitted === true && (await ls(pT, 'fit_wlog')).pl1['w1:d1'].ex.e1.w === 60, 'trainer sees Nina\'s submitted workout log');
ok((await ls(pT, 'fit_wacomp'))?.a1?.completedAt === 7000, 'trainer sees the workout was completed');
ok(!JSON.stringify((await adm('dump')).items).includes('only-on-this-phone') && (await ls(pT, 'fit_wacomp')).a1.vids && !Object.keys((await ls(pT, 'fit_wacomp')).a1.vids).length, 'exercise videos stay on the phone (not uploaded, not overwritten)');
ok(((await ls(pT, 'fit_wchk'))?.['nina@t.test'] || [])[0]?.weight === 64.5, 'trainer sees Nina\'s check-in');
ok(!(await ls(pO, 'fit_wlog')) || !Object.keys(await ls(pO, 'fit_wlog')).includes('pl1'), 'Omar never receives Nina\'s data');

console.log('rules: the client cannot change the trainer\'s plan');
await put(pN, 'fit_wplans', { [T]: [{ ...plan, title: 'HACKED' }] }); await sync(pN, pT);
ok((await ls(pT, 'fit_wplans'))[T].find(p => p.id === 'pl1').title === 'Push day', 'a local edit of the plan on the client\'s phone is not uploaded');
await put(pT, 'fit_wplans', { [T]: [{ ...plan, title: 'Push day v2', rev: 2 }, { ...plan, id: 'plOmar', cid: 'manual1', title: 'Omar plan' }] }); await sync(pT, pN);
ok((await ls(pN, 'fit_wplans'))[T].find(p => p.id === 'pl1').title === 'Push day v2', 'the trainer\'s update replaces the client\'s copy');

console.log('another phone for the same client');
const pN2 = await phone('nina-2'); await login(pN2, 'nina@t.test'); await sync(pN2);
ok((await ls(pN2, 'fit_wplans'))?.[T]?.length === 1 && (await ls(pN2, 'fit_wlog'))?.pl1?.['w1:d1']?.submitted === true && ((await ls(pN2, 'fit_wchk'))?.['nina@t.test'] || []).length === 1, 'a second phone gets the plan, the workout log and the check-ins');
await put(pN2, 'fit_wchk', { 'nina@t.test': [...(await ls(pN2, 'fit_wchk'))['nina@t.test'], { id: 'c2', t: 12, d: '2030-01-03', weight: 64.0 }] }); await sync(pN2, pN, pT);
ok(((await ls(pN, 'fit_wchk'))['nina@t.test'] || []).length === 2 && ((await ls(pT, 'fit_wchk'))['nina@t.test'] || []).length === 2, 'a check-in made on the second phone reaches the first phone and the trainer');

console.log('deleting, conflicts, offline');
await put(pT, 'fit_wassign', { [T]: [] }); await sync(pT, pN);
ok(((await ls(pN, 'fit_wassign'))[T] || []).length === 0, 'a workout the trainer deletes disappears from the client\'s phone');
await put(pN, 'fit_wchk', { 'nina@t.test': [{ id: 'c1', t: 11, d: '2030-01-02', weight: 64.5 }] }); await sync(pN, pT, pN2);
ok(((await ls(pT, 'fit_wchk'))['nina@t.test'] || []).length === 1 && ((await ls(pN2, 'fit_wchk'))['nina@t.test'] || []).length === 1, 'a check-in deleted on one phone is deleted everywhere');
await put(pT, 'fit_wchk', { 'nina@t.test': [{ id: 'c1', t: 11, d: '2030-01-02', weight: 111 }] });
await put(pN, 'fit_wchk', { 'nina@t.test': [{ id: 'c1', t: 11, d: '2030-01-02', weight: 222 }] });
await sync(pT); await sync(pN); await sync(pT, pN2);
const w = async (p) => (await ls(p, 'fit_wchk'))['nina@t.test'][0].weight;
ok(await w(pT) === 222 && await w(pN) === 222 && await w(pN2) === 222, 'two phones editing the same item: the later sync wins and all phones end up equal');
await adm('down', { down: true });
await put(pN, 'fit_wchk', { 'nina@t.test': [{ id: 'c1', t: 11, d: '2030-01-02', weight: 222 }, { id: 'c3', t: 13, d: '2030-01-04', weight: 63 }] }); await sync(pN);
ok(!!(await pN.evaluate(() => window.FT_SYNC.status().error)) && ((await ls(pN, 'fit_wchk'))['nina@t.test'] || []).length === 2, 'server down: the app keeps the change on the phone and reports a sync problem');
await adm('down', { down: false }); await sync(pN, pT);
ok(((await ls(pT, 'fit_wchk'))['nina@t.test'] || []).some(x => x.id === 'c3') && !(await pN.evaluate(() => window.FT_SYNC.status().error)), 'server back: the change is delivered and the problem clears');
await sync(pT); const wr = (await adm('dump')).writes; await sync(pT, pN, pO); ok((await adm('dump')).writes === wr, 'nothing changed: a sync cycle writes nothing (no loops, no needless uploads)');

console.log('unlinking and suspension stop the sharing');
await adm('unlink', { client: 'nina@t.test' });
await put(pN, 'fit_wchk', { 'nina@t.test': [{ id: 'z9', t: 99, d: '2030-02-02', weight: 1 }] }); await sync(pN, pT);
ok(!((await ls(pT, 'fit_wchk'))['nina@t.test'] || []).some(x => x.id === 'z9'), 'after the admin unlinks them, the client\'s new data no longer reaches the old trainer');
await adm('link', { client: 'nina@t.test', trainer: T }); await adm('status', { email: 'omar@t.test', status: 'suspended' });
await put(pO, 'fit_wchk', { 'omar@t.test': [{ id: 'o1', t: 1, weight: 5 }] }); await sync(pO, pT);
ok(!((await ls(pT, 'fit_wchk')) || {})['omar@t.test'], 'a suspended client\'s data no longer reaches the trainer');

console.log('not configured');
cfg = null; const pL = await phone('local'); ok(await pL.evaluate(() => typeof window.FT_SYNC === 'undefined'), 'without cloud settings the sync code stays off');
ok(!errs.length, 'no script errors on any phone' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await br.close(); m1.close(); web.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
