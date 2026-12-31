/* ===== Phase 15: Home 6-card grid, Achievements & Rewards, premium Assessment hub ===== */
(function(){
function E(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function $$(i){ return document.getElementById(i); }
function sess(){ return load('fit_session', null); }
var MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function fdate(d){ if (!d) return ''; var p = String(d).slice(0, 10).split('-'); return p.length === 3 ? (+p[2]) + ' ' + MN[+p[1] - 1] + ' ' + p[0] : ''; }
function dkOf(x){ return dkey(x); }
function addDays(d, n){ var x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return dkOf(x); }
var G = function(p){ return '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
var IC = {
  assess: G('<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/>'),
  trans: G('<path d="M4 20v-5M10 20v-9M16 20v-6M22 20H2"/><path d="M4 9l5-4 4 3 6-5"/><path d="M15 3h4v4"/>'),
  goal: G('<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="4.2"/><circle cx="11" cy="13" r="0.8"/><path d="M12 12l8-8M16 4h4v4"/>'),
  chk: G('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/><path d="M8.5 15.2l2.4 2.3 4.6-4.8"/>'),
  work: G('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>'),
  cup: G('<path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 21h8M9.5 18h5"/>')
};
/* ---------- Home: 6 cards exactly like the reference ---------- */
var CARDS = [['assess', 'Assessment', 'Body Composition, Body Measurements, Fitness Assessment'], ['trans', 'Body Transformation', 'Track your transformation journey'], ['goal', 'Weekly Fitness Goal', 'Set and track your weekly goals'], ['chk', 'Weekly Check-in', 'Update your progress regularly'], ['work', 'My Workout', 'View and track your workouts'], ['cup', 'Achievements and Rewards', 'Celebrate your milestones']];
var css = document.createElement('style');
css.textContent = '#ft,#wgBox,#wcBox,#wkBox{display:none!important}.h6{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:16px 0 8px}.h6 button{position:relative;display:flex;align-items:center;gap:8px;width:auto;margin:0;padding:14px 16px 14px 10px;text-align:left;border-radius:22px;background:var(--card);color:var(--text);border:1px solid var(--line);box-shadow:0 6px 22px rgba(255,87,34,.10);min-width:0;font-weight:400}.h6 .hi{flex:none;width:36px;height:36px;border-radius:12px;background:var(--grad,linear-gradient(135deg,#ff7a2a,#ff4d0a));display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(255,87,34,.35)}.h6 .hi svg{width:20px;height:20px}.h6 .ht{flex:1;min-width:0}.h6 b{display:block;font-size:12.5px;line-height:1.2;font-weight:700}.h6 small{display:block;color:var(--muted);font-size:11.5px;line-height:1.3;margin-top:3px}.h6 .hx{position:absolute;right:8px;top:8px;font-size:18px;line-height:1;color:var(--accent)}' +
 '.ahd{margin:0 0 14px}.ahd h2{margin:0;font-size:26px}.ahd p{margin:3px 0 0;color:var(--muted);font-size:14px}.ahc{display:flex;align-items:center;gap:14px;width:100%;margin:0 0 14px;padding:18px 16px;text-align:left;border-radius:24px;background:var(--card);color:var(--text);border:1px solid var(--line);box-shadow:0 8px 26px rgba(255,87,34,.12);font-weight:400}.ahc .hi{flex:none;width:60px;height:60px;border-radius:18px;background:linear-gradient(135deg,#ff7a2a,#ff4d0a);display:flex;align-items:center;justify-content:center;box-shadow:0 6px 16px rgba(255,87,34,.4)}.ahc .hi svg{width:32px;height:32px}.ahc b{display:block;font-size:18px}.ahc small{display:block;color:var(--muted);font-size:13px;margin-top:3px}.ahc em{display:block;font-style:normal;color:var(--accent);font-size:12px;font-weight:600;margin-top:6px}.ahc .hx{margin-left:auto;font-size:28px;color:var(--accent)}' +
 '.asx{margin:0 0 14px;padding:14px 12px;border-radius:22px}.asx h3{margin:0 0 2px;font-size:17px}.asx .sb{color:var(--muted);font-size:12px;margin:0 0 8px}.asx table{width:100%;border-collapse:collapse;font-size:12.5px}.asx th{color:var(--muted);font-weight:600;font-size:11px;text-align:right;padding:4px 2px}.asx th:first-child,.asx td:first-child{text-align:left}.asx td{padding:8px 2px;border-top:1px solid var(--line);text-align:right;vertical-align:top}.asx td:first-child{font-weight:600;font-size:12.5px}.asx .lb{display:inline-block;margin-top:3px;padding:1px 7px;border-radius:10px;font-size:10px;font-weight:700;color:#fff}.asx .lb.h{background:#16a34a}.asx .lb.n{background:#0ea5e9}.asx .lb.r{background:#f59e0b}.asx .lb.x{background:#ef4444}.asx .up{color:#ef4444;font-weight:700}.asx .dn{color:#16a34a;font-weight:700}.asx .ze{color:var(--muted)}.asx .nt{margin-top:8px;color:var(--muted);font-size:11.5px}.asxs{width:100%!important;display:block!important;padding:15px!important;border-radius:16px!important;font-size:16px!important;font-weight:700!important;background:linear-gradient(135deg,#ff7a2a,#ff4d0a)!important;color:#fff!important;border:0!important;box-shadow:0 8px 20px rgba(255,87,34,.35)!important}' +
 '.ach{--g1:#ffb300;--g2:#ff6a1a}.ahero{border-radius:26px;padding:18px;background:linear-gradient(135deg,#ff7a2a,#ff4d0a);color:#fff;box-shadow:0 12px 30px rgba(255,87,34,.35);margin:0 0 16px}.ahero .r1{display:flex;justify-content:space-between;align-items:flex-end;gap:10px}.ahero small{opacity:.85;font-size:12px;letter-spacing:.4px;text-transform:uppercase}.ahero .pt{font-size:40px;font-weight:800;line-height:1.05}.ahero .lv{text-align:right}.ahero .lv b{display:block;font-size:20px}.ahero .bar{height:10px;border-radius:6px;background:rgba(255,255,255,.3);margin:14px 0 6px;overflow:hidden}.ahero .bar i{display:block;height:100%;border-radius:6px;background:#fff}.ahero .nx{font-size:13px;opacity:.95}' +
 '.acat{margin:18px 2px 8px;font-size:16px;font-weight:700;display:flex;justify-content:space-between;align-items:center}.acat span{font-size:12px;color:var(--muted);font-weight:600}.abg{display:grid;grid-template-columns:1fr 1fr;gap:10px}.ab{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;padding:14px 8px;border-radius:20px;background:var(--card);border:1px solid var(--line);min-width:0}.ab .md{width:60px;height:60px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:28px;background:#d4d4d8;filter:grayscale(1);opacity:.7;position:relative}.ab.on{border-color:#ffb86b;box-shadow:0 6px 18px rgba(255,150,40,.22)}.ab.on .md{background:radial-gradient(circle at 30% 25%,#ffe08a,#ffb300 55%,#ff6a1a);filter:none;opacity:1;box-shadow:0 4px 14px rgba(255,150,40,.5)}.ab b{font-size:13.5px;line-height:1.2}.ab small{color:var(--muted);font-size:11.5px;line-height:1.25}.ab .dt{font-size:11px;font-weight:700;color:#d97706}.ab .pg{width:80%;height:5px;border-radius:4px;background:var(--line);overflow:hidden;margin-top:2px}.ab .pg i{display:block;height:100%;background:#a1a1aa}.ab .pp{font-size:10.5px;color:var(--muted)}.ab .lk{position:absolute;right:-2px;bottom:-2px;font-size:14px;filter:none}';
document.head.appendChild(css);
var grid = document.createElement('div'); grid.className = 'h6'; grid.id = 'h6';
grid.innerHTML = CARDS.map(function(c){ return '<button type="button" data-h6="' + c[0] + '" aria-label="' + E(c[1]) + '"><span class="hi">' + IC[c[0]] + '</span><span class="ht"><b>' + E(c[1]) + '</b><small>' + E(c[2]) + '</small></span><span class="hx" aria-hidden="true">›</span></button>'; }).join('');
var ft = $$('ft'); ft.parentNode.insertBefore(grid, ft);
function go(t){ tool = t; HR = false; $$('hmain').classList.add('hidden'); $$('htool').classList.remove('hidden'); renderTool(); window.scrollTo(0, 0); }
var HR = false;
grid.addEventListener('click', function(e){
  var b = e.target.closest('button[data-h6]'); if (!b) return; var k = b.dataset.h6;
  if (k === 'assess') go('ahub');
  else if (k === 'cup') go('ach');
  else if (k === 'trans') { var t = document.querySelector('#ft button[data-k="trans"]'); if (t) t.click(); }
  else { var id = { goal: 'wgBox', chk: 'wcBox', work: 'wkBox' }[k], bx = $$(id); if (bx) bx.click(); }
});
/* ---------- helpers: data ---------- */
function U(){ return sess(); }
function recs(key, e){ return ((load(key, {}))[e] || []).slice(); }
function lastD(key, e){ var a = recs(key, e).map(function(r){ return r && r.d; }).filter(Boolean).sort(); return a.length ? a[a.length - 1] : ''; }
/* ---------- Assessment hub ---------- */
(function(){var st=document.createElement('style');st.textContent="/* Assessment hub \u2013 reference redesign */\n@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');\n#htool:has(.ahv)>.top{margin:-24px -16px 0;padding:22px 16px 18px;background:linear-gradient(100deg,#ff5a00,#ff7a1a);border-radius:0 0 4px 4px;font-family:Poppins,Rubik,sans-serif}\n#htool:has(.ahv)>.top .back{background:transparent;border:0;color:#fff;box-shadow:none;font-size:0;width:44px;height:44px;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M19 12H5M11 5l-7 7 7 7'/%3E%3C/svg%3E\") center/28px no-repeat}\n#htool:has(.ahv)>.top h1{color:#fff;font-weight:700;font-size:26px!important;font-family:Poppins,Rubik,sans-serif}\nbody:has(#htool:not(.hidden) .ahv){background:#fff8f3}\n@media (prefers-color-scheme:dark){:root:not([data-theme=\"light\"]) body:has(#htool:not(.hidden) .ahv){background:var(--bg)}}\n:root[data-theme=\"dark\"] body:has(#htool:not(.hidden) .ahv){background:var(--bg)}\n.ahv{font-family:Poppins,Rubik,sans-serif;padding-top:16px}\n.ahv .hero{position:relative;overflow:hidden;border-radius:22px;min-height:136px;margin:0 0 20px;background:linear-gradient(115deg,#fff1e6 0%,#fde3d0 58%,#fbd9c1 100%);box-shadow:0 8px 24px rgba(255,106,0,.12)}\n.ahv .hero img{position:absolute;right:0;top:0;height:100%;width:auto;max-width:50%;object-fit:cover;object-position:right center;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 22%);mask-image:linear-gradient(90deg,transparent 0,#000 22%)}\n.ahv .hero div{position:relative;padding:22px 0 22px 18px;width:56%}\n.ahv .hero h2{margin:0;font-size:20px;line-height:1.15;font-weight:700;color:#111}\n.ahv .hero p{margin:8px 0 0;font-size:13.5px;line-height:1.35;color:#555;font-weight:400}\n.ahv .ahc{display:flex;align-items:center;gap:0;width:100%;margin:0 0 16px;padding:16px 10px 16px 14px;text-align:left;border-radius:22px;background:#fff;color:#111;border:0;box-shadow:0 8px 26px rgba(255,106,0,.10),0 1px 3px rgba(0,0,0,.04);font-weight:400;font-family:inherit}\n.ahv .ahc .ai{flex:none;width:68px;height:68px;border-radius:18px;object-fit:cover;box-shadow:0 6px 14px rgba(255,106,0,.28)}\n.ahv .ahc .dv{flex:none;width:1px;align-self:stretch;background:#f0e1d6;margin:2px 11px}\n.ahv .ahc .tx{flex:1;min-width:0}\n.ahv .ahc b{display:block;font-size:17px;line-height:1.2;font-weight:700;color:#0f1b3d}\n.ahv .ahc small{display:block;color:#5b6070;font-size:13px;line-height:1.35;margin-top:4px}\n.ahv .ahc .tg{display:flex;flex-wrap:nowrap;justify-content:space-between;margin-top:10px;padding:7px 4px;border-radius:12px;background:#fdebdd;color:#c2561a;font-size:10px;font-weight:500;gap:0;overflow:hidden}\n.ahv .ahc .tg i{font-style:normal;flex:1 1 auto;text-align:center;position:relative;padding:0 2px;white-space:nowrap}\n.ahv .ahc .tg i+i::before{content:\"\";position:absolute;left:-1px;top:15%;height:70%;width:1px;background:#f0a878}\n.ahv .ahc .hx{flex:none;margin-left:6px;font-size:30px;line-height:1;color:#ff6a00;font-weight:600;align-self:flex-start;margin-top:8px}\n@media (prefers-color-scheme:dark){:root:not([data-theme=\"light\"]) .ahv .ahc{background:var(--card);color:var(--text)}:root:not([data-theme=\"light\"]) .ahv .ahc b{color:var(--text)}:root:not([data-theme=\"light\"]) .ahv .ahc small{color:var(--muted)}:root:not([data-theme=\"light\"]) .ahv .hero{background:linear-gradient(115deg,#2a1b12,#3a2218)}:root:not([data-theme=\"light\"]) .ahv .hero h2{color:#fff}:root:not([data-theme=\"light\"]) .ahv .hero p{color:#ccc}:root:not([data-theme=\"light\"]) .ahv .ahc .tg{background:#3a2218;color:#ffb48a}}\n:root[data-theme=\"dark\"] .ahv .ahc{background:var(--card);color:var(--text)}:root[data-theme=\"dark\"] .ahv .ahc b{color:var(--text)}:root[data-theme=\"dark\"] .ahv .ahc small{color:var(--muted)}:root[data-theme=\"dark\"] .ahv .hero{background:linear-gradient(115deg,#2a1b12,#3a2218)}:root[data-theme=\"dark\"] .ahv .hero h2{color:#fff}:root[data-theme=\"dark\"] .ahv .hero p{color:#ccc}:root[data-theme=\"dark\"] .ahv .ahc .tg{background:#3a2218;color:#ffb48a}\n";document.head.appendChild(st)})();
var HH = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAQDAwQDAwQEBAQFBQQFBwsHBwYGBw4KCggLEA4RERAOEA8SFBoWEhMYEw8QFh8XGBsbHR0dERYgIh8cIhocHRz/2wBDAQUFBQcGBw0HBw0cEhASHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBz/wAARCAERAb8DASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD7oHWg5o4ozXIdYe1LmkFFACij1pM0ZoAXNGaM0maAFzQDzSUUAL0FNNLUcjdqTdgSEJz9KYaTNLWdzRIKazADJ6CnVVuJMnaO3Wok7IqKuxC+9s/lSVFup4NYXubWsOAycAVaQADAqONNq5I5NSA4rWKsZydxxpM0GmE1ZBKRkdKxNcvzAnkRnEsg+Yj+Ff8A69aV1ex2Vs00nbgD+8ewrjJ7h7iV5ZGy7nJrgxuI5I8kd2duDoc8uZ7IeMYHA/Kg4z0FQq9BevI5j1eUeQPQU4KCOgqInNODdKOYLDwADnAoCBmBwPypcHBqjNrFja/626jBHYHJ/SqUW9EiblHxf4NtvFsFnvvruwmtWJWW1K5ZT1UggjHFfOXxr8Cw6FqGlTvqsksZkZRBezbVlVhlWXoCykEMPQg96+jJvGmlKdomc/RaxPGfiHwvc+EtQl8SQ2S6HEu95dSQNGrfw4XqWz0A5NdNOnKUtiVVcFq9D54sPE/hCw02MXWt6banHMfmjI/AVzzeONFvdWNvpMV9qMKjL3VvARHGO2ScE1yDeELHVEl8X6HpNtNo81w0YeNOYG9Gib7mRyM5Fdt4amZbf7Pb2TRljl3kxlz6mqr0YUVqm2ehCfPrCaa8jvfDHiKzZdm4Bh68VvXesqzfKeK4u10dYphPMVXbyccV5v48+LC2d4+naE6yXA+V7vqkX+7/AHj+lcEKUqkrQNZ1VBXmdZ8TPiFJp8Z0bSpv+JtcLiSRefsqHv8A75HQdutXPhJp8Wn2ka8Ig5x3Y9yT3Jrw/T7dpZRLJO8kkjbnduWYnqSfWvffAkcdpbxvtOcdWp1bRjyRJptzlzM9otIRcxEkHDDFXNMtzG5RuMVS8PX6XCAZrpBCqOrkcGlCN9TKpKzaMjxH4MtdfsnV4xvI4OK+PPjN8BF0q1v9eSSOzit13yTPwjegPuTwMc1962aLIuARj3OAK/Pz9pn4uN8T/FA8PaHOf+EV0uUhZE6Xsw4aY+qDkKPTnvXrYChUlUTpu3c8nHYinGm41FfsfOEkJADZBBHBFTWN15TGOVS0D/K3t710U+j28aB2wiLxgdWNes+C/wBlfXfF/hCHXWv002W+/eWVtPEW3xdnc9Vz24PFe9XqQoxvVdkeFh6VSrO1JXZT+DHiG18PXs0OqL5mkagn2a5dhuEefuSj6HrX0h4b0/8A4RLX7ZVO+y1yPy2fOR9oQZDZ/wBpa+Yde+Enj/4WA3Go6LJd6VHndc2f76AqfvK2BlQfcDFeq/DLx7b+INDt/DJvVa5gZbzRbiQ/N8hy1u/+0ozj1FfNZphlVhKpB3T3t+fyPpcBinScaUtGu59DBVZvur+VTbUA+4v5VHE2/wCYDG7nHpTmOK/O0fbbjX2kfcX8hTBEmc7F/KlPWnZABJ6UXGineyJEmAq7m46VUtL65sHElrczwOOjRSFD+hqO5m86Ut27VCTxXDOtLn5ou1jthTXLaR3uhfF/xFpMirczJqVuOqXIw+PZxz+ea9m8J/EPR/F48u3lNvqGMtaTEB/cqejD6fiBXy0DSrLJDIksUjxyxtuR0OGU+oPY17+WcUYzByUaj54dnv8AJ/0jxMx4aweLTcFyS7r9Vt+T8z7PHIp9eWfC74lt4hC6TqzqNVRcxzdBcqPbs47+vWvUyRX6lgcdRx1FV6Lun+Hkz80x2Bq4Gs6NZar7mu68jMo9qKTrQIKWiigAo7+1J0pe1ABR0NJS+lMAooo96AGsdozUNK7bjn0pvWsZO5pFBjJpc0nQU1mABJpDsNlk2L7npVQinM5ds9u1N7+9c8nzG8VYSpYE3NuPQUxVLkKOtW1XaAB0pwjd3CcrKw+mk07NNIrYxFU0jDgn8aBxWJ4l1PyIhZxN+8kGXI/hX0/Gsq1aNKm5y6GlGlKpNQiYmramb+6wh/0eLhPf1NU92RVbdinq9fMSqynJyluz6KFJQiox2Jt2KN9QlqTdip5yuUto2abK4trd7mXiJenqx9BTtPj+0zLHnC9WPoKx/HupLDbGOLhVGAB2r0MJQVSLqS2RyVqjjJU47s5vVfEclyWE0xWIdI1OF/H1rh9Y8SpHuSMgD2rH1PUJZJCoY9arWuitex3F5cyrb2NqjTXFzKcJEijJYn6Vtdt2RrGKirsm1HxzpHhXQrrXtYdltbVfuj70zn7sa+rH9OtfMnjD4h6t8Sb19V8QzfZ9NtQXttOjP7q0Q9OP4pG9TzVL4i+MZfiBrkDWyPFoVoWXTLR+rjOGuJB6k9B9B65xdBg/trxfo2hwIbi2iu43uc8iVgw3Z9gOK93C4ZYeHtJ7/kfPYvFPE1PZ09vzPavhV8L/AIjwKPFLCGw0HVoQj6XcE7ri3x8jbQPlI6qTz+Brs4/CWs210Ql9axw54LxOXH4DivojUdRW6s12KANoAA6ADtXnWvXssVrKkX+tbgHHSvLxclVfPM9nBQdGPJA88+ImhQW3gg7dVmn1WS5RXBbYDERyqoPfua8S1HwHcR2/nJGQOvAr6DsPC0WokyXod5Ou5jmr2peHTLbG3hhBbGAT0H1rzlXs/cVkek6F4++7s+evAOjXOo6n9lZCRHjJPavqPRfB6pZxxpyQOSOn51jeDvBljod0itGJMtvldh99v8BXrrujxqI/lXH8PFYVXzzbNKfuRSM3Q9FWxyHYDHvWvdX0Fum1p0JHoc1DBpscsgMhJHuap/EjxZoXwq8DX/iK8ginnjHlWdq3W5uGHyJ9O5PYA1tQpTn7sUcmIqwh78meE/tGfHP+xtEfwXoU0i6pqceL6ZODBbN/APRpOnsufUV8nW4S1iY7C079QBwg9Kmn1G+17WL7XNWnNxqWoTNNJKR1Ynkgdh2A7ACn6ncn7KIEIUy8E+i96+vwmGWHpqHXqfJYrEOvUc+nQ6f4MeCZPid48t4bi2ml0KwInvAg/wCWQPC/V2GPpmv0CluL2YKtvYwwRqAqKzcIoGAMD0FeS/s7+EpPAPwqt7qa38vUvEL/AG6TcMMsOMQr/wB8/N/wKvXNNujKmWPNfPZliPa1nHpE9/LaHsaKnbVgiagOZrwRgjlYkH9a5HVPgR4C8W6gt/cafJYawjiRdQ0txbShx0YhRsY/UV21zllIHerGj2b+YCScVx05yhK8TtqQjOHvGfP4F1CyiBtZ1v1UdeI5W9yvTP0NcxdCS2nMM8bwyj+CRSp/I17TDbsYxTLvSoNQi8m9t0uIv7sgzj6HqPwrzsVkMKnvUXyv8P8AP8zrw2cyp6VVzL8f8vyPGEOaqahcbE8tTy3X6V2HivwhJ4fhN/aFptNzhw3Lwk9M+q+/5155PMZHLHqTXyeOo1cLL2VVWf6eR9NgalPEx9rTd0MJyaGpoNL1ryz07AKKM0g60hlu1lltpY5oJGiniYPHIvBRh0NfUfgXxUni3w9b3xAW5X91cIP4ZB1/A9fxr5WDYFek/BHXDZ+JrrTJJNsF/DvAJ4Eic5/75zX1fCeYywuLVCT92enz6P8AT5nzHE2XrE4N1UvehqvTqv1+R7oTR2o7Uhr9NPzcBS96Sgd6AFopB1paACiiigAqN37fnTmbaM1ASSc9zUydtCooCcUmaOtFZGgjVWnfJ2D8amlfYvuelVPes5y6GkI9Re1HSkzmpYI9zbj0FZrV2Ro3bUmhj2rk9TUhGKX2pDzW6VjnbuwFGOKTFOyNpJIAAySe1MGUdT1BNMtHnfkjhF/vN2FcDLcyXEjyytukc5Y1Y17VTqd4WQn7PF8sY9fVvxrLV8V8vj8Z7apaPwr+rn0WCwnsoXlu/wCrE5bNAao91NL1w8x28pPnmnfeqANV2wKqXnflYxwPVu1a0YurNQXUzqyVOLkyVnFhHsB+fGX+tcF4kne+lKDJzXR6he+YzDPJqrp2lC5mEkmNte/ZRiqcdkeXHf2ktzidP8Ey304JQ4J7186fHL4mxeJryXwP4ZmJ8NWEoXULiE4/tK4B4iU/881PU9CRnsK9k/ac+K7eFNMHgXw1P5Wvanb77+6jPNhatxgHtI/buBXyVommC2VYo12cbFB/5Zqep+p6k16uBwST9rL5Hl47GymvZR+ZlaxnSrLzIsSX9y4ihCD774xkD+6g4A9a91+CHwmbw5bQ6pfR5v5QGwRyuawPgr4C/wCE98W3HiG5iJ0jST5FnGRwzev9fxr63tdGjhiVQoGPaubMsXefsobLc6sswnLD2093sMs3L2+xhz2rMutKSaVmK5JrporJVAFTfY1PJFeTUm5Kx68EoO5zlppAQDCVo/2XGsZLAZrXW1Kpxx6VWlR+Qaw5Ekbe0bZkjTEEm5QBWlHDsAGaicFM+tPtvMmYKqkk8YFZpamjeg+W6W1VpJJVjijUu7ucKigZJJ7ADmvhf41fFOX4t+Lh9mkkXw1pQaKyQ8bwfvTEf3nxx6KB616N+0t8WftJn8DeH596htmq3MbcOw/5d1I7D+M/8B9a+dLWIQIEByc5J9T619LlWDdNe2qbvY+YzTGKo/ZU9luPZMfdAAA4HoBXV/BvwQ3xR+JmjaE4P2F3M92R/DbR/M//AH1wv/Aq5W9G21IBwznb/jX1v+xJ4L+yaL4g8Y3EWJtQm/s+1YjpFHhpCPYuQP8AgFeliq3sqbkedhqXtaiifSetaaksSqkapGgCqijhVAwAPbFcsR9jJXpivRLiESRniuM1myKkkCvkqsNbn1dGenKVIbrzCozXRaZMoI7VxaFo3HUGtS21Dy+/IpQ0ZpON1Y9RsLiNgASK05EjZcjFeb2OskEYNdTY6kZVGTXo0q8WuVnmVsPJPmRcu0jkjkhmjWSCVSkiN0ZT1FfPvinw9L4b1qS0JZ7aQebbSn+OM+vuOh/+vX0DKd4zWJ4m8Mp4p0V7VVAv4CZbVz/exyn0YcfXFeRnWWrHUXyr346r/L5/mepk+YfUqvvv3ZaPy7P5dfI8FxgU3NSSgoSrAqynBB6g+lQd6/NGrOx+hrXUfTgKaDS54oCwE1c0S+fTdWtrqMhXTcMn3UiqDGnRYDrn1/oa1oScakZLdNE1IKUHF9UfYVJmjHFHav3E/EgpaTrRQAtBoooAKOtFRyPgbfWhuw1qRyNuPHQUzNLR1rFu5okA4pGYAZPQUucVWuHydo6d6mTsikrsjZy7k9u1NJpKK57m6QqruIUdTV5VCgAVBDHtGT1NTg1rCNlczm7inijNNOaM81oQK1cv4r1ryI/sELfvJBmUj+Few/GtrWNTj0mwkuXwX+7Gn95uwry2a4kuJXllcvJIdzMe5rxs1xnso+xg9Xv6f8E9XLMJ7WXtZLRfn/wCctmmg81GGOKN2K+b5z3+Um3UE1CGpVbJo5g5SXdgU3VLz7DbRxZwcbm+pqS3XfMgPIJGfpXM+LLppmmdenOK9PL42UqnyOLE+9KMPmVbzXYoVZ3YcD8/St7xx4ttPhp4DvfEd8gc2kK+Vb97i4fiOMfViM+wNfOfjfxW+mSW3znCzxMw9QJFyK3f2itc/wCEz8cW/h+Jz/YfheNLi4Cnia+mTKr/AMAT+dfQYCj7edmeVmFT2EVbqfPSC/1zUdQ1vW5zcalfzNcXcxP+tlP8I/2EHyj6VS1K4FtZ3zqcOI9in/eOD+ldFqzLH+6jACgYAHQCuT1NQ0Mm5WZCMOF649R7jrX02kVZHzb1ufbXwD8JwaN8JfDzIg8y8h+1SEDqXJP8sV38kQTIxXi/7N/xd0nUPCun+DdTvoLXXNOUxWplcIl9DklSjHjeM4KnngV7tJaP5pV1Kn0YYNfGYyEoVWpLU+rwlWM6aszJKnPApDLtIBrXltBFGWIrnml869ESc81zJO9jrumrmtF8yZqCWPc2O9aqQYiWOJS8mOQozj8q4Hxh8VPB3gFJDrmuW6XSDiytiJ7hj6bF6f8AAiK6nRcmoxV2c/toxTlJ2R0ptTIwVVJY9gM184/Gz9oe30Jbnwt4Kuln1eTMV5qkBDJajoUibo0nYsOF7c1578UP2i/EPxAgn0vQIZNC8PS5SQq+bi5X0eQdFP8AdXA9Sa8XhtEtgNnXGM/56V6eDypRkqlb7v8AM8rF5o5xdOjt3JkiEaHPLt1Oc/rQgGMY+YVJEm84zj60hXBr2zxirqEhXauOUjZ8e9fpz8IPCqeDfhf4R0ZUKvBp8UkwIwfNkHmPn/gTGvzFK79XjVz8jPCp+hcV+ucxAbC4AGAMemK8rNJe7GJ6WWx99sbgEYrI1GzEqmtQVHOuVPFeLJ3R7UdGcBfWPluePxrMcMh9q6zU1Vcg1zlxt5xxXK2kzthdoS0mZWHPFdZpd2QFBNclCgHIrXs5/LIyelXCVmTUVzvreYOBk1ZWQxMGBx71z1hd5ArXMu9OvNd0Z3Vzz507M8l+KmkCw1qPUoE222pAswHRZh978+D+JriFr27xnpf9s+GL+IDMtsPtUX1Xr+ak/lXifYfSvzzP8KqOKc4rSevz6/j+Z95keJ9thVBvWOny6fhp8gzRmmA9aWvEPZsLimeZh0A9f6Gkd6hDfvF+v9DW1Fe+h8uh9nmkpTScV+3n4aLmko7UCgBe9HSikoAGO0VWJyTUkjZOPSo85rKTuaRQlHajtSZxk9qkobI+xfc9KqHNSO+9ie3ao85NYSd2bRVgNSQpubd2FNC7iFHU1aRQowO1OEbu4SlZC4pD1pTxSY4rUyHA8Ux2CBmYgKoySew9aXOK5DxrrXlRf2bA2JJBmYj+Fey/jXPisTHD0nUl0/Fm+GoSr1FTj1/IwNf1o6xfM6k/ZYvliX27t+NZOc1FuwacDXw9WvKrNznuz7GnSjSioR2RKGwKN3FRZpQajmKsS7qXdUQaprWF7qdYk6nqfQdzTjeTUY7smVoq7LlvGRBLOeAAUX3J61wvifUYbW1dSwLGu18QX8Wn6Y2w4RBtUevqa+b/ABp4maR5MPxX0lOj7GCprfqeWp+1k6jPPvH5fU7sQW4Mk0zhUUdWbPH8qv8AiDWSkkwmkEt5M3m3Uw/5ay7QCfwwAPpUOlOEhu9dn+8u6C1z/e/jf8OlcLq+ol5m5619NlFBwpupLqfPZtXjUqKnHoN1G/8AMcnNZvmbjkmqU1yWbrUQmPc5r03qeWJeaeszHyJPLYnJUjKk+uOx9xXeeFvjH8TPBdsltp3iC4ns4xhbe523UYHoBJyPwNcOhLfU1PuK8Z5rKdOM9JK5UZOLvF2PYJf2tviEbdYZtE0SZuhf7E6k/wDfL4rNT9pb4gK7y2el6TBO38f2Ldt+m9iK8yDe5/OpA429ax+pUL35EbfWq1uXndjW8VfFP4l+Mg0er+LbyO2Y829u/lR49NqYFcfbaTBCxllLzynktJ3/AArSlxUDSAA/1reMIx+FWMHJvVkU7ZHA4FVWHI96lZxnGajY5qhCKQBipFG4c1GqGpFQtnjmgRk62fsszTc8Ijj8Gr9ZPD2px67oOk6pCcw31nDcIfZ0B/rX5Pa0DLHGrrhuY8/Xp+oH51+hv7KfikeKPgf4f8yTddaQZNNmGeV8s/Jn/gDLXmZlC8VLsejl07Tce57Kzharz3KBetU9RvBCpOcCuOvvEiIzqXxj3r56rW5dD6GlRctS/wCIJtkYYH7xwPrXnx8RxyXDJuGVODTfFfjSKLRb1/MHmwDzAM9wc14PeeNVbxJdSW8u62mcSLg9NwyR+dciTm7o742grM+lLS9EoyDV+O52sDXnHhrWftVvG2TmuzgmLqD1q4yZM4Lc7PTrrgc10lvPuXiuDsZiCvNdRZXHyjJ5rohM46kDoLMo0oSX/Vv8jf7p4P6GvnrVbVtP1C7tGBDW8rRnPsTXu6y4715D8Qrcw+LruQfdukS4/wC+l5/UGvE4kpKeGjU6xf5/8Mezw7NxxE4P7S/J/wDBOaFIzY4pSdoqLPNfFRR9mlcUtxUQGZE+v9DTzzzSJ/rF+v8AQ1vS+NFPY+zxRRiiv2w/CQoozS0AHSmSNge5pzEAc9qrkknNTJ2KihKMUhoJrI0EqGd/4R+NPdti579qrdTWc30NILqFJS9akhj3HJ6Cs0rs0bsiSGPaMnqalxgUY5pDW6VjBu7CikHFDMFUszBVAyWPQD1pN2Azdb1VNF0+S6bDP92ND/G/Yf1ryiW4kuJZJpnLSyMWZj3JrR8S64db1BnQkWkOUhX27t9TWNu5r4rNMf8AWato/Ctv8z6/LcF9XpXl8T3/AMiUml3cVDuo3cV5fMejyku6nbuKg3Yp2+nzC5SQvW1Eo021+Y4nlGXP90elZ2lweZObhx+6h556Fu3+Ncz4z8Ui2jdEf5j1Oa9zKqCS+sT+X+Z5uNm5P2MfmYfxD8UL5TQo/AGMA185+JNSeZn2nLk4Uep7frXSeK/EDXDuS5P41wdjcC/8Q6ZE3KG4UsPUDLf0r14Rc5+pyzap0/QueLNQXTbS00uJvks4hGfdurH8zXnF3f7yfmrS8Y6k8+o3LE9XY/rXFy3WTX2CShFQXQ+KcnJuT6mo1zk05Z+evFZC3Ge9TCQEfepXA245s9MfWpBIx54P41hiQ9mqVZJBj5qBm2JMdaXzhgnJrH89hwaU3RwQDRcVy9PdAdDzVN5ySM1Vknyfem+bRcCyH3Nmp0G7r0qlE2B61aEnAoAsADrQWHQcVC0vGKaHyc5pgOnt/tcEkRUneMBh2PY/nXv37GnjoaR4o1nwpcyBItci+026k8C6iGHUe7Jz/wABrwOMsDmOYxv2z0qoNZ1Hwx4i0/WrMfZ9Rtp0uYXX7rSIc/8AjwyCPeufEU/aU3E2o1PZzU+x+k3ibVWhVlJrxLxT4oa2dgHx+NehJ4ktvHnhnSNe0vBt9Vt1mAznyyfvIfdWyD9KwL7wRBdxE3EW/wCtfETuptSWx9zRs4Jx6nzr8RNe1KTTRf2s58lGEd3GOd0ZIw34dK5Lw6ofWb9VYmMz5XnoDivSvir4Rh0/Sbk2YaJtpBAPBHpXj3w7umWaZJTmWJwDn07V6NK0sPKUehw1OaOJjGT0Z9S+DyYoYhnjFep6aMoMd68Y8Naku2P5uK9c0O7EipzXmpWZ6ctjpYIypBFbNpKR3qhAAwGKtRDawArdHI9TcikLAVx/xOsQI9IvwOoe2Y/Q7h/M11lsMjrTfFulnV/B2oRouZrUC6j9SV+8P++SfyrHHUHiMLUp9bX+7U1wNdUMVTm9r2fz0/U8Mdhk1HmkZtxyOh5pRxX53sfoiVhxOBSJ/rU+v9DSFqEP7xPr/Q1rS+NA9j7QxmjtSgZobiv2yx+EAaQelAOabI20cdaTGMlbJwOgqOlptZNmiQtIeBntR2qKV/4RUt2KSInfexPbtTcZpc0nSsWbLQVV3EAVaVQoAHSmRpsGT1NSfjWkVYzk7gTSdaQ8mlqiQNcP488QeRH/AGVbt+9kAa4Yfwr2X6nqfauk1/Wo9B0yS7kAaT7kMZ/jfsPoOprxia4kuZpJ5nLzSsWdz3Jr5/PMf7KH1em9Zb+S/wCD+R7mTYH2s/bzXurbzf8AwPzJAwFBaot1IWzXyHMfVcpKGzTt3FQBqXdnilzBykuaVQzsFUZZjgD1qPdU0t9Bolo19cuFcg+ShPJ/2q6cJQliKigvn6GNeoqUHJj9e1iHRLBbVHBkA+bB6t3NeAeMfEDSSOC55pfG/jlpLhnWTODnrXl+t+Iftjlw3B7V9bFJWjFaI8bZOT3ZV1m/MhO01laJKY9as5m6RyFv/HSP600brx+5zXS6B4fMkyF1xk/lXTSdpJnPVi5JrueV+JLjddTN6sa5OWY7s5rqPFVpJYanf2kwKy28zIQfrXGzSfMRX1DnfU+QcXHQspcepqdZQejYrK3+9OU/7VK4jXGTyHpQ8i/xVlDdzhqUNID96i4Gt9ofIBNP+01lCV+5pwnOKdxGiZsnrT1l7ZrMWXnrUol496ANNJsGphccVlJN61IsvvTA1BKD1NSK3FZqScdamWfjii4y85ypA5+lZdzIbiFrWSYqpOUD9EYdCD2qZpJHB8s/OOlV/wC1LlG2XdjHOnrjBpMZ71+y58U4tB1NvB+vSrDpuoT5tZZDhbW6PG0+iSdj0DfWvr3VIfIDqy7SvBB7V+Z0r6ddmNrfdbXONpSU/K4/uk/yNfR/wm/aKN3p9v4b8XXJ8+ICGz1WVvvgcCKY/wB4dA/fvXg5ngG71qa9f8z3cqx/K1QqvTo/0Om+KipLYXAPofwr5s8LaBqd54qjh0q1e4lm3K0S91Azn8MV7542uJ9auPsVuheSRtoC9811fgnwXa+D7HzEVTqUy/vJR/D/ALIrwK+YQwGHcp7vZdz6KGDlja6jHp17HkfhzWmSVVJIwcYPavcfCeqeaiZNeQePvDjaFrzahbJts75i+B0ST+Ifj1/Out8D6lvRFZ8YrSFSFelGtT2Ycs6c5Up7o+gdPut6A57VqQsGb3rj9Fut8Ywa6y1OSpq4mTWp0FkAcY61uWcgjbDjchyGX+8p4I/KsKyOOSea00k2kGuqk7anHWjfQ8C8TaM/h/xBfac33IpN0Tf3o25U/kazN1eqfFrR/tFhZa3GPntz9mnI7oeUP4HIryjPFfn2a4T6tipQW269H/Vj9EyrFfW8LCo99n6r/Pf5js0I371M+v8AQ03vmmof3qfX+hrjor30eg1oz638Y+PfDfw70aTWPFGr22maeh2iSZuZG/uoo5Y+wr5+1D9vT4ZQzslvp/iO6hBwJktFUH3wxzXyz+2j4v1HxD8c9V0u5mcafoCR2dpCT8q5UM7gerE9favQvgN+yD4X+K/w2sfEt/4uvvt98HJtdN8sizIYjY4PJbjJ6dRX7rGmlHU/n2Um2fVHwv8A2k/h38Vb0afoestDq5+7p2oRmCZ/9zPD/ga9Xc7jmvzcuf2H/iXo/wAQGttC1Cy/syzljubTX55vI2kHI+QZYSKRyBX6L6at3Hp9ol9Mk98kKLPNGu1ZJAoDsB2BbJx71zVlFaJnRRbe5ZpCaWjjFcxuhrHaue9Vjyae7bj7U36VnJmkVYbipIUycnoKQLuIFWAAowKIoJS6CYzQemKWitCBoGKR3CKzuwVFBJY9AB3pSa4D4i+IjDENHtn/AHkoDXDD+Feyfj1PtXJjcXDCUXVl02832OnB4WeKqqlHr+C7nMeKvELeIdSLxkizh+SBT6d2+p/lisMnFMB4pCa/Oa1edabqTerPv6NGNGCpwWiJN9Lmoc04NWXMaWJN3FAfFMqWztXv7uK2Q4Lnlv7o7mqinOSjHVsmTUU5S2Ro6dp5uI2upjstY+pP8Z9BXi3xfh1m7E1xZ6mrMM7YmXaAOwBFe269fJDbiCH5YYV2ov8AWvDPG9w8qSEmvssLho4SCitW93/XQ+eqVXiZc0tuh813niud7r7Jfbo7wEq6OMc+v0NUWunaXAPBrf8AFfhl9ZLyRxk3Ccoy9a5DSHlkuRb3AIuE6g9x616ns4uPPH5nA5yi+SXyPS/CVj9oZWcV654d8PPeXMcUadepPQDuTXH/AA/0d5vL+QksQAB1r3nTLGPS4BAmDK3+sYfyHsK83H42GBpuo93svM9DC0JYmShHbqz5y/aX8BJpUtn4o09Ha0uVFrfNj7koHyOfQMOPqK+Y51+Y+tfpJ4iSxv8ATZtMv7aO6tbtDHNDIMqyHsf6ehr88PEFnZ2+rahDp7TNDHdSRxRMpZljBwMn1rq4azaeNpSpVdZQ6+T2+48nP8sWEqRrR+Gd/vRgM+M+tNLsKshY4Ww8EhbvnirCXEIH/Hq2PrX1KPmjNE7inrctWi13afxW7D8KYZ7Bui4+ooAqi4JxmpPMyKlxZt0YA1E6IPutkUAKHxg1Is1VScd6QvTuBfWXNSLKdwNZokIqVZuaOYDUWXHen+cPWqSEsPlyT6Cq0s5QkOGQ/Si4zVE1xGwZUf2IFX7bXWjIFxb7h9Ky9M1q5t8KsiSxj+FxXQrrUdzGI3s4w7/KGHQU7ghhvrG4Z3+yqFfgAjtWZqFhAYmktTsOPmjb7pFadzFtxtiQoOBtrtPhV4Ji8beIQl2h/syxAnuR/f5+WP8AEjn2FYYnEU8NSlWqu0Yq7NsPQniKsaNNXlLRHsPwE0rVbPwVDda0N01w26z85cyxW+OASexPI74r1Qj5ahjXZgABVAwAOAB6VIzcV+H5ljp47ESry0vsuy7H7Jl+Cjg6EaMdbLV92Zms6HDr+nT2E2B5gyjf3HHQ15Lo0k2jam9pcAo8bFWU+or2xG+avN/iZpf2W8g1aFcLN8smP7w/+tXucO4q/NhpPzX6nm5xQ5Wq69H+h6N4Z1MSIoBr0fT590Y9q+fPBmrlhH81ez6PqAKA7q+ma5XY8N+8ro761kGFx0q482BWDaXOVHNXvOyPWrU9DBwuy/e2qa5o+oaY/S6hZV9nA3KfzH6188AMBhuCOD9RX0JYzGKRJB1Rg35GvF/Gdj/ZfijVbcfdExkXjHytyP514PENHmpwrrpp+q/U+i4bq8tSpQ76/o/0MM4zTV/1ifX+hpC3NNQ/vU+v9DXzFFe+j65rRnS/tSfsqXfxU1YeLvCE9tH4jMSxXdlcv5aXgXhWV+iuBwc8Gvi/UPAnxP8AhJeySXejeJdBmQ/NdWokVGx33xnaw96+hf2gv2mvi/8AD74oa94btpbLSLC3l32QFmHM8B5WTe33s8g4HHSvSfBn7eXga98PxDxTY6tp2rpEFngt7f7RBO+OShHQH0YcZr90hKcFa1z+epKLeh86fDb9s34geC9Qt4tfv28T6CGAlgvQPtCJ3McoAOR6NkGv0q8P63YeJ9B0zW9Lm87TtSt0ubeTGCyOMjI7HsR6g1+PHxQ8Q6b41+Imva7oGijStN1O7Mltp8ajK5AH3V43MfmwOAW4r9VfgP4Y1DwZ8HPBmhaqrJqNnp6+fG3WNnZn2H3UOB+FRioRST2ZpQk72PQqjlbsKeeBmojzXns7IjMUnSlxT40y249BWaRd7D0XaOepp2KDQTgVqQFITQTxTHdY1Z3YKigszE8ADqaTdgSMnxJrkfh7S5LtgGmPyQxn+N+34Dqa8RmnluppJ55DJNKxd3PcmtTxb4jbxHqzTISLKHMduh/u92+p/lisUNxX57nGY/W61ov3I7efmfd5Tl/1Wjea9+W/l5f5+Y8HigmmbxSbq8fmPVsO3Um/FMLUwtU8xXKWg2a7DwvppXTrq/ZcGX91GT/dHU1yek2p1C6WMnES8u3oK9Ws4lbSIURQqYIAHYV9Fw7hlVr+0l9lO3rt+p4Wd4j2VJU49Wr+h5Z4hbYJBmvGfE0olZk9TXvvi3TBbwu7FVJ6Dua8gm8PnVLtioyqnnFfSTg+flPPpSXs+Y4fStEE0wYLkg81S8a/CMXaf2xpsYjuIz5mFH8XcH2YfrXoVpZrpt7sYcV3WmeUysHUNCUO5T0IxXZG0I3Zxz9+Vkcb8P8AQf7O0SC+lTbPMv7pSOVHdq6WWZbWIyP26D1NSrOHXOAqAYCjoo9KwNQu/tMvB/drwo/rX5pmmOeMrOp06eh9zlmA9jBU/vK15cNMWdjljzXzF8RNPhuPHWulWaNPNAKw4QZ2jPQda+lmOSPTPNeM3fwl+InibXdRvNP8ORm3uJ3aO4urxIlkXswGc4r6HguUYYipKTt7v6o8jjWnJ4alGEb+9+h4teaFaxtu8vcT3ZiazJbO3jziNRXvN9+zZ8U1iMj6Ro7DrhNTTNeea/8ACTx5ou83fhecqOrW8yyD9K/RfrNFP4kfnSw1bpB/ceeSW0b5AGPpVSTTFzwxGa22tLqxkMd5pd7A/o0ZplyY4xlllj/66RkVanCWzMpU5R3RiNppA6qfqKrPbMmflP4Gt1XikX5Zo2PpuqCWMk9OKqyJMJgQev50En0rcNorryoP1qF9OQn7uPoamwGWjqc78j0Iq1bC3LbZ3O09HTqPqKmGlFiArsP1qT+y5UH8D/UYosBZXRZ2US6feRTY6ANhvyp41i7tSItVsRInTcyYP596y2tJo2ykbBvWNuavQXWoRx7XmlMf92aPeKNgN+w03SNVj322FbrtHBH4UyTSYrS7dd7BI1HPox/+tWBH54lE1v5ayg5/dNj9K2NP8QmMvFqMLfvmyZCtUmUWRb4GUlPHpX1d8K/Cx8J+E7WKdNuoXn+k3ORyCR8qn6DArxf4U+F7bxB4sgl2eZY2IFzKM5XI+4p+p5x7V9NbizEnqa/P+Ncz+HAU35y/Rfr9x93wflvM5Y2a8o/q/wBPvJdwpGbIpgozX53Y+/SBDhqp6/pq61o11ZHG913Rk9nHT/CrfSkZj26104WvLD1Y1Y7pmWIoRr0pU5dUeJeH799NvjBJlSrYwa9r8PauHiX5ue1eV/ETRzY6imqwJtinOWx0Dd/8+9W/C+vlo1Utiv0Z1IVYKpB6M+HpxlCTpz0aPobT9R3BV3V0cEm5RXk2haz5rDnI9a9K0ubzIgc/hWMXrYqpC2pv2rYNcB8WLMpqenX4A23Nv5bH1ZD/AIV3cLY9qxfiNZC98JLcAZksbhZP+AMNp/pUZhS9rg5x7a/d/wAA1yut7HHU5dG7ff8A8Gx44TmhP9Yn1/oaVhjNIg/ep9f6Gvh6Pxo/QX8LPqP4mfCjwh8VtNSx8VaNDfpDnyJwSk9uT12SDkfTke1fO91/wT/8By3LSWviTxJbQk8RExSYHpuwP5V9eOc1Htr9n9rOOzPwP2UXueMfDL9lb4bfDDUIdUsdNuNT1mA7or7VZBM0TeqIAFU++CRXtLdaBwKa7du9TObnqyoQUdhrnNR96dnFFYs1Q0LubAqbhRgUKu1femk5ppWE3cWmmjOaKAA1518SvE3kR/2JbP8APIA10w/hXsn49T7V13ibX4/Deky3rgNMfkgjP8bnp+A6mvA7i4lup5Z55DJNKxd3PViepr5niHMvY0/q1N+9LfyX/B/I+jyHLvbT+sVF7sdvN/8AA/P0DdzShqi3Uhevh3I+z5Sbfik38VFvzSbvzqeYOUlLU3DOwRASzHAHqaYHrpPD+n7U+2Sj5m4iHoP71XRg6s+VGdaoqMOZl3TrMafAI/4zy59TXeeHT9ps40J4UkGuOYH0rT0XXEi0lvsrbpJZnjDnphepH8q+xyOSpV+XpZ/ofK5pGVWlzdbok8SWYvrhhHGHA4Jri/7Ois1vMQGKeIeZjHDr3I+ldszOqhtxJNUpwZgyyAMCCCD6HrXuydp85xQd6fIeHeKZVi1CMx4w1a2nXjxWDEn5pBsH07mr/iDwH591HNb3bFI+fIcfMR6Bv8ax5mNuDG0bI6ceWwwRXjZ7maoYdwp/FPT0PWyjL3XrKU9o6+oy8vML5KHk/e+lUSeKjOd5Y9TSM9fA2P0CFNRVkSdQa9N0MraW0ROAsUS4/KvMU5B+ld1f3JtbMhe6L/6DX0nDuk6kvJHznEmsKcfN/kT6v4gLhxuzXEXc7XLketOmmeTJOcmo4ostz1r6Oc3Lc+chBR2MG58MWmqalbLLCrHcCeK9KGhaRBZCL+zrNxtx+8hVs/mKydNtB9s8zbwq1qX1xsXGaqDtEiouaRz978PPBOrgx33hXSJg3UrbiNvzXFc3qX7L3w41fLW1lqGmOehs7s4H/AWBrrPtpSUEmuk0y/Dheck0RxVWD92TRM8JSmvein8jwLVP2NQQz6F4ydR/DFqNru/8eT/CuB1r9lb4l6YN1pZ6ZrCZ62V0Fb/vl8V9vxyhojg81nXNxLH91uldUc1rw3dzhllVCeysfnvqfw28ZeHFkbV/CGt2iR/elNqzoP8AgS5rmLi4ihYpI/lSf3JVKN+Rr9NLfXryEARyvg9s8VU1mw0bxQNut6DpeoZGCbm1R2x/vYz+tdkM5/micc8ld/ckfmlEqswKkMD6c1qRRAJ6V9v6l+zT8LtffzF0CbS5SPv6bdNEAfXaciuE179j+KGJ38O+M5hIPuwarbBlPtvTn9K64ZpQlvockstrwdrXPk+eGJ2w6KxJwMgVs6R4XGs3trp0DSb7lxEq7sgE98H06/hXaeI/gH8QvDsvmyaFHqltGcmXSZhKcf7n3q6D4K6A02sXuo3FvNEdNXyQk8ZRllYc5B7hc/8AfVLHZlSw2FniE0+Vfj0/ErBZdVxGJhh3Fq7/AA6/ge16NoWn+HtLttP062hhihjVHaOMKZWAwWbHUmr3ShOlK3tX4nUqSqTc5u7Z+y0aUaMFTgrJCA0maM800tiosa2HmombFOzmopDVJFJFTWdMTWdHvLNgCzIXj/3gP6jivA9N1B9Ov5IHbGxiK+iYWIII6jmvnzx94d1ZfHFzYaPp891cT/vY1iXgK3IJPQD/AAr7Lh6r7WjKg38Oq9GfJ59R9jWjXW0tH6rb+vI9L8O+IYkaMGQAn3r3PwzqkdxDHhu1fNvg34L+Mt63F7qFnayN/CqGYr7Z4Fe+eGfBGs6VGgn1OO49jAU/kTXrygoy913PLjUco+8rHoKS5IweKt3tt/aOkahZY3faLd0A/wBrGR+orNit5YkAc5x3rUsp8SRE9Awz/WtYLmvGWzOeb5GpR3Wp8/ZJAz97ofr3p0Y/eJ9f6Grur2f2HVtQt9u0RTuoHoM5H86qR/65Pr/Q1+fKHJW5X0Z+mRmpU1JdVc+0qXrRikzX7CfhI0033pTSGpKQ2nIufm9KMZNKTtGBSGITmmmg0nNK4JC9BSO6xo8jsERQWZj0UDqaCa8z+Knir7PCNBtX/eygPdsDyqdk/HqfauLH42GDoSrT6beb6I7MDg54ytGjDrv5LqzkPGPilvE2rNLGSLCDMduh/u92Puf5Vz++q4NOzX5fXxE69SVWo7tn6XRw8KFNUqaskTF6aXqMtxRurn5jXlJA1BbFRbvSnxRvPIkca7nc4A9TSUruyBq2rL2l2Lahc7TkQJzIfb0/Gu1jYBQo4AGAB2qrY2KWNqsK8nqzf3jSX15Fp1pLcznEUQyfU+gHua9rD0vYwvLfqeHiKrrztH5FHxRrI02y8mNsXU4wv+yvdqr+FLhprHT1Q/u7dJIm9mznP4iuDv8AVJdUu5LmY/M54Xso7Ct/wHqJh1d7J2/dXSnbns45H59K3yrHWx65tpaf5fideYZY4Ze0viXvP9fuTPVLCQzIegVerE0yYoGODWbet5Nl8jEHdu60/UJ1s1tDK2ZJkDADsK+4q7HxtGLcrIbdwxhd7DI9qzL/AEWy1m0wT8w+5MvLRn39RWvchpdKnmTrEm/A9Byf0ryfRPH0GneMrywF5FPY3SrPBJG4ZSCOR1rirUYTXLUV0z0qM5xd6btJFLVNOn027ktp02yJ6dCOxHtWa9emeKLNdbsUu7ZQ08AyAOrp3H4da81fG/FfC5lgnhK3Kvhex9zluN+tUVJ/Etx0AOa6/U5DJIidF2qMfhXMWEZe7t4wMl5FH6103F3fSY5AYmvV4ejpUl6fqePxHL3qcfV/kUWswik1UQBZDjpWrfv5SGsVJMuT619BNHz8Hc39PACSOTkmqOoT5Y96kgmKwbR3rOnYvISTxSbsrCiru5QnY5znFaelagE2gnmqb2+/OQajjgZDlc1izotoehWd6JVAB7fnU8i+ZXKabdOCFPBrpbV3lApXM2rFiG2C81bjgHHGadBEcA/pVpYSTnp9KtIzbEDCMcHpWbdXD5JLECtSdREhJrkNWv8ADEKaUmEFfUlN00lyqqfmJxn0rnNbvDqN/JNncowqk9SBxknvVqWZre0L5xLNlF9l7n+n51kHk185nuKWmHj6v9D6HJsNvXl6L9SLO2gtmlcYpgr5s+hQjHmk700mjPFUkWkKWqKQgDJqWGKS4lWOJGeRjgKvU11GneHGjIbCyXX97qsf09T7134LAVMVK0dF1ZyYvG0sJG8tX0Rj2OlswDXCtuIysI4Y+5/uj9a6XStEMk4kmRRgYCqOAPT/APXW7pmgiDlgWc8lj1JrfttOEZBxX2GEwNPDx5aa9X1Z8jisfOvLmqP0XREVnpqAKQoGK0WWNFA44qXiNcdKy7uUgkA132UEeapObHTzDBHGKhgy5BXtVRW8x8E4rUtykceSRTi76sUrrRHk3jyIQ+LtVXsXV/zUVzsfM0f1/oa6f4kSI/iqSSM/623iZvY4xXLwn99H9f6Gvh8WrY6dv5n+Z+iYBt4Km3/KvyPtTFMPXFSdqYQc5r9XPxRDaSnYpQueTSsO4gwoJNRFuTTnbP0FRVDZUUL1pc8UnSmu6xqzuwRFBZmY8KB1JqW7FWMjxR4ih8MaPNfygNL9yCL/AJ6SHoPoOpr53uLma9uprm4kMlxO5eRz/Exra8b+K28U6y0sZI0+3zHbIf7vdz7n+Vc4DX5rnuafXK3LB+5HbzfV/wCXkfouSZZ9Toc0178t/Lsv8/P0JgeaXdUW6k3ZrwnM9rlJd1LmoQ1O31HMFh5NdT4c07y4/tkg+dxiMHsPX8axNG07+0bnDZ8iPmQ+vt+NdshA4AwBwAO1ell9DmftZfI8zH17L2UfmSL6eteceMdb/tK6+ywPm0t26j+N+5+grovF+uf2bZ/ZYHxdXIwSDyidz9T0rzjIx9K3xtb/AJdr5m+U4P8A5iJr0/zGrwa0NLuPsmo2dznHlSq361nNx0pWYlDjrXnwk4yUl0PdqQU4uL6ntGohne8dT+5t4jJ14PpXh9/8Q9Xj1u3+0MWiiyI0P3XT2Na/jjxxqFm1lHpmbizltVS6jHDPwMke4NcNp9/bazHLYyuwD8hiNssLdiM9DX6bKoqiUlsz81oUXTbi90fSXgzxLa65ZK9uVIIw8bdRxyMV4r8RfgdpHhyNr/QI5bCBpTJHdROWNu7HOxh3Qnp6Vz+ma5q/gPUoGvZlMUrBIb+MbYp/RJF/gc/ke1e++GPGum+KrGS0vY0dJV2TQydDnrWdaEqlPljLle6f+ZrTapVPaOPMuq6/L9DzP4beKNTncaHqc0UGpxD5WblZ1/vIe9b/AIh8OqBJexuomU5ljHRv9oVF4l+Ctvc3MLaT4oNhZo/mRrPFvlgP+w4IyPrXReDU8TaRqD2Gr+FLHxUFTKahbXCo8iepjY9fpXPUwMsZS9jWSv37Pud88woYKXt8PJtdVaz9HfQ4vStlvcS3T/dt4i34ngVe8Lz+fPK5PatrxVZafrHiBPDGh250fxBqMJuBp16coQvJCuudp9jWJY+FvEegRObrTJmUZBe3IlX81p4LKK2Bo8klfW90efjM4oY+rzRdtErPcbrU37wqrcelYnnBSMtip7u6Ek5ViVl/uONrfkaxdVuhZhWchQTjJNOWstRx0jodJBNvXg9KXZuc571naVN5sQJPWtyCPcRUTHAkgtwy8ile1Cc44NaNtENvHWo7wCMEkc1kzS5VtIv3mRXWWIG1eOa5exPzg5rqdO4xmhbkz2Nu3gBGSMiryQADpSWiZArRVFrqjC5xTnY5/UIWdSBXLXOkZkywyc13N2q8gkVkTvD5gUkE5ArPkvI1jUtE8615gmovAPuwKsY+uMn9TWVnBq34hmDeINSZfu+cwH4cf0qtbW1xfHbbQSzN6RoW/lXwOMcquIm1rds+7wsVSw8E9LJfkMPIqNhiumsPBGuXhGbIwqf4pmC/p1rpbL4W7sG9uy3+xCMfqf8ACtsPlOLr/DBr10Ma2a4Sh8U0/TX8jzHBYgAEsegHJNbmn+D9SvyHkj+yxH+KUfMfovWvXtO8IWOlLm3t4426F+rH8TzWnFZQRcnGfevocLw5GOteV/Jbf5/keJieJJSVqEbeb3+7b8zg9J8HxWCbY1YlvvyN95v8B7V1NlpCRKBtArWllhiHGKpy6miA4Ir6CFCnSiopWSPAniKtZuUndsk+zpFjOBUFxdRwDgisi+1pVB+bp71zl9rm4HDUpVUtIjhRlLWRv3erKpPzYrIn1MOcZxXLXOq55Lciq39rBiSzVztuR0qCijrEvcHJNOn1lfliVhluOvSuIvPEARSkYLN6CsR9UuZWfL4LDbx2H1rDEYylhl+8evbqdWFwFbFSXJHTv0JtZvf7R1a7uQcq7YX/AHRwKqw/66P6/wBDUYGBUkP+uj+v9DXxqm6lbnlu2fexpqnSUI7JWPtU+lHWg0or9fPwgTFNdsDb3pWbaM1Bu5qZPoOKuJS4opAe1ZmgjV5h8WPFn2aAaBaSYmmAe7YHlU7J9T1Ptiu28V+IofC+jS38gDy52QRH/lpIen4Dqf8A69fNt1dT311NdXMpluJ3LyOerMa+V4lzT6vT+rU370t/Jf8AB/I+n4cyz29T6zUXux283/wPz+YzcKXNMzmjNfn17n3tiQtSA0wGlB5pBYfkVJDE88iRxqWdzhR6moicV13hjS/Ji+2Sr+8kGIwf4V9fxrbD0HWnyrY58TWVGDk/ka2mWKWFssKckcs395u5o1O+i0qymu5z+7jHTux7AfWrg4PvXmPjPXv7WvRbQPmztiQCOjv3P07CveqSjQp6fI8fB4aWLrWe27Zj3uoTaldS3U7ZlkOSOwHYD2FQbqgBxT92a8eV27s+wjBRVlsSE5pu7FJmmtSsOxT1GzS+QJIWG37rKeVrG+wX+l4e6hh1KxB4kPyyR/Rhyv45FdF1NTw5+6O/GPWvWwWbVcMlB6x7f5M8nHZRSxF6kfdn3/zRz1zqNpqlvPYOfPgdMS2t0Bu2+/Zh7isLS7jUvC17DHZXT3ltI22Fd26eP0U/3h7/AJ13Z0ew3qwto/MVtwYDnP8Ah7Vct9Ns7WVriG1hjnYYLquDXqVOJKKi1CLb87HhwyWu5JzkvlcwtU1bxbqJjthEY0bG5zKAqj866W3utZlsrVL3UiXtCHie3yjow9H6/hTFjy2auW0ZmnhhHV3C4/GvInnWKxEo04Plv2PTjl1CinKevqdloHju20PxCB4li/ta6UiCLWWt1Fzao64ILD73J69a3PBPg7VYb281S31g3Nm8Yt4tLHEabWOWZskq5znPfvWDc+E/tmnG+h0m01G7XUFIN1cNEIEGMuu0jJ46GuS+JF7eeG/G+sS6Ze3NnMzrNvt5ShJZQex5r9Z9s8NSjKevQ/JVh44qtKMNN2fQGvqWkNheeHIr+ze4jjtpzCJwYiMu0p6oRyB68Vw/jX4NeAvFOn2o1KOfSxdzFYZbO7aDymALDKPkdBk+leJ6X+0l490N8XN1ZavApwUvoMNj/fTB/MGut0r9p/wj4z1RovEHhO7XULWzli3W8ou4FWT5XJT5Tkjj1AqY4nDVtZfiVPCYyhpB79n+hv2PwiEun28+geIFvrN0zFLcQMPNUZ+YMvB6dcdxVg+BfEVlHn7At0g/itZA/wD46cGtbwx4x+Ht9oOl+HNH8QRabaWskTiDzHs5yUbdty/UMwGRnkcV2mp23iK6vNTudJ12KCC+u4ZAJLfcIoEUblidcjLkHk+tZyy7C1dYfgy1meMo+7U/FHkoZ7KUx3MckDjqsqlCPzqhrF9EoHzoB/vCvoPxhqX9laLrOq/2GNYe2UfZtOgCtJOeBg54HzE89gK5rUNI8OX1/Fbm1fR9TmtYX/0WFZBDI+flIKlSR3PSuSWSK/uz/A7I59p71PX1/wCAeN6deRMcq4Y+inP8q6jTbuR3VIrS7lY9o4GP9K64ahp/h2+u1i8RSaosJjDW8EMaKjDIdS4GOetc9rXxBvDdX1xHetZacx+WIMB5aj/a96wqYDD0fjqXfkjspYrGYlXp0bLu2a8WqvATF9knEy/eSQbdv1zRJqtxj55FjDdFQZNeRaf4q17xf4htbbwrZPd6asmbvUpSVtlHoHP329hmvcdF8KfZx593L59we+MKv0Fc8aTeiOio401eT1M+LTDecytPz6Nig+EbKOVZdtwXB3czHFddHZLF0OaeYAa1jRaRzuumziU8CaS13JdyWfmTSOXPmOzLknPTpXQ2dlHa7Y0CRx/3UAUfkKvzuLdNw5I7Vz+oawgyF+8KwWHo0dYxSZu69bEaSk2vNnQNJbwLkkZqrJqyKflrm1vzMuWPPpVWe+PNU61tiVh+5uXestg4NY8uuMuctWFd6qUDf1rmtS1vaD83Nc8qsmzphQSWp1t54jPQPWPP4kCrnf1964e41eWZjsyT61TkNzNxk4pcsnqzX3I6I6W/8R72ba/FYs+svIflyT7VUjtYx800uT6Dk1K91HEMW8QU/wB9uT/9auStjsNh/ild9lqduHwGKxL9yFl3ehMBI67538tT03dT9BUMk65xGCAO56mqxZnYs7FmPcmlJzXgYvOKtX3afur8fv8A8j6TB5JRo2lV96X4fd/mKWzTB1zRSg15Dd9We0kktBc8U6E/v4/r/Q0w06L/AF0f1/oa0pfGhS+Fn20Bmg8Uo4qGZ+w/Gv2Bux+CJXI3cs3sKbTc04nismzXYXP51HJIsSs7sEjQFmZjgKB1J9qXNeW/F3xZ9ngXQLSTEs4D3bKeVTsn49T7Y9a4sfjIYOhKtPp+L6I7cBgp4yvGjDru+y6s4vxx4sbxXrDSxMRp9vmO2Q8ZXu59z1+mK5cio1NOzX5NicRPEVZVaju2fqdDDww9ONKmrJBRmkorE3FFGcUm7FOiikuJY4o13SOcAU0m3ZCdkrs1ND0w6nc/OD9niwXPr6D8a71Dt4GAOmB2qppdjHp9okEfOOWb+83c0anfRaXZy3c5xHGOg6sewHua9/C0VQhrv1PnMTWeJq2jtsv68zG8aa7/AGbZfZYHxd3IIyOqJ3P1PQfjXmQwOKsX19NqV3LdTnMkpzjso7Aewqqa4q9V1JX6H1OBwiw1JQ69RTRmm0ZrGx22H5pc5qPNKDTsFhwHNXreLau8jk9Kr20XmNk/dHWtAmsaj6GFWXQYo5qYngVGKfmsmYWHoKel+NJ87U2j3x2ETXDL6gcf1z+FQB8VeubAXPg3W3J2vdL9mQnsOpr2OH8J9azGlB7J3fy1PGz3E/VsDVmt7WXz0PWNDntdR8DRX8Atr61urhXiMk/lpIDjkN6j0rxX4/y+R4/u0UkBraA4/wCA16f8CXbw58C9E+02k98baWVBFbRCRyfMIBAPp69q8V/aW8TabpXxVSwv7lbWabTYJlaXhDnPBbsfrX65jabdDlWp+VZfVSxHNJ2ueeS2AuYG/wBoGuP+HXhoP401Ge1R47PT0aJnJP72R+3vgc131hcwXVsDDNHKuOGjcMD+Vbnh6zisLIBUCGRjI2B1Jr5/ncIyj3PplTU5Rl2B9CBwWAYehGc1asp7zQWEunXV1ZOvO62maP8A9BNapkMseFB/AVQuC20hkIX3GKwUmtmdEkpL3karfHfxlo0WBrr3Cj+C9hSYH6kjP61Jof7T2t69rOnaJe+DLXWrm4lKRR6dLJbu2c5JBJUAA8k8CvI/E19psJkM+oWkWD0edQfyzVX4bfEXw34W8WmeXV7eJru1ltEuBkrEzEEEnsDtwT716WHr149WzysRh8LJ6pJ/cfVHibwBYXGnwy6FdS+F9RcBpLdZBcQoT95SM8n3BrEi+HPg+w8u98Q6hf8Aia7iOVivpttsG/64pgH/AIFmvMtc+JiRjfc69apD2InVsj2wTmsSb4kvqFpImjaVrWtz4wGt7dkiz7u2Bj6VhKU5S5oxPR5rU1TnUul0/rU+ntI8a2D3MVvmG3gXCxxoAqIPQAcCvSY9QgaBPJkRs989K+HtBj8Q6rAs2saaNMuS+Ehjm3nb6n0NfUfw70GW00eIzzM8jjPzNnFKnOak47mWIo05QU1od1NqUYOEOTVVr2Vs46e9Y99em0nMEChn7se1U2nJQtPOSx6Kp4pus72MVh0lct6jfuFIMgAHXBrnpbgTbvIjPHVmq8Y/OjZiMHsK888Ra/PZ3UlrbzbWHDFf4f8A69cOKxMKK56rsj0MHhZ15ezpK7OpsrpZWPmXAjKnkE1R1jxfYW5MNuTcTDgso+UfjXmj+ZvaTzHLv95ixyaIyQMV4NbPEv4UfvPo6XD99as/uNa61u4u3Ys2xf7q8ms6WVW5IZj7mmkVG1cM85xMtml6L/O56NPJMJH4k36v/Kw9JSD8oVfwpJHd+rE/jTQOKDzXFVxVar/Ek38z0KWEoUf4cEvkIOKDyaDSA81gdCFoo70negY6jpSe9LQIPWnRf62P6/0NJinQ/wCtj+v9DWlL416ky2Z9ru20fyquTTnbc2fyqOv1yTuz8IirAeKSnE5FRyOsaszMFRQSzHgAdyahuxS1MbxX4jh8LaNNqEoDyD5IYj/y0kPQfTufavmy6u59Qup7u6kMtzO5kkc92NdF488Wt4r1gyRMRp1tmO2X1Hdz7t/LFcsGr81z7M/rlbkpv3I7eb6v/I/S8iyz6lQ5qi9+W/kui/z8/QXvSg0ham55rwD3LEmaQmk38UmeaAsBOK7HwrpXlRfbZl/eSDEYP8K+v41haHpR1S6+cEW8WDIfX0H416DFgDAAAHAA7V6eBw937SXyPKzLE8q9jH5iqMHArzPxpr39qXv2WB82lsSMjo79z9B0FdN4013+y7P7LA+Lu5BGR1RO5+p6CvMc+nSujFVfsI1ybBX/ANon8v8AMcGoJxUecUZJrhsfRWHZoJpuaTdTsOw8U5V3MAOtRA81etotq7z1PT2pSdkTJ8qLMahFCinFqjB4ozXO9TltclBpc1GDxxS7uKmwrBI2B7Vua5MNP8Jafbkje6Gdx7tyP0rD8pp8Iv3nO0fU8VH8R77ZHJGjfLGoQfgMV9zwPh+avUrdlb73/wAA+I41r8lCnS7tv7l/wT074ZarFb/BG3nlukto0v3j82S4MCjM3ALjJGemO/Svlr9tlRN8Y4gRkf2PbdR7mvo74N+IdM0f4MRXOssgsE1CeJg8Jm3OZPlGwAknPTivm/8AbGl874wWh5+bQrV+Rg4JPUV+kn5rY+ZYJZrKbdA7wt6xsVP6VuR+LdehQCLWb9Mek7VluuJDTsjHQVDhF7q5cZSj8LsaT+MPEEqkSa3qLA/9PDf41k3V9eXeTPeXUwP/AD0mZv5mnbgOwqN5DjgCkoQWyFKpN7tma8ILZCfnUUoKg1efJHWqdwDtPOabRKdj6D/Zv1nQJtG1PQrwWa6z9qW6g+0quZY9oBVSe4Izj3r6E1TxHZadaESXFvAiDkNIqgfrX53Rja2QSCOhFej/AAx8d3uhX7aMLKPUbXV5o4zHIfmWTOFIP9K8rFYFzk6kH8j28BmkacY0ai07n0PL42tru526el/qLlutnCSi+5dsD8q7nw78Q/EmkyJbRSMYZDtC3A5X8a5Y6lc6LNd2clmifZCFeQH92pPTOOlVXj16+cXEd7arGOVFvEWH/fRNeRUpuMrNcp9DRqxnFu6kfSltPdT6eksuDcuB0/iNSC2e3w87lpD/AAivHvBfxMtPCUx/4SvV7SKDH+umuFyuPRBk/pXi/wAZ/wBpjVPGdzc6T4Rkm0zQTlHvB8tzdjvg/wDLND6Dk9/StcPhZ1naK+ZyYzGU6C977j134wftCWnhiKbw74XuorrxI52zXCYeOxXuM9DIemP4ep54plpepqtnaahEcx3cSyjnOCRyPwORXx3o1kIZVOOeufU19H/CfVxdaZLpEr/vLcGWAHuh+8B9Dz+Nc/EuUJ4FVaSu4O7809/uNeF85cce6dV2jUVl5Nbfed9tytN24NSYxxTWNfmp+pJgajPWnZzSd6Y0J0pKU0UxjTxSU4ijGOKYxvelFAFOxigAxgUAdKUUY5pCDFOix50Y9/6GjFdD4F0STX/FNlZRJuZxIxHsENb4WnKpWhCO7aRjiKsaVKVSeyTf3H1aeaQjFJnmgnNfrB+HDd1eYfF3xZ9kt10C0kxPcKGumU8pH2T6t39vrXZ+KvEkHhXR5tRmAdx8kEWf9ZIeg+nc+1fNd5fT6jdz3d1KZbmdy8jnuTXy/EWaewpfVqb96W/kv+D+R9Vw3lft6v1qovdjt5v/AIH5/MiHpSHil7U0nNfn5+gWFBzSnpTQcUpOeKBiZqSGJ55Y4o1LSSHao9TUWK7DwvpXkR/bpl/eyDEYP8K+v41tQourPlOfE11Qg5P5G7punpptklunJHLt/ebuadfahDpdpLdTnEUQyQOrHsB7mrK8jFeX+M9eOpXwtIGzaWzEZHR37n6DoK9qc1ShoeHg8NLGVrPbdv8AruYuqajNql5NdznMkhzjso7AewqoDxSdQabnFea3d3Z9nCCilGK0Q5iKAaYTQGxSsXYcTSUZ5pwUscDqaAJLePzHyfuitEHiookEahafmsJu7Oab5mOzxQOaaKcDxUkC9KCaaTSA0WALyae3067ntlLXEMLSIo6kgcVw2oeK7fXdJSQlmZkOT3Vh1B9812Ou3Y0/w9ezbtryYiH06mvnnVL2eC+lurEgyuf3tuxws/v7P79+9fqfBmG9lgpVX9p/loflXGmJVTGxpL7K/P8ApH1v8Cda/sv4QXlwTODDrEkYNvEJXyzDjb6ep7da+f8A9sEmX4w2MjYDPoFqSAc4O5q9t/Zs1jT2+EesXF/fLp9p/bEkZlml8ko7KAFz2JPHvXiX7Xi7fi/ZKRjZoFoMfi1fWM+QR853K7XzVUtn6Vdu+tZ7nBqWUwZjUbsR0NP7Go2PHSgkYxY9KgeFjmptxHIo5YcimBQaIrzXofwD0z+2vjD4Qsyu5TehyP8AdBP9K4eeMheBXun7FmjLq3x80NXHFtb3NwfbamP61NtRH1bqfhabHj24dGaKPT5FidpI2TbsJOFHzKc/3q/N6PUNR+zi3jv7oQMMmMSsF/LNfrP4nsNGsPDvxRlsdHkstRgsZReXTwlBdnyiVdW6MO2RX5T6bZhoY3I6qP5U5RTGpPoMsLBjhpOT6mthbYbTT0h2gACrcZijxvlRfYtVJWEWbIfIh4rvPB+svpOr2N3HyYnBI/vL0I/EVwlrPGquqRySkNxtXAx9TV+yuLl3wzLbp6Icufx7VTSknGSumNScWpRdmj6nt9StdUt472zZjbTZKbhhhg4IPuDT85rzL4ba4IpRpDtiGbJhyfuyY6f8CH6ivS0B/GvxrPMrll2KdP7L1j6f8DY/bOH81jmWDjUfxLSXr/wdx2KKXpSZFeOe6JjmijpR0pjEo70vWjFABiiilAoAMUoH50UZzSEFe2/s9aAz3ep6+6/JEv2SAkdWPLkfQYH415HomiXviLVLbTNPjL3Vw21fRR3Y+wHNfYPhfw9a+FdBstJtBmK2TBc9ZGPLMfqa+t4Uy6VbEfWZL3Yfn/wN/uPjuMMzjh8J9Vi/fqfhHr9+33kJpGZVBZmCqASWJ4AHUmnGvKvi94yWytf+EftJR9quVDXTKeUj7J9W7+1fTY7FxwlF1Z9PxfY+HwGCqY2vGhT69ey6s4P4geLT4s1pmiY/2ba5jtl/vDu59z/LFcmDyaE59KQnB7fnX5bia9TEVHVqatn6zh8PTw1KNGmrJD99JnmmZ+n50oPuPzrDlZsOJpN1GfcfnSwxNPMkUYDSOdqjPU0KLDRK7NbQNL/tO8+cH7PFzIfX0X8a9AYgAAAADgAdqztOsk021S3Q5I5dv7zdzUmp30Om2Mt3O22KJcn1J7Ae5r18PT9lDzPm8VWeJqpR22X9eZj+LfEH9l2QtoHxd3IIBHVE7n+grzB/ap7zUZdUvZrucjfIemeFHYfhUTDgcj86xqycmfT4HCxwtNR6vcaDxTD19qeMeo/OkP1H51lZnamNAoxTvxH50nUYyPzp2ZVxKu2sWBvPU9Kr28fmOBkYHJ5rTAHQY/Os6ja0Mas0tBMUlP8Ay/OkA+n51jZmF0IBkUtLkADkfnTC3uPzoswuITSIaUjjqPzqPcAcswCgZY56AdTVwg5NJIJSjGLbexwXxV8TJpw07S2kCrOhmbPZs4HP0rw69vTJKxDcZ9a6b4k+IIdavbiZmjKFsICw4UdK8zS8EJKmVGjPQlxkfrX7jlmE+p4Snh+qWvr1PwjM8Z9dxdSv0b09On4H2N+zaU1j4Z+I7GaOOZDrkW5JYVlR90WcFW47dexryn9rG+P/AAtaxWNAyR6BZIFJ5AG7HP4V2/7L17aS+BPG8N4+bT+0LRn2HJwY8cYPXOK8y/ainEvxPsnLAH+w7MHcQOm73rvklyX8zyoyftWvI8bnuI3zuDp9RVF2RjkOtWxKm8DzI8e7j/Gqa+UAwLx/eP8AEPX61gdFxwK/3l/OkLIOrD86bmL+/F/30KRmj7PH/wB9CgQeZEp5bP0GacJkP3Y3b8KYjJu/1kYH++P8akJQA4dP++x/jTGQyu7AhYse7GvpX9gy0kb413N2ULLa6ROW29tzKK+biyYPzp/30K+s/wBgSzjn8d+L52VX8jSY9ozkZM3/ANahoT2Prn4o6jrdv8KviTJrM1pJFHpty1p5Fs8DLHtxhwxO4+44r8ndOaRraNRKVwo4RMnp61+mvxVn0e3+BXxRk0ZrryDaXQmW5csVmYjcAST8voBxX5pWkkYto1EkYIUA/OPT61TWolqTtaK+N7yv/vPx+lXLSCKHG2NR+FRoUI/1if8AfQqZGUAYkT/voVSSGaAlxIpydrrjn1FNSUiYYNV2nQRZMkeUIYfOP8aflS24OmP94UwOv0W5aOaKSNyrowZWB6EdDX0RYXyanp1rfKAPtCZZR/C44YfnXzLpU6IVJkT/AL6Fe2fDfWY7qzvNPaVC0eJ4wGHTo39DXzPFuAWJwPtkvep6/Lr/AJ/I+p4PzB4XMFSb92pp8+n+XzOzY80lKWB7j86TIHcfnX5PZn7DcO1FJuB7j86TcPVfzFOzHccKXrTQw9V/OnAj1H50rMVxaKC6gZLKPxFWrDTrzVJRFY2k91ITgLBGz/qBiqjCU3yxV2TKSiuaWxUJFXNJ0m+13UYbDTrZ7m7mPyxp6epPYD1NekeGfgTrurOkurumlWh5IJDzkeyjgfiTXu3hXwZo/g2zNvpVqEZ8ebO53Syn/ab+nSvpcs4YxOJkpYhckfPd+i/zPls14swmEi4Yd+0n5bL1f6L8DH+G/wAObbwLp5eRkuNYuQPPuAOFH9xPRR+td0BSAZp1fo+Hw9PD01SpKyR+V4vF1cXVlWrSvJmOf618s/ED/keNd/6+D/6CKKK+M4m/gQ9f0PteD/8Aeqn+H9Uc8lOWiiviD74DQv3qKKYMm7VreG/+Q3bfj/KiitqPxo5sT/Cl6M7FvvVznxD/AORdj/6+EoorrezPGwX+80/U83iq4nSiiufqfXVBWqLvRRVoSHipB1FFFAmWIvvv9KsRUUVyT+I5ZD260J3oopdSeg2Tr+FNTrRRVIa2JW+7WRrX/INvP+uD/wDoJoorvy//AHiHqvzOTHf7rU/wv8j5Q1r74qpZ0UV+0SPwyOx9J/s5f8ij42/6+rP+RrzP9pf/AJKbB/2Crb/2aiil9kzj/EPLtP8A9aPrWn2k/wB40UVJuyOTtTI+poopASjvWfc9TRRQMgXoa+tP2Dv+Rs8a/wDYMi/9Gmiil1Ike6fHj/kgHj//AK92/wDQxX5txfdH1ooq18Q47GjBViPrRRWpA5/9XJ9Khl/goooRa2Lln95a9Q+F3/I1Rf8AXrL/AEoorz82/wByq/4X+R3ZV/v1H/EvzR7BD0qSTpRRX46z9ye5AOtSDtRRQhssJ0pHooqiOpe0L/j8P1FfU/gT/kExf7ooor6/hf42fEcZfwkdF3NOoor7RH54xy04dKKKZB//2Q==', HI = ['data:image/jpeg;base64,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', 'data:image/jpeg;base64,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', 'data:image/jpeg;base64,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'];
function hubR(){
  var u = U(); if (!u) return; $$('ttitle').textContent = 'Assessment';
  var L = [['comp', 'Body Composition', 'Track your body fat,<br>muscle and more.', ['Body Fat', 'Muscle Mass', 'BMI', 'Metabolism'], HI[0]], ['meas', 'Body Measurements', 'Record your body<br>measurements.', ['Chest', 'Waist', 'Hips', 'Arms', 'Legs'], HI[1]], ['assess', 'Fitness Assessment', 'Evaluate your fitness<br>level and performance.', ['Strength', 'Endurance', 'Flexibility', 'Mobility'], HI[2]]];
  $$('tbody').innerHTML = '<div class="ahv"><div class="hero"><img alt="" src="' + HH + '"><div><h2>Track Your<br>Fitness Progress</h2><p>Know where you stand,<br>and aim higher!</p></div></div>' + L.map(function(x){ return '<button type="button" class="ahc" data-ah="' + x[0] + '"><img class="ai" alt="" src="' + x[4] + '"><span class="dv"></span><span class="tx"><b>' + x[1] + '</b><small>' + x[2] + '</small><span class="tg">' + x[3].map(function(t){ return '<i>' + t + '</i>'; }).join('') + '</span></span><span class="hx" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ff6a00" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></span></button>'; }).join('') + '</div>';
}
document.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('button[data-ah]'); if (!b || tool !== 'ahub') return; tool = b.dataset.ah; HR = true; renderTool(); window.scrollTo(0, 0); });
$$('tback').onclick = function(){ if (HR && (tool === 'comp' || tool === 'meas' || tool === 'assess')) { tool = 'ahub'; HR = false; renderTool(); window.scrollTo(0, 0); } else { HR = false; closeTool(); } };
/* ---------- Assessment: Starting / Previous / Current / Change ---------- */
function gender(u, r){ var g = (r && r.in && r.in.gender) || ((load('fit_profiles', {}))[u.email] || {}).gender || ''; return /^f/i.test(g) ? 'F' : /^m/i.test(g) ? 'M' : ''; }
function lab(k, v, g){
  if (v == null || !isFinite(v)) return '';
  var L = function(c, t){ return [c, t]; }, r;
  if (k === 'bmi') r = v < 18.5 ? L('r', 'Risky') : v < 23 ? L('h', 'Healthy') : v < 25 ? L('n', 'Normal') : v < 30 ? L('r', 'Risky') : L('x', 'High Risk');
  else if (k === 'bf' && g) r = g === 'M' ? (v < 6 ? L('r', 'Risky') : v < 18 ? L('h', 'Healthy') : v < 25 ? L('n', 'Normal') : v < 30 ? L('r', 'Risky') : L('x', 'High Risk')) : (v < 14 ? L('r', 'Risky') : v < 25 ? L('h', 'Healthy') : v < 32 ? L('n', 'Normal') : v < 38 ? L('r', 'Risky') : L('x', 'High Risk'));
  else if (k === 'whr' && g) r = g === 'M' ? (v < .9 ? L('h', 'Healthy') : v < .95 ? L('n', 'Normal') : v < 1 ? L('r', 'Risky') : L('x', 'High Risk')) : (v < .8 ? L('h', 'Healthy') : v < .85 ? L('n', 'Normal') : v < .9 ? L('r', 'Risky') : L('x', 'High Risk'));
  else if (k === 'waist' && g) r = g === 'M' ? (v < 90 ? L('h', 'Healthy') : v < 95 ? L('n', 'Normal') : v < 102 ? L('r', 'Risky') : L('x', 'High Risk')) : (v < 75 ? L('h', 'Healthy') : v < 80 ? L('n', 'Normal') : v < 88 ? L('r', 'Risky') : L('x', 'High Risk'));
  return r ? '<br><span class="lb ' + r[0] + '">' + r[1] + '</span>' : '';
}
function num(v, d){ return v == null || !isFinite(v) ? '—' : (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toString(); }
function table(rows, up){ /* rows: [name, unit, [start, prev, cur], key, decimals] ; up = higher is better */
  var g = rows.g, h = '<table><tr><th>Metric</th><th>Starting</th><th>Current</th><th>Change</th></tr>';
  rows.items.forEach(function(r){
    var s = r[2][0], c = r[2][2], d = r[4] == null ? 1 : r[4], ch = (c != null && s != null && rows.n > 1) ? c - s : null, cl = ch == null || Math.abs(ch) < Math.pow(10, -d) / 2 ? 'ze' : ((ch < 0) !== !!up ? 'dn' : 'up');
    h += '<tr><td>' + E(r[0]) + (r[1] ? ' <small style="color:var(--muted);font-weight:400">' + E(r[1]) + '</small>' : '') + '</td><td>' + num(s, d) + '</td><td><b>' + num(c, d) + '</b>' + (r[3] ? lab(r[3], c, g) : '') + '</td><td class="' + cl + '">' + (ch == null ? '—' : (ch > 0 ? '+' : '') + num(ch, d)) + '</td></tr>';
  });
  return h + '</table>';
}
function pick(a, f){ var n = a.length; return [n ? f(a[0]) : null, n > 1 ? f(a[n - 2]) : null, n ? f(a[n - 1]) : null]; }
function tdeeMul(){ try { var a = window.tdeeAct ? window.tdeeAct() : -1; return a >= 0 ? [1.2, 1.375, 1.55, 1.725, 1.9][a] : null; } catch (x) { return null; } }
function asxHTML(t){
  var u = U(); if (!u) return '';
  var h = '<div class="card asx" id="asx">', rows;
  if (t === 'comp') {
    var a = recs('fit_comp2', u.email).sort(function(x, y){ return x.d < y.d ? -1 : x.d > y.d ? 1 : x.id - y.id; }), g = gender(u, a[a.length - 1]), mu = tdeeMul();
    rows = { n: a.length, g: g, items: [['Weight', 'kg', pick(a, function(r){ return r.in && r.in.w ? +r.in.w : null; }), '', 1], ['BMI', '', pick(a, function(r){ return r.res && r.res.bmi; }), 'bmi', 1], ['Body fat', '%', pick(a, function(r){ return r.res && r.res.bf; }), 'bf', 1], ['Fat mass', 'kg', pick(a, function(r){ return r.res && r.res.fm; }), '', 1], ['WHR', '', pick(a, function(r){ return r.res && r.res.whr; }), 'whr', 2], ['BMR', 'kcal', pick(a, function(r){ return r.res && r.res.bmr; }), '', 0], ['TDEE', 'kcal', pick(a, function(r){ return mu && r.res && r.res.bmr ? r.res.bmr * mu : null; }), '', 0]] };
    h += '<h3>Body Composition progress</h3><div class="sb">Change = Current − Starting · lower is green, higher is red</div>' + (a.length ? table(rows, false) : '<div class="nt">No saved assessment yet. Fill in the form below and tap Save.</div>') + '<div class="nt">Labels are general guides, not a medical diagnosis.' + (mu ? '' : ' Pick your activity level below to see TDEE.') + '</div>';
  } else if (t === 'meas') {
    var m = recs('fit_trk_meas', u.email).sort(function(x, y){ return x.d < y.d ? -1 : x.d > y.d ? 1 : 0; }), g2 = gender(u, null), K = [['weight', 'Weight', 'kg'], ['chest', 'Chest', 'cm'], ['waist', 'Waist', 'cm'], ['hips', 'Hip', 'cm'], ['arms', 'Arms', 'cm'], ['thighs', 'Thighs', 'cm'], ['neck', 'Neck', 'cm'], ['shoulder', 'Shoulder', 'cm'], ['forearms', 'Forearms', 'cm'], ['calf', 'Calf', 'cm']];
    var items = K.map(function(k){ var s = m.filter(function(r){ return r[k[0]] > 0; }); return s.length ? [k[1], k[2], pick(s, function(r){ return +r[k[0]]; }), k[0] === 'waist' ? 'waist' : '', 1, s.length] : null; }).filter(Boolean);
    var wh = pick(m.filter(function(r){ return r.waist > 0 && r.hips > 0; }), function(r){ return r.waist / r.hips; }), nWH = m.filter(function(r){ return r.waist > 0 && r.hips > 0; }).length;
    var nmax = items.reduce(function(a, r){ return Math.max(a, r[5]); }, 0);
    rows = { n: nmax, g: g2, items: items };
    if (nWH) { rows.items.push(['WHR', '', wh, 'whr', 2, nWH]); }
    h += '<h3>Body Measurements progress</h3><div class="sb">Change = Current − Starting · lower is green, higher is red</div>' + (items.length ? tableM(rows) : '<div class="nt">No saved measurements yet. Enter them below and tap Save.</div>') + '<div class="nt">Labels are general guides, not a medical diagnosis.</div>';
  } else {
    var s2 = recs('fit_assess', u.email).filter(function(r){ return r && r.total != null; }).sort(function(x, y){ return x.d < y.d ? -1 : x.d > y.d ? 1 : x.id - y.id; });
    var nm = { squat: 'Squats', push: 'Push-ups', plank: 'Plank', reach: 'Flexibility', end: 'Endurance' }, items2 = Object.keys(nm).map(function(k){ return [nm[k], '', pick(s2, function(r){ var v = r.v && (r.v[k] != null ? r.v[k] : (k === 'end' ? r.v.run : null)); return v != null && isFinite(+v) ? +v : null; }), '', 0]; });
    items2.push(['Total score', '/20', pick(s2, function(r){ return +r.total; }), '', 0]);
    rows = { n: s2.length, g: '', items: items2 };
    var lv = s2.length ? s2[s2.length - 1] : null;
    h += '<h3>Fitness progress</h3><div class="sb">Change = Current − Starting · for fitness tests, higher is better so it is green</div>' + (s2.length ? table(rows, true) + (lv ? '<div class="nt">Latest level: <b>' + E(lv.level || '') + '</b> (' + E(lv.total) + ' / 20)</div>' : '') : '<div class="nt">No fitness assessment yet. Take the tests below.</div>');
  }
  return h + '</div>';
}
function tableM(rows){ var up = false, t = table(rows, up); return t; }
function decorate(){
  var tb = $$('tbody'); if (!tb) return;
  var ex = $$('asx');
  if (tool === 'comp' || tool === 'assess') {
    if (ex) ex.remove();
    if (tool === 'assess') Array.prototype.forEach.call(tb.querySelectorAll('button'), function(b){ if (/^(Save assessment|Save measurement|Submit Assessment)$/.test((b.textContent || '').trim())) b.classList.add('asxs'); });
    return;
  }
  if (tool !== 'meas') return;
  var html = asxHTML(tool);
  if (!ex) {
    var bn = tool === 'meas' ? $$('m_banner') : null;
    if (bn && bn.parentNode) bn.insertAdjacentHTML('afterend', html);
    else tb.insertAdjacentHTML('afterbegin', html);
  } else if (ex.outerHTML !== html) ex.outerHTML = html;
  Array.prototype.forEach.call(tb.querySelectorAll('button'), function(b){ if (/^(Save assessment|Save measurement|Submit Assessment)$/.test((b.textContent || '').trim())) b.classList.add('asxs'); });
}
setInterval(decorate, 1200);
/* ---------- Achievements ---------- */
var LV = [[0, 'Starter'], [100, 'Mover'], [300, 'Achiever'], [600, 'Champion'], [1000, 'Elite'], [1500, 'Legend']];
function streakDate(days, n){ var s = days.slice().sort(), run = 0, prev = ''; for (var i = 0; i < s.length; i++) { run = prev && addDays(prev, 1) === s[i] ? run + 1 : 1; prev = s[i]; if (run >= n) return s[i]; } return ''; }
function nth(days, n){ var s = days.slice().sort(); return s.length >= n ? s[n - 1] : ''; }
function bestStreak(days){ var s = days.slice().sort(), run = 0, best = 0, prev = ''; s.forEach(function(d){ run = prev && addDays(prev, 1) === d ? run + 1 : 1; prev = d; if (run > best) best = run; }); return best; }
function evalAch(u){
  var e = u.email, td = dkey(), lg = (load('fit_log', {}))[e] || {}, gl = goals(u), B = [];
  var stepD = Object.keys(lg).filter(function(d){ return +lg[d].steps >= gl.steps; });
  var big = Object.keys(lg).filter(function(d){ return +lg[d].steps >= 10000; });
  var wk = Object.keys(lg).filter(function(d){ return +lg[d].wmin > 0; });
  try { var fc = (load('fit_tclients', {})), ids = {}; Object.keys(fc).forEach(function(te){ (fc[te] || []).forEach(function(c){ if (c && c.email === e) ids[c.id] = 1; }); }); var wp = load('fit_wplans', {}), wl = load('fit_wlog', {}); Object.keys(wp).forEach(function(te){ (wp[te] || []).forEach(function(p){ if (!ids[p.cid]) return; var lgp = wl[p.id] || {}; Object.keys(lgp).forEach(function(k){ var r = lgp[k]; if (r && r.submitted && r.st) { var d = dkOf(new Date(r.st)); if (wk.indexOf(d) < 0) wk.push(d); } }); }); }); } catch (x) {}
  var gd = [], st = ''; try { var en = ((load('fit_nut', {}))[e]) || {}; st = Object.keys(en).filter(function(d){ return en[d] && en[d].length; }).sort()[0] || ''; if (st && window.dietAuto) for (var d = st; d <= td; d = addDays(d, 1)) { if (window.dietAuto(e, d) === 'Followed') gd.push(d); } } catch (x) {}
  var ck = recs('fit_wchk', e).map(function(r){ return r.d; }).filter(Boolean).sort();
  var pr = (load('fit_profiles', {}))[e] || {}, sw = +pr.startW, cw = window.__curWt ? +window.__curWt(e) : 0, loss = sw > 0 && cw > 0 ? Math.round((sw - cw) * 10) / 10 : 0;
  var A = function(cat, id, ic, t, ds, pts, date, prog, goal){ B.push({ cat: cat, id: id, ic: ic, t: t, ds: ds, pts: pts, date: date, prog: Math.min(prog, goal), goal: goal }); };
  A('Steps', 's1', '👣', 'First 10K day', 'Walk 10,000 steps in a day', 50, nth(big, 1), big.length, 1);
  A('Steps', 's7', '🚶', 'Step goal x7', 'Reach your step goal on 7 days', 100, nth(stepD, 7), stepD.length, 7);
  A('Steps', 's30', '🏃', 'Step goal x30', 'Reach your step goal on 30 days', 300, nth(stepD, 30), stepD.length, 30);
  A('Workout streak', 'w3', '💪', '3-day streak', 'Work out 3 days in a row', 50, streakDate(wk, 3), bestStreak(wk), 3);
  A('Workout streak', 'w7', '🔥', '7-day streak', 'Work out 7 days in a row', 150, streakDate(wk, 7), bestStreak(wk), 7);
  A('Workout streak', 'w30', '🏋️', '30-day streak', 'Work out 30 days in a row', 400, streakDate(wk, 30), bestStreak(wk), 30);
  A('Diet (80% green days)', 'd1', '🥗', 'First green day', 'Reach 80% of your calorie goal', 30, nth(gd, 1), gd.length, 1);
  A('Diet (80% green days)', 'd7', '🍎', '7 green days', 'Get 7 green diet days', 120, nth(gd, 7), gd.length, 7);
  A('Diet (80% green days)', 'd30', '🥑', '30 green days', 'Get 30 green diet days', 350, nth(gd, 30), gd.length, 30);
  A('Diet (80% green days)', 'dg7', '🌟', '7 green days in a row', 'Seven green diet days straight', 200, streakDate(gd, 7), bestStreak(gd), 7);
  A('Weekly check-in', 'c1', '📅', 'First check-in', 'Submit your first weekly check-in', 30, ck[0] || '', ck.length, 1);
  A('Weekly check-in', 'c4', '✅', '4 check-ins', 'Submit 4 weekly check-ins', 100, ck[3] || '', ck.length, 4);
  A('Weekly check-in', 'c12', '🏅', '12 check-ins', 'Submit 12 weekly check-ins', 300, ck[11] || '', ck.length, 12);
  [[1, 50], [3, 100], [5, 200], [10, 400]].forEach(function(x){ A('Weight loss', 'l' + x[0], '⚖️', x[0] + ' kg lost', 'Lose ' + x[0] + ' kg from your starting weight', x[1], loss >= x[0] ? td : '', Math.max(0, loss), x[0]); });
  var ca = lastD('fit_comp2', e) ? (recs('fit_comp2', e).map(function(r){ return r.d; }).sort()[0]) : '', ma = recs('fit_trk_meas', e).map(function(r){ return r.d; }).sort()[0] || '', fa = recs('fit_assess', e).map(function(r){ return r.d; }).sort()[0] || '';
  A('Assessment completed', 'a1', '🧬', 'Body composition', 'Save a body composition assessment', 30, ca, ca ? 1 : 0, 1);
  A('Assessment completed', 'a2', '📏', 'Body measurements', 'Save your body measurements', 30, ma, ma ? 1 : 0, 1);
  A('Assessment completed', 'a3', '📋', 'Fitness assessment', 'Complete the fitness assessment', 30, fa, fa ? 1 : 0, 1);
  var all3 = ca && ma && fa ? [ca, ma, fa].sort()[2] : '';
  A('Assessment completed', 'a4', '🎯', 'Full assessment', 'Complete all three assessments', 100, all3, (ca ? 1 : 0) + (ma ? 1 : 0) + (fa ? 1 : 0), 3);
  var store = load('fit_ach', {}), mine = store[e] || {}, ch = false;
  B.forEach(function(b){ if (b.date && !mine[b.id]) { mine[b.id] = b.date; ch = true; } if (mine[b.id]) b.date = mine[b.id], b.on = true; });
  if (ch) { store[e] = mine; save('fit_ach', store); }
  return B;
}
function achR(){
  var u = U(); if (!u) return; $$('ttitle').textContent = 'Achievements and Rewards';
  var B = evalAch(u), pts = B.filter(function(b){ return b.on; }).reduce(function(a, b){ return a + b.pts; }, 0), li = 0; LV.forEach(function(l, i){ if (pts >= l[0]) li = i; });
  var nx = LV[li + 1], pc = nx ? Math.round((pts - LV[li][0]) / (nx[0] - LV[li][0]) * 100) : 100;
  var nextB = B.filter(function(b){ return !b.on; }).sort(function(a, b){ return (b.prog / b.goal) - (a.prog / a.goal); })[0];
  var h = '<div class="ach"><div class="ahero"><div class="r1"><div><small>Total points</small><div class="pt">' + pts + '</div></div><div class="lv"><small>Level ' + (li + 1) + '</small><b>' + LV[li][1] + '</b></div></div><div class="bar"><i style="width:' + pc + '%"></i></div><div class="nx">' + (nx ? (nx[0] - pts) + ' pts to Level ' + (li + 2) + ' · ' + nx[1] : 'Top level reached') + (nextB ? '<br>Next reward: ' + nextB.ic + ' ' + E(nextB.t) + ' (+' + nextB.pts + ' pts)' : '<br>All badges unlocked 🎉') + '</div></div>';
  var cats = []; B.forEach(function(b){ if (cats.indexOf(b.cat) < 0) cats.push(b.cat); });
  cats.forEach(function(c){ var L = B.filter(function(b){ return b.cat === c; }); h += '<div class="acat">' + E(c) + '<span>' + L.filter(function(b){ return b.on; }).length + ' / ' + L.length + '</span></div><div class="abg">' + L.map(function(b){ return '<div class="ab' + (b.on ? ' on' : '') + '"><div class="md">' + b.ic + (b.on ? '' : '<span class="lk">🔒</span>') + '</div><b>' + E(b.t) + '</b><small>' + E(b.ds) + '</small>' + (b.on ? '<div class="dt">Unlocked ' + fdate(b.date) + ' · +' + b.pts + '</div>' : '<div class="pg"><i style="width:' + Math.round(b.prog / b.goal * 100) + '%"></i></div><div class="pp">' + (Math.round(b.prog * 10) / 10) + ' / ' + b.goal + ' · +' + b.pts + ' pts</div>') + '</div>'; }).join('') + '</div>'; });
  var box = $$('tbody'); var tmp = h + '</div>'; if (box.dataset.sig !== tmp) { box.dataset.sig = tmp; var y = window.scrollY; box.innerHTML = tmp; window.scrollTo(0, y); }
}
setInterval(function(){ if (tool === 'achm' && !$$('htool').classList.contains('hidden')) achR(); }, 3000);
var _rt = renderTool;
renderTool = function(){
  if (tool === 'ahub') return hubR();
  if (tool === 'achm') { $$('tbody').dataset.sig = ''; return achR(); }
  var r = _rt.apply(this, arguments); setTimeout(decorate, 60); return r;
};
})();
/* Phase 16 - Achievements & Rewards (Phase 1): trainer awards -> client, synced through the existing Supabase backend */
(function(){
var BD = [
 ['workout_champion','Workout Champion','\u{1F3C6}','For outstanding dedication to workouts'],
 ['consistency_star','Consistency Star','\u2B50','For showing up again and again'],
 ['goal_crusher','Goal Crusher','\u{1F3AF}','For smashing a goal'],
 ['transformation_pro','Transformation Pro','\u{1F98B}','For an inspiring transformation'],
 ['health_hero','Health Hero','\u{1F49A}','For great healthy habits'],
 ['milestone_achiever','Milestone Achiever','\u{1F3C1}','For reaching an important milestone'],
 ['best_effort','Best Effort Award','\u{1F4AA}','For giving it everything'],
 ['trainers_choice','Trainer\u2019s Choice','\u{1F451}','Picked by your trainer']];
var KINDS = { badge: 'Badge', custom: 'Custom', certificate: 'Certificate', reward: 'Reward' };
var KG = { badge: null, custom: '\u2B50', certificate: '\u{1F4DC}', reward: '\u{1F381}' };
var ICONS = ['\u2B50', '\u{1F525}', '\u{1F4AA}', '\u{1F3AF}', '\u{1F3C5}', '\u{1F396}\uFE0F', '\u{1F680}', '\u{1F31F}', '\u{1F44F}', '\u{1F947}'];
function $(i){ return document.getElementById(i); }
function E(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function LD(k, d){ try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (x) { return d; } }
function SV(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch (x) {} }
function S(){ return LD('fit_session', null); }
function today(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function fd(s){ var m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); if (!m) return s || ''; return +m[3] + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m[2] - 1] + ' ' + m[1]; }
function uuid(){ if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); var h = '0123456789abcdef', s = ''; for (var i = 0; i < 36; i++) s += (i === 8 || i === 13 || i === 18 || i === 23) ? '-' : i === 14 ? '4' : h[Math.floor(Math.random() * 16)]; return s; }
var UU = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function lc(s){ return String(s || '').trim().toLowerCase(); }

/* ---------------- local store: fit_awards[clientEmail] = [award] ---------------- */
function ALL(){ var a = LD('fit_awards', {}); return a && typeof a === 'object' && !Array.isArray(a) ? a : {}; }
function listFor(email, withRev){ var l = ALL()[lc(email)] || []; l = l.filter(function(x){ return x && x.id && (withRev || !x.rev); }); return l.slice().sort(function(a, b){ return (b.t || 0) - (a.t || 0); }); }
function putAll(a){ SV('fit_awards', a); }
function bdOf(k){ for (var i = 0; i < BD.length; i++) if (BD[i][0] === k) return BD[i]; return null; }
function glyphOf(a){ if (a.kind === 'badge') { var b = bdOf(a.bk); return b ? b[2] : (a.ic || '\u{1F3C5}'); } return a.ic || KG[a.kind] || '\u2B50'; }
function trainerClients(te){ var c = LD('fit_tclients', {})[te]; return Array.isArray(c) ? c.slice().sort(function(a, b){ return String((a && (a.name || a.email)) || '').trim().localeCompare(String((b && (b.name || b.email)) || '').trim(), undefined, { sensitivity: 'base', numeric: true }); }) : []; }
function pushNotif(to, msg, id){ var a = LD('fit_tnotifs', {}), l = a[to] || []; l.push({ id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now(), msg: msg, ref: { ach: id }, read: false }); a[to] = l.slice(-60); SV('fit_tnotifs', a); }

/* public API - the only way awards are created / removed (role + ownership are checked here, and again by the database) */
var API = {
  list: listFor,
  award: function(clientEmail, o){
    var u = S(); if (!u || u.role !== 'trainer') return { err: 'Only trainers can award achievements.' };
    var ce = lc(clientEmail), cl = trainerClients(u.email).filter(function(c){ return lc(c.email) === ce; })[0];
    if (!ce || !cl) return { err: 'This client has no app account linked to you yet (add their email on their profile).' };
    var kind = KINDS[o.kind] ? o.kind : '', title = String(o.title || '').trim(), msg = String(o.msg || '').trim(), rw = String(o.rw || '').trim(), d = o.d || today(), bk = '';
    if (!kind) return { err: 'Choose what to award.' };
    if (kind === 'badge') { var b = bdOf(o.bk); if (!b) return { err: 'Select a badge.' }; bk = b[0]; title = b[1]; }
    if (!title) return { err: kind === 'reward' ? 'Enter a reward title.' : 'Enter a title.' };
    if (title.length > 80) return { err: 'Title is too long (80 characters max).' };
    if (msg.length > 600) return { err: 'Message is too long (600 characters max).' };
    if (rw.length > 200) return { err: 'Reward details are too long (200 characters max).' };
    if (!/^\d{4}-\d\d-\d\d$/.test(d) || d > today()) return { err: 'Pick today or an earlier date.' };
    var a = { id: uuid(), te: lc(u.email), tn: String(u.name || 'Your trainer').slice(0, 80), kind: kind, bk: bk, title: title, msg: msg, rw: kind === 'reward' ? rw : (kind === 'certificate' ? rw : ''), ic: kind === 'custom' ? (o.ic || '\u2B50').slice(0, 8) : '', d: d, t: Date.now(), rev: 0, seen: 0, sy: 0 };
    var all = ALL(); (all[ce] = all[ce] || []).push(a); putAll(all);
    pushNotif(ce, '\u{1F3C6} ' + a.tn + ' awarded you \u201C' + title + '\u201D', a.id);
    sched(500); return { ok: true, id: a.id };
  },
  revoke: function(email, id){
    var u = S(); if (!u || u.role !== 'trainer') return false; var all = ALL(), l = all[lc(email)] || [], a = l.filter(function(x){ return x.id === id; })[0];
    if (!a || a.te !== lc(u.email)) return false; a.rev = 1; a.rsy = 0; putAll(all); sched(500); return true;
  },
  markSeen: function(email){ var u = S(); if (!u || u.role !== 'client' || lc(u.email) !== lc(email)) return; var all = ALL(), l = all[lc(email)] || [], ch = false; l.forEach(function(a){ if (!a.seen) { a.seen = 1; a.ssy = 0; ch = true; } }); if (ch) { putAll(all); sched(800); } }
};
window.btAwards = API;

/* ---------------- icons ---------------- */
function defs(){ if ($('btMedalDefs')) return; var d = document.createElement('div'); d.id = 'btMedalDefs'; d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; d.innerHTML = '<svg width="0" height="0"><defs><linearGradient id="btgM" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd76a"/><stop offset=".55" stop-color="#ff9d2e"/><stop offset="1" stop-color="#ff6a00"/></linearGradient><linearGradient id="btgR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a1a"/><stop offset="1" stop-color="#e04f00"/></linearGradient><linearGradient id="btgG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3e5ea"/><stop offset="1" stop-color="#b6bac4"/></linearGradient><linearGradient id="btgGR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd2d9"/><stop offset="1" stop-color="#a5a9b3"/></linearGradient></defs></svg>'; document.body.appendChild(d); }
function medal(g, on, sz){ sz = sz || 64; return '<svg class="mdl" width="' + sz + '" height="' + Math.round(sz * 1.12) + '" viewBox="0 0 64 72" role="img" aria-hidden="true"><polygon points="20,42 31,42 27,70 17,62 8,64" fill="url(#' + (on ? 'btgR' : 'btgGR') + ')"/><polygon points="44,42 33,42 37,70 47,62 56,64" fill="url(#' + (on ? 'btgR' : 'btgGR') + ')" opacity=".9"/><circle cx="32" cy="30" r="27" fill="url(#' + (on ? 'btgM' : 'btgG') + ')"/><circle cx="32" cy="30" r="21.5" fill="#fff" fill-opacity="' + (on ? '.28' : '.5') + '" stroke="#fff" stroke-opacity=".7"/><text x="32" y="38.5" text-anchor="middle" font-size="23" ' + (on ? '' : 'opacity=".4" style="filter:grayscale(1)"') + '>' + g + '</text>' + (on ? '' : '<circle cx="48" cy="50" r="9" fill="#8b8f9a"/><text x="48" y="54.2" text-anchor="middle" font-size="11">\u{1F512}</text>') + '</svg>'; }

/* ---------------- certificate image (canvas) ---------------- */
function wrap(ctx, t, x, y, w, lh, max){ var words = String(t).split(/\s+/), line = '', n = 0; for (var i = 0; i < words.length; i++) { var tt = line ? line + ' ' + words[i] : words[i]; if (ctx.measureText(tt).width > w && line) { ctx.fillText(line, x, y); y += lh; line = words[i]; if (++n >= max) { return; } } else line = tt; } if (line) ctx.fillText(line, x, y); }
function certURL(a, clientName){
  var c = document.createElement('canvas'); c.width = 1200; c.height = 850; var x = c.getContext('2d');
  x.fillStyle = '#fff8f3'; x.fillRect(0, 0, 1200, 850);
  x.strokeStyle = '#ff6a00'; x.lineWidth = 10; x.strokeRect(30, 30, 1140, 790); x.strokeStyle = '#ffb27a'; x.lineWidth = 3; x.strokeRect(52, 52, 1096, 746);
  var g = x.createLinearGradient(0, 0, 1200, 0); g.addColorStop(0, '#ff5a00'); g.addColorStop(1, '#ff9d2e'); x.fillStyle = g; x.fillRect(52, 52, 1096, 14);
  x.textAlign = 'center'; x.fillStyle = '#ff6a00'; x.font = '700 30px Poppins,Arial,sans-serif'; x.fillText('BT FITTRACK', 600, 122);
  x.fillStyle = '#1b1b1f'; x.font = '700 58px Georgia,serif'; x.fillText(a.kind === 'certificate' ? 'CERTIFICATE' : 'CERTIFICATE OF ACHIEVEMENT', 600, 200);
  x.font = '120px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; x.fillText(glyphOf(a), 600, 340);
  x.fillStyle = '#666'; x.font = 'italic 26px Georgia,serif'; x.fillText('is proudly presented to', 600, 392);
  x.fillStyle = '#ff6a00'; x.font = '700 62px Georgia,serif'; x.fillText(String(clientName || 'Champion').slice(0, 40), 600, 468);
  x.fillStyle = '#666'; x.font = 'italic 26px Georgia,serif'; x.fillText('for', 600, 514);
  x.fillStyle = '#1b1b1f'; x.font = '700 44px Georgia,serif'; wrap(x, a.title, 600, 570, 900, 50, 2);
  if (a.msg) { x.fillStyle = '#555'; x.font = 'italic 24px Georgia,serif'; wrap(x, '\u201C' + a.msg + '\u201D', 600, 640, 880, 32, 3); }
  x.strokeStyle = '#999'; x.lineWidth = 2; x.beginPath(); x.moveTo(170, 750); x.lineTo(470, 750); x.moveTo(730, 750); x.lineTo(1030, 750); x.stroke();
  x.fillStyle = '#333'; x.font = '600 24px Georgia,serif'; x.fillText(fd(a.d), 320, 740); x.fillText(a.tn || 'Trainer', 880, 740);
  x.fillStyle = '#888'; x.font = '18px Georgia,serif'; x.fillText('Date', 320, 780); x.fillText('Awarded by', 880, 780);
  try { return c.toDataURL('image/png'); } catch (e) { return ''; }
}
function dl(url, name){ var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
function openCert(a, clientName){
  var url = certURL(a, clientName), o = $('btCert'); if (o) o.remove(); o = document.createElement('div'); o.id = 'btCert'; o.className = 'cxov'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true');
  o.innerHTML = '<div class="cxsh"><button class="cxx" data-cx="cclose" aria-label="Close">\u2715</button><h3>' + E(a.title) + '</h3><img alt="Certificate for ' + E(a.title) + '" src="' + url + '"><div class="cxbt"><button class="cxp" data-cx="cshare">Share</button><button class="cxg" data-cx="cdl">Download</button></div><div class="cxm" id="btCm"></div></div>';
  document.body.appendChild(o);
  o.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-cx]'); if (e.target === o) { o.remove(); return; } if (!b) return; var k = b.dataset.cx, fn = 'BT-' + (a.title || 'achievement').replace(/[^A-Za-z0-9]+/g, '-').slice(0, 40) + '.png', m = $('btCm');
    if (k === 'cclose') o.remove();
    else if (k === 'cdl') dl(url, fn);
    else if (k === 'cshare') {
      var txt = 'I earned \u201C' + a.title + '\u201D on BT FitTrack! \u{1F3C6}';
      fetch(url).then(function(r){ return r.blob(); }).then(function(bl){
        var f = new File([bl], fn, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: a.title, text: txt });
        if (navigator.share) return navigator.share({ title: a.title, text: txt });
        dl(url, fn); if (m) m.textContent = 'Sharing isn\u2019t available here \u2013 the certificate image was downloaded instead.';
      }).catch(function(err){ if (err && err.name === 'AbortError') return; dl(url, fn); if (m) m.textContent = 'Couldn\u2019t open sharing \u2013 the image was downloaded instead.'; });
    }
  });
}

/* ---------------- styles ---------------- */
var st = document.createElement('style'); st.textContent = [
'.cx{font-family:Poppins,Rubik,system-ui,sans-serif}',
'.cx .hd{border-radius:22px;padding:18px;color:#fff;background:linear-gradient(120deg,#ff5a00,#ff8a1f);box-shadow:0 10px 24px rgba(255,106,0,.25)}',
'.cx .hd h2{margin:0 0 2px;font-size:19px}.cx .hd p{margin:0;font-size:12.5px;opacity:.9}',
'.cx .st{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px}.cx .st div{background:rgba(255,255,255,.2);border-radius:14px;padding:9px 4px;text-align:center}.cx .st b{display:block;font-size:20px}.cx .st span{font-size:11px;opacity:.92}',
'.cx .tabs{display:flex;gap:6px;margin:14px 0;background:#fff3ea;border-radius:16px;padding:4px}.cx .tabs button{flex:1;border:0;background:transparent;border-radius:12px;padding:9px 2px;font:600 12.5px Poppins,Rubik,sans-serif;color:#b45309;cursor:pointer}.cx .tabs button.on{background:#fff;color:#ff6a00;box-shadow:0 3px 10px rgba(255,106,0,.18)}',
'.cx .card{background:var(--card,#fff);border-radius:18px;padding:14px;margin-bottom:12px;box-shadow:0 6px 18px rgba(255,106,0,.08);border:1px solid rgba(255,106,0,.10)}',
'.cx .ap{background:linear-gradient(135deg,#fff4e8,#ffe6d1);border-radius:18px;padding:14px;margin-bottom:12px;color:#5a2a00}.cx .ap small{display:block;font-weight:600;color:#ff6a00;margin-bottom:4px}.cx .ap q{display:block;font-style:italic;line-height:1.45;quotes:none}.cx .ap em{display:block;margin-top:6px;font-size:12px;font-style:normal;opacity:.75}',
'.cx .it{display:flex;gap:12px;align-items:flex-start;width:100%;text-align:left;background:transparent!important;box-shadow:none!important;border:0!important;border-radius:0!important;padding:0!important;margin:0!important;color:inherit;font:inherit;cursor:pointer}',
'.cx .it .tx{flex:1;min-width:0}.cx .it b{display:block;font-size:15px;color:var(--text,#111)}.cx .it small{display:block;color:var(--muted,#666);font-size:12px;margin-top:2px}.cx .it p{margin:6px 0 0;font-size:13px;line-height:1.4;color:var(--text,#222);background:#fff6ee;border-radius:12px;padding:8px 10px}',
'.cx .chip{display:inline-block;font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:99px;background:#ffe9d6;color:#c2561a;margin-left:6px;vertical-align:middle}.cx .chip.new{background:#ff6a00;color:#fff}',
'.cx .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}.cx .bd{background:var(--card,#fff);border-radius:18px;padding:14px 8px;text-align:center;border:1px solid rgba(255,106,0,.12);box-shadow:0 6px 16px rgba(255,106,0,.07);cursor:pointer;font:inherit;color:inherit;width:100%}.cx .bd.off{background:#f4f5f7;box-shadow:none;border-color:#e4e6ea;cursor:default}.cx .bd b{display:block;font-size:13px;margin-top:6px;color:var(--text,#111)}.cx .bd small{display:block;font-size:11px;color:var(--muted,#666);margin-top:2px}.cx .bd.off b,.cx .bd.off small{color:#8b8f9a}',
'.cx h4{margin:16px 2px 8px;font-size:14px;color:var(--text,#111)}.cx .emp{text-align:center;color:var(--muted,#666);padding:26px 14px;font-size:14px}.cx .emp .big{font-size:40px}',
'.cx .tl{border-left:2px solid #ffd2b0;margin-left:10px;padding-left:14px}.cx .tl>div{position:relative;padding:0 0 14px}.cx .tl>div::before{content:"";position:absolute;left:-21px;top:4px;width:12px;height:12px;border-radius:50%;background:#ff6a00;border:2px solid #fff}',
'.cx .st4{grid-template-columns:repeat(4,1fr)}.cx .st4 b{font-size:17px}.cx .st4 span{font-size:10px}',
'.pbar{height:8px;border-radius:99px;background:#ffe4d0;overflow:hidden;margin-top:8px}.pbar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#ff8a1f,#ff5a00)}.pbar.sm{height:6px;margin:6px 10px 0}',
'.cx .nx small{display:block;font-weight:600;color:#ff6a00;margin-bottom:4px}.cx .nx b{display:block;font-size:15px;color:var(--text,#111)}.cx .nx span{font-size:12px;color:var(--muted,#666)}',
'.cx .ptc{text-align:center;background:linear-gradient(135deg,#fff4e8,#ffe6d1)}.cx .ptc small{color:#c2561a;font-weight:600}.cx .ptc .big{font-size:46px;font-weight:700;color:#ff6a00;line-height:1.1}.cx .ptc span{font-size:12px;color:#7a4a25}',
'.cx .pr{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-bottom:1px solid rgba(255,106,0,.10)}.cx .pr:last-child{border:0}.cx .pi{font-size:20px;width:28px;text-align:center}.cx .px{flex:1;min-width:0}.cx .px b{display:block;font-size:13.5px;color:var(--text,#111)}.cx .px small{display:block;font-size:11.5px;color:var(--muted,#666)}.cx .px .pq{font-style:italic;margin-top:2px}.cx .pp{font-weight:700;color:#ff6a00;font-size:14px;white-space:nowrap}',
'.cx .more{display:block;width:100%;margin-top:14px;background:none;border:1px dashed #ffb27a;color:#c2561a;border-radius:14px;padding:11px;font:600 13px Poppins,Rubik,sans-serif;cursor:pointer}',
'.cxov{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:14px;font-family:Poppins,Rubik,system-ui,sans-serif}.cxsh{position:relative;background:#fff;color:#111;border-radius:22px;max-width:520px;width:100%;max-height:92vh;overflow:auto;padding:18px}.cxsh h3{margin:0 28px 10px 0;font-size:17px}.cxsh img{width:100%;border-radius:12px;border:1px solid #eee}.cxx{position:absolute;right:10px;top:10px;border:0;background:#f3f3f3;border-radius:50%;width:32px;height:32px;font-size:15px;cursor:pointer}.cxbt{display:flex;gap:10px;margin-top:12px}.cxbt button{flex:1;border-radius:14px;padding:12px;font:600 15px Poppins,Rubik,sans-serif;cursor:pointer;border:1.5px solid #ff6a00}.cxp{background:#ff6a00;color:#fff}.cxg{background:#fff;color:#ff6a00}.cxm{font-size:12px;color:#666;margin-top:8px;min-height:14px}',
/* trainer */
'#trainer .ta .row{display:flex;gap:12px;align-items:flex-start}#trainer .ta .tx{flex:1;min-width:0}#trainer .ta .tx b{display:block;font-size:15px}#trainer .ta .tx small{display:block;color:var(--muted);font-size:12px;margin-top:2px}#trainer .ta .tx p{margin:6px 0 0;font-size:13px;line-height:1.4;background:var(--tsoft);border-radius:10px;padding:8px 10px;overflow-wrap:anywhere}',
'#trainer .ta .tabs{display:flex;gap:6px;margin:10px 0;background:var(--tsoft);border-radius:14px;padding:4px}#trainer .ta .tabs button{flex:1;border:0;background:transparent;border-radius:10px;padding:9px;font-weight:600;font-size:14px;color:var(--muted)}#trainer .ta .tabs button.on{background:var(--card);color:var(--tacc);box-shadow:0 2px 8px rgba(0,0,0,.08)}',
'#trainer .ta .kinds{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}#trainer .ta .kinds button{border:1.5px solid var(--tsoft);background:var(--card);border-radius:14px;padding:8px 12px;font-weight:600;font-size:13px;color:var(--text)}#trainer .ta .kinds button.on{border-color:var(--tacc);background:var(--tsoft);color:var(--tacc)}',
'#trainer .ta .bg2,#trainer .ta .hgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#trainer .ta .bt,#trainer .ta .hc{background:var(--tsoft);border-radius:14px;padding:10px;text-align:center;min-width:0}#trainer .ta .bt{opacity:.8}#trainer .ta .bt.on{opacity:1;background:var(--card);box-shadow:0 1px 5px rgba(0,0,0,.12)}#trainer .ta .bt .bi,#trainer .ta .hc .hg{display:block;font-size:28px;line-height:1.2}#trainer .ta .bt b,#trainer .ta .hc b{display:block;font-size:13px;margin-top:2px;overflow-wrap:anywhere}#trainer .ta .bt small,#trainer .ta .hc small{display:block;color:var(--muted);font-size:11.5px;margin-top:2px}#trainer .ta .bt small.okk{color:#15803d}#trainer .ta .hc p{font-size:12px;margin:6px 0 0;font-style:italic;overflow-wrap:anywhere}#trainer .ta .hc .rm{margin-top:8px;font-size:12px}'+
'#trainer .ta .bgrid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:10px}#trainer .ta .bgrid button{display:flex;flex-direction:column;align-items:center;gap:2px;border:1.5px solid var(--tsoft);background:var(--card);border-radius:14px;padding:10px 4px;font-size:12px;font-weight:600;color:var(--text)}#trainer .ta .bgrid button.on{border-color:var(--tacc);background:var(--tsoft)}#trainer .ta .bgrid small{font-weight:400;color:var(--muted);font-size:11px}',
'#trainer .ta .ics{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px}#trainer .ta .ics button{width:40px;height:40px;border-radius:12px;border:1.5px solid var(--tsoft);background:var(--card);font-size:20px}#trainer .ta .ics button.on{border-color:var(--tacc);background:var(--tsoft)}',
'#trainer .ta label{display:block;font-size:13px;font-weight:600;margin:10px 0 4px}#trainer .ta textarea,#trainer .ta input[type=text],#trainer .ta input[type=date]{width:100%;box-sizing:border-box}#trainer .ta .err{color:#dc2626;font-size:13px;margin-top:8px}#trainer .ta .ok{color:#16a34a;font-size:13px;margin-top:8px}#trainer .ta .cnt{font-size:11px;color:var(--muted);text-align:right}',
'#trainer .ta .pill{display:inline-block;font-size:11px;border-radius:99px;padding:2px 8px;background:var(--tsoft);color:var(--tacc);margin:4px 4px 0 0;font-weight:600}#trainer .ta .pill.g{background:#dcfce7;color:#15803d}#trainer .ta .pill.r{background:#fee2e2;color:#b91c1c}',
'#trainer .ta .tgrid4{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px}#trainer .ta .tgrid4 div{background:var(--card);border-radius:14px;padding:10px 2px;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.06)}#trainer .ta .tgrid4 b{display:block;font-size:18px;color:var(--tacc)}#trainer .ta .tgrid4 span{font-size:10.5px;color:var(--muted)}',
'#trainer .ta .pbar{height:7px;border-radius:99px;background:var(--tsoft);overflow:hidden;margin-top:6px}#trainer .ta .pbar i{display:block;height:100%;background:var(--tacc);border-radius:99px}#trainer .ta input[type=number]{width:100%;box-sizing:border-box}',
'#trainer .ta .rm{margin-top:6px;border:0;background:none;color:#dc2626;font-size:12px;font-weight:600;padding:0}'
].join('\n'); document.head.appendChild(st);

/* ---------------- client dashboard (tool "ach") ---------------- */
var AS = { tab: 'ach', newIds: {}, sig: '' };
function cName(){ var u = S(); return (u && u.name) || 'Champion'; }
function item(a, isNew){ return '<div class="card"><button type="button" class="it" data-cx="open:' + E(a.id) + '">' + medal(glyphOf(a), true, 52) + '<span class="tx"><b>' + E(a.title) + (isNew ? '<span class="chip new">NEW</span>' : '') + '<span class="chip">' + E(KINDS[a.kind] || '') + '</span></b><small>' + E(fd(a.d)) + (a.tn ? ' \u00B7 from ' + E(a.tn) : '') + '</small>' + (a.rw ? '<small>\u{1F381} ' + E(a.rw) + '</small>' : '') + (a.msg ? '<p>\u201C' + E(a.msg) + '\u201D</p>' : '') + '</span></button></div>'; }
function A2(email){ return window.btAch2 ? window.btAch2.summary(email) : null; }
function bar(p, cls){ return '<div class="pbar' + (cls ? ' ' + cls : '') + '"><i style="width:' + Math.max(0, Math.min(100, p)) + '%"></i></div>'; }
var SRC = { workout: '\u{1F4AA}', weekly_goal: '\u{1F3AF}', streak: '\u{1F525}', assessment: '\u{1F4CB}', monthly: '\u{1F4C5}', bonus: '\u{1F381}', challenge: '\u{1F3C6}' };
function allBadges(email, A){
  var L = listFor(email), man = {}; L.forEach(function(a){ if (a.kind === 'badge') { if (!man[a.bk] || a.d < man[a.bk].d) man[a.bk] = a; } });
  var out = [], used = {};
  (A ? A.badges : []).forEach(function(b){ used[b.k] = 1; var m = man[b.k]; out.push({ k: b.k, t: b.t, ic: b.i, desc: b.d, on: b.on || !!m, date: b.on && m ? (b.date < m.d ? b.date : m.d) : (b.on ? b.date : (m ? m.d : '')), pct: b.pct, txt: b.txt, auto: true, manual: m || null }); });
  BD.forEach(function(b){ if (used[b[0]]) return; var m = man[b[0]]; out.push({ k: b[0], t: b[1], ic: b[2], desc: b[3], on: !!m, date: m ? m.d : '', pct: m ? 100 : 0, txt: '', auto: false, manual: m || null }); });
  return out;
}
function synth(b){ return b.manual && !b.auto ? b.manual : { id: 'auto-' + b.k, kind: 'badge', bk: b.k, ic: b.ic, title: b.t, d: b.date, tn: 'BT FitTrack', msg: b.desc, te: '' }; }
function dashHTML(email){
  if (window.btP3) { var pv3 = window.btP3.page(email); if (pv3) return pv3; }
  var A = A2(email), L = listFor(email), ach = L.filter(function(a){ return a.kind === 'badge' || a.kind === 'custom'; }), rew = L.filter(function(a){ return a.kind === 'certificate' || a.kind === 'reward'; }), BG = allBadges(email, A), earned = BG.filter(function(b){ return b.on; }).length, nn = function(a){ return AS.newIds[a.id]; };
  var autoOn = A ? A.badges.filter(function(b){ return b.on; }) : [];
  var h = '<div class="cx"><div class="hd"><h2>\u{1F3C6} Achievements &amp; Rewards</h2><p>Earn points and badges as you train.</p><div class="st st4"><div><b>' + (A ? A.total : 0) + '</b><span>Points</span></div><div><b>' + earned + '/' + BG.length + '</b><span>Badges</span></div><div><b>' + (ach.length + autoOn.length) + '</b><span>Achievements</span></div><div><b>' + rew.length + '</b><span>Rewards</span></div></div></div>' +
    (window.btP3 ? window.btP3.tiles() : '') + '<div class="tabs" role="tablist">' + [['ach', 'Achievements'], ['bdg', 'Badges'], ['rew', 'Rewards'], ['pts', 'Points']].map(function(t){ return '<button type="button" role="tab" aria-selected="' + (AS.tab === t[0]) + '" class="' + (AS.tab === t[0] ? 'on' : '') + '" data-cx="tab:' + t[0] + '">' + (t[0] === 'pts' ? t[1] : 'My ' + t[1]) + '</button>'; }).join('') + '</div>';
  function nextCards(){ if (!A) return ''; var x = A.next, m = A.mile; return '<div class="card nx"><small>\u{1F3AF} Next achievement</small>' + (x ? '<b>' + E(x.t) + '</b><span>' + E(x.txt) + '</span>' + bar(x.pct) : '<b>All automatic badges unlocked!</b>') + '</div><div class="card nx"><small>\u{1F4C8} Progress to next milestone</small><b>' + A.total + ' / ' + m.to + ' points</b>' + bar(m.pct) + '</div>'; }
  if (AS.tab === 'ach') {
    var lm = L.filter(function(a){ return a.msg; })[0];
    h += nextCards();
    if (lm) h += '<div class="ap"><small>\u{1F48C} Trainer appreciation</small><q>\u201C' + E(lm.msg) + '\u201D</q><em>\u2014 ' + E(lm.tn || 'Your trainer') + ', ' + E(fd(lm.d)) + '</em></div>';
    var rows = ach.map(function(a){ return { d: a.d, h: item(a, nn(a)) }; }).concat(BG.filter(function(b){ return b.auto && b.on && !b.manual; }).map(function(b){ return { d: b.date, h: '<div class="card"><button type="button" class="it" data-cx="auto:' + E(b.k) + '">' + medal(b.ic, true, 52) + '<span class="tx"><b>' + E(b.t) + '<span class="chip">Auto</span></b><small>Unlocked ' + E(fd(b.date)) + '</small><small>' + E(b.desc) + '</small></span></button></div>' }; }));
    rows.sort(function(x, y){ return x.d < y.d ? 1 : x.d > y.d ? -1 : 0; });
    h += rows.length ? rows.map(function(r){ return r.h; }).join('') : '<div class="card emp"><div class="big">\u{1F3C5}</div>No achievements yet.<br>Complete workouts, goals and assessments to unlock badges.</div>';
  } else if (AS.tab === 'bdg') {
    h += '<div class="grid">' + BG.map(function(b){ var m = b.manual; return b.on ? '<button type="button" class="bd" data-cx="' + (m && !b.auto ? 'open:' + E(m.id) : 'auto:' + E(b.k)) + '">' + medal(b.ic, true, 64) + '<b>' + E(b.t) + (m && nn(m) ? '<span class="chip new">NEW</span>' : '') + '</b><small>Earned ' + E(fd(b.date)) + '</small></button>' : '<div class="bd off" aria-label="' + E(b.t) + ' (locked)">' + medal(b.ic, false, 64) + '<b>' + E(b.t) + '</b>' + (b.auto ? bar(b.pct, 'sm') + '<small>' + E(b.txt) + '</small>' : '<small>\u{1F512} Locked \u00B7 ' + E(b.desc) + '</small>') + '</div>'; }).join('') + '</div>';
    var cu = ach.filter(function(a){ return a.kind === 'custom'; }); if (cu.length) h += '<h4>Special achievements</h4><div class="grid">' + cu.map(function(a){ return '<button type="button" class="bd" data-cx="open:' + E(a.id) + '">' + medal(glyphOf(a), true, 64) + '<b>' + E(a.title) + (nn(a) ? '<span class="chip new">NEW</span>' : '') + '</b><small>Earned ' + E(fd(a.d)) + '</small></button>'; }).join('') + '</div>';
  } else if (AS.tab === 'rew') {
    h += rew.length ? rew.map(function(a){ return item(a, nn(a)); }).join('') : '<div class="card emp"><div class="big">\u{1F381}</div>No certificates or rewards yet.<br>Special rewards from your trainer will show up here.</div>';
    h += '<h4>Reward history</h4>' + (L.length ? '<div class="card tl">' + L.map(function(a){ return '<div><b style="font-size:14px">' + E(glyphOf(a)) + ' ' + E(a.title) + '</b><small style="display:block;color:var(--muted,#666);font-size:12px">' + E(KINDS[a.kind]) + ' \u00B7 ' + E(fd(a.d)) + (a.rw ? ' \u00B7 ' + E(a.rw) : '') + '</small></div>'; }).join('') + '</div>' : '<div class="card emp">Nothing here yet.</div>');
  } else if (A) {
    h += '<div class="card ptc"><small>Total points earned</small><div class="big">' + A.total + '</div><span>' + A.workouts + ' workouts \u00B7 ' + A.weeklyGoals + ' weekly goals \u00B7 ' + A.month.n + '/' + A.month.goal + ' this month</span></div>' + nextCards();
    h += '<h4>Recent activities</h4>' + (A.recent.length ? '<div class="card">' + A.recent.map(function(r){ return '<div class="pr"><span class="pi">' + (r.badge ? '\u{1F3C5}' : SRC[r.s] || '\u2B50') + '</span><span class="px"><b>' + E(r.t) + '</b><small>' + E(fd(r.d)) + '</small></span>' + (r.p ? '<span class="pp">+' + r.p + '</span>' : '') + '</div>'; }).join('') + '</div>' : '<div class="card emp">No activity yet \u2013 complete a workout to earn your first points.</div>');
    h += '<h4>Points history</h4>' + (A.ledger.length ? '<div class="card">' + A.ledger.slice(0, 60).map(function(r){ return '<div class="pr"><span class="pi">' + (SRC[r.s] || '\u2B50') + '</span><span class="px"><b>' + E(r.ti) + '</b><small>' + E(fd(r.d)) + (r.s === 'bonus' && r.tn ? ' \u00B7 from ' + E(r.tn) : '') + '</small>' + (r.n ? '<small class="pq">\u201C' + E(r.n) + '\u201D</small>' : '') + '</span><span class="pp">+' + r.p + '</span></div>'; }).join('') + '</div>' + (A.ledger.length > 60 ? '<div class="emp">Showing the latest 60 entries.</div>' : '') : '<div class="card emp">Your points history will appear here.</div>');
  }
  return h + '</div>';
}
function dashR(){
  var u = S(); if (!u) return; defs(); var t = $('ttitle'); if (t) t.textContent = 'Achievements & Rewards';
  var box = $('tbody'); if (!box) return; var html = dashHTML(u.email);
  if (box.dataset.axsig !== html) { var y = window.scrollY; box.dataset.axsig = html; box.innerHTML = html; window.scrollTo(0, y); }
  clearTimeout(AS.ms); AS.ms = setTimeout(function(){ if (tool === 'ach' && !$('htool').classList.contains('hidden')) API.markSeen(u.email); }, 1800);
}
var tool0 = null;
(function(){
  var _rt = renderTool;
  renderTool = function(){ if (tool === 'ach') { var b = $('tbody'); if (b) b.dataset.axsig = ''; AS.newIds = {}; var u = S(); if (u) listFor(u.email).forEach(function(a){ if (!a.seen) AS.newIds[a.id] = 1; }); return dashR(); } return _rt.apply(this, arguments); };
})();
/* legacy auto page keeps working under its own key */
setInterval(function(){ if (tool === 'ach' && !$('htool').classList.contains('hidden')) dashR(); }, 2500);
document.addEventListener('click', function(e){
  var b = e.target.closest && e.target.closest('#htool [data-cx]'); if (!b) return; var a = b.dataset.cx.split(':'), k = a[0], v = a.slice(1).join(':'), u = S(); if (!u) return;
  if (k === 'tab') { AS.tab = v; $('tbody').dataset.axsig = ''; dashR(); }
  else if (k === 'milestones') { tool = 'achm'; renderTool(); }
  else if (k === 'open') { var it = listFor(u.email).filter(function(x){ return x.id === v; })[0]; if (it) openCert(it, u.name); }
  else if (k === 'auto') { var A0 = A2(u.email), bb = allBadges(u.email, A0).filter(function(x){ return x.k === v; })[0]; if (bb && bb.on) openCert(synth(bb), u.name); }
});

/* tapping an award notification opens the dashboard */
document.addEventListener('click', function(e){
  var b = e.target.closest && e.target.closest('#cpanel [data-k^="nopen:"]'); if (!b) return; var u = S(); if (!u || u.role !== 'client') return;
  var id = b.dataset.k.slice(6), nf = LD('fit_tnotifs', {}), n = (nf[u.email] || []).filter(function(x){ return x.id === id; })[0];
  if (!n || !n.ref || !n.ref.ach) return; e.stopPropagation(); e.preventDefault(); n.read = true; SV('fit_tnotifs', nf); if (window.tNfBadges) window.tNfBadges();
  var cp = $('cpanel'); if (cp) { cp.classList.add('hidden'); document.body.style.overflow = ''; } AS.tab = 'ach';
  var hb = document.querySelector('#nav [data-t=home]'); if (hb) hb.click();
  setTimeout(function(){ var c = document.querySelector('#h6 button[data-h6="cup"]'); if (c) c.click(); else { tool = 'ach'; var h = $('htool'); if (h) h.classList.remove('hidden'); renderTool(); } }, 80);
}, true);

/* ---------------- trainer view ---------------- */
var TA = { bp: '', bm: '', berr: '', bok: '', tab: 'prog', kind: 'badge', bk: '', title: '', ic: '\u2B50', msg: '', rw: '', d: '', err: '', ok: '', cid: '' };
function cl(cid){ var u = S(); return u ? trainerClients(u.email).filter(function(c){ return c.id === cid; })[0] : null; }
window.tAchOpen = function(cid){ var T = window.__T; if (!T) return; TA = { bp: '', bm: '', berr: '', bok: '', tab: 'prog', kind: 'badge', bk: '', title: '', ic: '\u2B50', msg: '', rw: '', d: today(), err: '', ok: '', cid: cid }; T.tab = 'ach'; T.cid = cid; T.csec = ''; redraw(); window.scrollTo(0, 0); };
window.tAchCard = function(cid){
  var c = cl(cid); if (!c) return ''; var L = c.email ? listFor(c.email) : [], last = L[0];
  return '<div class="tcard ta"><div class="tsec"><h3>\u{1F3C6} Achievements &amp; Rewards</h3></div><div style="font-size:14px;color:var(--muted)">' + (function(){ var A = c.email && window.btAch2 ? window.btAch2.summary(c.email) : null; return (A ? '<b style="color:var(--text)">' + A.total + '</b> points \u00B7 <b style="color:var(--text)">' + A.badges.filter(function(b){ return b.on; }).length + '</b> badges unlocked<br>' : '') + (L.length ? '<b style="color:var(--text)">' + L.length + '</b> awarded by you \u00B7 last: ' + E(last.title) + ' (' + E(fd(last.d)) + ')' : 'Nothing awarded by you yet'); })() + '</div><button class="tbtn" data-ta="open:' + E(cid) + '">Open achievements</button></div>';
};
function pillSy(a){ return a.sy ? '<span class="pill g">\u2601 Synced</span>' : '<span class="pill">On this device \u00B7 waiting to sync</span>'; }
window.tAchView = function(u){
  var c = cl(TA.cid || (window.__T && window.__T.cid)); if (!c) return '<button class="back2" data-ta="back">\u2039 Clients</button><div class="tcard tempty">Client not found.</div>';
  if (!TA.d) TA.d = today(); var em = c.email, L = em ? listFor(em, true) : [], live = L.filter(function(a){ return !a.rev; });
  var h = '<div class="ta"><button class="back2" data-ta="back">\u2039 ' + E(c.name) + '</button><div class="tcard"><div class="tsec"><h3>\u{1F3C6} Achievements &amp; Rewards</h3></div><div class="row"><div class="tx"><b>' + E(c.name) + '</b><small>' + live.length + ' awarded \u00B7 ' + live.filter(function(a){ return a.kind === 'badge'; }).length + ' badges \u00B7 ' + live.filter(function(a){ return a.kind === 'certificate' || a.kind === 'reward'; }).length + ' certificates/rewards</small></div></div></div>' +
    '<div class="tabs"><button type="button" class="' + (TA.tab === 'prog' ? 'on' : '') + '" data-ta="tab:prog">Progress</button><button type="button" class="' + (TA.tab === 'award' ? 'on' : '') + '" data-ta="tab:award">Award</button><button type="button" class="' + (TA.tab === 'hist' ? 'on' : '') + '" data-ta="tab:hist">History (' + L.length + ')</button></div>';
  if (TA.tab === 'prog') {
    var A = em && window.btAch2 ? window.btAch2.summary(em) : null; if (!A) return h + '<div class="tcard tempty">This client has no app account email yet.</div></div>';
    var on = A.badges.filter(function(b){ return b.on; }), led = A.ledger, wg = led.filter(function(r){ return r.s === 'weekly_goal'; }), wo = A.badges.filter(function(b){ return /^(first_workout|workout_champion|fitness_enthusiast|consistency_star|monthly_champion)$/.test(b.k); });
    var pb = function(p){ return '<div class="pbar"><i style="width:' + Math.max(0, Math.min(100, p)) + '%"></i></div>'; };
    h += '<div class="tgrid4"><div><b>' + A.total + '</b><span>Points</span></div><div><b>' + on.length + '/' + A.badges.length + '</b><span>Badges</span></div><div><b>' + A.workouts + '</b><span>Workouts</span></div><div><b>' + A.weeklyGoals + '</b><span>Weekly goals</span></div></div>' +
      '<div class="tcard"><div class="tsec"><h3>Monthly progress</h3></div><div style="font-size:14px"><b>' + A.month.n + ' / ' + A.month.goal + '</b> workouts this month' + (A.month.n >= A.month.goal ? ' \u2705 target reached' : '') + '</div>' + pb(A.month.n / A.month.goal * 100) + '</div>' +
      '<div class="tcard"><div class="tsec"><h3>Badges &amp; achievements</h3></div><div class="bg2">' + A.badges.map(function(b){ return '<div class="bt' + (b.on ? ' on' : '') + '"><span class="bi">' + E(b.i) + '</span><b>' + E(b.t) + '</b>' + (b.on ? '<small class="okk">\u2705 ' + E(fd(b.date)) + '</small>' : pb(b.pct) + '<small>' + E(b.txt) + '</small>') + '</div>'; }).join('') + '</div><div style="font-size:13px;color:var(--muted);margin-top:10px">\u{1F947} ' + A.weeklyGoals + ' weekly goal' + (A.weeklyGoals === 1 ? '' : 's') + ' completed \u00B7 ' + A.workouts + ' workouts logged</div></div>' +
      '<div class="tcard"><div class="tsec"><h3>Award bonus points</h3></div><label for="ta_bp">Points (1\u2013500)</label><input type="number" id="ta_bp" min="1" max="500" step="1" inputmode="numeric" data-tai="bp" value="' + E(TA.bp) + '" placeholder="e.g. 20"><label for="ta_bm">Personal message</label><textarea id="ta_bm" rows="3" maxlength="300" data-tai="bm" placeholder="Why are you rewarding ' + E(c.name.split(' ')[0]) + '?">' + E(TA.bm) + '</textarea>' + (TA.berr ? '<div class="err" role="alert">' + E(TA.berr) + '</div>' : '') + (TA.bok ? '<div class="ok" role="status">' + E(TA.bok) + '</div>' : '') + '<button class="tbtn" data-ta="bonus">Award bonus points</button></div>' +
      '<div class="tcard"><div class="tsec"><h3>Points history</h3></div>' + (led.length ? led.slice(0, 30).map(function(r){ return '<div class="row" style="margin:8px 0"><div class="tx"><b>' + E(r.ti) + '</b><small>' + E(fd(r.d)) + (r.s === 'bonus' ? ' \u00B7 bonus' + (r.tn ? ' from ' + E(r.tn) : '') : '') + '</small>' + (r.n ? '<small><i>\u201C' + E(r.n) + '\u201D</i></small>' : '') + '</div><b style="color:var(--tacc)">+' + r.p + '</b></div>'; }).join('') : '<div style="color:var(--muted);font-size:14px">No points yet.</div>') + '</div>';
    return h + '</div>';
  }
  if (TA.tab === 'award') {
    if (!em) return h + '<div class="tcard tempty">This client has no app account email yet, so awards can\u2019t be delivered. Add their email to the client profile first.</div></div>';
    var got = {}; live.forEach(function(a){ if (a.kind === 'badge') got[a.bk] = (got[a.bk] || 0) + 1; });
    h += '<div class="tcard"><div class="kinds" role="tablist">' + Object.keys(KINDS).map(function(k){ return '<button type="button" class="' + (TA.kind === k ? 'on' : '') + '" data-ta="kind:' + k + '">' + ({ badge: '\u{1F3C5} Badge', custom: '\u2728 Custom', certificate: '\u{1F4DC} Certificate', reward: '\u{1F381} Reward' })[k] + '</button>'; }).join('') + '</div>';
    if (TA.kind === 'badge') h += '<div class="bgrid">' + BD.map(function(b){ return '<button type="button" class="' + (TA.bk === b[0] ? 'on' : '') + '" data-ta="bk:' + b[0] + '"><span style="font-size:26px">' + b[2] + '</span>' + E(b[1]) + '<small>' + (got[b[0]] ? 'awarded ' + got[b[0]] + '\u00D7' : E(b[3])) + '</small></button>'; }).join('') + '</div>';
    else {
      h += '<label for="ta_t">' + (TA.kind === 'reward' ? 'Reward title' : TA.kind === 'certificate' ? 'Certificate title' : 'Achievement title') + '</label><input type="text" id="ta_t" maxlength="80" data-tai="title" value="' + E(TA.title) + '" placeholder="' + (TA.kind === 'reward' ? 'e.g. Free PT session' : TA.kind === 'certificate' ? 'e.g. Certificate of Achievement' : 'e.g. 30-day no-miss streak') + '">';
      if (TA.kind === 'custom') h += '<label>Icon</label><div class="ics">' + ICONS.map(function(i){ return '<button type="button" class="' + (TA.ic === i ? 'on' : '') + '" data-ta="ic:' + i + '" aria-label="Icon ' + i + '">' + i + '</button>'; }).join('') + '</div>';
      if (TA.kind === 'reward' || TA.kind === 'certificate') h += '<label for="ta_r">' + (TA.kind === 'reward' ? 'Reward details (optional)' : 'Details (optional)') + '</label><input type="text" id="ta_r" maxlength="200" data-tai="rw" value="' + E(TA.rw) + '" placeholder="' + (TA.kind === 'reward' ? 'e.g. Valid for 30 days' : 'e.g. 12-week programme completed') + '">';
    }
    h += '<label for="ta_m">Appreciation message (optional)</label><textarea id="ta_m" rows="4" maxlength="600" data-tai="msg" placeholder="Write something personal for ' + E(c.name.split(' ')[0]) + '\u2026">' + E(TA.msg) + '</textarea><div class="cnt" id="ta_c">' + TA.msg.length + '/600</div>' +
      '<label for="ta_d">Date</label><input type="date" id="ta_d" data-tai="d" value="' + E(TA.d) + '" max="' + today() + '">' +
      (TA.err ? '<div class="err" role="alert">' + E(TA.err) + '</div>' : '') + (TA.ok ? '<div class="ok" role="status">' + E(TA.ok) + '</div>' : '') +
      '<button class="tbtn" data-ta="go">Award to ' + E(c.name.split(' ')[0]) + '</button></div>';
  } else {
    var AU = em && window.btAch2 ? window.btAch2.summary(em).badges.filter(function(b){ return b.on; }) : [];
    h += (L.length || AU.length) ? '<div class="hgrid">' + AU.map(function(b){ return '<div class="hc"><span class="hg">' + E(b.i) + '</span><b>' + E(b.t) + '</b><small>Automatic badge \u00B7 ' + E(fd(b.date)) + '</small><div><span class="pill g">\u2713 Auto-unlocked</span></div></div>'; }).join('') + L.map(function(a){ return '<div class="hc"><span class="hg">' + E(glyphOf(a)) + '</span><b>' + E(a.title) + '</b><small>' + E(KINDS[a.kind]) + ' \u00B7 ' + E(fd(a.d)) + '</small>' + (a.rw ? '<small>\u{1F381} ' + E(a.rw) + '</small>' : '') + (a.msg ? '<p>\u201C' + E(a.msg) + '\u201D</p>' : '') + '<div>' + (a.rev ? '<span class="pill r">Removed</span>' : (a.seen ? '<span class="pill g">\u2713 Seen by client</span>' : '<span class="pill">Not seen yet</span>')) + pillSy(a) + '</div>' + (a.rev ? '' : '<button class="rm" data-ta="rm:' + E(a.id) + '">Remove award</button>') + '</div>'; }).join('') + '</div>' : '<div class="tcard tempty">No achievements awarded to ' + E(c.name) + ' yet.</div>';
  }
  return h + '</div>';
};
function redraw(){ if (window.__draw) window.__draw(); }
document.addEventListener('input', function(e){
  var t = e.target; if (!t.dataset || !t.dataset.tai || !t.closest('#trainer')) return; TA[t.dataset.tai] = t.value; TA.err = ''; TA.ok = ''; TA.berr = ''; TA.bok = '';
  if (t.dataset.tai === 'msg') { var c = $('ta_c'); if (c) c.textContent = t.value.length + '/600'; }
});
document.addEventListener('change', function(e){ var t = e.target; if (t.dataset && t.dataset.tai === 'd' && t.closest('#trainer')) TA.d = t.value; });
document.addEventListener('click', function(e){
  var b = e.target.closest && e.target.closest('#trainer [data-ta]'); if (!b) return; var a = b.dataset.ta.split(':'), k = a[0], v = a.slice(1).join(':'), T = window.__T; if (!T) return;
  if (k === 'open') { TA = { bp: '', bm: '', berr: '', bok: '', tab: 'prog', kind: 'badge', bk: '', title: '', ic: '\u2B50', msg: '', rw: '', d: today(), err: '', ok: '', cid: v }; T.tab = 'ach'; T.cid = v; T.csec = ''; redraw(); window.scrollTo(0, 0); return; }
  if (k === 'back') { T.tab = 'clients'; T.csec = ''; redraw(); window.scrollTo(0, 0); return; }
  if (k === 'tab') { TA.tab = v; redraw(); return; }
  if (k === 'kind') { TA.kind = v; TA.err = ''; TA.ok = ''; redraw(); return; }
  if (k === 'bk') { TA.bk = v; TA.err = ''; TA.ok = ''; redraw(); return; }
  if (k === 'ic') { TA.ic = v; redraw(); return; }
  var c = cl(TA.cid || T.cid); if (!c) return;
  if (k === 'bonus') { var br = window.btAch2 ? window.btAch2.bonus(c.email, { p: TA.bp, msg: TA.bm }) : { err: 'Not available.' }; if (br.err) { TA.berr = br.err; TA.bok = ''; } else { TA.berr = ''; TA.bok = 'Bonus points awarded. ' + c.name.split(' ')[0] + ' has been notified.'; TA.bp = ''; TA.bm = ''; } redraw(); return; }
  if (k === 'go') {
    var r = API.award(c.email, { kind: TA.kind, bk: TA.bk, title: TA.title, ic: TA.ic, msg: TA.msg, rw: TA.rw, d: TA.d });
    if (r.err) { TA.err = r.err; TA.ok = ''; } else { TA.err = ''; TA.ok = 'Awarded! ' + c.name.split(' ')[0] + ' has been notified.'; TA.title = ''; TA.msg = ''; TA.rw = ''; TA.bk = ''; }
    redraw(); return;
  }
  if (k === 'rm') { if (!confirm('Remove this award? The client will no longer see it.')) return; API.revoke(c.email, v); redraw(); }
});

document.addEventListener('click', function(e){
  var b = e.target.closest && e.target.closest('#trainer [data-k^="nopen:"]'); if (!b) return; var u = S(); if (!u || u.role !== 'trainer') return;
  var id = b.dataset.k.slice(6), nf = LD('fit_tnotifs', {}), n = (nf[u.email] || []).filter(function(x){ return x.id === id; })[0];
  if (!n || !n.ref || !n.ref.axc) return; e.stopPropagation(); e.preventDefault(); n.read = true; SV('fit_tnotifs', nf); window.tAchOpen(n.ref.axc);
}, true);
/* ---------------- cloud sync (existing Supabase project; same sign-in as the nutrition sync) ---------------- */
var SY = { busy: false, t: 0, err: '' };
function cfgOK(){ var c = LD('fit_sync_cfg', null) || window.BT_SYNC_CONFIG || null; if (!c || !c.url || !c.key) return null; var url = String(c.url).trim().replace(/\/+$/, ''), key = String(c.key).trim(); if (/^sb_secret_/i.test(key)) return null; try { var p = JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); if (p && /service_role|supabase_admin/.test(String(p.role))) return null; } catch (x) {} return { url: url, key: key }; }
async function http(c, path, body, tok){ var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = ctl ? setTimeout(function(){ ctl.abort(); }, 20000) : 0, r; try { r = await fetch(c.url + path, { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + (tok || c.key), 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}), signal: ctl ? ctl.signal : undefined }); } catch (x) { throw { net: 1 }; } finally { if (tm) clearTimeout(tm); } var j = null; try { j = await r.json(); } catch (x) {} return { st: r.status, j: j }; }
function AUo(o){ return (LD('fit_sync_auth', {}) || {})[o] || null; }
async function tok(o, c){ var a = AUo(o); if (!a) throw { auth: 1 }; if (a.x - 60000 > Date.now()) return a.a; var r = await http(c, '/auth/v1/token?grant_type=refresh_token', { refresh_token: a.r }); if (r.st !== 200 || !r.j || !r.j.access_token) throw { auth: 1 }; var all = LD('fit_sync_auth', {}); all[o] = { a: r.j.access_token, r: r.j.refresh_token || a.r, x: Date.now() + (+r.j.expires_in || 3600) * 1000, uid: (r.j.user && r.j.user.id) || a.uid, mail: a.mail }; SV('fit_sync_auth', all); return r.j.access_token; }
async function rpc(o, c, fn, args){ var t = await tok(o, c), r = await http(c, '/rest/v1/rpc/' + fn, args, t); if (r.st === 401) { var all = LD('fit_sync_auth', {}); if (all[o]) { all[o].x = 0; SV('fit_sync_auth', all); } t = await tok(o, c); r = await http(c, '/rest/v1/rpc/' + fn, args, t); } if (r.st >= 400) throw { bad: 1, st: r.st, msg: r.j && (r.j.message || r.j.msg) }; return r.j; }
function curs(o){ return (LD('fit_awards_cur', {}) || {})[o] || 'epoch'; }
function setCurs(o, v){ var a = LD('fit_awards_cur', {}) || {}; a[o] = v; SV('fit_awards_cur', a); }
async function syncNow(){
  if (SY.busy) return; var u = S(), c = cfgOK(); if (!u || !c || !AUo(u.email)) return; SY.busy = true;
  try {
    var o = u.email, me = AUo(o).uid, links = await rpc(o, c, 'my_links', {}); links = Array.isArray(links) ? links : []; var byMail = {}, byId = {}; links.forEach(function(l){ byMail[lc(l.email)] = l.other_id; byId[l.other_id] = lc(l.email); });
    var all = ALL(), changed = false, isT = u.role === 'trainer';
    /* push local changes */
    for (var em in all) { var list = all[em]; for (var i = 0; i < list.length; i++) { var a = list[i]; if (!a || !UU.test(a.id)) continue;
      if (isT && a.te === lc(o) && !a.sy && byMail[em]) { try { await rpc(o, c, 'award_achievement', { p_id: a.id, p_client: byMail[em], p_kind: a.kind, p_badge_key: a.bk || '', p_title: a.title, p_message: a.msg || '', p_reward: a.rw || '', p_icon: a.ic || '', p_date: a.d }); a.sy = 1; changed = true; } catch (x) { if (x.bad && x.st !== 403) { a.syErr = String(x.msg || '').slice(0, 100); changed = true; } else if (!x.bad) throw x; } }
      if (isT && a.te === lc(o) && a.sy && a.rev && !a.rsy) { try { await rpc(o, c, 'revoke_achievement', { p_id: a.id }); a.rsy = 1; changed = true; } catch (x) { if (!x.bad) throw x; } }
      if (!isT && lc(em) === lc(o) && a.sy && a.seen && !a.ssy) { try { await rpc(o, c, 'mark_achievements_seen', { p_ids: [a.id] }); a.ssy = 1; changed = true; } catch (x) { if (!x.bad) throw x; } } } }
    /* pull */
    var rows = await rpc(o, c, 'pull_achievements', { p_since: curs(o) }); rows = Array.isArray(rows) ? rows : [], cur = curs(o);
    rows.forEach(function(r){
      if (!r || !UU.test(r.id)) return; var em = isT ? (r.trainer_id === me ? byId[r.client_id] : '') : lc(o); if (!em) return; var list = all[em] = all[em] || [], a = list.filter(function(x){ return x.id === r.id; })[0], isNew = !a;
      if (!a) { if (isT && r.trainer_id !== me) return; if (!isT && r.client_id !== me) return; a = { id: r.id, te: byId[r.trainer_id] || '', tn: String(r.trainer_name || '').slice(0, 80), kind: r.kind, bk: r.badge_key || '', title: String(r.title || '').slice(0, 80), msg: String(r.message || '').slice(0, 600), rw: String(r.reward_text || '').slice(0, 200), ic: String(r.icon || '').slice(0, 8), d: String(r.awarded_on || '').slice(0, 10), t: +r.created_ms || Date.now(), rev: 0, seen: 0, sy: 1 }; list.push(a); changed = true; if (!isT && !r.revoked) pushNotif(lc(o), '\u{1F3C6} ' + (a.tn || 'Your trainer') + ' awarded you \u201C' + a.title + '\u201D', a.id); }
      if (!a.sy) { a.sy = 1; changed = true; } if (r.revoked && !a.rev) { a.rev = 1; a.rsy = 1; changed = true; } if (r.seen && !a.seen) { a.seen = 1; a.ssy = 1; changed = true; }
      if (r.updated_text && r.updated_text > cur) cur = r.updated_text;
    });
    if (changed) putAll(all); if (cur !== curs(o)) setCurs(o, cur); SY.err = '';
    if (window.btAch2) await window.btAch2.sync({ o: o, c: c, me: me, byMail: byMail, byId: byId, isT: isT, rpc: rpc });
    if (window.btP3) await window.btP3.sync({ o: o, c: c, me: me, byMail: byMail, byId: byId, isT: isT, rpc: rpc });
    if (changed && window.__draw && window.__T && window.__T.tab === 'ach') window.__draw();
  } catch (x) { SY.err = x && x.auth ? 'auth' : x && x.net ? 'offline' : 'error'; } finally { SY.busy = false; }
}
var stm = 0; function sched(ms){ clearTimeout(stm); stm = setTimeout(syncNow, ms || 300); }
window.btAwardsSync = syncNow;
setInterval(syncNow, 30000); document.addEventListener('visibilitychange', function(){ if (!document.hidden) sched(400); }); window.addEventListener('online', function(){ sched(400); });
var lastU = ''; setInterval(function(){ var u = S(), k = u ? u.email + '|' + u.role : ''; if (k !== lastU) { lastU = k; if (k) sched(1500); } }, 1000);
window.addEventListener('storage', function(e){ if (e.key === 'fit_awards' && window.__draw) { var T = window.__T; if (T && T.tab === 'ach') window.__draw(); } });
})();

/* Phase 17 - Achievements & Rewards (Phase 2): automatic achievements + points engine (mirrors the server rules in schema.sql) */
(function(){
function LD(k, d){ try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (x) { return d; } }
function SV(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch (x) {} }
function S(){ return LD('fit_session', null); }
function lc(s){ return String(s || '').trim().toLowerCase(); }
function pad(n){ return (n < 10 ? '0' : '') + n; }
function dkey(ms){ var d = new Date(ms); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function today(){ return dkey(Date.now()); }
var DR = /^\d{4}-\d\d-\d\d$/, KR = /^[A-Za-z0-9_.:-]{1,80}$/;
function dn(s){ var m = DR.exec(s); return m ? Math.floor(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5) : NaN; }
function ds(n){ var d = new Date(n * 864e5); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
function isoWk(s){ var d = new Date(dn(s) * 864e5), day = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - day + 3); var y = d.getUTCFullYear(), j = new Date(Date.UTC(y, 0, 4)), wk = 1 + Math.round(((d - j) / 864e5 - 3 + ((j.getUTCDay() + 6) % 7)) / 7); return y + '-' + pad(wk); }
function sk(s){ return String(s).replace(/[^A-Za-z0-9_.:-]/g, '_').slice(0, 80); }
function num(v){ var n = parseFloat(v); return isFinite(n) ? n : NaN; }

/* ---------------- rules (defaults; the server copy overrides them and is the source of truth) ---------------- */
var DEF = {
  b: [
    { k: 'first_workout', t: 'First Workout', d: 'Complete your first workout', i: '\u{1F4AA}', m: 'workouts_total', p: { n: 1 }, on: true },
    { k: 'workout_champion', t: 'Workout Champion', d: 'Complete 10 workouts', i: '\u{1F3C6}', m: 'workouts_total', p: { n: 10 }, on: true },
    { k: 'fitness_enthusiast', t: 'Fitness Enthusiast', d: 'Complete 25 workouts', i: '\u{1F525}', m: 'workouts_total', p: { n: 25 }, on: true },
    { k: 'consistency_star', t: 'Consistency Star', d: 'Work out 7 days in a row', i: '\u2B50', m: 'streak', p: { days: 7 }, on: true },
    { k: 'monthly_champion', t: 'Monthly Champion', d: 'Complete 20 workouts in a month', i: '\u{1F4C5}', m: 'month_workouts', p: { n: 20 }, on: true },
    { k: 'weekly_goal_champion', t: 'Weekly Goal Champion', d: 'Complete the weekly goal your trainer set', i: '\u{1F947}', m: 'weekly_goal', p: { n: 1 }, on: true },
    { k: 'goal_crusher', t: 'Goal Crusher', d: 'Complete 3 weekly goals', i: '\u{1F3AF}', m: 'weekly_goal', p: { n: 3 }, on: true },
    { k: 'assessment_pro', t: 'Assessment Pro', d: 'Complete all three assessments', i: '\u{1F4CB}', m: 'assessments_all', p: {}, on: true },
    { k: 'transformation_pro', t: 'Transformation Pro', d: 'Measurable body improvement', i: '\u{1F98B}', m: 'improvement', p: { bf_drop: 2, fm_drop: 2, waist_drop: 3 }, on: true },
    { k: 'milestone_achiever', t: 'Milestone Achiever', d: 'Reach a personal fitness milestone', i: '\u{1F3C1}', m: 'milestone', p: { goal_pct: 50, workouts: 50 }, on: true }],
  pts: { workout: { pts: 10, p: {}, on: true }, weekly_goal: { pts: 50, p: {}, on: true }, streak: { pts: 50, p: { days: 7 }, on: true }, assessment: { pts: 20, p: {}, on: true }, monthly: { pts: 100, p: { n: 20 }, on: true } }
};
function RULES(){ var o = window.BT_ACH_RULES || LD('fit_ach_rules', null); if (o && Array.isArray(o.b) && o.b.length && o.pts) { if (!o.b.some(function(b){ return b.k === 'weekly_goal_champion'; })) { o = { b: o.b.slice(), pts: o.pts }; var w = DEF.b.filter(function(b){ return b.k === 'weekly_goal_champion'; })[0]; var gi = o.b.findIndex(function(b){ return b.k === 'goal_crusher'; }); o.b.splice(gi < 0 ? o.b.length : gi, 0, w); } return o; } return DEF; }

/* ---------------- store: fit_ach2[email] = { init, pl, pts:{key:{..}}, bd:{badge:{d,c}}, ev:{sig:1} } ---------------- */
function ALL(){ var a = LD('fit_ach2', {}); return a && typeof a === 'object' && !Array.isArray(a) ? a : {}; }
function ST(email){ var s = ALL()[lc(email)] || {}; s.pts = s.pts || {}; s.bd = s.bd || {}; s.ev = s.ev || {}; return s; }
function putST(email, s){ var a = ALL(); a[lc(email)] = s; SV('fit_ach2', a); }
function pushNotif(to, msg, ref){ if (!to) return; var a = LD('fit_tnotifs', {}), l = a[to] || []; l.push({ id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now(), msg: msg, ref: ref, read: false }); a[to] = l.slice(-60); SV('fit_tnotifs', a); }

/* ---------------- collecting VERIFIED activity from the app's own records ---------------- */
function refs(email){ var all = LD('fit_tclients', {}), out = []; Object.keys(all).forEach(function(te){ (all[te] || []).forEach(function(c){ if (c && lc(c.email) === lc(email)) out.push({ te: te, cid: c.id, name: c.name }); }); }); return out; }
function anyDone(ex){ if (!ex) return false; return Object.keys(ex).some(function(i){ var e = ex[i]; return e && (e.done || (e.sets && e.sets.some(function(x){ return x && x.done; }))); }); }
var CACHE = {};
function sigOf(){ var ks = ['fit_wplans', 'fit_wlog', 'fit_wassign', 'fit_wacomp', 'fit_wsch', 'fit_dslog', 'fit_wgoals', 'fit_wprog', 'fit_assess', 'fit_comp2', 'fit_trk_meas', 'fit_profiles', 'fit_tclients', 'fit_log', 'fit_trk_comp', 'fit_ach_rules'], s = ''; ks.forEach(function(k){ var v = localStorage.getItem(k); s += (v ? v.length : 0) + ':' + (v ? v.charCodeAt(v.length >> 1) : 0) + ';'; }); return s; }
function collect(email){
  var e = lc(email), R = refs(e), ev = [], plans = LD('fit_wplans', {}), wlog = LD('fit_wlog', {}), wass = LD('fit_wassign', {}), wacomp = LD('fit_wacomp', {}), wsch = LD('fit_wsch', {}), dsl = LD('fit_dslog', {}), wgs = LD('fit_wgoals', {}), wprog = LD('fit_wprog', {});
  R.forEach(function(r){
    (plans[r.te] || []).forEach(function(p){ if (p.cid !== r.cid) return; var L = wlog[p.id] || {}; Object.keys(L).forEach(function(k){ var x = L[k]; if (x && x.submitted && +x.st > 0 && anyDone(x.ex)) ev.push({ kind: 'workout', key: sk('wl:' + p.id + ':' + k), d: dkey(+x.st) }); }); });
    (wass[r.te] || []).forEach(function(w){ if (w.cid !== r.cid) return; var c = wacomp[w.id]; if (c && +c.completedAt > 0 && w.items && w.items.length && w.items.every(function(i){ return c.done && c.done[i.id]; })) ev.push({ kind: 'workout', key: sk('wa:' + w.id), d: dkey(+c.completedAt) }); });
    (wsch[r.te] || []).forEach(function(s){ if (s.cid !== r.cid) return; var x = dsl[s.id]; if (x && +x.ct > 0 && anyDone(x.ex)) ev.push({ kind: 'workout', key: sk('ds:' + s.id), d: dkey(+x.ct) }); });
    (wgs[r.te] || []).forEach(function(p){ if (p.cid !== r.cid) return; var cl; try { cl = window.__wg && window.__wg.calc(p); } catch (x) { cl = null; } if (!cl || !cl.rows || !cl.rows.length || cl.status !== 'Completed') return; var days = Object.keys(wprog[p.id] || {}).filter(function(d){ return DR.test(d) && d >= p.start && d <= p.end; }).sort(); ev.push({ kind: 'weekly_goal', key: sk(p.id), d: days.length ? days[days.length - 1] : p.end }); });
  });
  (LD('fit_assess', {})[e] || []).forEach(function(r, i){ if (r && DR.test(r.d)) ev.push({ kind: 'assess_fitness', key: sk(r.id || 'a' + r.d + '_' + i), d: r.d }); });
  (LD('fit_comp2', {})[e] || []).forEach(function(r, i){ var bf = num(r && r.res && r.res.bf), fm = num(r && r.res && r.res.fm); if (r && DR.test(r.d) && bf >= 1 && bf <= 70) ev.push({ kind: 'assess_comp', key: sk(r.id || 'c' + r.d + '_' + i), d: r.d, p: { bf: bf, fm: fm >= 0 && fm <= 250 ? fm : 0 } }); });
  (LD('fit_trk_meas', {})[e] || []).forEach(function(r, i){ var w = num(r && r.waist); if (r && DR.test(r.d) && w >= 30 && w <= 250) ev.push({ kind: 'assess_meas', key: sk('m' + r.d + '_' + i), d: r.d, p: { waist: w } }); });
  var pr = (LD('fit_profiles', {})[e]) || {}, sw = num(pr.startW), tw = num(pr.targetW), cw = null; try { cw = window.__curWt ? num(window.__curWt(e)) : NaN; } catch (x) { cw = NaN; }
  if (sw >= 20 && sw <= 400 && tw >= 20 && tw <= 400 && cw >= 20 && cw <= 400) ev.push({ kind: 'weight', key: 'cur', d: today(), p: { w: cw, sw: sw, tw: tw } });
  return ev;
}
function events(email){ var s = sigOf(), c = CACHE[lc(email)]; if (c && c.s === s) return c.ev; var ev = collect(email); CACHE[lc(email)] = { s: s, ev: ev }; return ev; }
function evSig(x){ return x.kind + '|' + x.key + (x.kind === 'weight' ? '|' + x.p.w + '|' + x.p.sw + '|' + x.p.tw : ''); }

/* ---------------- calculation (same rules as recalc_client() on the server) ---------------- */
function byDate(a){ return a.slice().sort(function(x, y){ return x.d < y.d ? -1 : x.d > y.d ? 1 : x.key < y.key ? -1 : x.key > y.key ? 1 : 0; }); }
function dedup(ev){ var seen = {}, out = []; ev.forEach(function(x){ var k = x.kind + '|' + x.key; if (!seen[k]) { seen[k] = 1; out.push(x); } }); return out; }
function islands(days){ var u = []; days.forEach(function(d){ if (u.indexOf(d) < 0) u.push(d); }); u.sort(); var out = [], cur = null; u.forEach(function(d){ var n = dn(d); if (cur && n === cur.e + 1) { cur.e = n; cur.len++; } else { cur = { s: n, e: n, len: 1 }; out.push(cur); } }); return out; }
function metrics(ev){
  ev = dedup(ev); var W = byDate(ev.filter(function(x){ return x.kind === 'workout'; })), G = byDate(ev.filter(function(x){ return x.kind === 'weekly_goal'; })), F = ev.filter(function(x){ return x.kind === 'assess_fitness'; }), C = byDate(ev.filter(function(x){ return x.kind === 'assess_comp'; })), M = byDate(ev.filter(function(x){ return x.kind === 'assess_meas'; })), Wt = ev.filter(function(x){ return x.kind === 'weight'; })[0];
  var isl = islands(W.map(function(x){ return x.d; })), mon = {}; W.forEach(function(x){ var m = x.d.slice(0, 7); (mon[m] = mon[m] || []).push(x); });
  return { W: W, G: G, F: F, C: C, M: M, Wt: Wt, isl: isl, mon: mon, best: isl.reduce(function(a, i){ return Math.max(a, i.len); }, 0) };
}
function calc(ev, R){
  var m = metrics(ev), pts = [], bd = {}, P = R.pts;
  if (P.workout && P.workout.on) m.W.forEach(function(x){ pts.push({ key: 'wo:' + x.key, s: 'workout', p: P.workout.pts, ti: 'Completed a workout', d: x.d }); });
  if (P.weekly_goal && P.weekly_goal.on) m.G.forEach(function(x){ pts.push({ key: 'wg:' + x.key, s: 'weekly_goal', p: P.weekly_goal.pts, ti: 'Weekly Goal Champion: weekly goal completed', d: x.d }); });
  if (P.assessment && P.assessment.on) { var wk = {}; m.F.forEach(function(x){ var w = isoWk(x.d); if (!wk[w] || x.d < wk[w]) wk[w] = x.d; }); Object.keys(wk).forEach(function(w){ pts.push({ key: 'as:' + w, s: 'assessment', p: P.assessment.pts, ti: 'Completed a fitness assessment', d: wk[w] }); }); }
  if (P.streak && P.streak.on) { var sd = +(P.streak.p && P.streak.p.days) || 7; m.isl.forEach(function(i){ for (var k = 1; k <= Math.floor(i.len / sd); k++) pts.push({ key: 'st7:' + ds(i.s) + ':' + k, s: 'streak', p: P.streak.pts, ti: sd + '-day workout streak', d: ds(i.s + k * sd - 1) }); }); }
  if (P.monthly && P.monthly.on) { var mn = +(P.monthly.p && P.monthly.p.n) || 20; Object.keys(m.mon).forEach(function(k){ var l = m.mon[k]; if (l.length >= mn) pts.push({ key: 'mo:' + k, s: 'monthly', p: P.monthly.pts, ti: 'Monthly target: ' + mn + ' workouts', d: l[mn - 1].d }); }); }
  R.b.forEach(function(r){ if (!r.on) return; var d = null, p = r.p || {};
    if (r.m === 'workouts_total') { var x = m.W[(+p.n || 1) - 1]; d = x ? x.d : null; }
    else if (r.m === 'streak') { var n = +p.days || 7, c = m.isl.filter(function(i){ return i.len >= n; }).map(function(i){ return ds(i.s + n - 1); }).sort(); d = c[0] || null; }
    else if (r.m === 'month_workouts') { var n2 = +p.n || 20, c2 = Object.keys(m.mon).filter(function(k){ return m.mon[k].length >= n2; }).map(function(k){ return m.mon[k][n2 - 1].d; }).sort(); d = c2[0] || null; }
    else if (r.m === 'weekly_goal') { var g = m.G[(+p.n || 1) - 1]; d = g ? g.d : null; }
    else if (r.m === 'assessments_all') { if (m.F.length && m.C.length && m.M.length) { var a = m.F.map(function(x){ return x.d; }).sort()[0], b = m.C[0].d, c3 = m.M[0].d; d = [a, b, c3].sort().pop(); } }
    else if (r.m === 'improvement') { var dd = null; if (m.C.length >= 2) { var f = m.C[0].p, l = m.C[m.C.length - 1]; if (f.bf - l.p.bf >= +p.bf_drop || f.fm - l.p.fm >= +p.fm_drop) dd = l.d; } if (m.M.length >= 2) { var l2 = m.M[m.M.length - 1]; if (m.M[0].p.waist - l2.p.waist >= +p.waist_drop) dd = dd ? (dd > l2.d ? dd : l2.d) : l2.d; } d = dd; }
    else if (r.m === 'milestone') { var dm = null; if (m.Wt && m.Wt.p.sw !== m.Wt.p.tw && (m.Wt.p.sw - m.Wt.p.w) / (m.Wt.p.sw - m.Wt.p.tw) * 100 >= +p.goal_pct) dm = m.Wt.d; var w50 = m.W[(+p.workouts || 50) - 1]; if (w50) dm = dm ? (dm < w50.d ? dm : w50.d) : w50.d; d = dm; }
    if (d) bd[r.k] = d; });
  return { pts: pts, bd: bd, m: m };
}
function progress(m, r){
  var p = r.p || {}, cur = 0, goal = 1, txt = '';
  if (r.m === 'workouts_total') { goal = +p.n || 1; cur = m.W.length; txt = Math.min(cur, goal) + '/' + goal + ' workouts'; }
  else if (r.m === 'streak') { goal = +p.days || 7; cur = m.best; txt = Math.min(cur, goal) + '/' + goal + ' days in a row'; }
  else if (r.m === 'month_workouts') { goal = +p.n || 20; cur = Object.keys(m.mon).reduce(function(a, k){ return Math.max(a, m.mon[k].length); }, 0); txt = Math.min(cur, goal) + '/' + goal + ' workouts in a month'; }
  else if (r.m === 'weekly_goal') { goal = +p.n || 1; cur = m.G.length; txt = Math.min(cur, goal) + '/' + goal + ' weekly goal'; }
  else if (r.m === 'assessments_all') { goal = 3; cur = (m.F.length ? 1 : 0) + (m.C.length ? 1 : 0) + (m.M.length ? 1 : 0); txt = cur + '/3 assessments'; }
  else if (r.m === 'improvement') { goal = 100; var q = 0; if (m.C.length >= 2) { var f = m.C[0].p, l = m.C[m.C.length - 1].p; q = Math.max(q, (f.bf - l.bf) / (+p.bf_drop || 2), (f.fm - l.fm) / (+p.fm_drop || 2)); } if (m.M.length >= 2) q = Math.max(q, (m.M[0].p.waist - m.M[m.M.length - 1].p.waist) / (+p.waist_drop || 3)); cur = Math.round(Math.max(0, Math.min(1, q)) * 100); txt = m.C.length + m.M.length < 2 ? 'Log 2+ assessments to compare' : cur + '% towards the target'; }
  else if (r.m === 'milestone') { goal = 100; var a = 0; if (m.Wt && m.Wt.p.sw !== m.Wt.p.tw) a = Math.max(0, (m.Wt.p.sw - m.Wt.p.w) / (m.Wt.p.sw - m.Wt.p.tw) * 100) / (+p.goal_pct || 50); var b = m.W.length / (+p.workouts || 50); cur = Math.round(Math.min(1, Math.max(a, b)) * 100); txt = cur + '% of the way'; }
  return { cur: cur, goal: goal, pct: Math.max(0, Math.min(100, Math.round(cur / goal * 100))), txt: txt };
}

/* ---------------- running the engine: only ADDS new keys, never duplicates ---------------- */
var TITLE = function(k){ var r = RULES().b.filter(function(x){ return x.k === k; })[0]; return r ? r.t : k; };
function notifyNew(email, kind, item, c, fromServer){
  var cn = c && c.name ? c.name : 'Your client', te = c && c.te, ref = { ach: 1 }, cref = { axc: c && c.cid };
  var msgC, msgT;
  if (kind === 'badge') { msgC = (item.k === 'milestone_achiever' ? '\u{1F3C1} Milestone reached! You unlocked \u201C' + TITLE(item.k) + '\u201D' : '\u{1F3C5} New badge unlocked: \u201C' + TITLE(item.k) + '\u201D'); msgT = (item.k === 'milestone_achiever' ? '\u{1F3C1} ' + cn + ' reached a milestone: \u201C' + TITLE(item.k) + '\u201D' : '\u{1F3C5} ' + cn + ' unlocked \u201C' + TITLE(item.k) + '\u201D'); }
  else if (item.s === 'weekly_goal') { msgC = '\u{1F947} Weekly Goal Champion! You completed your weekly goal. +' + item.p + ' points'; msgT = '\u{1F3AF} ' + cn + ' completed a weekly goal (+' + item.p + ' pts)'; }
  else if (item.s === 'monthly') { msgC = '\u{1F4C5} Monthly target reached! +' + item.p + ' points'; msgT = '\u{1F4C5} ' + cn + ' reached the monthly workout target (+' + item.p + ' pts)'; }
  else if (item.s === 'streak') { msgC = '\u{1F525} ' + item.ti + '! +' + item.p + ' points'; msgT = '\u{1F525} ' + cn + ': ' + item.ti + ' (+' + item.p + ' pts)'; }
  else if (item.s === 'challenge') { if (/^chb:/.test(item.key || '')) { msgC = '\u{1F381} ' + (item.tn || 'Your trainer') + ' gave you +' + item.p + ' challenge bonus points: \u201C' + item.n + '\u201D'; msgT = null; } else { msgC = '\u{1F3C6} ' + item.ti + '! +' + item.p + ' points'; msgT = '\u{1F3C6} ' + cn + ': ' + item.ti; } }
  else if (item.s === 'bonus') { msgC = '\u{1F381} ' + (item.tn || 'Your trainer') + ' gave you +' + item.p + ' bonus points: \u201C' + item.n + '\u201D'; msgT = null; }
  else return;
  var u = S(), asClient = !u || u.role === 'client' || !fromServer;
  if (msgC && (fromServer ? (u && u.role === 'client') : true)) pushNotif(lc(email), msgC, ref);
  if (msgT && te && (fromServer ? (u && u.role === 'trainer') : true)) pushNotif(te, msgT, cref);
}
function run(email){
  var e = lc(email); if (!e) return null; var ev = events(e), s = ST(e), R = RULES(), out = calc(ev, R), first = !s.init, rf = refs(e)[0] || null, added = [];
  out.pts.forEach(function(x){ if (s.pts[x.key]) return; s.pts[x.key] = { s: x.s, p: x.p, ti: x.ti, d: x.d, c: Date.now(), n: '', sy: 0 }; added.push(['pts', x.key, s.pts[x.key]]); });
  Object.keys(out.bd).forEach(function(k){ if (s.bd[k]) return; s.bd[k] = { d: out.bd[k], c: Date.now() }; added.push(['bd', k, s.bd[k]]); });
  if (added.length || first) { s.init = 1; putST(e, s); }
  if (!first) added.forEach(function(a){ if (a[0] === 'bd') notifyNew(e, 'badge', { k: a[1] }, rf, false); else notifyNew(e, 'pts', Object.assign({ key: a[1] }, a[2]), rf, false); });
  return { ev: ev, added: added.length };
}
var lastSig = '';
function runAll(){
  var u = S(); if (!u) return; var sg = sigOf() + '|' + u.email + '|' + u.role; if (sg === lastSig) return; lastSig = sg;
  if (u.role === 'client') run(u.email); else { var seen = {}; (LD('fit_tclients', {})[u.email] || []).forEach(function(c){ if (c && c.email && !seen[lc(c.email)]) { seen[lc(c.email)] = 1; run(c.email); } }); }
}
setInterval(function(){ try { runAll(); } catch (x) {} }, 3000); setTimeout(function(){ try { runAll(); } catch (x) {} }, 800);

/* ---------------- summary for the UI ---------------- */
var MS = [50, 100, 250, 500, 1000, 2000, 5000, 10000];
function summary(email){
  var e = lc(email), s = ST(e), R = RULES(), ev = events(e), out = calc(ev, R), m = out.m;
  var ledger = Object.keys(s.pts).map(function(k){ var x = s.pts[k]; return Object.assign({ key: k }, x); }).sort(function(a, b){ return a.d < b.d ? 1 : a.d > b.d ? -1 : (b.c || 0) - (a.c || 0); });
  var total = ledger.reduce(function(a, x){ return a + (+x.p || 0); }, 0);
  var badges = R.b.filter(function(r){ return r.on; }).map(function(r){ var u = s.bd[r.k], pr = progress(m, r); return { k: r.k, t: r.t, d: r.d, i: r.i, on: !!u, date: u ? u.d : '', pct: u ? 100 : pr.pct, txt: u ? '' : pr.txt, auto: true }; });
  var next = badges.filter(function(b){ return !b.on; }).sort(function(a, b){ return b.pct - a.pct; })[0] || null;
  var pm = 0, nm = MS[0]; for (var i = 0; i < MS.length; i++) { if (total >= MS[i]) { pm = MS[i]; nm = MS[i + 1] || MS[i] * 2; } else { nm = MS[i]; break; } }
  var lw = ledger.filter(function(x){ return x.s === 'workout'; }), lg = ledger.filter(function(x){ return x.s === 'weekly_goal'; }), lmn = lw.filter(function(x){ return String(x.d).slice(0, 7) === today().slice(0, 7); }).length;
  var cm = today().slice(0, 7), mTarget = (R.pts.monthly && R.pts.monthly.p && +R.pts.monthly.p.n) || 20;
  var recent = ledger.map(function(x){ return { d: x.d, t: x.ti, p: x.p, s: x.s, n: x.n, tn: x.tn }; }).concat(Object.keys(s.bd).map(function(k){ return { d: s.bd[k].d, t: 'Unlocked \u201C' + TITLE(k) + '\u201D', badge: k }; })).sort(function(a, b){ return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; }).slice(0, 6);
  return { total: total, ledger: ledger, badges: badges, next: next, mile: { from: pm, to: nm, pct: Math.max(0, Math.min(100, Math.round((total - pm) / (nm - pm) * 100))) }, month: { n: Math.max((m.mon[cm] || []).length, lmn), goal: mTarget }, workouts: Math.max(m.W.length, lw.length), weeklyGoals: Math.max(m.G.length, lg.length), bd: s.bd, recent: recent, rules: R };
}

/* ---------------- trainer bonus points (stored locally, synced + validated by the server) ---------------- */
function uuid(){ if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); var h = '0123456789abcdef', s = ''; for (var i = 0; i < 36; i++) s += (i === 8 || i === 13 || i === 18 || i === 23) ? '-' : i === 14 ? '4' : h[Math.floor(Math.random() * 16)]; return s; }
function bonus(clientEmail, o){
  var u = S(); if (!u || u.role !== 'trainer') return { err: 'Only trainers can award bonus points.' };
  var ce = lc(clientEmail), c = (LD('fit_tclients', {})[u.email] || []).filter(function(x){ return lc(x.email) === ce; })[0]; if (!c) return { err: 'This client has no app account linked to you yet.' };
  var p = Math.floor(+o.p), msg = String(o.msg || '').trim();
  if (!(p >= 1 && p <= 500)) return { err: 'Bonus points must be between 1 and 500.' };
  if (!msg) return { err: 'Add a short personal message.' }; if (msg.length > 300) return { err: 'Message is too long (300 characters max).' };
  var s = ST(ce), id = uuid(); s.pts['bonus:' + id] = { s: 'bonus', p: p, ti: 'Trainer bonus points', d: today(), c: Date.now(), n: msg, tn: String(u.name || 'Your trainer').slice(0, 80), te: lc(u.email), sy: 0 }; s.init = 1; putST(ce, s);
  pushNotif(ce, '\u{1F381} ' + (u.name || 'Your trainer') + ' gave you +' + p + ' bonus points: \u201C' + msg + '\u201D', { ach: 1 });
  if (window.btAwardsSync) setTimeout(window.btAwardsSync, 500); return { ok: true };
}

/* ---------------- cloud: report events, push bonus, pull server-calculated points + badges ---------------- */
function curs(o){ return (LD('fit_ach2_cur', {}) || {})[o] || 'epoch'; }
function setCurs(o, v){ var a = LD('fit_ach2_cur', {}) || {}; a[o] = v; SV('fit_ach2_cur', a); }
async function sync(x){
  var o = x.o, rpc = x.rpc, c = x.c, e = lc(o);
  if (!x.isT) {
    var ev = events(e), s = ST(e), pend = ev.filter(function(v){ return !s.ev[evSig(v)]; });
    for (var i = 0; i < pend.length; i += 200) { var ch = pend.slice(i, i + 200); await rpc(o, c, 'submit_activity', { p_events: ch.map(function(v){ return { kind: v.kind, key: v.key, d: v.d, p: v.p || {} }; }) }); var s2 = ST(e); ch.forEach(function(v){ s2.ev[evSig(v)] = 1; }); putST(e, s2); }
  } else {
    var all = ALL();
    for (var em in all) { var st = all[em], keys = Object.keys(st.pts || {}); for (var j = 0; j < keys.length; j++) { var it = st.pts[keys[j]]; if (it.s === 'bonus' && it.te === e && !it.sy && x.byMail[em]) { try { await rpc(o, c, 'award_bonus_points', { p_id: keys[j].slice(6), p_client: x.byMail[em], p_points: it.p, p_message: it.n, p_date: it.d }); var t2 = ST(em); if (t2.pts[keys[j]]) { t2.pts[keys[j]].sy = 1; putST(em, t2); } } catch (er) { if (!er.bad) throw er; } } } }
  }
  var res = await rpc(o, c, 'pull_progress', { p_since: curs(o) }); if (!res || typeof res !== 'object') return;
  if (Array.isArray(res.rules) && res.rules.length && Array.isArray(res.points)) {
    var nr = { b: res.rules.map(function(r){ return { k: String(r.k), t: String(r.t), d: String(r.d || ''), i: String(r.i || ''), m: r.m, p: r.p || {}, on: r.on !== false }; }), pts: {} };
    res.points.forEach(function(p){ nr.pts[p.a] = { pts: +p.pts, p: p.p || {}, on: p.on !== false }; });
    if (['workout', 'weekly_goal', 'streak', 'assessment', 'monthly'].every(function(k){ return nr.pts[k]; })) SV('fit_ach_rules', nr);
  }
  var cur = curs(o), changed = {}, mail = function(id){ return x.isT ? (x.byId[id] || '') : e; };
  (res.ledger || []).forEach(function(r){
    var em = mail(r.client_id); if (!em || (!x.isT && r.client_id !== x.me)) return; var s = changed[em] || ST(em), isNew = !s.pts[r.key];
    if (isNew) { s.pts[r.key] = { s: String(r.src), p: +r.pts || 0, ti: String(r.title || '').slice(0, 120), d: String(r.d || '').slice(0, 10), c: Date.now(), n: String(r.note || '').slice(0, 300), tn: String(r.tn || '').slice(0, 80), sy: 1 }; changed[em] = s; if (s.pl) notifyNew(em, 'pts', Object.assign({ key: r.key }, s.pts[r.key]), refs(em)[0] || null, true); }
    else if (!s.pts[r.key].sy) { s.pts[r.key].sy = 1; changed[em] = s; }
    if (r.c > cur) cur = r.c; });
  (res.unlocks || []).forEach(function(r){
    var em = mail(r.client_id); if (!em || (!x.isT && r.client_id !== x.me)) return; var s = changed[em] || ST(em);
    if (!s.bd[r.key]) { s.bd[r.key] = { d: String(r.d || '').slice(0, 10), c: Date.now() }; changed[em] = s; if (s.pl) notifyNew(em, 'badge', { k: r.key }, refs(em)[0] || null, true); }
    if (r.c > cur) cur = r.c; });
  Object.keys(changed).forEach(function(em){ putST(em, changed[em]); });
  /* first successful pull for an account is silent (history); later ones notify */
  var seenE = {}; if (x.isT) Object.keys(x.byId).forEach(function(id){ seenE[x.byId[id]] = 1; }); else seenE[e] = 1;
  Object.keys(seenE).forEach(function(em){ var s = ST(em); if (!s.pl) { s.pl = 1; putST(em, s); } });
  if (cur !== curs(o)) setCurs(o, cur);
}
window.btAch2 = { run: run, runAll: runAll, summary: summary, bonus: bonus, sync: sync, rules: RULES, events: events, calc: function(email){ return calc(events(email), RULES()); }, title: TITLE };
})();

/* BT FitTrack - Phase 3: Challenges, Reward Redemption & Leaderboards
   Local-first store fit_p3 (shared on this device) mirrored to Supabase through security-definer functions.
   The database is the authority for balances: points are only deducted when a trainer approves a request. */
(function(){
'use strict';
function $(i){ return document.getElementById(i); }
function E(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function LD(k, d){ try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (x) { return d; } }
function SV(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch (x) {} }
function S(){ return LD('fit_session', null); }
function lc(s){ return String(s || '').trim().toLowerCase(); }
function today(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function fd(s){ var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); if (!m) return s || ''; return +m[3] + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m[2] - 1] + ' ' + m[1]; }
function fts(t){ var d = new Date(t); return isNaN(d) ? '' : fd(d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2)); }
function uuid(){ if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); var h = '0123456789abcdef', s = ''; for (var i = 0; i < 36; i++) s += (i === 8 || i === 13 || i === 18 || i === 23) ? '-' : i === 14 ? '4' : h[Math.floor(Math.random() * 16)]; return s; }
var UU = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function dayN(s){ var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : NaN; }
function addDays(s, n){ var d = new Date(dayN(s) * 864e5 + n * 864e5); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
function nm(s){ return String(s || '').trim(); }

/* ---------------- store ---------------- */
function P(){ var p = LD('fit_p3', null); if (!p || typeof p !== 'object') p = {}; ['ch', 'cp', 'rw', 'rd', 'pf'].forEach(function(k){ if (!p[k] || typeof p[k] !== 'object') p[k] = {}; }); return p; }
function putP(p){ SV('fit_p3', p); }
function trainerClients(te){ var c = LD('fit_tclients', {})[te]; return Array.isArray(c) ? c.filter(function(x){ return x && x.email; }) : []; }
function trainersOf(e){ var all = LD('fit_tclients', {}), out = {}; Object.keys(all).forEach(function(te){ if ((all[te] || []).some(function(c){ return c && lc(c.email) === e; })) out[lc(te)] = 1; }); var p = P(); Object.keys(p.cp).forEach(function(id){ if (p.cp[id][e] && p.ch[id] && p.ch[id].te) out[p.ch[id].te] = 1; }); Object.keys(p.rw).forEach(function(id){ var r = p.rw[id]; if (r.vis && r.vis[e] && r.te) out[r.te] = 1; }); return out; }
function pushN(to, msg, ref){ if (!to) return; var a = LD('fit_tnotifs', {}), l = a[to] || []; l.push({ id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now(), msg: msg, ref: ref, read: false }); a[to] = l.slice(-60); SV('fit_tnotifs', a); }
function A2(e){ return window.btAch2 ? window.btAch2.summary(e) : null; }
function evs(e){ return window.btAch2 && window.btAch2.events ? window.btAch2.events(e) : []; }
function sched(ms){ if (window.btAwardsSync) setTimeout(window.btAwardsSync, ms || 400); }
function redraw(){ if (window.__draw) window.__draw(); }

/* ---------------- challenge progress (mirrors chal_prog() in the database) ---------------- */
function prog(ch, e){
  var ev = evs(e).filter(function(v){ return v.d >= ch.s && v.d <= ch.e; }), n = 0, done = null, T = ch.target;
  if (ch.metric === 'workouts' || ch.metric === 'weekly_goals') {
    var k = ch.metric === 'workouts' ? 'workout' : 'weekly_goal', l = ev.filter(function(v){ return v.kind === k; }).sort(function(a, b){ return a.d < b.d ? -1 : a.d > b.d ? 1 : (a.key < b.key ? -1 : 1); }); n = l.length; if (n >= T) done = l[T - 1].d;
  } else {
    var ds = {}; ev.forEach(function(v){ if (v.kind === 'workout') ds[v.d] = 1; }); var days = Object.keys(ds).sort();
    if (ch.metric === 'workout_days') { n = days.length; if (n >= T) done = days[T - 1]; }
    else { var run = 0, best = 0, st = ''; days.forEach(function(d, i){ if (i && dayN(d) === dayN(days[i - 1]) + 1) run++; else { run = 1; st = d; } if (run > best) best = run; if (run >= T && !done) done = addDays(st, T - 1); }); n = best; }
  }
  var sp = P().cp[ch.id] && P().cp[ch.id][e] && P().cp[ch.id][e].sp;
  if (sp != null && +sp > n) { n = +sp; if (n >= T && !done) done = today(); }
  if (n > T) n = T; return { n: n, done: done, pct: Math.round(n / T * 100) };
}
var METRIC = { workouts: 'workouts', workout_days: 'workout days', streak: 'day streak', weekly_goals: 'weekly goals' };
function mTxt(m, n){ return n + ' ' + (m === 'streak' ? 'day streak' : m === 'workouts' ? (n === 1 ? 'workout' : 'workouts') : m === 'workout_days' ? (n === 1 ? 'workout day' : 'workout days') : (n === 1 ? 'weekly goal' : 'weekly goals')); }
function chState(ch, e){
  var pr = prog(ch, e), t = today(), cp = (P().cp[ch.id] || {})[e] || {};
  if (pr.n >= ch.target) return { k: 'done', pr: pr, j: !!cp.j };
  if (ch.e < t) return { k: 'ended', pr: pr, j: !!cp.j };
  if (ch.s > t) return { k: 'up', pr: pr, j: !!cp.j };
  return { k: 'act', pr: pr, j: !!cp.j };
}
function myChallenges(e){ var p = P(); return Object.keys(p.ch).map(function(id){ return p.ch[id]; }).filter(function(c){ return c.on !== false && p.cp[c.id] && p.cp[c.id][e]; }).sort(function(a, b){ return a.s < b.s ? -1 : 1; }); }

/* ---------------- points in the local ledger (same store the Phase 2 engine uses) ---------------- */
function ledgerPut(e, key, row){ var all = LD('fit_ach2', {}), s = all[e]; if (!s || !s.init) return false; s.pts = s.pts || {}; if (s.pts[key]) return false; s.pts[key] = row; all[e] = s; SV('fit_ach2', all); return true; }
function runChallenges(e){
  var p = P(), added = 0;
  Object.keys(p.ch).forEach(function(id){ var ch = p.ch[id], cp = p.cp[id] && p.cp[id][e]; if (!cp || !cp.j || ch.on === false || !(ch.points > 0)) return;
    var st = chState(ch, e); if (st.pr.n < ch.target || !st.pr.done) return;
    if (ledgerPut(e, 'ch:' + id, { s: 'challenge', p: ch.points, ti: ('Challenge completed: ' + ch.name).slice(0, 120), d: st.pr.done, c: Date.now(), n: '', tn: '', sy: 0 })) {
      added++; var cn = (LD('fit_session', null) || {}).name; var tc = trainerClients(ch.te).filter(function(c){ return lc(c.email) === e; })[0];
      pushN(e, '\u{1F3C6} Challenge completed: \u201C' + ch.name + '\u201D! +' + ch.points + ' points', { p3: 'ch' });
      pushN(ch.te, '\u{1F3C6} ' + ((tc && tc.name) || cn || 'A client') + ' completed the challenge \u201C' + ch.name + '\u201D', { p3t: 'ch' });
    } });
  return added;
}
function balance(e){ var A = A2(e), earned = A ? A.total : 0, p = P(), spent = 0, pend = 0; Object.keys(p.rd).forEach(function(id){ var r = p.rd[id]; if (r.ce !== e) return; if (r.st === 'approved' || r.st === 'redeemed') spent += r.cost; else if (r.st === 'pending') pend += r.cost; }); return { earned: earned, spent: spent, pend: pend, avail: earned - spent - pend }; }
function usedOf(rw){ var p = P(), n = 0; Object.keys(p.rd).forEach(function(id){ var r = p.rd[id]; if (r.rid === rw.id && r.st !== 'rejected') n++; }); return Math.max(n, rw.used || 0); }
function mineOf(rw, e){ var p = P(), n = 0; Object.keys(p.rd).forEach(function(id){ var r = p.rd[id]; if (r.rid === rw.id && r.ce === e && r.st !== 'rejected') n++; }); return Math.max(n, rw.mine || 0); }

/* ---------------- API ---------------- */
var ICONS = ['gift', 'trophy', 'medal', 'star', 'tag', 'dumbbell'];
var API = {
  prog: prog, balance: balance,
  createChallenge: function(o){
    var u = S(); if (!u || u.role !== 'trainer') return { err: 'Only trainers can create challenges.' };
    var name = nm(o.name), desc = nm(o.desc), metric = o.metric, target = Math.floor(+o.target), pts = Math.floor(+o.points || 0), s = o.s, e = o.e, grp = nm(o.group);
    if (!name) return { err: 'Give the challenge a name.' }; if (name.length > 80) return { err: 'Name is too long (80 characters max).' };
    if (desc.length > 400) return { err: 'Description is too long (400 characters max).' };
    if (!METRIC[metric]) return { err: 'Choose what the challenge measures.' };
    if (!(target >= 1 && target <= 1000)) return { err: 'Target must be between 1 and 1000.' };
    if (!(pts >= 0 && pts <= 500)) return { err: 'Challenge points must be between 0 and 500.' };
    if (!/^\d{4}-\d\d-\d\d$/.test(s || '') || !/^\d{4}-\d\d-\d\d$/.test(e || '')) return { err: 'Pick a start and end date.' };
    if (e < s) return { err: 'The end date must be on or after the start date.' }; if (dayN(e) - dayN(s) > 366) return { err: 'A challenge can run for 366 days at most.' };
    if (e < today()) return { err: 'The end date is already in the past.' };
    if (grp.length > 60) return { err: 'Group name is too long (60 characters max).' };
    var tcl = trainerClients(lc(u.email)), sel = (o.clients || []).map(lc).filter(function(m){ return tcl.some(function(c){ return lc(c.email) === m; }); });
    sel = sel.filter(function(m, i){ return sel.indexOf(m) === i; });
    if (!sel.length) return { err: 'Select at least one client (they need an app account linked to you).' };
    var p = P(), id = uuid(); p.ch[id] = { id: id, te: lc(u.email), tn: String(u.name || 'Your trainer').slice(0, 80), name: name, desc: desc, metric: metric, target: target, points: pts, s: s, e: e, kind: sel.length > 1 || grp ? 'group' : 'individual', group: grp, on: true, t: Date.now(), sy: 0, os: true };
    p.cp[id] = {}; sel.forEach(function(m){ p.cp[id][m] = { a: Date.now() }; }); putP(p);
    sel.forEach(function(m){ pushN(m, '\u{1F3AF} New challenge from ' + (u.name || 'your trainer') + ': \u201C' + name + '\u201D', { p3: 'ch' }); });
    sched(400); return { ok: true, id: id };
  },
  setActive: function(id, on){ var u = S(), p = P(), ch = p.ch[id]; if (!u || u.role !== 'trainer' || !ch || ch.te !== lc(u.email)) return false; ch.on = !!on; putP(p); sched(400); return true; },
  join: function(id){
    var u = S(); if (!u || u.role !== 'client') return { err: 'Only clients can join challenges.' }; var e = lc(u.email), p = P(), ch = p.ch[id], cp = p.cp[id] && p.cp[id][e];
    if (!ch || !cp || ch.on === false) return { err: 'This challenge is not available.' }; if (ch.e < today()) return { err: 'This challenge has ended.' };
    if (!cp.j) { cp.j = Date.now(); cp.jsy = 0; putP(p); pushN(ch.te, '\u2705 ' + (u.name || 'A client') + ' joined \u201C' + ch.name + '\u201D', { p3t: 'ch' }); }
    runChallenges(e); sched(300); return { ok: true };
  },
  bonus: function(chId, clientEmail, points, msg){
    var u = S(); if (!u || u.role !== 'trainer') return { err: 'Only trainers can award challenge bonuses.' }; var p = P(), ch = p.ch[chId], ce = lc(clientEmail);
    if (!ch || ch.te !== lc(u.email) || !p.cp[chId] || !p.cp[chId][ce]) return { err: 'That client is not in your challenge.' };
    points = Math.floor(+points); msg = nm(msg); if (!(points >= 1 && points <= 500)) return { err: 'Bonus must be between 1 and 500 points.' }; if (!msg) return { err: 'Add a short personal message.' }; if (msg.length > 300) return { err: 'Message is too long (300 characters max).' };
    var all = LD('fit_ach2', {}), s = all[ce]; if (!s || !s.init) return { err: 'This client has not opened the app yet, so their points can\u2019t be updated.' };
    var day = 0, now = Date.now(); Object.keys(s.pts || {}).forEach(function(k){ var r = s.pts[k]; if (/^chb:/.test(k) && r.te === lc(u.email) && now - (r.c || 0) < 864e5) day += r.p; }); if (day + points > 1000) return { err: 'Daily bonus limit reached for this client.' };
    var id = uuid(); s.pts['chb:' + id] = { s: 'challenge', p: points, ti: ('Challenge bonus: ' + ch.name).slice(0, 120), d: today(), c: now, n: msg, tn: String(u.name || 'Your trainer').slice(0, 80), te: lc(u.email), ch: chId, sy: 0 }; all[ce] = s; SV('fit_ach2', all);
    pushN(ce, '\u{1F381} ' + (u.name || 'Your trainer') + ' gave you +' + points + ' challenge bonus points: \u201C' + msg + '\u201D', { p3: 'ch' }); sched(400); return { ok: true };
  },
  saveReward: function(o){
    var u = S(); if (!u || u.role !== 'trainer') return { err: 'Only trainers manage rewards.' };
    var title = nm(o.title), desc = nm(o.desc), cost = Math.floor(+o.cost), stock = o.stock === '' || o.stock == null ? null : Math.floor(+o.stock), lim = o.limit === '' || o.limit == null ? null : Math.floor(+o.limit);
    if (!title) return { err: 'Give the reward a title.' }; if (title.length > 80) return { err: 'Title is too long (80 characters max).' }; if (desc.length > 300) return { err: 'Description is too long (300 characters max).' };
    if (!(cost >= 1 && cost <= 100000)) return { err: 'Points required must be between 1 and 100000.' };
    if (stock != null && !(stock >= 0)) return { err: 'Available quantity must be 0 or more (or empty for unlimited).' }; if (lim != null && !(lim >= 1)) return { err: 'Limit per client must be 1 or more (or empty for no limit).' };
    var p = P(), id = o.id && p.rw[o.id] && p.rw[o.id].te === lc(u.email) ? o.id : uuid(), old = p.rw[id] || {};
    p.rw[id] = { id: id, te: lc(u.email), title: title, desc: desc, icon: ICONS.indexOf(o.icon) >= 0 ? o.icon : 'gift', cost: cost, stock: stock, limit: lim, on: o.on !== false, v: (old.v || 0) + 1, sv: old.sv || 0, used: old.used || 0, t: old.t || Date.now() }; putP(p); sched(400); return { ok: true, id: id };
  },
  toggleReward: function(id){ var u = S(), p = P(), r = p.rw[id]; if (!u || !r || r.te !== lc(u.email)) return false; r.on = r.on === false; r.v = (r.v || 0) + 1; putP(p); sched(400); return true; },
  request: function(rid){
    var u = S(); if (!u || u.role !== 'client') return { err: 'Only clients can redeem rewards.' }; var e = lc(u.email), p = P(), rw = p.rw[rid];
    if (!rw || rw.on === false || !trainersOf(e)[rw.te]) return { err: 'This reward is not available.' };
    var mine = mineOf(rw, e), pend = Object.keys(p.rd).some(function(i){ var r = p.rd[i]; return r.rid === rid && r.ce === e && r.st === 'pending'; });
    if (pend) return { err: 'You already have a pending request for this reward.' };
    if (rw.limit != null && mine >= rw.limit) return { err: 'You\u2019ve reached the limit for this reward.' };
    if (rw.stock != null && usedOf(rw) >= rw.stock) return { err: 'This reward is out of stock.' };
    var b = balance(e); if (b.avail < rw.cost) return { err: 'Not enough points \u2013 you need ' + (rw.cost - b.avail) + ' more.' };
    var id = uuid(); p.rd[id] = { id: id, rid: rid, te: rw.te, ce: e, cn: String(u.name || '').slice(0, 80), title: rw.title, cost: rw.cost, st: 'pending', note: '', c: Date.now(), sy: 0, ssy: '' }; putP(p);
    pushN(rw.te, '\u{1F6CD}\uFE0F ' + (u.name || 'A client') + ' requested \u201C' + rw.title + '\u201D (' + rw.cost + ' pts)', { p3t: 'rq' }); sched(300); return { ok: true, id: id };
  },
  decide: function(id, status, note){
    var u = S(); if (!u || u.role !== 'trainer') return { err: 'Only trainers decide redemption requests.' }; var p = P(), r = p.rd[id]; note = nm(note);
    if (!r || r.te !== lc(u.email)) return { err: 'Request not found.' }; if (note.length > 300) return { err: 'Note is too long (300 characters max).' };
    if (['approved', 'rejected', 'redeemed'].indexOf(status) < 0) return { err: 'Invalid decision.' };
    if (r.st === status) return { ok: true };
    if (status === 'redeemed') { if (r.st !== 'approved') return { err: 'Only approved requests can be marked redeemed.' }; }
    else {
      if (r.st !== 'pending') return { err: 'This request was already decided.' };
      if (status === 'approved') {
        var b = balance(r.ce), rw = p.rw[r.rid]; if (b.earned - b.spent < r.cost) return { err: (r.cn || 'The client') + ' no longer has enough points.' };
        var used = 0, mine = 0; Object.keys(p.rd).forEach(function(i){ var x = p.rd[i]; if (x.rid === r.rid && (x.st === 'approved' || x.st === 'redeemed')) { used++; if (x.ce === r.ce) mine++; } });
        if (rw && rw.stock != null && used >= rw.stock) return { err: 'This reward is out of stock.' }; if (rw && rw.limit != null && mine >= rw.limit) return { err: 'This client reached the limit for the reward.' };
      }
    }
    r.st = status; r.dd = Date.now(); if (status === 'redeemed') r.rd = Date.now(); if (note) r.note = note; r.err = ''; putP(p);
    var msg = status === 'approved' ? '\u2705 Your request for \u201C' + r.title + '\u201D was approved (' + r.cost + ' points used)' : status === 'rejected' ? '\u274C Your request for \u201C' + r.title + '\u201D was declined \u2013 no points were used' : '\u{1F381} \u201C' + r.title + '\u201D has been marked as redeemed';
    pushN(r.ce, msg + (note ? ': ' + note : ''), { p3: 'rw' }); sched(300); return { ok: true };
  },
  setShow: function(show){ var u = S(); if (!u || u.role !== 'client') return false; var p = P(); p.pf[lc(u.email)] = { show: !!show, sy: 0 }; putP(p); sched(300); return true; }
};

/* ---------------- leaderboard ---------------- */
function range(per){ var t = today(), d = new Date(dayN(t) * 864e5), wd = (d.getUTCDay() + 6) % 7; if (per === 'weekly') { var a = addDays(t, -wd); return [a, addDays(a, 6)]; } if (per === 'monthly') { var m = t.slice(0, 8) + '01', y = +t.slice(0, 4), mo = +t.slice(5, 7); var last = new Date(Date.UTC(y, mo, 0)).getUTCDate(); return [m, t.slice(0, 8) + ('0' + last).slice(-2)]; } return ['1970-01-01', '2999-12-31']; }
function peersOf(e, role){
  var all = LD('fit_tclients', {}), te = role === 'trainer' ? e : Object.keys(all).filter(function(t){ return (all[t] || []).some(function(c){ return c && lc(c.email) === e; }); })[0];
  if (!te) return { te: '', list: [] }; var seen = {}, l = [];
  (all[te] || []).forEach(function(c){ if (c && c.email && !seen[lc(c.email)]) { seen[lc(c.email)] = 1; l.push({ email: lc(c.email), name: c.name || c.email }); } });
  if (role === 'client' && !seen[e]) l.push({ email: e, name: (S() || {}).name || e }); return { te: te, list: l };
}
function maskName(n){ var w = nm(n).split(/\s+/); return w[0] + (w[1] ? ' ' + w[1][0].toUpperCase() + '.' : ''); }
function localLB(per, e, role){
  var r = range(per), pr = peersOf(e, role), pf = P().pf;
  var rows = pr.list.map(function(x){ var A = A2(x.email), pts = A ? A.ledger.filter(function(l){ return l.d >= r[0] && l.d <= r[1]; }).reduce(function(a, l){ return a + (+l.p || 0); }, 0) : 0, show = !(pf[x.email] && pf[x.email].show === false);
    return { email: x.email, name: x.name, pts: pts, badges: A ? A.badges.filter(function(b){ return b.on; }).length : 0, show: show, me: x.email === e }; });
  var vis = rows.filter(function(x){ return role === 'trainer' || x.show || x.me; }).sort(function(a, b){ return b.pts - a.pts || (a.name < b.name ? -1 : 1); }), rk = 0, last = null;
  vis.forEach(function(x, i){ if (x.pts !== last) { rk = i + 1; last = x.pts; } x.rank = rk; x.hidden = !x.show; if (role === 'client' && !x.me) { x.name = maskName(x.name); x.email = ''; } });
  var me = vis.filter(function(x){ return x.me; })[0]; return { rows: vis, me: me ? me.rank : null, n: vis.length, src: 'local' };
}
function getLB(per, e, role){
  var c = (LD('fit_lb_cache', {})[e] || {})[per];
  if (c && Date.now() - c.t < 90000 && Array.isArray(c.rows)) return { rows: c.rows.map(function(x){ return { email: x.email || '', name: x.name, pts: x.pts, badges: x.badges, rank: x.rank, me: !!x.me, hidden: !!x.hidden }; }), me: c.me, n: c.rows.length, src: 'cloud' };
  return localLB(per, e, role);
}
API.leaderboard = getLB;

/* ---------------- styles ---------------- */
var st = document.createElement('style'); st.textContent = [
'.cx .tl3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0 4px}.cx .tl3 button{border:1px solid rgba(255,106,0,.18);background:var(--card,#fff);border-radius:18px;padding:12px 4px 10px;text-align:center;box-shadow:0 6px 16px rgba(255,106,0,.08);cursor:pointer;font:600 12px Poppins,Rubik,sans-serif;color:var(--text,#111)}.cx .tl3 button svg{display:block;margin:0 auto 4px}.cx .tl3 button small{display:block;font-weight:500;color:#c2561a;font-size:10.5px;margin-top:2px}',
'.cx .bk{display:inline-flex;align-items:center;gap:4px;border:0;background:#fff3ea;color:#c2561a;border-radius:99px;padding:8px 14px;font:600 13px Poppins,Rubik,sans-serif;cursor:pointer;margin:0 0 10px}',
'.cx .chh{display:flex;gap:10px;align-items:flex-start}.cx .chh .ci{width:42px;height:42px;border-radius:14px;background:linear-gradient(135deg,#ff8a1f,#ff5a00);display:flex;align-items:center;justify-content:center;flex:none}.cx .chh b{display:block;font-size:15px;color:var(--text,#111)}.cx .chh small{display:block;color:var(--muted,#666);font-size:12px;margin-top:2px}',
'.cx .meta{display:flex;justify-content:space-between;font-size:12px;color:var(--muted,#666);margin-top:6px;gap:8px;flex-wrap:wrap}.cx .meta b{color:#c2561a}',
'.cx .btn3{display:block;width:100%;margin-top:10px;border:0;border-radius:14px;padding:11px;font:700 13.5px Poppins,Rubik,sans-serif;background:linear-gradient(120deg,#ff5a00,#ff8a1f);color:#fff;cursor:pointer}.cx .btn3[disabled]{background:#f3dccb;color:#a66a3c;cursor:not-allowed}.cx .btn3.ghost{background:#fff3ea;color:#c2561a}',
'.cx .chip.ok{background:#dcfce7;color:#15803d}.cx .chip.no{background:#fee2e2;color:#b91c1c}.cx .chip.pe{background:#fef3c7;color:#b45309}.cx .chip.rd{background:#dbeafe;color:#1d4ed8}',
'.cx .bal{text-align:center;background:linear-gradient(135deg,#fff4e8,#ffe6d1)}.cx .bal .big{font-size:42px;font-weight:700;color:#ff6a00;line-height:1.1}.cx .bal small{color:#7a4a25;display:block;font-size:12px}',
'.cx .rwc{display:flex;gap:12px;align-items:flex-start}.cx .rwc .ri{width:46px;height:46px;border-radius:14px;background:#fff3ea;display:flex;align-items:center;justify-content:center;flex:none}.cx .rwc .tx{flex:1;min-width:0}.cx .rwc b{display:block;font-size:15px;color:var(--text,#111)}.cx .rwc small{display:block;font-size:12px;color:var(--muted,#666);margin-top:2px}.cx .rwc .cs{font-weight:700;color:#ff6a00;font-size:15px;white-space:nowrap}',
'.cx .lbr{display:flex;align-items:center;gap:10px;padding:10px 6px;border-bottom:1px solid rgba(255,106,0,.10)}.cx .lbr:last-child{border:0}.cx .lbr.me{background:#fff3ea;border-radius:14px;border:0}.cx .lbr .rk{width:30px;text-align:center;font-weight:700;color:#c2561a;font-size:15px}.cx .lbr .nm{flex:1;min-width:0}.cx .lbr .nm b{display:block;font-size:14px;color:var(--text,#111);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cx .lbr .nm small{font-size:11.5px;color:var(--muted,#666)}.cx .lbr .pt{font-weight:700;color:#ff6a00;font-size:15px}',
'.cx .tg{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:13px;color:var(--text,#111)}.cx .tg button{width:46px;height:26px;border-radius:99px;border:0;background:#e5d6c9;position:relative;cursor:pointer;flex:none}.cx .tg button::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:left .15s}.cx .tg button.on{background:#ff6a00}.cx .tg button.on::after{left:23px}',
'.cx .msg3{margin:8px 0 0;font-size:12.5px;color:#b91c1c}.cx .msg3.ok{color:#15803d}',
'#trainer .tp3 .row3{display:flex;gap:10px;align-items:flex-start}#trainer .tp3 .tx{flex:1;min-width:0}#trainer .tp3 .tx b{display:block;font-size:15px}#trainer .tp3 .tx small{display:block;color:var(--muted);font-size:12px;margin-top:2px}',
'#trainer .tp3 .tabs{display:flex;gap:4px;margin:10px 0;background:var(--tsoft);border-radius:14px;padding:4px}#trainer .tp3 .tabs button{flex:1;border:0;background:transparent;border-radius:10px;padding:9px 2px;font-weight:600;font-size:12.5px;color:var(--muted)}#trainer .tp3 .tabs button.on{background:var(--card);color:var(--tacc);box-shadow:0 1px 4px rgba(0,0,0,.1)}',
'#trainer .tp3 label{display:block;font-size:13px;font-weight:600;margin:10px 0 4px}#trainer .tp3 input[type=text],#trainer .tp3 input[type=number],#trainer .tp3 input[type=date],#trainer .tp3 select,#trainer .tp3 textarea{width:100%;box-sizing:border-box}',
'#trainer .tp3 .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}#trainer .tp3 .pill{display:inline-block;font-size:11px;border-radius:99px;padding:2px 8px;background:var(--tsoft);color:var(--tacc);margin:4px 4px 0 0;font-weight:600}#trainer .tp3 .pill.g{background:#dcfce7;color:#15803d}#trainer .tp3 .pill.r{background:#fee2e2;color:#b91c1c}#trainer .tp3 .pill.y{background:#fef3c7;color:#b45309}',
'#trainer .tp3 .pbar{height:7px;border-radius:99px;background:var(--tsoft);overflow:hidden;margin-top:6px}#trainer .tp3 .pbar i{display:block;height:100%;background:var(--tacc);border-radius:99px}#trainer .tp3 .err{color:#dc2626;font-size:13px;margin-top:8px}#trainer .tp3 .ok{color:#15803d;font-size:13px;margin-top:8px}',
'#trainer .tp3 .chk{display:flex;flex-wrap:wrap;gap:6px}#trainer .tp3 .chk label{display:flex;align-items:center;gap:6px;margin:0;font-weight:600;border:1.5px solid var(--tsoft);border-radius:12px;padding:6px 10px;font-size:13px}#trainer .tp3 .chk input{width:auto}',
'#trainer .tp3 .sm{border:0;background:var(--tsoft);color:var(--tacc);border-radius:10px;padding:7px 12px;font-weight:700;font-size:12.5px}#trainer .tp3 .sm.red{background:#fee2e2;color:#b91c1c}#trainer .tp3 .sm.grn{background:#dcfce7;color:#15803d}',
'#trainer .tp3 .pr3{padding:10px 0;border-bottom:1px solid var(--tsoft)}#trainer .tp3 .pr3:last-child{border:0}',
'#trainer .tp3 .lbr{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--tsoft)}#trainer .tp3 .lbr:last-child{border:0}#trainer .tp3 .lbr .rk{width:28px;text-align:center;font-weight:700;color:var(--tacc)}#trainer .tp3 .lbr .nm{flex:1;min-width:0}#trainer .tp3 .lbr .pt{font-weight:700;color:var(--tacc)}'
].join('\n'); document.head.appendChild(st);

/* ---------------- icons ---------------- */
function ic(k, sz, col){ sz = sz || 24; col = col || '#ff6a00'; var P2 = {
  trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v4M8 21h8M10 18h4"/>',
  gift: '<rect x="3" y="9" width="18" height="4" rx="1"/><path d="M5 13v8h14v-8M12 9v12M12 9c-2 0-4-1-4-3a2 2 0 0 1 4 0c0 2 0 3 0 3zM12 9c2 0 4-1 4-3a2 2 0 0 0-4 0"/>',
  medal: '<circle cx="12" cy="15" r="5"/><path d="M8.5 3h7l-2 7M8.5 3l2 7M12 13v4"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
  dumbbell: '<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.3"/>',
  board: '<path d="M4 20V10h4v10M10 20V4h4v16M16 20v-7h4v7M3 20h18"/>',
  store: '<path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9M10 20v-5h4v5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>' }; return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="' + col + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P2[k] || P2.star) + '</svg>'; }
function bar(p){ return '<div class="pbar"><i style="width:' + Math.max(0, Math.min(100, p)) + '%"></i></div>'; }
function rkMark(r){ return r === 1 ? '\u{1F947}' : r === 2 ? '\u{1F948}' : r === 3 ? '\u{1F949}' : '#' + r; }

/* ---------------- client UI ---------------- */
var V = { view: '', ctab: 'act', ltab: 'weekly', msg: '', ok: false };
function me(){ var u = S(); return u && u.role === 'client' ? lc(u.email) : ''; }
function tiles(){
  var e = me(); if (!e) return ''; var ch = myChallenges(e), act = ch.filter(function(c){ var s = chState(c, e); return s.k === 'act' || (s.k === 'up'); }).length, b = balance(e), lb = getLB('weekly', e, 'client');
  return '<div class="tl3"><button type="button" data-p3="v:chal">' + ic('target', 28) + 'Challenges<small>' + act + ' active</small></button><button type="button" data-p3="v:store">' + ic('store', 28) + 'Reward Store<small>' + b.avail + ' pts</small></button><button type="button" data-p3="v:lb">' + ic('board', 28) + 'Leaderboard<small>' + (lb.me ? 'Rank #' + lb.me : 'Weekly') + '</small></button></div>';
}
function chCard(c, e){
  var s = chState(c, e), pr = s.pr, t = today(), left = Math.max(0, dayN(c.e) - dayN(t)), cp = (P().cp[c.id] || {})[e] || {};
  var chip = s.k === 'done' ? '<span class="chip ok">Completed</span>' : s.k === 'ended' ? '<span class="chip no">Ended</span>' : s.k === 'up' ? '<span class="chip pe">Starts ' + E(fd(c.s)) + '</span>' : cp.j ? '<span class="chip">Joined</span>' : '<span class="chip new">New</span>';
  var h = '<div class="card"><div class="chh"><span class="ci">' + ic('trophy', 24, '#fff') + '</span><span style="flex:1;min-width:0"><b>' + E(c.name) + chip + '</b><small>' + E(c.kind === 'group' ? 'Group challenge' + (c.group ? ' \u00B7 ' + c.group : '') : 'Individual challenge') + ' \u00B7 by ' + E(c.tn || 'your trainer') + '</small></span></div>' +
    (c.desc ? '<p style="margin:8px 0 0;font-size:13px;line-height:1.4;color:var(--text,#222)">' + E(c.desc) + '</p>' : '') +
    '<div class="meta"><span>Goal: <b>' + E(mTxt(c.metric, c.target)) + '</b></span><span>' + (c.points ? '\u{1F3C5} <b>' + c.points + ' pts</b>' : 'No points') + '</span></div>' + bar(pr.pct) +
    '<div class="meta"><span><b>' + pr.n + '/' + c.target + '</b> \u00B7 ' + pr.pct + '%</span><span>' + (s.k === 'done' ? 'Finished ' + E(fd(pr.done)) : s.k === 'ended' ? 'Ended ' + E(fd(c.e)) : s.k === 'up' ? 'Runs ' + E(fd(c.s)) + ' \u2013 ' + E(fd(c.e)) : left === 0 ? 'Last day!' : left + (left === 1 ? ' day left' : ' days left')) + '</span></div>';
  if (!cp.j && s.k !== 'ended') h += '<button type="button" class="btn3" data-p3="join:' + E(c.id) + '">Join challenge</button>';
  else if (!cp.j && s.k === 'ended') h += '<div class="meta"><span>You didn\u2019t join this challenge, so no points were earned.</span></div>';
  else if (s.k === 'done' && c.points && cp.j) h += '<div class="meta"><span style="color:#15803d">\u2713 +' + c.points + ' points added to your balance</span></div>';
  return h + '</div>';
}
function pgChal(e){
  var L = myChallenges(e).map(function(c){ return { c: c, s: chState(c, e) }; });
  var g = { act: L.filter(function(x){ return x.s.k === 'act'; }), up: L.filter(function(x){ return x.s.k === 'up'; }), done: L.filter(function(x){ return x.s.k === 'done' || x.s.k === 'ended'; }) };
  var tabs = [['act', 'Active'], ['up', 'Upcoming'], ['done', 'Completed']];
  var h = '<div class="tabs" role="tablist">' + tabs.map(function(t){ return '<button type="button" role="tab" aria-selected="' + (V.ctab === t[0]) + '" class="' + (V.ctab === t[0] ? 'on' : '') + '" data-p3="ct:' + t[0] + '">' + t[1] + ' (' + g[t[0]].length + ')</button>'; }).join('') + '</div>';
  var cur = g[V.ctab];
  h += cur.length ? cur.map(function(x){ return chCard(x.c, e); }).join('') : '<div class="card emp"><div class="big">\u{1F3AF}</div>' + (V.ctab === 'act' ? 'No active challenges right now.<br>Challenges from your trainer will appear here.' : V.ctab === 'up' ? 'No upcoming challenges.' : 'No completed challenges yet.') + '</div>';
  return h;
}
var RS = { pending: ['pe', 'Pending'], approved: ['ok', 'Approved'], rejected: ['no', 'Rejected'], redeemed: ['rd', 'Redeemed'] };
function pgStore(e){
  var p = P(), b = balance(e), tr = trainersOf(e), rws = Object.keys(p.rw).map(function(i){ return p.rw[i]; }).filter(function(r){ return r.on !== false && tr[r.te]; }).sort(function(a, c){ return a.cost - c.cost; });
  var h = '<div class="card bal"><small>Available points</small><div class="big">' + b.avail + '</div><small>' + b.earned + ' earned \u00B7 ' + b.spent + ' spent' + (b.pend ? ' \u00B7 ' + b.pend + ' reserved for pending requests' : '') + '</small></div>';
  if (V.msg) h += '<div class="msg3' + (V.ok ? ' ok' : '') + '" role="status">' + E(V.msg) + '</div>';
  h += '<h4>Rewards</h4>';
  h += rws.length ? rws.map(function(r){
    var used = usedOf(r), mine = mineOf(r, e), left = r.stock == null ? null : Math.max(0, r.stock - used), pend = Object.keys(p.rd).some(function(i){ var x = p.rd[i]; return x.rid === r.id && x.ce === e && x.st === 'pending'; });
    var why = pend ? 'Request pending' : (r.limit != null && mine >= r.limit) ? 'Limit reached' : (left === 0) ? 'Out of stock' : b.avail < r.cost ? 'Need ' + (r.cost - b.avail) + ' more pts' : '';
    return '<div class="card"><div class="rwc"><span class="ri">' + ic(r.icon, 26) + '</span><span class="tx"><b>' + E(r.title) + '</b>' + (r.desc ? '<small>' + E(r.desc) + '</small>' : '') + '<small>' + (left == null ? 'Unlimited availability' : left + ' left') + (r.limit != null ? ' \u00B7 max ' + r.limit + ' per person' : '') + '</small></span><span class="cs">' + r.cost + ' pts</span></div>' +
      '<button type="button" class="btn3" data-p3="redeem:' + E(r.id) + '"' + (why ? ' disabled' : '') + '>' + (why || 'Redeem for ' + r.cost + ' points') + '</button></div>';
  }).join('') : '<div class="card emp"><div class="big">\u{1F381}</div>No rewards available yet.<br>Your trainer can add rewards you can redeem with points.</div>';
  var rd = Object.keys(p.rd).map(function(i){ return p.rd[i]; }).filter(function(r){ return r.ce === e; }).sort(function(a, c){ return c.c - a.c; });
  h += '<h4>My redemptions</h4>' + (rd.length ? '<div class="card">' + rd.map(function(r){ var s = RS[r.st] || RS.pending; return '<div class="pr"><span class="pi">' + ic('gift', 22) + '</span><span class="px"><b>' + E(r.title) + '<span class="chip ' + s[0] + '">' + s[1] + '</span></b><small>' + E(r.cost) + ' pts \u00B7 requested ' + E(fts(r.c)) + (r.dd ? ' \u00B7 ' + (r.st === 'redeemed' ? 'redeemed ' + E(fts(r.rd || r.dd)) : 'decided ' + E(fts(r.dd))) : '') + '</small>' + (r.note ? '<small class="pq">\u201C' + E(r.note) + '\u201D</small>' : '') + (r.st === 'pending' ? '<small>No points are deducted until your trainer approves.</small>' : '') + '</span></div>'; }).join('') + '</div>' : '<div class="card emp">You haven\u2019t requested any rewards yet.</div>');
  var A = A2(e), tx = [];
  (A ? A.ledger : []).slice(0, 12).forEach(function(l){ tx.push({ d: l.d, t: l.ti, v: +l.p, k: 'earn' }); });
  rd.forEach(function(r){ if (r.st === 'approved' || r.st === 'redeemed') tx.push({ d: new Date(r.dd || r.c).toISOString().slice(0, 10), t: 'Redeemed: ' + r.title, v: -r.cost, k: 'spend' }); });
  tx.sort(function(a, c){ return a.d < c.d ? 1 : a.d > c.d ? -1 : 0; });
  h += '<h4>Points transactions</h4>' + (tx.length ? '<div class="card">' + tx.slice(0, 30).map(function(x){ return '<div class="pr"><span class="pi">' + (x.k === 'earn' ? '\u2B50' : '\u{1F381}') + '</span><span class="px"><b>' + E(x.t) + '</b><small>' + E(fd(x.d)) + '</small></span><span class="pp" style="font-weight:700;color:' + (x.v < 0 ? '#b91c1c' : '#15803d') + '">' + (x.v > 0 ? '+' : '') + x.v + '</span></div>'; }).join('') + '</div>' : '<div class="card emp">No transactions yet.</div>');
  return h;
}
function pgLB(e){
  var per = V.ltab, lb = getLB(per, e, 'client'), p = P(), shown = !(p.pf[e] && p.pf[e].show === false), A = A2(e), mine = lb.rows.filter(function(x){ return x.me; })[0];
  var h = '<div class="tabs" role="tablist">' + [['weekly', 'Weekly'], ['monthly', 'Monthly'], ['all', 'All-time']].map(function(t){ return '<button type="button" role="tab" aria-selected="' + (per === t[0]) + '" class="' + (per === t[0] ? 'on' : '') + '" data-p3="lt:' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>';
  h += '<div class="card bal"><small>Your ranking \u00B7 ' + (per === 'weekly' ? 'this week' : per === 'monthly' ? 'this month' : 'all time') + '</small><div class="big">' + (lb.me ? '#' + lb.me : '\u2013') + '</div><small>' + (mine ? mine.pts + ' points earned' : 'Link with a trainer to join a leaderboard') + (lb.me ? ' \u00B7 of ' + lb.n + ' ranked' : '') + '</small></div>';
  h += '<div class="card">' + (lb.rows.length ? lb.rows.map(function(x){ return '<div class="lbr' + (x.me ? ' me' : '') + '"><span class="rk">' + rkMark(x.rank) + '</span><span class="nm"><b>' + E(x.me ? 'You' : x.name) + '</b><small>\u{1F3C5} ' + x.badges + ' badges' + (x.me && x.hidden ? ' \u00B7 hidden from others' : '') + '</small></span><span class="pt">' + x.pts + ' pts</span></div>'; }).join('') : '<div class="emp">No one on this leaderboard yet.</div>') + '</div>';
  h += '<div class="card"><div class="tg"><span>Show my ranking to other clients<br><small style="color:var(--muted,#666)">' + (shown ? 'Other clients of your trainer can see your name and points.' : 'Hidden \u2013 only you and your trainer can see your points.') + '</small></span><button type="button" class="' + (shown ? 'on' : '') + '" role="switch" aria-checked="' + shown + '" aria-label="Show my ranking to other clients" data-p3="show:' + (shown ? '0' : '1') + '"></button></div></div>';
  var rec = A ? A.recent.slice(0, 5) : [];
  h += '<h4>Achievement history</h4>' + (rec.length ? '<div class="card">' + rec.map(function(r){ return '<div class="pr"><span class="pi">' + (r.badge ? '\u{1F3C5}' : r.s === 'challenge' ? '\u{1F3C6}' : '\u2B50') + '</span><span class="px"><b>' + E(r.t) + '</b><small>' + E(fd(r.d)) + '</small></span>' + (r.p ? '<span class="pp">+' + r.p + '</span>' : '') + '</div>'; }).join('') + '</div>' : '<div class="card emp">Your achievements will show up here.</div>');
  return h;
}
function page(email){
  if (!V.view) return ''; var e = lc(email); if (!me()) return ''; runChallenges(e);
  var T = { chal: 'Challenges', store: 'Reward Store', lb: 'Leaderboard' }[V.view];
  return '<div class="cx"><button type="button" class="bk" data-p3="v:">' + ic('back', 16, '#c2561a') + ' Achievements</button><div class="hd"><h2>' + ({ chal: '\u{1F3AF} ', store: '\u{1F6CD}\uFE0F ', lb: '\u{1F4CA} ' }[V.view]) + T + '</h2><p>' + ({ chal: 'Take on challenges from your trainer.', store: 'Redeem your points for rewards.', lb: 'See how you rank.' }[V.view]) + '</p></div>' + '<div style="height:12px"></div>' + (V.view === 'chal' ? pgChal(e) : V.view === 'store' ? pgStore(e) : pgLB(e)) + '</div>';
}
function rerender(){ var b = $('tbody'); if (b) b.dataset.axsig = ''; if (typeof renderTool === 'function') renderTool(); }
document.addEventListener('click', function(ev){
  var b = ev.target.closest && ev.target.closest('#htool [data-p3]'); if (!b) return; var a = b.dataset.p3.split(':'), k = a[0], v = a.slice(1).join(':'), u = S(); if (!u || u.role !== 'client') return; var e = lc(u.email);
  if (k === 'v') { V.view = v; V.msg = ''; rerender(); window.scrollTo(0, 0); return; }
  if (k === 'ct') { V.ctab = v; rerender(); return; }
  if (k === 'lt') { V.ltab = v; rerender(); return; }
  if (k === 'join') { var r = API.join(v); V.msg = r.err || ''; V.ok = false; rerender(); return; }
  if (k === 'show') { API.setShow(v === '1'); rerender(); return; }
  if (k === 'redeem') { var rw = P().rw[v]; if (!rw) return; if (!confirm('Request \u201C' + rw.title + '\u201D for ' + rw.cost + ' points?\nPoints are only deducted if your trainer approves.')) return; var rr = API.request(v); V.msg = rr.err || 'Request sent \u2013 your trainer will review it.'; V.ok = !rr.err; rerender(); }
});
(function(){ var t = setInterval(function(){ try { var u = S(); if (u && u.role === 'client' && window.btAch2) runChallenges(lc(u.email)); else if (u && u.role === 'trainer') (trainerClients(lc(u.email))).forEach(function(c){ runChallenges(lc(c.email)); }); } catch (x) {} }, 3000); })();

/* notification taps -> open the right screen */
document.addEventListener('click', function(ev){
  var b = ev.target.closest && ev.target.closest('#cpanel [data-k^="nopen:"]'); if (!b) return; var u = S(); if (!u || u.role !== 'client') return;
  var id = b.dataset.k.slice(6), nf = LD('fit_tnotifs', {}), n = (nf[lc(u.email)] || nf[u.email] || []).filter(function(x){ return x.id === id; })[0];
  if (!n || !n.ref || !n.ref.p3) return; ev.stopPropagation(); ev.preventDefault(); n.read = true; SV('fit_tnotifs', nf); if (window.tNfBadges) window.tNfBadges();
  V.view = n.ref.p3 === 'rw' ? 'store' : 'chal'; V.ctab = 'act';
  var cp = $('cpanel'); if (cp) { cp.classList.add('hidden'); document.body.style.overflow = ''; }
  var hb = document.querySelector('#nav [data-t=home]'); if (hb) hb.click();
  setTimeout(function(){ var c = document.querySelector('#h6 button[data-h6="cup"]'); if (c) c.click(); else { window.tool = 'ach'; var h = $('htool'); if (h) h.classList.remove('hidden'); rerender(); } }, 80);
}, true);

/* ---------------- trainer UI ---------------- */
var TP = { tab: 'ch', open: '', f: null, rf: null, err: '', ok: '', lt: 'weekly', bn: {}, nt: {} };
function newF(){ var t = today(); return { name: '', desc: '', metric: 'workouts', target: '10', points: '50', s: t, e: addDays(t, 13), group: '', clients: [] }; }
function newR(){ return { id: '', title: '', desc: '', icon: 'gift', cost: '100', stock: '', limit: '' }; }
function tme(){ var u = S(); return u && u.role === 'trainer' ? lc(u.email) : ''; }
function myCh(te){ var p = P(); return Object.keys(p.ch).map(function(i){ return p.ch[i]; }).filter(function(c){ return c.te === te; }).sort(function(a, b){ return (b.t || 0) - (a.t || 0); }); }
function pendingCount(te){ var p = P(); return Object.keys(p.rd).filter(function(i){ return p.rd[i].te === te && p.rd[i].st === 'pending'; }).length; }
window.tP3Home = function(){
  var te = tme(); if (!te) return ''; var ch = myCh(te).filter(function(c){ return c.on !== false && c.e >= today(); }).length, pc = pendingCount(te);
  return '<div class="tcard tp3"><button type="button" class="tsec" style="width:100%;border:0;background:none;text-align:left;padding:0;color:inherit;cursor:pointer" data-tp="open"><h3>\u{1F3C6} Challenges, Rewards &amp; Leaderboards</h3></button><div class="row3" style="font-size:14px;color:var(--muted)"><div class="tx">' + ch + ' active challenge' + (ch === 1 ? '' : 's') + ' \u00B7 ' + (pc ? '<b style="color:#b45309">' + pc + ' pending request' + (pc === 1 ? '' : 's') + '</b>' : 'no pending requests') + '</div><button type="button" class="sm" data-tp="open" style="border:0;background:var(--tsoft);color:var(--tacc);border-radius:10px;padding:8px 14px;font-weight:700">Open</button></div></div>';
};
function pName(email){ var c = trainerClients(tme()).filter(function(x){ return lc(x.email) === email; })[0]; return (c && c.name) || email; }
function tChal(te){
  if (!TP.f) TP.f = newF(); var f = TP.f, cl = trainerClients(te), h = '';
  if (TP.open && P().ch[TP.open] && P().ch[TP.open].te === te) return tChalDetail(te, P().ch[TP.open]);
  h += '<div class="tcard"><div class="tsec"><h3>New challenge</h3></div>' +
    '<label>Name</label><input type="text" maxlength="80" data-tpi="name" value="' + E(f.name) + '" placeholder="e.g. 30-day consistency">' +
    '<label>Description</label><textarea rows="2" maxlength="400" data-tpi="desc" placeholder="What should clients do?">' + E(f.desc) + '</textarea>' +
    '<div class="two"><div><label>Measure</label><select data-tpi="metric">' + [['workouts', 'Total workouts'], ['workout_days', 'Different workout days'], ['streak', 'Workout streak (days in a row)'], ['weekly_goals', 'Weekly goals completed']].map(function(m){ return '<option value="' + m[0] + '"' + (f.metric === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select></div><div><label>Target</label><input type="number" min="1" max="1000" data-tpi="target" value="' + E(f.target) + '"></div></div>' +
    '<div class="two"><div><label>Start</label><input type="date" data-tpi="s" value="' + E(f.s) + '"></div><div><label>End</label><input type="date" data-tpi="e" value="' + E(f.e) + '"></div></div>' +
    '<div class="two"><div><label>Points for completing</label><input type="number" min="0" max="500" data-tpi="points" value="' + E(f.points) + '"></div><div><label>Group name (optional)</label><input type="text" maxlength="60" data-tpi="group" value="' + E(f.group) + '" placeholder="e.g. Morning batch"></div></div>' +
    '<label>Assign to</label>' + (cl.length ? '<div class="chk">' + cl.map(function(c){ return '<label><input type="checkbox" data-tpc="' + E(lc(c.email)) + '"' + (f.clients.indexOf(lc(c.email)) >= 0 ? ' checked' : '') + '> ' + E(c.name || c.email) + '</label>'; }).join('') + '</div><p style="margin:6px 0 0"><button type="button" class="sm" data-tp="all">Select all</button></p><p style="margin:6px 0 0;font-size:12px;color:var(--muted)">One client = individual challenge, several = group challenge.</p>' : '<p style="font-size:13px;color:var(--muted)">No clients with an app account are linked to you yet.</p>') +
    (TP.err ? '<div class="err" role="alert">' + E(TP.err) + '</div>' : '') + (TP.ok ? '<div class="ok" role="status">' + E(TP.ok) + '</div>' : '') +
    '<button type="button" class="tbtn" style="margin-top:12px;width:100%" data-tp="create">Create challenge</button></div>';
  var L = myCh(te);
  h += '<div class="tcard"><div class="tsec"><h3>My challenges (' + L.length + ')</h3></div>' + (L.length ? L.map(function(c){ var ps = Object.keys(P().cp[c.id] || {}), done = ps.filter(function(m){ return prog(c, m).n >= c.target; }).length, joined = ps.filter(function(m){ return P().cp[c.id][m].j; }).length, over = c.e < today();
    return '<div class="pr3"><button type="button" style="all:unset;display:block;width:100%;cursor:pointer" data-tp="oc:' + E(c.id) + '"><b>' + E(c.name) + '</b> ' + (c.on === false ? '<span class="pill r">Cancelled</span>' : over ? '<span class="pill">Ended</span>' : c.s > today() ? '<span class="pill y">Upcoming</span>' : '<span class="pill g">Active</span>') + '<small style="display:block;color:var(--muted);font-size:12px;margin-top:2px">' + E(mTxt(c.metric, c.target)) + ' \u00B7 ' + E(fd(c.s)) + ' \u2013 ' + E(fd(c.e)) + ' \u00B7 ' + c.points + ' pts</small><small style="display:block;color:var(--muted);font-size:12px">' + ps.length + ' assigned \u00B7 ' + joined + ' joined \u00B7 ' + done + ' completed' + (c.sy ? ' \u00B7 \u2601 synced' : ' \u00B7 waiting to sync') + '</small></button></div>'; }).join('') : '<div class="tempty" style="padding:14px 4px">No challenges yet.</div>') + '</div>';
  return h;
}
function tChalDetail(te, c){
  var ps = Object.keys(P().cp[c.id] || {});
  var h = '<button type="button" class="back2" data-tp="oc:">\u2039 Challenges</button><div class="tcard"><div class="tsec"><h3>' + E(c.name) + '</h3></div><div style="font-size:13px;color:var(--muted)">' + (c.desc ? E(c.desc) + '<br>' : '') + E(mTxt(c.metric, c.target)) + ' \u00B7 ' + E(fd(c.s)) + ' \u2013 ' + E(fd(c.e)) + ' \u00B7 ' + c.points + ' pts for completing' + (c.group ? ' \u00B7 ' + E(c.group) : '') + '</div>' +
    '<p style="margin:10px 0 0"><button type="button" class="sm ' + (c.on === false ? 'grn' : 'red') + '" data-tp="act:' + E(c.id) + '">' + (c.on === false ? 'Reactivate challenge' : 'Cancel challenge') + '</button></p></div>';
  h += '<div class="tcard"><div class="tsec"><h3>Participants (' + ps.length + ')</h3></div>' + ps.map(function(m){ var pr = prog(c, m), cp = P().cp[c.id][m], k = c.id + '|' + m, bn = TP.bn[k] || { p: '', m: '' };
    return '<div class="pr3"><div class="row3"><div class="tx"><b>' + E(pName(m)) + '</b><small>' + (pr.n >= c.target ? '\u2705 Completed' : cp.j ? 'Joined' : 'Not joined yet') + ' \u00B7 ' + pr.n + '/' + c.target + ' (' + pr.pct + '%)</small></div></div><div class="pbar"><i style="width:' + pr.pct + '%"></i></div>' +
      '<details' + (TP.nt[k] ? ' open' : '') + ' style="margin-top:8px"><summary style="font-size:13px;font-weight:600;color:var(--tacc);cursor:pointer">Award challenge bonus</summary><div class="two"><div><label>Points</label><input type="number" min="1" max="500" data-tpb="' + E(k) + '|p" value="' + E(bn.p) + '"></div><div><label>Message</label><input type="text" maxlength="300" data-tpb="' + E(k) + '|m" value="' + E(bn.m) + '"></div></div>' + (TP.nt[k] ? '<div class="' + (TP.nt[k].ok ? 'ok' : 'err') + '" role="status">' + E(TP.nt[k].t) + '</div>' : '') + '<button type="button" class="sm" style="margin-top:8px" data-tp="bonus:' + E(k) + '">Award bonus</button></details></div>'; }).join('') + '</div>';
  return h;
}
function tRewards(te){
  if (!TP.rf) TP.rf = newR(); var f = TP.rf, p = P(), L = Object.keys(p.rw).map(function(i){ return p.rw[i]; }).filter(function(r){ return r.te === te; }).sort(function(a, b){ return a.cost - b.cost; });
  var h = '<div class="tcard"><div class="tsec"><h3>' + (f.id ? 'Edit reward' : 'New reward') + '</h3></div><label>Title</label><input type="text" maxlength="80" data-tpr="title" value="' + E(f.title) + '" placeholder="e.g. Free PT session">' +
    '<label>Description</label><textarea rows="2" maxlength="300" data-tpr="desc">' + E(f.desc) + '</textarea>' +
    '<div class="two"><div><label>Points required</label><input type="number" min="1" data-tpr="cost" value="' + E(f.cost) + '"></div><div><label>Icon</label><select data-tpr="icon">' + ICONS.map(function(i){ return '<option' + (f.icon === i ? ' selected' : '') + '>' + i + '</option>'; }).join('') + '</select></div></div>' +
    '<div class="two"><div><label>Quantity available</label><input type="number" min="0" data-tpr="stock" value="' + E(f.stock) + '" placeholder="Unlimited"></div><div><label>Limit per client</label><input type="number" min="1" data-tpr="limit" value="' + E(f.limit) + '" placeholder="No limit"></div></div>' +
    (TP.err ? '<div class="err" role="alert">' + E(TP.err) + '</div>' : '') + (TP.ok ? '<div class="ok" role="status">' + E(TP.ok) + '</div>' : '') +
    '<button type="button" class="tbtn" style="margin-top:12px;width:100%" data-tp="rsave">' + (f.id ? 'Save changes' : 'Add reward') + '</button>' + (f.id ? '<p style="margin:8px 0 0"><button type="button" class="sm" data-tp="rnew">Cancel editing</button></p>' : '') + '</div>';
  h += '<div class="tcard"><div class="tsec"><h3>Rewards (' + L.length + ')</h3></div>' + (L.length ? L.map(function(r){ var used = usedOf(r); return '<div class="pr3"><div class="row3"><div class="tx"><b>' + E(r.title) + '</b> ' + (r.on === false ? '<span class="pill r">Inactive</span>' : '<span class="pill g">Available</span>') + '<small>' + r.cost + ' pts \u00B7 ' + (r.stock == null ? 'unlimited' : Math.max(0, r.stock - used) + ' of ' + r.stock + ' left') + (r.limit != null ? ' \u00B7 max ' + r.limit + ' per client' : '') + ' \u00B7 ' + used + ' requested' + (r.sy || r.sv >= r.v ? '' : ' \u00B7 waiting to sync') + '</small></div></div><p style="margin:6px 0 0"><button type="button" class="sm" data-tp="redit:' + E(r.id) + '">Edit</button> <button type="button" class="sm" data-tp="rtog:' + E(r.id) + '">' + (r.on === false ? 'Make available' : 'Make unavailable') + '</button></p></div>'; }).join('') : '<div class="tempty" style="padding:14px 4px">No rewards yet. Add one above.</div>') + '</div>';
  return h;
}
function tReq(te){
  var p = P(), L = Object.keys(p.rd).map(function(i){ return p.rd[i]; }).filter(function(r){ return r.te === te; }).sort(function(a, b){ return b.c - a.c; }), pend = L.filter(function(r){ return r.st === 'pending'; }), appr = L.filter(function(r){ return r.st === 'approved'; }), rest = L.filter(function(r){ return r.st === 'rejected' || r.st === 'redeemed'; });
  function row(r, act){ var s = RS[r.st], b = balance(r.ce), nk = 'n' + r.id; return '<div class="pr3"><b>' + E(r.title) + '</b> <span class="pill ' + (r.st === 'pending' ? 'y' : r.st === 'rejected' ? 'r' : 'g') + '">' + s[1] + '</span><small style="display:block;color:var(--muted);font-size:12px">' + E(r.cn || pName(r.ce)) + ' \u00B7 ' + r.cost + ' pts \u00B7 ' + E(fts(r.c)) + (r.st === 'pending' ? ' \u00B7 client has ' + (b.earned - b.spent) + ' pts' : '') + (r.note ? ' \u00B7 \u201C' + E(r.note) + '\u201D' : '') + '</small>' + (r.err ? '<div class="err">' + E(r.err) + '</div>' : '') + (act || ''); + '</div>'; }
  function a1(r){ return '<input type="text" maxlength="300" placeholder="Optional note to the client" data-tpn="' + E(r.id) + '" value="' + E(TP.nt['n' + r.id] && TP.nt['n' + r.id].v || '') + '" style="margin-top:8px"><p style="margin:8px 0 0"><button type="button" class="sm grn" data-tp="dec:approved:' + E(r.id) + '">Approve</button> <button type="button" class="sm red" data-tp="dec:rejected:' + E(r.id) + '">Reject</button></p></div>'; }
  function a2(r){ return '<p style="margin:8px 0 0"><button type="button" class="sm grn" data-tp="dec:redeemed:' + E(r.id) + '">Mark as redeemed</button></p></div>'; }
  var h = '';
  if (TP.err) h += '<div class="tcard"><div class="err" role="alert">' + E(TP.err) + '</div></div>';
  h += '<div class="tcard"><div class="tsec"><h3>Pending (' + pend.length + ')</h3></div>' + (pend.length ? pend.map(function(r){ return row(r, a1(r)) ; }).join('') : '<div class="tempty" style="padding:14px 4px">No pending requests.</div>') + '</div>';
  h += '<div class="tcard"><div class="tsec"><h3>Approved \u2013 to hand over (' + appr.length + ')</h3></div>' + (appr.length ? appr.map(function(r){ return row(r, a2(r)); }).join('') : '<div class="tempty" style="padding:14px 4px">Nothing waiting.</div>') + '</div>';
  h += '<div class="tcard"><div class="tsec"><h3>History</h3></div>' + (rest.length ? rest.map(function(r){ return row(r, '</div>'); }).join('') : '<div class="tempty" style="padding:14px 4px">No completed requests yet.</div>') + '</div>';
  return h;
}
function tLB(te){
  var lb = getLB(TP.lt, te, 'trainer'), h = '<div class="tabs">' + [['weekly', 'Weekly'], ['monthly', 'Monthly'], ['all', 'All-time']].map(function(t){ return '<button type="button" class="' + (TP.lt === t[0] ? 'on' : '') + '" data-tp="lt:' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>';
  h += '<div class="tcard"><div class="tsec"><h3>Leaderboard</h3></div>' + (lb.rows.length ? lb.rows.map(function(x){ return '<div class="lbr"><span class="rk">' + rkMark(x.rank) + '</span><span class="nm"><b>' + E(x.name) + '</b><small style="display:block;color:var(--muted);font-size:12px">\u{1F3C5} ' + x.badges + ' badges' + (x.hidden ? ' \u00B7 hidden from other clients' : '') + '</small></span><span class="pt">' + x.pts + ' pts</span></div>'; }).join('') : '<div class="tempty" style="padding:14px 4px">No clients yet.</div>') + '</div>';
  return h;
}
window.tP3View = function(u){
  var te = tme(); if (!te) return ''; var pc = pendingCount(te);
  var h = '<div class="tp3"><button type="button" class="back2" data-tp="home">\u2039 Home</button><div class="tcard"><div class="tsec"><h3>\u{1F3C6} Challenges, Rewards &amp; Leaderboards</h3></div></div><div class="tabs">' + [['ch', 'Challenges'], ['rw', 'Rewards'], ['rq', 'Requests' + (pc ? ' (' + pc + ')' : '')], ['lb', 'Leaderboard']].map(function(t){ return '<button type="button" class="' + (TP.tab === t[0] ? 'on' : '') + '" data-tp="tab:' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>';
  h += TP.tab === 'ch' ? tChal(te) : TP.tab === 'rw' ? tRewards(te) : TP.tab === 'rq' ? tReq(te) : tLB(te);
  return h + '</div>';
};
window.tP3Open = function(tab){ var T = window.__T; if (!T) return; TP.tab = tab || 'ch'; TP.open = ''; TP.err = ''; TP.ok = ''; T.tab = 'phub'; T.cid = ''; T.csec = ''; redraw(); window.scrollTo(0, 0); };
document.addEventListener('input', function(ev){
  var t = ev.target; if (!t.closest || !t.closest('#trainer .tp3')) return; var d = t.dataset;
  if (d.tpi) { TP.f = TP.f || newF(); TP.f[d.tpi] = t.value; }
  else if (d.tpr) { TP.rf = TP.rf || newR(); TP.rf[d.tpr] = t.value; }
  else if (d.tpb) { var a = d.tpb.split('|'), k = a[0] + '|' + a[1], f = a[2]; TP.bn[k] = TP.bn[k] || { p: '', m: '' }; TP.bn[k][f] = t.value; }
  else if (d.tpn) { TP.nt['n' + d.tpn] = { v: t.value }; }
});
document.addEventListener('change', function(ev){
  var t = ev.target; if (!t.closest || !t.closest('#trainer .tp3')) return;
  if (t.dataset.tpc) { TP.f = TP.f || newF(); var m = t.dataset.tpc, i = TP.f.clients.indexOf(m); if (t.checked && i < 0) TP.f.clients.push(m); if (!t.checked && i >= 0) TP.f.clients.splice(i, 1); }
});
document.addEventListener('click', function(ev){
  var b = ev.target.closest && ev.target.closest('#trainer [data-tp]'); if (!b) return; var a = b.dataset.tp.split(':'), k = a[0], v = a.slice(1).join(':'), T = window.__T, te = tme(); if (!T || !te) return;
  if (k === 'open') { window.tP3Open('ch'); return; }
  if (k === 'home') { T.tab = 'home'; redraw(); window.scrollTo(0, 0); return; }
  if (k === 'tab') { TP.tab = v; TP.err = ''; TP.ok = ''; TP.open = ''; redraw(); return; }
  if (k === 'lt') { TP.lt = v; redraw(); return; }
  if (k === 'oc') { TP.open = v; redraw(); window.scrollTo(0, 0); return; }
  if (k === 'all') { TP.f = TP.f || newF(); TP.f.clients = trainerClients(te).map(function(c){ return lc(c.email); }); redraw(); return; }
  if (k === 'create') { var r = API.createChallenge(Object.assign({}, TP.f, { clients: TP.f.clients })); if (r.err) { TP.err = r.err; TP.ok = ''; } else { TP.err = ''; TP.ok = 'Challenge created \u2013 your clients have been notified.'; TP.f = newF(); } redraw(); return; }
  if (k === 'act') { var ch = P().ch[v]; if (ch && (ch.on === false || confirm('Cancel this challenge? Clients will no longer see it. Points already earned are kept.'))) API.setActive(v, ch.on === false); redraw(); return; }
  if (k === 'bonus') { var q = v.split('|'), cid = q[0], em = q[1], bn = TP.bn[v] || {}, r2 = API.bonus(cid, em, bn.p, bn.m); TP.nt[v] = r2.err ? { t: r2.err } : { ok: 1, t: 'Bonus awarded \u2013 ' + pName(em).split(' ')[0] + ' has been notified.' }; if (!r2.err) TP.bn[v] = { p: '', m: '' }; redraw(); return; }
  if (k === 'rsave') { var r3 = API.saveReward(TP.rf); if (r3.err) { TP.err = r3.err; TP.ok = ''; } else { TP.err = ''; TP.ok = 'Reward saved.'; TP.rf = newR(); } redraw(); return; }
  if (k === 'rnew') { TP.rf = newR(); TP.err = ''; TP.ok = ''; redraw(); return; }
  if (k === 'redit') { var rw = P().rw[v]; if (rw) { TP.rf = { id: rw.id, title: rw.title, desc: rw.desc || '', icon: rw.icon, cost: String(rw.cost), stock: rw.stock == null ? '' : String(rw.stock), limit: rw.limit == null ? '' : String(rw.limit) }; TP.err = ''; TP.ok = ''; redraw(); window.scrollTo(0, 0); } return; }
  if (k === 'rtog') { API.toggleReward(v); redraw(); return; }
  if (k === 'dec') { var q2 = v.split(':'), st = q2[0], id = q2.slice(1).join(':'), nt = (TP.nt['n' + id] || {}).v || ''; if (st === 'rejected' && !confirm('Reject this request? No points will be deducted.')) return; var r4 = API.decide(id, st, nt); TP.err = r4.err || ''; if (!r4.err) delete TP.nt['n' + id]; redraw(); return; }
});
/* trainer notification taps */
document.addEventListener('click', function(ev){
  var b = ev.target.closest && ev.target.closest('#trainer [data-k^="nopen:"]'); if (!b) return; var u = S(); if (!u || u.role !== 'trainer') return;
  var id = b.dataset.k.slice(6), nf = LD('fit_tnotifs', {}), n = (nf[lc(u.email)] || nf[u.email] || []).filter(function(x){ return x.id === id; })[0];
  if (!n || !n.ref || !n.ref.p3t) return; ev.stopPropagation(); ev.preventDefault(); n.read = true; SV('fit_tnotifs', nf); window.tP3Open(n.ref.p3t === 'rq' ? 'rq' : 'ch');
}, true);

/* ---------------- cloud sync (called from the Achievements sync cycle) ---------------- */
function bad(x){ return x && x.bad; }
async function sync(x){
  var o = x.o, c = x.c, rpc = x.rpc, e = lc(o), p = P(), ch = false;
  if (x.isT) {
    for (var id in p.ch) { var h = p.ch[id]; if (h.te !== e) continue;
      if (!h.sy) { var ids = Object.keys(p.cp[id] || {}).map(function(m){ return x.byMail[m]; }).filter(Boolean); if (!ids.length) continue;
        try { await rpc(o, c, 'create_challenge', { p_id: id, p_name: h.name, p_desc: h.desc || '', p_metric: h.metric, p_target: h.target, p_points: h.points, p_start: h.s, p_end: h.e, p_group: h.group || '', p_clients: ids }); h.sy = 1; h.os = true; ch = true; } catch (er) { if (!bad(er)) throw er; h.serr = er.msg || 'rejected'; h.sy = 1; ch = true; } }
      if (h.sy && !h.serr && (h.on !== false) !== (h.os !== false)) { try { await rpc(o, c, 'cancel_challenge', { p_id: id, p_active: h.on !== false }); h.os = h.on !== false; ch = true; } catch (er) { if (!bad(er)) throw er; } } }
    for (var rid in p.rw) { var r = p.rw[rid]; if (r.te !== e || r.v === r.sv) continue;
      try { await rpc(o, c, 'upsert_reward', { p_id: rid, p_title: r.title, p_desc: r.desc || '', p_icon: r.icon, p_cost: r.cost, p_stock: r.stock, p_limit: r.limit, p_active: r.on !== false }); r.sv = r.v; r.sy = 1; ch = true; } catch (er) { if (!bad(er)) throw er; r.sv = r.v; r.serr = er.msg || 'rejected'; ch = true; } }
    for (var did in p.rd) { var d = p.rd[did]; if (d.te !== e || d.st === 'pending' || d.st === d.ssy) continue;
      try { await rpc(o, c, 'decide_redemption', { p_id: did, p_status: d.st, p_note: d.note || '' }); d.ssy = d.st; d.sy = 1; ch = true; } catch (er) { if (!bad(er)) throw er; d.err = 'Server: ' + (er.msg || 'rejected'); d.st = d.ssy || 'pending'; ch = true; } }
    /* challenge bonuses */
    var all = LD('fit_ach2', {}), cb = false;
    for (var em in all) { var s = all[em]; if (!s || !s.pts || !x.byMail[em]) continue; for (var key in s.pts) { var it = s.pts[key]; if (!/^chb:/.test(key) || it.te !== e || it.sy) continue;
      try { await rpc(o, c, 'award_challenge_bonus', { p_id: key.slice(4), p_challenge: it.ch, p_client: x.byMail[em], p_points: it.p, p_message: it.n || '' }); it.sy = 1; cb = true; } catch (er) { if (!bad(er)) throw er; it.sy = 1; cb = true; } } }
    if (cb) SV('fit_ach2', all);
  } else {
    for (var cid in p.cp) { var q = p.cp[cid][e]; if (q && q.j && !q.jsy) { try { await rpc(o, c, 'join_challenge', { p_id: cid }); q.jsy = 1; ch = true; } catch (er) { if (!bad(er)) throw er; if (er.st === 400 || er.st === 403 || er.st === 422 || er.st === 404) { q.jsy = 1; ch = true; } } } }
    for (var rr in p.rd) { var d2 = p.rd[rr]; if (d2.ce !== e || d2.sy) continue;
      try { await rpc(o, c, 'request_redemption', { p_id: rr, p_reward: d2.rid }); d2.sy = 1; d2.ssy = 'pending'; ch = true; } catch (er) { if (!bad(er)) throw er; d2.sy = 1; d2.st = 'rejected'; d2.dd = Date.now(); d2.note = 'Not accepted: ' + (er.msg || 'request refused'); d2.ssy = 'rejected'; ch = true; } }
    var pf = p.pf[e]; if (pf && !pf.sy) { try { await rpc(o, c, 'set_rank_visibility', { p_show: pf.show !== false }); pf.sy = 1; ch = true; } catch (er) { if (!bad(er)) throw er; } }
  }
  if (ch) putP(p);
  /* pull (re-read: other code may have changed the store) */
  var res = await rpc(o, c, 'pull_phase3', {}); if (!res || typeof res !== 'object') return; p = P();
  if (x.isT && res.role === 'trainer') {
    (res.challenges || []).forEach(function(s){ if (!UU.test(s.id)) return; var l = p.ch[s.id] || (p.ch[s.id] = { id: s.id, te: e, tn: '', t: Date.parse(s.c) || Date.now() });
      Object.assign(l, { name: String(s.name), desc: String(s.desc || ''), metric: s.metric, target: +s.target, points: +s.points, s: s.s, e: s.e, kind: s.kind, group: String(s.group || ''), sy: 1, os: s.on, serr: '' }); if ((l.on !== false) === (l.os !== false)) l.on = s.on; else if (l.sy && l.on === undefined) l.on = s.on;
      var cp = p.cp[s.id] = p.cp[s.id] || {}; (s.parts || []).forEach(function(q){ var m = lc(q.email); if (!m) return; var z = cp[m] = cp[m] || { a: Date.now() }; if (q.joined && !z.j) z.j = Date.now(); z.jsy = 1; z.sp = +q.prog || 0; }); });
    (res.rewards || []).forEach(function(s){ if (!UU.test(s.id)) return; var l = p.rw[s.id]; if (l && l.v !== l.sv) { l.used = +s.used || 0; return; } p.rw[s.id] = { id: s.id, te: e, title: String(s.title), desc: String(s.desc || ''), icon: ICONS.indexOf(s.icon) >= 0 ? s.icon : 'gift', cost: +s.cost, stock: s.stock == null ? null : +s.stock, limit: s.limit == null ? null : +s.limit, on: s.on, v: l ? l.v : 1, sv: l ? l.v : 1, used: +s.used || 0, sy: 1, t: l ? l.t : Date.now() }; });
    var newReq = 0;
    (res.redemptions || []).forEach(function(s){ if (!UU.test(s.id)) return; var l = p.rd[s.id]; if (l && l.st !== l.ssy && l.st !== 'pending') return;
      if (!l) { l = p.rd[s.id] = { id: s.id, rid: s.rid, te: e, ce: lc(s.email), cn: String(s.name || ''), title: String(s.title), cost: +s.cost, c: Date.parse(s.c) || Date.now() }; if (s.st === 'pending') newReq++; }
      l.st = s.st; l.ssy = s.st; l.sy = 1; l.note = String(s.note || ''); l.dd = s.dd ? Date.parse(s.dd) : l.dd; l.rd = s.rd ? Date.parse(s.rd) : l.rd; });
    if (newReq && x.notifyReq !== false) { var seenKey = 'fit_p3_seen'; var firstPull = !(LD(seenKey, {})[e]); if (!firstPull) pushN(e, '\u{1F6CD}\uFE0F ' + newReq + ' new reward request' + (newReq === 1 ? '' : 's') + ' to review', { p3t: 'rq' }); }
  } else if (!x.isT && res.role === 'client') {
    var seen0 = LD('fit_p3_seen', {}), first = !seen0[e], inList = {};
    (res.challenges || []).forEach(function(s){ if (!UU.test(s.id)) return; inList[s.id] = 1; var isNew = !p.ch[s.id], l = p.ch[s.id] || (p.ch[s.id] = { id: s.id, t: Date.now() });
      Object.assign(l, { te: lc(s.te), tn: String(s.tn || '').slice(0, 80), name: String(s.name), desc: String(s.desc || ''), metric: s.metric, target: +s.target, points: +s.points, s: s.s, e: s.e, kind: s.kind, group: String(s.group || ''), on: true, sy: 1, os: true });
      var cp = p.cp[s.id] = p.cp[s.id] || {}, z = cp[e] = cp[e] || { a: Date.now() }; if (s.j && !z.j) { z.j = Date.parse(s.j) || Date.now(); } z.jsy = z.j ? 1 : 0; if (z.j && !s.j) z.jsy = 0; z.sp = +s.prog || 0;
      if (isNew && !first) pushN(e, '\u{1F3AF} New challenge from ' + (s.tn || 'your trainer') + ': \u201C' + s.name + '\u201D', { p3: 'ch' }); });
    Object.keys(p.ch).forEach(function(id){ var l = p.ch[id]; if (l.sy && !inList[id] && p.cp[id] && p.cp[id][e]) l.on = false; });
    var rin = {};
    (res.rewards || []).forEach(function(s){ if (!UU.test(s.id)) return; rin[s.id] = 1; var l = p.rw[s.id] || {}; var vis = Object.assign({}, l.vis || {}); vis[e] = 1; p.rw[s.id] = { vis: vis, id: s.id, te: lc(s.te), title: String(s.title), desc: String(s.desc || ''), icon: ICONS.indexOf(s.icon) >= 0 ? s.icon : 'gift', cost: +s.cost, stock: s.stock == null ? null : +s.stock, limit: s.limit == null ? null : +s.limit, on: true, v: 1, sv: 1, used: +s.used || 0, mine: +s.mine || 0, sy: 1, t: l.t || Date.now() }; });
    Object.keys(p.rw).forEach(function(id){ var l = p.rw[id]; if (l.sy && !rin[id] && l.sv >= l.v && trainersOf(e)[l.te]) l.on = false; });
    (res.redemptions || []).forEach(function(s){ if (!UU.test(s.id)) return; var l = p.rd[s.id], prev = l && l.st;
      if (!l) { var rwl = p.rw[s.rid] || {}; l = p.rd[s.id] = { id: s.id, rid: s.rid, te: rwl.te || '', ce: e, cn: '', title: String(s.title), cost: +s.cost, c: Date.parse(s.c) || Date.now() }; }
      if (l.sy === 0) return; l.st = s.st; l.ssy = s.st; l.sy = 1; l.note = String(s.note || ''); l.dd = s.dd ? Date.parse(s.dd) : l.dd; l.rd = s.rd ? Date.parse(s.rd) : l.rd;
      if (prev && prev !== s.st && !first) pushN(e, s.st === 'approved' ? '\u2705 Your request for \u201C' + s.title + '\u201D was approved (' + s.cost + ' points used)' : s.st === 'rejected' ? '\u274C Your request for \u201C' + s.title + '\u201D was declined \u2013 no points were used' : '\u{1F381} \u201C' + s.title + '\u201D has been marked as redeemed', { p3: 'rw' }); });
    if (res.show === false) { if (!p.pf[e] || p.pf[e].sy) p.pf[e] = { show: false, sy: 1 }; } else if (p.pf[e] && p.pf[e].sy) p.pf[e].show = true;
  }
  putP(p);
  var sn = LD('fit_p3_seen', {}); if (!sn[e]) { sn[e] = 1; SV('fit_p3_seen', sn); }
  /* leaderboards (server-computed, respects each client's visibility choice) */
  var lbc = LD('fit_lb_cache', {}), cur = lbc[e] = {};
  for (var pi = 0, pers = ['weekly', 'monthly', 'all']; pi < pers.length; pi++) { try { var lb = await rpc(o, c, 'get_leaderboard', { p_period: pers[pi], p_trainer: null }); if (lb && Array.isArray(lb.rows)) cur[pers[pi]] = { t: Date.now(), rows: lb.rows.map(function(r){ return { email: r.email ? lc(r.email) : '', name: String(r.name || ''), pts: +r.pts || 0, badges: +r.badges || 0, rank: +r.rank || 0, me: !!r.me, hidden: !!r.hidden }; }), me: lb.me }; } catch (er) { if (!bad(er)) throw er; } }
  SV('fit_lb_cache', lbc);
}
window.btP3 = { api: API, sync: sync, page: page, tiles: tiles, prog: prog, balance: balance, leaderboard: getLB, run: runChallenges };
/* keep screens fresh when another tab/device-user changes the shared store */
window.addEventListener('storage', function(ev){ if (ev.key === 'fit_p3' && window.__T && window.__T.tab === 'phub' && window.__draw) window.__draw(); });
})();
