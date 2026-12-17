// Trainer profile in the cloud + certificate uploads, driven through the app's real screens. Fake Supabase. Run: node tests/trainer.test.mjs
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { mockCloud } from './mock-cloud.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const WWW = new URL('../www/', import.meta.url).pathname, MP = 5561, SP = 5560;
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
const T = 'tara@t.test';

console.log('trainer signs up and opens Profile > Professional Details');
const A = await phone('A'); await signup(A, 'Tara Trainer', T, 'trainer');
await openPro(A);
let bt = await boxText(A);
ok(/Certificate files/.test(bt) && /Pending review/.test(bt) && /No certificate files uploaded yet/.test(bt), 'the new "Certificate files" box appears on the real screen, with status "Pending review"');

console.log('profile saved in the cloud');
await A.check('#sp0'); await A.check('#sp1'); await A.fill('#pr_exp', '7'); await A.fill('#pr_gym', 'Body Co'); await A.fill('#pr_qual', 'B.P.Ed'); await A.fill('#pr_bio', 'Hello from Tara');
await A.fill('#pr_cert', 'ACE CPT'); await A.click('[data-p="addcert"]');
await A.evaluate(() => { const a = JSON.parse(localStorage.getItem('fit_tprofile') || '{}'); a['tara@t.test'] = Object.assign(a['tara@t.test'] || {}, { photo: 'data:image/jpeg;base64,' + 'A'.repeat(500), soundFile: 'ring.mp3' }); localStorage.setItem('fit_tprofile', JSON.stringify(a)); });
await A.click('[data-p="save:pro"]'); await A.waitForTimeout(3000);
let d = await dump(), tp = d.trainers[0];
ok(tp.experience_years === 7 && tp.bio === 'Hello from Tara' && /ACE CPT/.test(tp.certification) && tp.speciality && tp.speciality.split(', ').length === 2, 'the admin-visible columns (specialities, experience, bio, certifications) are filled in');
ok(tp.app_data && tp.app_data.gym === 'Body Co' && tp.app_data.qual === 'B.P.Ed', 'the rest of the profile is stored for restoring on a new phone');
ok(!('photo' in tp.app_data) && !('soundFile' in tp.app_data), 'the photo and personal sound file are not uploaded');
ok(tp.status === 'pending', 'saving the profile does not change the verification status');
const patches = d.patches; await A.evaluate(() => window.FT_TRAINER.profileNow()); await A.waitForTimeout(300);
ok((await dump()).patches === patches, 'an unchanged profile is not uploaded again');

console.log('certificate upload (real form)');
const say = () => A.$eval('#ftc_msg', e => e.textContent);
await A.click('[data-ftc=up]'); ok(/certificate name/i.test(await say()), 'empty form: asks for the certificate name');
await A.fill('#ftc_t', 'ACE Certified Trainer'); await A.click('[data-ftc=up]'); ok(/Choose a file/.test(await say()), 'no file chosen: asks for a file');
await A.setInputFiles('#ftc_f', { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') }); await A.click('[data-ftc=up]'); ok(/Only JPG, PNG, WebP or PDF/.test(await say()), 'a text file is refused before upload');
await A.setInputFiles('#ftc_f', { name: 'big.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(10 * 1024 * 1024 + 10) }); await A.click('[data-ftc=up]'); ok(/larger than 10 MB/.test(await say()), 'a file over 10 MB is refused before upload');
ok((await dump()).files.length === 0, 'nothing was uploaded by the refused attempts');
await A.setInputFiles('#ftc_f', { name: 'my ace cert (1).pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') }); await A.fill('#ftc_i', 'ACE'); await A.click('[data-ftc=up]'); await A.waitForTimeout(1200);
d = await dump(); const uid = d.profiles.find(p => p.email === T).id;
ok(/Uploaded/.test(await say()) && d.files.length === 1 && d.files[0][0].startsWith(uid + '/') && !/[ ()]/.test(d.files[0][0]), 'the file is stored in the trainer\'s own private folder with a safe name');
ok(d.certs.length === 1 && d.certs[0].title === 'ACE Certified Trainer' && d.certs[0].issuer === 'ACE' && d.certs[0].storage_path === d.files[0][0] && d.certs[0].mime_type === 'application/pdf', 'a certificate record points at the file');
bt = await boxText(A); ok(/ACE Certified Trainer/.test(bt) && /ACE/.test(bt) && /\.pdf/.test(bt), 'the uploaded certificate is listed on the screen');
ok(await A.$eval('#ftc_t', e => e.value) === '', 'the form is cleared after uploading');

console.log('admin decisions show up for the trainer');
await adm('trainer', { email: T, set: { status: 'resubmission_requested', review_note: 'Image is unclear' } });
await A.click('[data-p="back"]').catch(() => { }); await openPro(A).catch(async () => { await A.click('#tnav [data-tt=profile]'); await A.waitForTimeout(400); await A.click('[data-p="go:pro"]'); await A.waitForSelector('#ftc_box'); await A.waitForTimeout(700); });
bt = await boxText(A); ok(/Please upload again/.test(bt) && /Image is unclear/.test(bt), 'resubmission request: the trainer sees the status and the admin\'s note');
await A.fill('#ftc_t', 'ACE clearer scan'); await A.setInputFiles('#ftc_f', { name: 'scan2.png', mimeType: 'image/png', buffer: Buffer.from('png') }); await A.click('[data-ftc=up]'); await A.waitForTimeout(1200);
d = await dump(); ok(d.certs.length === 2 && d.trainers[0].status === 'pending', 'uploading again sends the application back to "pending" for the admin');
await adm('trainer', { email: T, set: { status: 'verified', is_active: true, review_note: null } });
await A.evaluate(() => window.FT_TRAINER.refreshCerts()); await A.waitForTimeout(500); ok(/Verified/.test(await boxText(A)), 'after approval the trainer sees "Verified"');

console.log('another phone, and the trainer\'s client');
const B = await phone('B'); await login(B, T); await B.waitForTimeout(1500);
const pb = (await ls(B, 'fit_tprofile'))?.[T] || {};
ok(pb.gym === 'Body Co' && pb.bio === 'Hello from Tara' && pb.qual === 'B.P.Ed' && (pb.specs || []).length === 2 && (pb.certs || []).includes('ACE CPT'), 'a second phone restores the trainer\'s profile after login');
ok(!pb.photo, 'the photo is not restored (it stays on the first phone)');
await B.evaluate(() => { const a = JSON.parse(localStorage.getItem('fit_tprofile')); a['tara@t.test'].bio = 'Bio edited on phone B'; localStorage.setItem('fit_tprofile', JSON.stringify(a)); });
await B.waitForTimeout(2800); await A.evaluate(() => window.FT_TRAINER.profileNow()); await A.waitForTimeout(400);
ok(((await ls(A, 'fit_tprofile'))?.[T] || {}).bio === 'Bio edited on phone B' && ((await ls(A, 'fit_tprofile'))?.[T] || {}).photo?.startsWith('data:'), 'an edit on phone B reaches phone A without losing A\'s own photo');
const N = await phone('N'); await signup(N, 'Nina Client', 'nina@t.test', 'client');
await adm('link', { client: 'nina@t.test', trainer: T });
await A.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await A.waitForTimeout(1500); await A.evaluate(() => window.FT_SYNC.now()); await N.reload(); await N.waitForTimeout(1500); await N.evaluate(() => window.FT_SYNC.now()); await N.waitForTimeout(300);
const pn = (await ls(N, 'fit_tprofile'))?.[T] || {};
ok(pn.bio === 'Bio edited on phone B' && pn.gym === 'Body Co' && pn.qual === 'B.P.Ed' && (pn.specs || []).length === 2 && (pn.certs || []).includes('ACE CPT') && pn.photo?.startsWith('data:'), 'the client sees their trainer\'s public profile (bio, specialities, certifications)');
ok(!JSON.stringify(pn).includes('ring.mp3') && !(await ls(N, 'ft_tprof_state:x')), 'the client does not receive private settings');

console.log('logging out from the trainer\'s own settings closes the cloud session');
await B.click('#tnav [data-tt=profile]'); await B.waitForTimeout(400); await B.click('[data-p="logout"]'); await B.waitForTimeout(800);
ok(!(await ls(B, 'fit_session')) && !(await ls(B, 'ft_cloud_auth')), 'the cloud token is removed on logout from any screen');
ok(!errs.length, 'no script errors on any phone' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await br.close(); m1.close(); web.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
