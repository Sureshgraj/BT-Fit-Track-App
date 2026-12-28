// BT FitTrack: 6 Clean Body Transformation Poster Templates (HTML5 Canvas, 1080x1350 HD).
// Zero people, zero competitor brand names, zero sample text — dynamically populated with the client's
// real Before/After photos, months, starting/current weight, auto-calculated weight lost/gained,
// optional measurements, selected units (kg/lbs, cm/in), and transparent BT FitTrack logo.
(function () {
  'use strict';

  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var FIELDS = [['weight', 'Weight'], ['bf', 'Body fat'], ['waist', 'Waist'], ['chest', 'Chest'], ['arms', 'Arms'], ['thighs', 'Thighs'], ['hips', 'Hips']];

  var LIST = [
    { id: 'red_impact',   name: 'Crimson Impact',  bg: '#09090b', a: '#ef4444', b: '#dc2626', c: '#ffffff', light: false },
    { id: 'orange_slash', name: 'Charcoal Blaze',  bg: '#1c1d20', a: '#ff6a00', b: '#ff8c24', c: '#ffffff', light: false },
    { id: 'cyber_glow',   name: 'Neon Cyber',      bg: '#060c14', a: '#22d3ee', b: '#ff7a18', c: '#ffffff', light: false },
    { id: 'flame_dark',   name: 'Midnight Flame',  bg: '#050505', a: '#ff6200', b: '#ff9033', c: '#ffffff', light: false },
    { id: 'fresh_light',  name: 'Clean Studio',    bg: '#f8fafc', a: '#ff6b00', b: '#0d9488', c: '#0f172a', light: true  },
    { id: 'split_wave',   name: 'Teal & Orange',   bg: '#008c99', a: '#0097a7', b: '#ff7300', c: '#ffffff', light: false }
  ];

  function r1(x) { return Math.round(x * 10) / 10; }
  function mLabel(ym) {
    var p = String(ym || '').split('-');
    if (p.length >= 2 && +p[1] >= 1 && +p[1] <= 12) return MON[+p[1] - 1] + ' ' + p[0];
    return ym || '';
  }
  function mShort(ym) {
    var p = String(ym || '').split('-');
    if (p.length >= 2 && +p[1] >= 1 && +p[1] <= 12) return MON[+p[1] - 1].slice(0, 3).toUpperCase() + ' ' + p[0];
    return ym || '';
  }
  function mCount(sYm, eYm) {
    var a = String(sYm || '').split('-'), b = String(eYm || '').split('-');
    if (a.length < 2 || b.length < 2) return 0;
    return Math.max(0, (+b[0] - +a[0]) * 12 + (+b[1] - +a[1]));
  }
  function mDur(sYm, eYm) {
    var mo = mCount(sYm, eYm);
    return mo <= 0 ? 'SAME MONTH' : mo + (mo === 1 ? ' MONTH' : ' MONTHS');
  }
  function wStats(r) {
    var wu = r.wunit === 'lbs' ? 'lbs' : 'kg';
    var w = (r.m && r.m.weight) || {};
    var b = typeof w.b === 'number' && isFinite(w.b) ? w.b : null;
    var a = typeof w.a === 'number' && isFinite(w.a) ? w.a : null;
    var diff = (b != null && a != null) ? r1(a - b) : null;
    var label = 'WEIGHT CHANGE', num = '—', sign = '';
    if (diff != null) {
      if (diff < 0) { label = 'TOTAL WEIGHT LOST'; num = String(Math.abs(diff)); sign = '-'; }
      else if (diff > 0) { label = 'TOTAL WEIGHT GAINED'; num = String(Math.abs(diff)); sign = '+'; }
      else { label = 'WEIGHT MAINTAINED'; num = '0'; sign = ''; }
    }
    return { wu: wu, b: b, a: a, diff: diff, label: label, num: num, sign: sign, unit: wu.toUpperCase() };
  }
  function optRows(r, vis) {
    var u = r.unit === 'in' ? 'in' : 'cm', wu = r.wunit === 'lbs' ? 'lbs' : 'kg';
    var out = [];
    FIELDS.forEach(function (f) {
      if (f[0] === 'weight') return;
      if (vis && vis[f[0]] === false) return;
      var v = r.m && r.m[f[0]];
      if (!v || (v.b == null && v.a == null)) return;
      var un = f[0] === 'bf' ? '%' : u;
      var d = (v.b != null && v.a != null) ? r1(v.a - v.b) : null;
      out.push({
        label: f[1],
        b: v.b != null ? (v.b + ' ' + un) : '—',
        a: v.a != null ? (v.a + ' ' + un) : '—',
        d: d != null ? ((d > 0 ? '+' : d < 0 ? '-' : '') + Math.abs(d) + (f[0] === 'bf' ? ' pp' : ' ' + un)) : ''
      });
    });
    return out;
  }

  function loadImg(src) {
    if (!src) return Promise.resolve(null);
    return new Promise(function (res) {
      var i = new Image();
      if (/^https?:/.test(src)) i.crossOrigin = 'anonymous';
      i.onload = function () { res(i); };
      i.onerror = function () { res(null); };
      i.src = src;
    });
  }

  function rrect(g, x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r);
    else {
      g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r);
      g.closePath();
    }
  }

  function drawCover(g, im, x, y, w, h, rad, label, darkBg) {
    g.save();
    rrect(g, x, y, w, h, rad);
    g.clip();
    if (im && im.width && im.height) {
      var s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s;
      g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h);
    } else {
      g.fillStyle = darkBg ? '#18181b' : '#e2e8f0';
      g.fillRect(x, y, w, h);
      g.strokeStyle = darkBg ? 'rgba(255,255,255,.22)' : 'rgba(15,23,42,.2)';
      g.lineWidth = 4;
      g.setLineDash([12, 10]);
      rrect(g, x + 22, y + 22, w - 44, h - 44, Math.max(8, rad - 8));
      g.stroke();
      g.setLineDash([]);
      g.fillStyle = darkBg ? 'rgba(255,255,255,.35)' : 'rgba(15,23,42,.35)';
      g.beginPath(); g.arc(x + w / 2, y + h / 2 - 40, 38, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x + w / 2, y + h / 2 + 54, 68, Math.PI, 0); g.fill();
      g.textAlign = 'center'; g.font = 'bold 26px sans-serif';
      g.fillText(label || 'ADD PHOTO', x + w / 2, y + h / 2 + 106);
    }
    g.restore();
  }

  function drawLogo(g, logo, x, cy, maxW, maxH, alignRight, fallbackColor) {
    if (logo && logo.naturalWidth && logo.naturalHeight) {
      var lh = maxH, lw = Math.round(lh * (logo.naturalWidth / logo.naturalHeight));
      if (lw > maxW) { lw = maxW; lh = Math.round(lw * (logo.naturalHeight / logo.naturalWidth)); }
      var lx = alignRight ? (x - lw) : (x - lw / 2);
      g.drawImage(logo, lx, cy - lh / 2, lw, lh);
    } else {
      g.fillStyle = fallbackColor || '#ff7043';
      g.textAlign = alignRight ? 'right' : 'center';
      g.font = 'bold 30px sans-serif';
      g.fillText('BT FitTrack', x, cy + 10);
    }
  }

  function drawFooterStrip(g, W, H, logo, bgCol, textCol, accentCol) {
    g.fillStyle = bgCol;
    g.fillRect(0, H - 96, W, 96);
    g.fillStyle = accentCol;
    g.fillRect(0, H - 96, W, 3);
    g.fillStyle = textCol;
    g.textAlign = 'left';
    g.font = '22px sans-serif';
    g.fillText('Created with', 54, H - 40);
    drawLogo(g, logo, W - 54, H - 48, 250, 56, true, accentCol);
  }

  function drawTitle(g, W, y, t1, t2, c1, c2, skew) {
    g.save();
    g.textAlign = 'center';
    if (skew) g.transform(1, 0, -0.14, 1, y * 0.14, 0);
    g.fillStyle = c1;
    g.font = '900 58px sans-serif';
    g.fillText(t1, W / 2, y);
    g.font = '900 78px sans-serif';
    g.fillStyle = c2;
    g.fillText(t2, W / 2, y + 74);
    g.restore();
  }

  function drawVsBadge(g, cx, cy, r, bg, ringA, ringB, txtCol) {
    g.save();
    g.beginPath(); g.arc(cx, cy, r + 6, 0, Math.PI * 2);
    var gr = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    gr.addColorStop(0, ringA); gr.addColorStop(1, ringB);
    g.fillStyle = gr; g.fill();
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fillStyle = bg; g.fill();
    g.fillStyle = txtCol; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 ' + Math.round(r * 0.85) + 'px sans-serif';
    g.fillText('VS', cx, cy + 2);
    g.restore();
  }

  // ---------- 1. Crimson Impact (Red / Black) ----------
  function tplRed(g, W, H, r, B, A, logo, ws, sYm, eYm, opts) {
    g.fillStyle = '#09090b'; g.fillRect(0, 0, W, H);
    // Diagonal red streaks (decorative only)
    g.save();
    g.fillStyle = '#dc2626';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(390, 0); g.lineTo(130, 320); g.lineTo(0, 260); g.closePath(); g.globalAlpha = 0.28; g.fill();
    g.beginPath(); g.moveTo(W, 0); g.lineTo(W - 310, 0); g.lineTo(W - 60, 240); g.lineTo(W, 180); g.closePath(); g.globalAlpha = 0.45; g.fill();
    g.beginPath(); g.moveTo(W, H - 300); g.lineTo(W - 420, H); g.lineTo(W, H); g.closePath(); g.globalAlpha = 0.32; g.fill();
    g.strokeStyle = '#ef4444'; g.lineWidth = 4; g.globalAlpha = 0.7;
    g.beginPath(); g.moveTo(30, 230); g.lineTo(290, 12); g.stroke();
    g.beginPath(); g.moveTo(W - 20, 170); g.lineTo(W - 240, 28); g.stroke();
    g.restore();

    drawTitle(g, W, 94, 'BODY', 'TRANSFORMATION', '#ffffff', '#ef4444', true);
    g.fillStyle = 'rgba(255,255,255,.78)'; g.textAlign = 'center'; g.font = 'bold 22px sans-serif';
    g.fillText('—  BEFORE  VS  AFTER  —', W / 2, 206);

    // Top angled ribbons for BEFORE / AFTER
    var drawRib = function (x, w, col, lab, mo, wt) {
      g.fillStyle = col;
      g.beginPath(); g.moveTo(x + 18, 244); g.lineTo(x + w, 244); g.lineTo(x + w - 18, 300); g.lineTo(x, 300); g.closePath(); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 32px sans-serif'; g.fillText(lab, x + w / 2, 284);
      g.fillStyle = '#111113'; rrect(g, x + 8, 310, w - 16, 70, 12); g.fill();
      g.strokeStyle = col; g.lineWidth = 2.5; g.stroke();
      g.fillStyle = 'rgba(255,255,255,.7)'; g.textAlign = 'left'; g.font = 'bold 17px sans-serif'; g.fillText(mo, x + 26, 351);
      g.fillStyle = '#fff'; g.textAlign = 'right'; g.font = '900 38px sans-serif'; g.fillText(wt, x + w - 26, 358);
    };
    drawRib(44, 466, '#dc2626', 'BEFORE', mShort(sYm), (ws.b != null ? ws.b : '—') + ' ' + ws.unit);
    drawRib(570, 466, '#ef4444', 'AFTER', mShort(eYm), (ws.a != null ? ws.a : '—') + ' ' + ws.unit);

    drawCover(g, B, 44, 400, 476, 610, 18, 'BEFORE PHOTO', true);
    drawCover(g, A, 560, 400, 476, 610, 18, 'AFTER PHOTO', true);

    // Diagonal slash divider + VS badge
    g.strokeStyle = '#ef4444'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(560, 392); g.lineTo(520, 1018); g.stroke();
    drawVsBadge(g, 540, 705, 48, '#09090b', '#ef4444', '#ffffff', '#ffffff');

    // Bottom hero weight banner
    rrect(g, 48, 1044, W - 96, 118, 18); g.fillStyle = '#141417'; g.fill();
    g.strokeStyle = '#ef4444'; g.lineWidth = 3.5; g.stroke();
    g.fillStyle = '#ef4444';
    g.beginPath(); g.moveTo(48, 1044); g.lineTo(132, 1044); g.lineTo(164, 1103); g.lineTo(132, 1162); g.lineTo(48, 1162); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 44px sans-serif'; g.fillText('»', 100, 1118);
    g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '900 66px sans-serif';
    g.fillText(ws.sign + ws.num, 198, 1126);
    var nw = g.measureText(ws.sign + ws.num).width;
    g.fillStyle = '#ef4444'; g.font = '900 32px sans-serif'; g.fillText(ws.unit, 210 + nw, 1126);
    g.fillStyle = 'rgba(255,255,255,.88)'; g.textAlign = 'right'; g.font = 'bold 26px sans-serif';
    g.fillText(ws.label, W - 78, 1096);
    g.fillStyle = 'rgba(255,255,255,.6)'; g.font = 'bold 20px sans-serif';
    g.fillText(mDur(sYm, eYm), W - 78, 1128);

    // Progress slider line
    rrect(g, 80, 1192, W - 160, 12, 6); g.fillStyle = '#27272a'; g.fill();
    var pgr = g.createLinearGradient(80, 0, W - 80, 0);
    pgr.addColorStop(0, '#ef4444'); pgr.addColorStop(1, '#ffffff');
    rrect(g, 80, 1192, W - 160, 12, 6); g.fillStyle = pgr; g.fill();
    g.fillStyle = '#ef4444'; g.beginPath(); g.arc(W - 88, 1198, 13, 0, Math.PI * 2); g.fill();

    drawFooterStrip(g, W, H, logo, '#050506', 'rgba(255,255,255,.6)', '#ef4444');
  }

  // ---------- 2. Charcoal Blaze (Orange / Dark Gray) ----------
  function tplOrange(g, W, H, r, B, A, logo, ws, sYm, eYm) {
    g.fillStyle = '#18191c'; g.fillRect(0, 0, W, H);
    // Diagonal dark panel & orange slashes
    g.fillStyle = '#25272b';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(740, 0); g.lineTo(280, 420); g.lineTo(0, 420); g.closePath(); g.fill();
    g.fillStyle = '#ff6a00';
    g.beginPath(); g.moveTo(W, 210); g.lineTo(W, 310); g.lineTo(0, 740); g.lineTo(0, 690); g.closePath(); g.globalAlpha = 0.24; g.fill();
    g.globalAlpha = 1;
    g.beginPath(); g.moveTo(0, 390); g.lineTo(190, 290); g.lineTo(150, 330); g.lineTo(0, 420); g.closePath(); g.fill();

    g.fillStyle = 'rgba(255,255,255,.7)'; g.textAlign = 'left'; g.font = 'bold 22px sans-serif';
    g.fillText(mDur(sYm, eYm) + ' JOURNEY', 56, 58);
    g.fillStyle = '#ff6a00'; g.fillRect(56, 70, 56, 5);
    g.fillStyle = 'rgba(255,255,255,.7)'; g.textAlign = 'right'; g.font = 'bold 20px sans-serif';
    g.fillText('DISCIPLINE · RESULTS', W - 56, 58);

    drawTitle(g, W, 152, 'BODY', 'TRANSFORMATION', '#ffffff', '#ff6a00', true);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.textAlign = 'center'; g.font = 'bold 22px sans-serif';
    g.fillText('BEFORE   VS   AFTER', W / 2, 266);

    drawCover(g, B, 44, 310, 476, 680, 20, 'BEFORE PHOTO', true);
    drawCover(g, A, 560, 310, 476, 680, 20, 'AFTER PHOTO', true);

    // Side labels on photos
    var badge = function (x, y, col, tag, mo, wt) {
      rrect(g, x, y, 178, 128, 14); g.fillStyle = 'rgba(15,16,18,.82)'; g.fill();
      g.fillStyle = col; rrect(g, x, y, 178, 40, 10); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 22px sans-serif'; g.fillText(tag, x + 89, y + 28);
      g.fillStyle = 'rgba(255,255,255,.75)'; g.font = 'bold 16px sans-serif'; g.fillText(mo, x + 89, y + 68);
      g.fillStyle = '#fff'; g.font = '900 34px sans-serif'; g.fillText(wt, x + 89, y + 108);
    };
    badge(62, 330, '#3f3f46', 'BEFORE', mShort(sYm), (ws.b != null ? ws.b : '—') + ' ' + ws.unit);
    badge(W - 62 - 178, 330, '#ff6a00', 'AFTER', mShort(eYm), (ws.a != null ? ws.a : '—') + ' ' + ws.unit);

    // Glowing center orange circle for total weight lost/gained
    g.save();
    g.beginPath(); g.arc(540, 650, 118, 0, Math.PI * 2); g.fillStyle = '#111214'; g.fill();
    g.strokeStyle = '#ff6a00'; g.lineWidth = 8; g.stroke();
    g.fillStyle = '#ff6a00'; g.textAlign = 'center'; g.font = 'bold 20px sans-serif';
    g.fillText(ws.label.replace('TOTAL ', ''), 540, 616);
    g.fillStyle = '#ff6a00'; g.font = '900 66px sans-serif';
    g.fillText(ws.sign + ws.num, 540, 686);
    g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif';
    g.fillText(ws.unit, 540, 724);
    g.restore();

    // Bottom 3-stat strip
    rrect(g, 48, 1030, W - 96, 150, 20); g.fillStyle = '#23252a'; g.fill();
    g.strokeStyle = 'rgba(255,106,0,.45)'; g.lineWidth = 2; g.stroke();
    var stats = [
      ['STARTING', (ws.b != null ? ws.b : '—') + ' ' + ws.unit, mShort(sYm)],
      ['DURATION', mDur(sYm, eYm), 'PROGRESS'],
      ['CURRENT', (ws.a != null ? ws.a : '—') + ' ' + ws.unit, mShort(eYm)]
    ];
    stats.forEach(function (st, i) {
      var cx = 48 + (W - 96) * (i * 2 + 1) / 6;
      if (i > 0) { g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; g.beginPath(); g.moveTo(48 + (W - 96) * i / 3, 1058); g.lineTo(48 + (W - 96) * i / 3, 1154); g.stroke(); }
      g.textAlign = 'center';
      g.fillStyle = '#ff8c24'; g.font = 'bold 18px sans-serif'; g.fillText(st[0], cx, 1072);
      g.fillStyle = '#fff'; g.font = '900 34px sans-serif'; g.fillText(st[1], cx, 1118);
      g.fillStyle = 'rgba(255,255,255,.55)'; g.font = 'bold 17px sans-serif'; g.fillText(st[2], cx, 1150);
    });

    drawFooterStrip(g, W, H, logo, '#101114', 'rgba(255,255,255,.65)', '#ff6a00');
  }

  // ---------- 3. Neon Cyber (Cyan / Orange glow on dark) ----------
  function tplCyber(g, W, H, r, B, A, logo, ws, sYm, eYm, opts) {
    g.fillStyle = '#050a12'; g.fillRect(0, 0, W, H);
    // Subtle corner glows
    var gl1 = g.createRadialGradient(0, 620, 20, 0, 620, 480);
    gl1.addColorStop(0, 'rgba(34,211,238,.28)'); gl1.addColorStop(1, 'rgba(34,211,238,0)');
    g.fillStyle = gl1; g.fillRect(0, 0, W, H);
    var gl2 = g.createRadialGradient(W, 620, 20, W, 620, 480);
    gl2.addColorStop(0, 'rgba(255,122,24,.3)'); gl2.addColorStop(1, 'rgba(255,122,24,0)');
    g.fillStyle = gl2; g.fillRect(0, 0, W, H);

    // Gradient title
    g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.font = '900 54px sans-serif';
    g.fillText('BODY', W / 2, 86);
    var tg = g.createLinearGradient(180, 0, W - 180, 0);
    tg.addColorStop(0, '#22d3ee'); tg.addColorStop(1, '#ff7a18');
    g.fillStyle = tg; g.font = '900 72px sans-serif';
    g.fillText('TRANSFORMATION', W / 2, 160);
    g.fillStyle = 'rgba(255,255,255,.78)'; g.font = 'bold 22px sans-serif';
    g.fillText('—   BEFORE  VS  AFTER   —', W / 2, 202);

    // Rounded neon frames
    drawCover(g, B, 52, 236, 468, 630, 28, 'BEFORE PHOTO', true);
    drawCover(g, A, 560, 236, 468, 630, 28, 'AFTER PHOTO', true);
    g.lineWidth = 4;
    rrect(g, 52, 236, 468, 630, 28); g.strokeStyle = '#ff7a18'; g.stroke();
    rrect(g, 560, 236, 468, 630, 28); g.strokeStyle = '#22d3ee'; g.stroke();

    // Floating month/weight badges
    var nChip = function (x, y, col, tag, mo, wt) {
      rrect(g, x, y, 174, 118, 16); g.fillStyle = 'rgba(6,12,20,.82)'; g.fill();
      g.strokeStyle = col; g.lineWidth = 2.5; g.stroke();
      g.fillStyle = col; g.textAlign = 'center'; g.font = '900 20px sans-serif'; g.fillText(tag, x + 87, y + 30);
      g.fillStyle = 'rgba(255,255,255,.75)'; g.font = 'bold 16px sans-serif'; g.fillText(mo, x + 87, y + 58);
      g.fillStyle = '#fff'; g.font = '900 32px sans-serif'; g.fillText(wt, x + 87, y + 98);
    };
    nChip(70, 258, '#ff7a18', 'BEFORE', mShort(sYm), (ws.b != null ? ws.b : '—') + ' ' + ws.unit);
    nChip(W - 70 - 174, 258, '#22d3ee', 'AFTER', mShort(eYm), (ws.a != null ? ws.a : '—') + ' ' + ws.unit);

    drawVsBadge(g, 540, 550, 50, '#050a12', '#ff7a18', '#22d3ee', '#ffffff');

    // Bottom hero neon card
    rrect(g, 52, 902, W - 104, 134, 24); g.fillStyle = 'rgba(12,22,36,.9)'; g.fill();
    g.strokeStyle = tg; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#22d3ee'; g.textAlign = 'left'; g.font = 'bold 22px sans-serif';
    g.fillText(ws.label, 90, 956);
    g.fillStyle = 'rgba(255,255,255,.65)'; g.font = 'bold 20px sans-serif';
    g.fillText(mShort(sYm) + ' → ' + mShort(eYm) + '  ·  ' + mDur(sYm, eYm), 90, 994);
    g.fillStyle = '#fff'; g.textAlign = 'right'; g.font = '900 68px sans-serif';
    g.fillText(ws.sign + ws.num + ' ' + ws.unit, W - 88, 992);

    // Optional measurement pills
    var rows = optRows(r, opts && opts.vis).slice(0, 4);
    if (rows.length) {
      var cw = (W - 104 - (rows.length - 1) * 14) / rows.length;
      rows.forEach(function (it, i) {
        var cx = 52 + i * (cw + 14), col = i % 2 === 0 ? '#22d3ee' : '#ff7a18';
        rrect(g, cx, 1062, cw, 132, 18); g.fillStyle = 'rgba(12,22,36,.85)'; g.fill();
        g.strokeStyle = col; g.lineWidth = 2; g.stroke();
        g.textAlign = 'center'; g.fillStyle = col; g.font = 'bold 18px sans-serif';
        g.fillText(it.label.toUpperCase(), cx + cw / 2, 1098);
        g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif';
        g.fillText(it.b + ' → ' + it.a, cx + cw / 2, 1138);
        g.fillStyle = 'rgba(255,255,255,.7)'; g.font = 'bold 18px sans-serif';
        g.fillText(it.d || '', cx + cw / 2, 1172);
      });
    } else {
      rrect(g, 52, 1068, W - 104, 108, 18); g.fillStyle = 'rgba(12,22,36,.75)'; g.fill();
      g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = 'rgba(255,255,255,.85)'; g.textAlign = 'center'; g.font = 'bold 28px sans-serif';
      g.fillText((r.client || '') + '  ·  Consistency Builds Results', W / 2, 1132);
    }

    drawFooterStrip(g, W, H, logo, '#03070d', 'rgba(255,255,255,.65)', '#22d3ee');
  }

  // ---------- 4. Midnight Flame (Black / Orange timeline) ----------
  function tplFlame(g, W, H, r, B, A, logo, ws, sYm, eYm) {
    g.fillStyle = '#050505'; g.fillRect(0, 0, W, H);
    var gl = g.createRadialGradient(W - 80, 90, 20, W - 80, 90, 420);
    gl.addColorStop(0, 'rgba(255,98,0,.4)'); gl.addColorStop(1, 'rgba(255,98,0,0)');
    g.fillStyle = gl; g.fillRect(0, 0, W, H);
    var gl2 = g.createRadialGradient(120, H - 180, 20, 120, H - 180, 400);
    gl2.addColorStop(0, 'rgba(255,98,0,.25)'); gl2.addColorStop(1, 'rgba(255,98,0,0)');
    g.fillStyle = gl2; g.fillRect(0, 0, W, H);

    g.fillStyle = 'rgba(255,255,255,.75)'; g.textAlign = 'left'; g.font = 'bold 24px sans-serif';
    g.fillText('MY', 56, 56);
    g.fillStyle = '#fff'; g.font = '900 58px sans-serif'; g.fillText('BODY', 56, 112);
    g.fillStyle = '#ff6200'; g.font = '900 62px sans-serif'; g.fillText('TRANSFORMATION', 56, 174);
    g.fillStyle = 'rgba(255,255,255,.7)'; g.font = 'bold 20px sans-serif'; g.fillText('—  BEFORE VS AFTER  —', 56, 208);

    // Top-right duration pill
    rrect(g, W - 280, 48, 224, 72, 36); g.fillStyle = 'rgba(255,98,0,.14)'; g.fill();
    g.strokeStyle = '#ff6200'; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 24px sans-serif'; g.fillText(mDur(sYm, eYm), W - 168, 82);
    g.fillStyle = '#ff9033'; g.font = 'bold 16px sans-serif'; g.fillText('JOURNEY', W - 168, 106);

    drawCover(g, B, 48, 260, 484, 620, 26, 'BEFORE PHOTO', true);
    drawCover(g, A, 548, 260, 484, 620, 26, 'AFTER PHOTO', true);
    rrect(g, 548, 260, 484, 620, 26); g.strokeStyle = '#ff6200'; g.lineWidth = 4; g.stroke();

    // Top tabs above photos
    rrect(g, 190, 238, 200, 44, 22); g.fillStyle = '#1f1f23'; g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 22px sans-serif'; g.fillText('BEFORE', 290, 268);
    rrect(g, 690, 238, 200, 44, 22); g.fillStyle = '#ff6200'; g.fill();
    g.fillStyle = '#fff'; g.fillText('AFTER', 790, 268);

    // Glowing center circle
    g.beginPath(); g.arc(540, 580, 102, 0, Math.PI * 2); g.fillStyle = '#09090b'; g.fill();
    g.strokeStyle = '#ff6200'; g.lineWidth = 6; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = 'bold 16px sans-serif';
    g.fillText(ws.label.replace('TOTAL ', ''), 540, 548);
    g.fillStyle = '#ff6200'; g.font = '900 54px sans-serif';
    g.fillText(ws.sign + ws.num, 540, 608);
    g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif';
    g.fillText(ws.unit, 540, 642);

    // Bottom BEFORE -> AFTER weight cards
    var fBox = function (x, col, tag, mo, wt) {
      rrect(g, x, 906, 440, 142, 22); g.fillStyle = '#111113'; g.fill();
      g.strokeStyle = col; g.lineWidth = 3; g.stroke();
      g.textAlign = 'center'; g.fillStyle = col; g.font = 'bold 20px sans-serif'; g.fillText(tag, x + 220, 942);
      g.fillStyle = 'rgba(255,255,255,.72)'; g.font = 'bold 20px sans-serif'; g.fillText(mo, x + 220, 976);
      g.fillStyle = '#fff'; g.font = '900 46px sans-serif'; g.fillText(wt, x + 220, 1028);
    };
    fBox(48, 'rgba(255,255,255,.35)', 'BEFORE', mLabel(sYm), (ws.b != null ? ws.b : '—') + ' ' + ws.unit);
    fBox(W - 48 - 440, '#ff6200', 'AFTER', mLabel(eYm), (ws.a != null ? ws.a : '—') + ' ' + ws.unit);
    g.beginPath(); g.arc(540, 977, 36, 0, Math.PI * 2); g.fillStyle = '#ff6200'; g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 36px sans-serif'; g.fillText('→', 540, 989);

    // Glowing orange timeline slider bar
    rrect(g, 80, 1106, W - 160, 22, 11); g.fillStyle = '#27272a'; g.fill();
    var fg = g.createLinearGradient(80, 0, W - 80, 0);
    fg.addColorStop(0, '#ff3d00'); fg.addColorStop(1, '#ff9033');
    rrect(g, 80, 1106, W - 160, 22, 11); g.fillStyle = fg; g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(W - 92, 1117, 18, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.78)'; g.textAlign = 'left'; g.font = 'bold 20px sans-serif'; g.fillText(mLabel(sYm), 80, 1166);
    g.fillStyle = '#ff9033'; g.textAlign = 'right'; g.fillText(mLabel(eYm), W - 80, 1166);

    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'italic bold 26px sans-serif';
    g.fillText('Small steps. Every day.', W / 2, 1218);

    drawFooterStrip(g, W, H, logo, '#0b0b0d', 'rgba(255,255,255,.65)', '#ff6200');
  }

  // ---------- 5. Clean Studio (White / Teal / Orange) ----------
  function tplLight(g, W, H, r, B, A, logo, ws, sYm, eYm) {
    g.fillStyle = '#f8fafc'; g.fillRect(0, 0, W, H);
    // Decorative corner waves
    g.fillStyle = '#ff6b00';
    g.beginPath(); g.moveTo(W, 0); g.lineTo(W - 220, 0); g.quadraticCurveTo(W - 140, 120, W, 190); g.closePath(); g.fill();
    g.fillStyle = '#0d9488';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(140, 0); g.quadraticCurveTo(90, 90, 0, 130); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(W, H - 96); g.lineTo(W, H - 270); g.quadraticCurveTo(W - 140, H - 220, W - 260, H - 96); g.closePath(); g.globalAlpha = 0.22; g.fill();
    g.globalAlpha = 1;

    drawTitle(g, W, 94, 'BODY', 'TRANSFORMATION', '#0f172a', '#ff6b00', true);
    g.fillStyle = '#0d9488'; g.textAlign = 'center'; g.font = 'bold 22px sans-serif';
    g.fillText('—  ' + mDur(sYm, eYm) + ' JOURNEY  —', W / 2, 206);

    // White framed photos
    g.fillStyle = '#ffffff';
    rrect(g, 42, 238, 480, 740, 26); g.fill();
    rrect(g, 558, 238, 480, 740, 26); g.fill();
    g.lineWidth = 3; g.strokeStyle = 'rgba(15,23,42,.08)';
    rrect(g, 42, 238, 480, 740, 26); g.stroke();
    rrect(g, 558, 238, 480, 740, 26); g.stroke();

    drawCover(g, B, 54, 286, 456, 560, 18, 'BEFORE PHOTO', false);
    drawCover(g, A, 570, 286, 456, 560, 18, 'AFTER PHOTO', false);

    rrect(g, 54, 232, 456, 48, 16); g.fillStyle = '#ff6b00'; g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 24px sans-serif'; g.fillText('BEFORE', 282, 264);
    rrect(g, 570, 232, 456, 48, 16); g.fillStyle = '#0d9488'; g.fill();
    g.fillStyle = '#fff'; g.fillText('AFTER', 798, 264);

    // Weight footer inside each card
    g.fillStyle = '#64748b'; g.textAlign = 'left'; g.font = 'bold 18px sans-serif';
    g.fillText('Weight · ' + mShort(sYm), 78, 886);
    g.fillStyle = '#0f172a'; g.font = '900 44px sans-serif'; g.fillText((ws.b != null ? ws.b : '—') + ' ' + ws.unit, 78, 942);
    g.fillStyle = '#64748b'; g.font = 'bold 18px sans-serif';
    g.fillText('Weight · ' + mShort(eYm), 594, 886);
    g.fillStyle = '#0d9488'; g.font = '900 44px sans-serif'; g.fillText((ws.a != null ? ws.a : '—') + ' ' + ws.unit, 594, 942);

    drawVsBadge(g, 540, 566, 50, '#ffffff', '#ff6b00', '#0d9488', '#0f172a');

    // Glowing orange hero pill
    var og = g.createLinearGradient(160, 1020, W - 160, 1140);
    og.addColorStop(0, '#ff6b00'); og.addColorStop(1, '#ff9800');
    rrect(g, 140, 1026, W - 280, 128, 64); g.fillStyle = og; g.fill();
    g.fillStyle = 'rgba(255,255,255,.92)'; g.textAlign = 'center'; g.font = 'bold 22px sans-serif';
    g.fillText(ws.label, W / 2, 1068);
    g.fillStyle = '#fff'; g.font = '900 58px sans-serif';
    g.fillText(ws.sign + ws.num + ' ' + ws.unit, W / 2, 1130);

    g.fillStyle = '#334155'; g.font = 'bold 22px sans-serif';
    g.fillText((r.client || 'MY TRANSFORMATION').toUpperCase() + '  ·  CONSISTENCY & DISCIPLINE', W / 2, 1212);

    drawFooterStrip(g, W, H, logo, '#0f172a', 'rgba(255,255,255,.72)', '#ff6b00');
  }

  // ---------- 6. Teal & Orange Split ----------
  function tplSplit(g, W, H, r, B, A, logo, ws, sYm, eYm) {
    // Diagonal split background: teal left, vibrant orange right
    g.fillStyle = '#008b99'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ff7300';
    g.beginPath(); g.moveTo(640, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(400, H); g.closePath(); g.fill();
    // Crisp white diagonal separator
    g.strokeStyle = '#ffffff'; g.lineWidth = 10;
    g.beginPath(); g.moveTo(640, 0); g.lineTo(400, H); g.stroke();

    // Top curved white wave header
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, 200);
    g.quadraticCurveTo(W * 0.5, 290, 0, 200); g.closePath(); g.fill();

    drawTitle(g, W, 88, 'BODY', 'TRANSFORMATION', '#0f172a', '#ff7300', true);
    g.fillStyle = '#008b99'; g.textAlign = 'center'; g.font = 'bold 22px sans-serif';
    g.fillText('BEFORE   VS   AFTER   ·   ' + mDur(sYm, eYm), W / 2, 206);

    // Rounded photo frames with dashed border accents
    rrect(g, 46, 266, 460, 62, 16); g.fillStyle = 'rgba(0,66,77,.78)'; g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 32px sans-serif'; g.fillText('BEFORE', 276, 308);
    rrect(g, 574, 266, 460, 62, 16); g.fillStyle = 'rgba(180,68,0,.78)'; g.fill();
    g.fillStyle = '#fff'; g.fillText('AFTER', 804, 308);

    drawCover(g, B, 46, 344, 460, 640, 28, 'BEFORE PHOTO', true);
    drawCover(g, A, 574, 344, 460, 640, 28, 'AFTER PHOTO', true);
    g.save();
    g.setLineDash([12, 8]); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.75)';
    rrect(g, 46, 344, 460, 640, 28); g.stroke();
    rrect(g, 574, 344, 460, 640, 28); g.stroke();
    g.restore();

    // Crisp center white circular badge
    g.save();
    g.beginPath(); g.arc(540, 664, 114, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill();
    var rg = g.createLinearGradient(426, 550, 654, 778);
    rg.addColorStop(0, '#008b99'); rg.addColorStop(1, '#ff7300');
    g.lineWidth = 10; g.strokeStyle = rg; g.stroke();
    g.fillStyle = '#0f172a'; g.textAlign = 'center'; g.font = '900 18px sans-serif';
    g.fillText(ws.label.replace('TOTAL ', ''), 540, 626);
    g.fillStyle = '#ff7300'; g.font = '900 56px sans-serif';
    g.fillText(ws.sign + ws.num, 540, 690);
    g.fillStyle = '#008b99'; g.font = '900 26px sans-serif';
    g.fillText(ws.unit, 540, 728);
    g.restore();

    // Bottom month & weight pill cards
    var sCard = function (x, bg, mo, wt) {
      rrect(g, x, 1020, 460, 128, 20); g.fillStyle = bg; g.fill();
      g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 2.5; g.stroke();
      g.fillStyle = 'rgba(255,255,255,.82)'; g.textAlign = 'left'; g.font = 'bold 18px sans-serif'; g.fillText('MONTH', x + 28, 1062);
      g.fillStyle = '#fff'; g.font = '900 26px sans-serif'; g.fillText(mo, x + 28, 1106);
      g.fillStyle = 'rgba(255,255,255,.82)'; g.textAlign = 'right'; g.font = 'bold 18px sans-serif'; g.fillText('WEIGHT', x + 432, 1062);
      g.fillStyle = '#fff'; g.font = '900 38px sans-serif'; g.fillText(wt, x + 432, 1110);
    };
    sCard(46, 'rgba(0,66,77,.65)', mShort(sYm), (ws.b != null ? ws.b : '—') + ' ' + ws.unit);
    sCard(574, 'rgba(180,68,0,.65)', mShort(eYm), (ws.a != null ? ws.a : '—') + ' ' + ws.unit);

    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 24px sans-serif';
    g.fillText('YOUR JOURNEY  ·  YOUR RESULTS', W / 2, 1206);

    drawFooterStrip(g, W, H, logo, '#0f172a', 'rgba(255,255,255,.72)', '#ff7300');
  }

  var DRAWERS = {
    red_impact: tplRed,
    orange_slash: tplOrange,
    cyber_glow: tplCyber,
    flame_dark: tplFlame,
    fresh_light: tplLight,
    split_wave: tplSplit
  };

  var SIZES = {
    '1:1':  { id: '1:1',  w: 1080, h: 1080, label: '1:1',  sub: 'Square',   slug: '1x1'  },
    '3:4':  { id: '3:4',  w: 1080, h: 1440, label: '3:4',  sub: 'Portrait', slug: '3x4'  },
    '9:16': { id: '9:16', w: 1080, h: 1920, label: '9:16', sub: 'Story',    slug: '9x16' }
  };

  function fillBackdrop(g, W, H, tplId) {
    if (tplId === 'split_wave') {
      g.fillStyle = '#008b99'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ff7300';
      g.beginPath(); g.moveTo(W * 0.62, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(W * 0.34, H); g.closePath(); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, Math.max(0, Math.round((H - 1350) / 2) + 8));
      g.fillStyle = '#0f172a'; g.fillRect(0, H - Math.max(0, Math.round((H - 1350) / 2) + 8), W, Math.max(0, Math.round((H - 1350) / 2) + 8));
      return;
    }
    if (tplId === 'fresh_light') {
      g.fillStyle = '#f8fafc'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ff6b00'; g.fillRect(0, 0, W, 8);
      g.fillStyle = '#0f172a';
      var fb = Math.max(96, Math.round((H - 1350) / 2) + 96);
      if (H > 1350) g.fillRect(0, H - fb, W, fb);
      return;
    }
    var bg = tplId === 'red_impact' ? '#09090b'
      : tplId === 'orange_slash' ? '#18191c'
      : tplId === 'cyber_glow' ? '#050a12'
      : '#050505';
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (tplId === 'cyber_glow') {
      var c1 = g.createRadialGradient(0, H * 0.45, 20, 0, H * 0.45, W * 0.65);
      c1.addColorStop(0, 'rgba(34,211,238,.22)'); c1.addColorStop(1, 'rgba(34,211,238,0)');
      g.fillStyle = c1; g.fillRect(0, 0, W, H);
      var c2 = g.createRadialGradient(W, H * 0.45, 20, W, H * 0.45, W * 0.65);
      c2.addColorStop(0, 'rgba(255,122,24,.24)'); c2.addColorStop(1, 'rgba(255,122,24,0)');
      g.fillStyle = c2; g.fillRect(0, 0, W, H);
    } else if (tplId === 'flame_dark') {
      var f1 = g.createRadialGradient(W * 0.85, H * 0.12, 20, W * 0.85, H * 0.12, W * 0.55);
      f1.addColorStop(0, 'rgba(255,98,0,.32)'); f1.addColorStop(1, 'rgba(255,98,0,0)');
      g.fillStyle = f1; g.fillRect(0, 0, W, H);
    } else if (tplId === 'red_impact') {
      g.save(); g.fillStyle = '#dc2626'; g.globalAlpha = 0.18;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(W * 0.45, 0); g.lineTo(0, H * 0.35); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(W, H); g.lineTo(W * 0.55, H); g.lineTo(W, H * 0.65); g.closePath(); g.fill();
      g.restore();
    } else if (tplId === 'orange_slash') {
      g.save(); g.fillStyle = '#ff6a00'; g.globalAlpha = 0.14;
      g.beginPath(); g.moveTo(W, H * 0.18); g.lineTo(W, H * 0.3); g.lineTo(0, H * 0.68); g.lineTo(0, H * 0.6); g.closePath(); g.fill();
      g.restore();
    }
  }

  async function renderToCanvas(canvas, r, opts) {
    var szKey = (opts && opts.size && SIZES[opts.size]) ? opts.size : '3:4';
    var sz = SIZES[szKey];
    var DW = 1080, DH = 1350;
    var off = document.createElement('canvas');
    off.width = DW; off.height = DH;
    var og = off.getContext('2d');
    var B = await loadImg(r.bp);
    var A = await loadImg(r.ap);
    var logo = await loadImg('poster-logo.png');
    var ws = wStats(r);
    var sYm = r.startYm || String(r.start || '').slice(0, 7) || '';
    var eYm = r.endYm || String(r.end || '').slice(0, 7) || '';
    var tplId = (r.tpl && DRAWERS[r.tpl]) ? r.tpl : 'orange_slash';
    DRAWERS[tplId](og, DW, DH, r, B, A, logo, ws, sYm, eYm, opts || {});

    canvas.width = sz.w; canvas.height = sz.h;
    var g = canvas.getContext('2d');
    fillBackdrop(g, sz.w, sz.h, tplId);
    var scale = Math.min(sz.w / DW, sz.h / DH);
    var nw = Math.round(DW * scale), nh = Math.round(DH * scale);
    var nx = Math.round((sz.w - nw) / 2), ny = Math.round((sz.h - nh) / 2);
    g.drawImage(off, nx, ny, nw, nh);
    return canvas;
  }

  async function toBlob(r, mime, qual, opts) {
    var c = document.createElement('canvas');
    await renderToCanvas(c, r, opts);
    return await new Promise(function (res) { c.toBlob(res, mime || 'image/png', qual); });
  }

  // Lightweight plain mini-preview SVG for the 6-card template selector (zero people, zero sample text).
  function thumbSvg(t) {
    var id = t.id;
    if (id === 'split_wave') {
      return '<svg viewBox="0 0 80 100" width="100%" style="display:block;border-radius:10px">' +
        '<rect width="80" height="100" fill="#008b99"/>' +
        '<polygon points="48,0 80,0 80,100 30,100" fill="#ff7300"/>' +
        '<path d="M0,0 L80,0 L80,16 Q40,24 0,16 Z" fill="#fff"/>' +
        '<rect x="6" y="28" width="31" height="44" rx="5" fill="rgba(255,255,255,.22)" stroke="#fff" stroke-dasharray="3,2"/>' +
        '<rect x="43" y="28" width="31" height="44" rx="5" fill="rgba(255,255,255,.22)" stroke="#fff" stroke-dasharray="3,2"/>' +
        '<circle cx="40" cy="50" r="10" fill="#fff" stroke="#ff7300" stroke-width="2"/>' +
        '<rect x="0" y="90" width="80" height="10" fill="#0f172a"/></svg>';
    }
    var hdr = t.light ? '#0f172a' : '#fff';
    var box = t.light ? '#e2e8f0' : 'rgba(255,255,255,.12)';
    var sl = id === 'cyber_glow' ? '#22d3ee' : t.a;
    return '<svg viewBox="0 0 80 100" width="100%" style="display:block;border-radius:10px">' +
      '<rect width="80" height="100" fill="' + t.bg + '"/>' +
      '<rect x="0" y="0" width="80" height="3" fill="' + t.a + '"/>' +
      '<rect x="18" y="8" width="44" height="5" rx="2" fill="' + hdr + '" opacity=".85"/>' +
      '<rect x="12" y="15" width="56" height="4" rx="2" fill="' + t.a + '"/>' +
      '<rect x="6" y="26" width="31" height="46" rx="5" fill="' + box + '" stroke="' + t.a + '" stroke-width="1.2"/>' +
      '<rect x="43" y="26" width="31" height="46" rx="5" fill="' + box + '" stroke="' + sl + '" stroke-width="1.2"/>' +
      '<circle cx="40" cy="49" r="9" fill="' + t.bg + '" stroke="' + t.a + '" stroke-width="2"/>' +
      '<rect x="8" y="77" width="64" height="9" rx="4" fill="' + t.a + '" opacity=".9"/>' +
      '<rect x="0" y="91" width="80" height="9" fill="' + (t.light ? '#0f172a' : '#050506') + '"/></svg>';
  }

  window.FT_TRANS_TPL = {
    LIST: LIST,
    SIZES: SIZES,
    renderToCanvas: renderToCanvas,
    blob: toBlob,
    thumbSvg: thumbSvg
  };
})();
