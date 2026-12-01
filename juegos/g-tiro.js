/* KINET OS · Disparo con barras (como los juegos de tiros libres): DIRECCIÓN → ALTURA/ÁNGULO → POTENCIA.
   Cada barra se para con un toque; baloncesto usa física real (parábola, aro y tablero). Lo comparten Modo carrera y Duelo online. */
(function () {
  'use strict';
  var raf = 0, cur = null, TWO = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function tri(x) { x = x % 2; if (x < 0) x += 2; return x < 1 ? x : 2 - x; }
  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / .75; }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function stop() { cancelAnimationFrame(raf); raf = 0; if (cur && cur.off) cur.off(); cur = null; }

  /* ───────── definición de las barras por deporte ───────── */
  var STG = {
    futbol: [{ k: 'x', n: 'DIRECCIÓN', inner: [.1, .9], gold: [[.1, .2], [.8, .9]], sp: .78 }, { k: 'y', n: 'ALTURA', inner: [.12, .86], gold: [[.62, .86]], sp: .9, v: 1 }, { k: 'p', n: 'POTENCIA', zone: [.62, .86], sp: 1.02 }],
    baloncesto: [{ k: 'x', n: 'DIRECCIÓN', zone: [.38, .62], sp: .74 }, { k: 'y', n: 'ÁNGULO', zone: [.4, .66], sp: .8, v: 1 }, { k: 'p', n: 'POTENCIA', zone: [.44, .56], sp: .92 }],
    tenis: [{ k: 'x', n: 'DIRECCIÓN', inner: [.1, .9], gold: [[.1, .2], [.8, .9]], sp: .8 }, { k: 'p', n: 'POTENCIA', zone: [.62, .86], sp: 1.02 }],
    falta: [{ k: 'x', n: 'DIRECCIÓN', inner: [.1, .9], gold: [[.1, .2], [.8, .9]], sp: .74 }, { k: 'y', n: 'ALTURA', inner: [.12, .86], gold: [[.62, .86]], sp: .86, v: 1 }, { k: 'e', n: 'EFECTO', gold: [[.06, .24], [.76, .94]], sp: .8 }, { k: 'p', n: 'POTENCIA', zone: [.62, .86], sp: 1.0 }]
  };
  var BTYPE = [{ n: 'Bandeja', D: 3.2, pts: 2, col: 1 }, { n: 'Media distancia', D: 5.2, pts: 2, col: 1 }, { n: 'Triple', D: 7.2, pts: 3, col: 0 }];

  /* ───────── física del baloncesto (medidas reales en metros) ───────── */
  function simB(D, theta, p, L, extra) {
    var G = 9.81, hx = D, hy = 3.05, R = .23, r = .12, x0 = .32, y0 = 2.15, dx = D - x0, dh = hy - y0, c = Math.cos(theta), s = Math.sin(theta);
    var den = 2 * c * c * (dx * Math.tan(theta) - dh), vs = den > 0 ? Math.sqrt(G * dx * dx / den) : 7;
    var v = vs * (1 + (p - .5) * .2) * (1 + (extra || 0)), vx = v * c, vy = v * s, x = x0, y = y0, dt = 1 / 240, made = false, rim = 0, board = 0, prevY = y, bounce = 0, k, path = [{ x: x, y: y }];
    var hw = Math.abs(L) < R ? Math.sqrt(R * R - L * L) : 0, bx = D + R + .2, pts = hw > 0 ? [[hx - hw, hy], [hx + hw, hy]] : [];
    for (k = 0; k < 2600; k++) {
      vy -= G * dt; x += vx * dt; y += vy * dt;
      for (var i = 0; i < pts.length; i++) {
        var q = pts[i], ddx = x - q[0], ddy = y - q[1], d = Math.hypot(ddx, ddy), rr = r + .018;
        if (d < rr && d > 1e-6) { var nx = ddx / d, ny = ddy / d, vn = vx * nx + vy * ny; if (vn < 0) { vx -= 1.6 * vn * nx; vy -= 1.6 * vn * ny; vx *= .93; vy *= .93; rim++; if (rim > 24) { vx += .8; vy += 1.2; } } x = q[0] + nx * rr; y = q[1] + ny * rr; }
      }
      if (x + r > bx && y > 2.85 && y < 3.98 && vx > 0) { vx *= -.55; x = bx - r; board++; }
      if (!made && hw > 0 && prevY >= hy && y < hy && x > hx - hw + .02 && x < hx + hw - .02) made = true;
      if (made && y < hy) { vx += (hx - x) * 9 * dt; vx *= .985; vy = Math.max(vy, -4.5); }
      prevY = y;
      if (y < r) { y = r; vy = -vy * .5; vx *= .8; bounce++; if (bounce > 1) break; }
      if (k % 4 === 0) path.push({ x: x, y: y });
      if (made && y < 2.2) break; if (rim > 60) break; if (x > D + 3.6 || x < -1.5) { if (y < 1.2) break; }
    }
    return { path: path, made: made, rim: rim, board: board, v: v, vs: vs };
  }

  /* ───────── penalti cara a cara: resolución determinista (la usan todos los clientes del duelo) ───────── */
  var KZ = { cx: [.17, .5, .83], cy: [.28, .72] };
  function penalty(u, v, p, kz, sk) {
    var ku = KZ.cx[kz.c], kv = KZ.cy[kz.r], out = 'gol', why = '';
    if (u < -.005 || u > 1.005 || v > 1.005) { out = 'fuera'; why = (u < -.03 || u > 1.03 || v > 1.04) ? '' : 'poste'; }
    else { var rho = (p > .8 ? .85 : p < .3 ? 1.5 : 1) * (sk || 1), du = (u - ku) / (.19 * rho), dv = (v - kv) / (.6 * rho); if (du * du + dv * dv < 1) out = 'parada'; }
    var sc = u < .333 ? 0 : u < .667 ? 1 : 2, sr = v < .5 ? 0 : 1;
    return { out: out, why: why, perfect: out === 'gol' && (u < .14 || u > .86) && v > .45 && p >= .55 && p <= .9, exact: kz.c === sc && kz.r === sr };
  }

  /* ───────── falta con efecto: barrera + curva ───────── */
  var WALL = { t: .42, hw: .15, h: .74 };
  function fkPath(u, v, e, t) { return { xn: .5 + (u - .5) * t + e * .3 * Math.sin(Math.PI * t), h: v * t + 2.2 * t * (1 - t) }; }
  function freekick(u, v, p, e, kz) {
    var w = fkPath(u, v, e, WALL.t);
    if (Math.abs(w.xn - .5) < WALL.hw && w.h < WALL.h) return { out: 'fuera', why: 'barrera', perfect: false, exact: false };
    var r = penalty(u, v, p, kz, 1 - .25 * Math.abs(e)); r.perfect = r.out === 'gol' && Math.abs(e) > .45 && Math.abs(u - .5) > .28 && v > .45; return r;
  }
  /* ───────── baloncesto: el rival se planta a una distancia; si la adivina, el tiro sale contestado ───────── */
  function bball(a, pick) {
    var b = clamp(Math.round(a.b || 0), 0, 2), bt = BTYPE[b], theta = (40 + a.v * 26) * Math.PI / 180, L = (a.u - .5) * 2 * .55, con = pick === b, sgn = hash(a.u * 91 + a.v * 37 + a.p * 53) < .5 ? -1 : 1;
    var sim = simB(bt.D, theta, a.p, L, con ? sgn * .03 : 0), made = sim.made;
    return { out: made ? 'gol' : con ? 'parada' : 'fuera', why: !made && sim.rim ? 'aro' : !made && sim.board ? 'tablero' : '', pts: bt.pts, perfect: made && !sim.rim && !sim.board, exact: false, contested: con, sim: sim, b: b };
  }
  /* ───────── tenis: saque contra resto (3 zonas) ───────── */
  function serve(a, pick) {
    var u = a.u, p = a.p, q = p < .62 ? p / .62 : p <= .86 ? 1 : Math.max(0, 1 - (p - .86) / .14), long = p > .94, net = p < .22;
    if (u < 0 || u > 1 || long || net) return { out: 'fuera', why: long ? 'larga' : net ? 'red' : 'fuera', perfect: false, exact: false };
    var sc = u < .3333 ? 0 : u < .6667 ? 1 : 2, reach = pick === sc || (Math.abs(pick - sc) === 1 && p < .5);
    return { out: reach ? 'parada' : 'gol', why: '', perfect: !reach && q > .9 && (u < .15 || u > .85), exact: pick === sc, sc: sc, q: q };
  }
  function resolve(sp, kind, a, zi) {
    if (sp === 'baloncesto') return bball(a, zi); if (sp === 'tenis') return serve(a, zi);
    var kz = { c: zi % 3, r: Math.floor(zi / 3) }; return kind === 'falta' ? freekick(a.u, a.v, a.p, a.e || 0, kz) : penalty(a.u, a.v, a.p, kz);
  }

  /* ───────── API ───────── */
  function shot(o) {
    stop(); var sp = o.sport, mode = o.mode, host = o.host, col = KG.sports[sp].c, rgb = KG.sports[sp].rgb, rating = o.rating || 75, S, FK = sp === 'futbol' && o.kind === 'falta', stages = mode === 'shoot' ? STG[FK ? 'falta' : sp] : [], done0 = false;
    var btype = sp === 'baloncesto' ? (typeof o.btype === 'number' ? BTYPE[o.btype] : o.btype || BTYPE[(function () { var q = Math.random(); return q < .2 ? 0 : q < .6 ? 1 : 2; })()]) : null;
    var title = mode === 'reveal' ? (o.title || '') : mode === 'pick' ? (o.title || 'Elige tu lanzamiento') : mode === 'shoot' ? (sp === 'futbol' ? (FK ? 'Tu falta' : 'Tu disparo') : sp === 'baloncesto' ? btype.n + ' · ' + btype.pts + ' pts' : 'Tu saque') : (sp === 'futbol' ? 'Defiende el disparo' : 'Contesta el tiro');
    var chips = stages.map(function (s, i) { return '<i data-i="' + i + '"><em>' + (i + 1) + '</em>' + s.n + '</i>'; }).join('');
    var barH = function (s, i) { return '<div class="kt-st" data-i="' + i + '"><span>' + (i + 1) + ' · ' + s.n + '</span><div class="kt-bar">' + segs(s) + '<b class="kt-k"></b></div></div>'; };
    function segs(s) {
      var h = '', P = function (a, b) { return s.v ? 'bottom:' + a * 100 + '%;height:' + (b - a) * 100 + '%' : 'left:' + a * 100 + '%;width:' + (b - a) * 100 + '%'; };
      if (s.inner) h += '<u class="no" style="' + P(0, s.inner[0]) + '"></u><u class="no" style="' + P(s.inner[1], 1) + '"></u>';
      if (s.gold) s.gold.forEach(function (z) { h += '<u class="gd" style="' + P(z[0], z[1]) + '"></u>'; });
      if (s.zone) h += '<u class="ok" style="' + P(s.zone[0], s.zone[1]) + '"></u>'; return h;
    }
    var yS = stages.filter(function (s) { return s.v; })[0], hStages = stages.filter(function (s) { return !s.v; });
    var OPTL = sp === 'baloncesto' ? [['BANDEJA', 'cerca'], ['MEDIA', '2 pts'], ['TRIPLE', '3 pts']] : sp === 'tenis' ? [['IZQUIERDA', ''], ['CENTRO', ''], ['DERECHA', '']] : null;
    var opts = mode === 'pick' && OPTL ? '<div class="kt-opts">' + OPTL.map(function (x, i) { return '<button type="button" data-c="' + i + '"><b>' + x[0] + '</b><small>' + x[1] + '</small></button>'; }).join('') + '</div>' : '';
    var html = '<div class="kt-top"><small class="kg-mono">' + KG.esc(o.label || '') + '</small><b>' + KG.esc(title) + '</b></div>' +
      '<div class="kt-sc"><canvas></canvas>' + (yS ? '<div class="kt-by" data-i="' + stages.indexOf(yS) + '"><span>' + yS.n + '</span><div class="kt-bar v">' + segs(yS) + '<b class="kt-k"></b></div></div>' : '') + '<div class="kt-pop"></div></div>' +
      (mode === 'shoot' ? '<div class="kt-chips">' + chips + '</div><div class="kt-pn">' + hStages.map(function (s) { return barH(s, stages.indexOf(s)); }).join('') + '</div><button type="button" class="kt-go" id="kt-go">PARAR</button>' : mode === 'reveal' ? '' : mode === 'pick' ? '<div class="kt-hint" id="kt-hint"></div>' + opts + '<button type="button" class="kt-go" id="kt-go">' + (sp === 'baloncesto' ? '¡ME PLANTO!' : sp === 'tenis' ? '¡VOY!' : '¡ME LANZO!') + '</button>' : '<div class="kt-hint" id="kt-hint"></div><button type="button" class="kt-go" id="kt-go"' + (sp === 'baloncesto' ? '>SALTAR' : ' style="display:none">OK') + '</button>');
    var root = KG.el('div', 'kt kt-' + sp + ' kt-' + mode + (o.fs ? ' kt-fs' : ''), html); host.appendChild(root);
    var cvs = KG.$('canvas', root), g = cvs.getContext('2d'), sc = KG.$('.kt-sc', root), W = 300, H = 300, DPR = 1, hint = KG.$('#kt-hint', root), pop = KG.$('.kt-pop', root);
    S = { st: 0, vals: [], t: 0, ph: mode === 'shoot' ? 'aim' : 'wait', lockAt: 0, bt0: 0, res: null, fly: null, last: 0, sel: null, bk: null, perfect: false };
    function size() { var r = sc.getBoundingClientRect(); DPR = Math.min(2, devicePixelRatio || 1); W = Math.max(240, r.width); H = Math.max(200, r.height); cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR); g.setTransform(DPR, 0, 0, DPR, 0, 0); }
    size(); var rs = function () { size(); }; window.addEventListener('resize', rs);
    S.off = function () { window.removeEventListener('resize', rs); window.removeEventListener('keydown', kd); root.remove(); };
    cur = S;
    var DIF = clamp(1 + (rating - 72) / 90, .85, 1.35);
    function say(t, c) { pop.textContent = t; pop.style.color = c || '#fff'; pop.classList.remove('on'); void pop.offsetWidth; pop.classList.add('on'); }
    function val(i) { var s = stages[i], x = tri((S.t - S.bt0) * s.sp * DIF + S.ph0); return x; }
    function setMark() {
      KG.$$('.kt-chips i', root).forEach(function (c, i) { c.classList.toggle('act', i === S.st && S.ph === 'aim'); c.classList.toggle('lk', i < S.st); });
      stages.forEach(function (s, i) {
        var els = KG.$$('[data-i="' + i + '"]', root); els.forEach(function (e) { e.classList.toggle('act', i === S.st && S.ph === 'aim'); e.classList.toggle('lk', i < S.st); });
        var k = KG.$('.kt-k', KG.$('.kt-bar', KG.$('.kt-st[data-i="' + i + '"],.kt-by[data-i="' + i + '"]', root)));
        var v = i < S.st ? S.vals[i] : i === S.st && S.ph === 'aim' ? S.cv : null; if (v == null) { k.style.opacity = 0; return; } k.style.opacity = 1; if (s.v) k.style.bottom = v * 100 + '%'; else k.style.left = v * 100 + '%';
      });
    }
    S.ph0 = Math.random() * 2; S.cv = 0;
    function lock() {
      if (S.ph !== 'aim' || S.t - S.lockAt < .18) return; var s = stages[S.st], v = S.cv; S.vals.push(v); S.lockAt = S.t; KG.beep(520 + S.st * 140, .06, 'triangle', .06);
      var tip = ''; if (s.zone) tip = v >= s.zone[0] && v <= s.zone[1] ? '¡EN LA ZONA!' : ''; else if (s.k === 'x') tip = v < s.inner[0] || v > s.inner[1] ? (sp === 'tenis' ? 'Fuera del cuadro' : 'Fuera de la portería') : (v < .2 || v > .8) ? '¡ESCUADRA!' : ''; else if (s.k === 'e') tip = Math.abs(v - .5) > .34 ? '¡CON EFECTO!' : 'Sin efecto';
      if (tip) say(tip, tip.indexOf('Fuera') === 0 ? '#fb7185' : col);
      S.st++; S.bt0 = S.t; S.ph0 = Math.random() * 2; if (S.st >= stages.length) { S.ph = 'cast'; S.castT = S.t; } setMark();
    }
    function kd(e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (e.repeat) return; act(); } }
    window.addEventListener('keydown', kd);
    function act() { if (mode === 'shoot') lock(); else if (mode === 'pick') commit(); else if (sp === 'baloncesto') jump(); }
    var goB = KG.$('#kt-go', root); if (goB) goB.addEventListener('pointerdown', function (e) { e.preventDefault(); act(); });
    function setOpt(c) { S.sel = { c: c, r: 0 }; KG.beep(440, .04, 'triangle', .04); KG.$$('.kt-opts button', root).forEach(function (x) { x.classList.toggle('on', +x.dataset.c === c); }); }
    KG.$$('.kt-opts button', root).forEach(function (b) { b.addEventListener('pointerdown', function (e) { e.preventDefault(); setOpt(+b.dataset.c); }); });
    cvs.addEventListener('pointerdown', function (e) {
      e.preventDefault(); if (mode === 'shoot') { lock(); return; } if (mode === 'reveal') return;
      if (sp === 'baloncesto') { if (mode === 'pick') { var rb = cvs.getBoundingClientRect(), bw = BW(), mx = ((e.clientX - rb.left) * (W / rb.width) - bw.ox) / bw.s, bi = 0, bd = 99; for (var q4 = 0; q4 < 3; q4++) { var dd = Math.abs(mx - (.9 + q4 * 1.3)); if (dd < bd) { bd = dd; bi = q4; } } setOpt(bi); } else jump(); return; }
      if (sp === 'tenis') { if (mode === 'pick') { var rt2 = cvs.getBoundingClientRect(), cx2 = (e.clientX - rt2.left) * (W / rt2.width), bx = S.box ? .5 : 0, xl = TP(bx, .19).x, xr = TP(bx + .5, .19).x; setOpt(clamp(Math.floor((cx2 - xl) / (xr - xl) * 3), 0, 2)); } return; }
      var r = cvs.getBoundingClientRect(), x = (e.clientX - r.left) * (W / r.width), y = (e.clientY - r.top) * (H / r.height), Gq = GL(); if (S.ph === 'done' || S.ph === 'res') return;
      if (x >= Gq.x && x <= Gq.x + Gq.w && y >= Gq.y - 6 && y <= Gq.y + Gq.h + 10) { S.sel = { c: clamp(Math.floor((x - Gq.x) / (Gq.w / 3)), 0, 2), r: y < Gq.y + Gq.h * .5 ? 1 : 0 }; KG.beep(440, .04, 'triangle', .04); }
    });

    /* ═════════ FÚTBOL ═════════ */
    function GL() { var w = Math.min(W * .62, H * 1.08); return { x: (W - w) / 2 - (yS ? 10 : 0), y: H * .14, w: w, h: Math.min(H * .38, w * .42) }; }
    function ballStart() { return { x: GL().x + GL().w / 2, y: H * .86 }; }
    function crowd(top, bot) { for (var r = 0; r < 5; r++) for (var i = 0; i < 46; i++) { var h1 = hash(r * 77 + i), x = (i + (r % 2) * .5) * W / 46, y = top + r * (bot - top) / 5 + Math.sin(S.t * (2 + 9 * (S.cheer || 0)) + h1 * 6.3) * (1.2 + 6 * (S.cheer || 0)); g.fillStyle = ['#e11d48', '#2563eb', '#f1f5f9', '#f59e0b', '#16a34a', '#7c3aed'][Math.floor(h1 * 6)]; g.globalAlpha = .5; g.fillRect(x, y, W / 46 * .75, (bot - top) / 7); } g.globalAlpha = 1; if ((S.cheer || 0) > .25) { g.fillStyle = '#fff'; for (var fq = 0; fq < 3; fq++) if (Math.random() < S.cheer) g.fillRect(Math.random() * W, top + Math.random() * (bot - top), 3, 3); } }
    function person(x, y, h, color, lean, arms, rot) {
      g.save(); g.translate(x, y); g.rotate(rot || 0); g.lineCap = 'round'; g.shadowColor = color; g.shadowBlur = 12; g.strokeStyle = color; g.lineWidth = h * .2; g.beginPath(); g.moveTo(lean * h * .12, -h * .62); g.lineTo(0, -h * .28); g.stroke();
      g.lineWidth = h * .1; g.beginPath(); g.moveTo(0, -h * .28); g.lineTo(-h * .1, 0); g.moveTo(0, -h * .28); g.lineTo(h * .1, 0); g.stroke(); g.shadowBlur = 0; g.fillStyle = '#e0b08c'; g.beginPath(); g.arc(lean * h * .16, -h * .74, h * .1, 0, TWO); g.fill();
      g.strokeStyle = '#e0b08c'; g.lineWidth = h * .075; var a = arms; g.beginPath(); g.moveTo(lean * h * .1, -h * .55); g.lineTo(-h * (.18 + .2 * a), -h * (.5 + .38 * a)); g.moveTo(lean * h * .1, -h * .55); g.lineTo(h * (.18 + .2 * a), -h * (.5 + .38 * a)); g.stroke();
      g.fillStyle = '#f8fafc'; [-1, 1].forEach(function (s2) { g.beginPath(); g.arc(s2 * h * (.18 + .2 * a), -h * (.5 + .38 * a), h * .075, 0, TWO); g.fill(); }); g.restore();
    }
    function fkXY(xn, h, t) { var Gq = GL(), bs = ballStart(), sc = lerp(1.5, 1, t); return { x: Gq.x + Gq.w / 2 + (xn - .5) * Gq.w * sc, y: lerp(bs.y, Gq.y + Gq.h, t) - h * Gq.h * sc, s: sc }; }
    function fkScene() {
      var Gq = GL(), t = WALL.t, sc = lerp(1.5, 1, t), fy = fkXY(.5, 0, t).y, hop = 0, fl = S.fly;
      if (fl && fl.fk) hop = Math.sin(clamp((S.t - fl.t0) / .55, 0, 1) * Math.PI) * Gq.h * .14;
      [-.11, -.055, 0, .055, .11].forEach(function (off) { person(Gq.x + Gq.w / 2 + off * Gq.w * sc, fy - hop, Gq.h * WALL.h * sc * .9, '#fb7185', 0, -.9, 0); });
      if (mode === 'shoot' && S.ph === 'aim' && S.st >= 2) {
        var s0 = stages[0], s1 = stages[1], u = (S.vals[0] - s0.inner[0]) / (s0.inner[1] - s0.inner[0]), v = (S.vals[1] - s1.inner[0]) / (s1.inner[1] - s1.inner[0]), e = S.st === 2 ? (S.cv - .5) * 2 : (S.vals[2] - .5) * 2;
        g.save(); g.strokeStyle = 'rgba(' + rgb + ',.8)'; g.lineWidth = 2.5; g.setLineDash([3, 6]); g.shadowColor = col; g.shadowBlur = 8; g.beginPath();
        for (var i = 0; i <= 22; i++) { var tt = i / 22, pp = fkPath(u, v, e, tt), q = fkXY(pp.xn, pp.h, tt); if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); } g.stroke(); g.restore();
      }
    }
    function netFx(Gq) {
      var f = S.fly, age = S.t - S.rt; g.save(); g.strokeStyle = 'rgba(255,255,255,' + Math.max(0, .55 - age * .5) + ')'; g.lineWidth = 2;
      for (var k = 0; k < 3; k++) { var r = age * Gq.w * .8 - k * 12; if (r > 0) { g.beginPath(); g.arc(f.x1, f.y1, r, 0, TWO); g.stroke(); } }
      g.fillStyle = 'rgba(' + rgb + ',' + Math.max(0, .2 - age * .2) + ')'; g.fillRect(Gq.x, Gq.y, Gq.w, Gq.h); g.restore();
    }
    function drawFut(now) {
      var Gq = GL(), gr = g.createLinearGradient(0, 0, 0, H * .4); gr.addColorStop(0, '#04070d'); gr.addColorStop(1, '#101b2e'); g.fillStyle = gr; g.fillRect(0, 0, W, H); crowd(H * .01, Gq.y - 2); g.fillStyle = 'rgba(2,4,8,.4)'; g.fillRect(0, 0, W, Gq.y);
      gr = g.createLinearGradient(0, Gq.y + Gq.h, 0, H); gr.addColorStop(0, '#0f5e2c'); gr.addColorStop(1, '#083a1c'); g.fillStyle = gr; g.fillRect(0, Gq.y + Gq.h - 2, W, H); for (var i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; g.fillRect(0, Gq.y + Gq.h + i * H * .09, W, H * .09); }
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(W * .06, H * .72); g.lineTo(W * .94, H * .72); g.stroke(); g.beginPath(); g.arc(W / 2, H * .86, 4, 0, TWO); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(Gq.x, Gq.y, Gq.w, Gq.h); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1; for (i = 0; i <= 14; i++) { g.beginPath(); g.moveTo(Gq.x + i * Gq.w / 14, Gq.y); g.lineTo(Gq.x + i * Gq.w / 14, Gq.y + Gq.h); g.stroke(); } for (i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(Gq.x, Gq.y + i * Gq.h / 6); g.lineTo(Gq.x + Gq.w, Gq.y + i * Gq.h / 6); g.stroke(); }
      if ((mode === 'save' || mode === 'pick') && S.ph !== 'res' && S.ph !== 'done') { for (var cc = 0; cc < 3; cc++) for (var rr = 0; rr < 2; rr++) { var on = S.sel && S.sel.c === cc && S.sel.r === (rr ? 0 : 1); var zr = rr ? 0 : 1; void zr; g.fillStyle = on ? 'rgba(' + rgb + ',.34)' : 'rgba(' + rgb + ',.06)'; g.strokeStyle = 'rgba(' + rgb + ',' + (on ? .95 : .35) + ')'; g.lineWidth = on ? 3 : 1.4; g.setLineDash(on ? [] : [5, 6]); var zx = Gq.x + cc * Gq.w / 3 + 3, zy = Gq.y + rr * Gq.h / 2 + 3; g.fillRect(zx, zy, Gq.w / 3 - 6, Gq.h / 2 - 6); g.strokeRect(zx, zy, Gq.w / 3 - 6, Gq.h / 2 - 6); g.setLineDash([]); } }
      g.strokeStyle = '#fff'; g.lineWidth = Math.max(4, Gq.w * .014); g.shadowColor = '#fff'; g.shadowBlur = 10; g.beginPath(); g.moveTo(Gq.x, Gq.y + Gq.h); g.lineTo(Gq.x, Gq.y); g.lineTo(Gq.x + Gq.w, Gq.y); g.lineTo(Gq.x + Gq.w, Gq.y + Gq.h); g.stroke(); g.shadowBlur = 0;
      /* mira */
      if (mode === 'shoot') {
        var ux = S.st > 0 ? S.vals[0] : null, vy = S.st > 1 ? S.vals[1] : null, s0 = stages[0], s1 = stages[1], tx, ty;
        if (ux != null && s0.inner) { tx = Gq.x + ((ux - s0.inner[0]) / (s0.inner[1] - s0.inner[0])) * Gq.w; g.strokeStyle = 'rgba(' + rgb + ',.75)'; g.lineWidth = 2; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(tx, Gq.y - 10); g.lineTo(tx, Gq.y + Gq.h + 8); g.stroke(); g.setLineDash([]); }
        if (ux != null && vy != null) { ty = Gq.y + Gq.h - ((vy - s1.inner[0]) / (s1.inner[1] - s1.inner[0])) * Gq.h; reticle(tx, ty, col); }
      }
      if (FK) fkScene();
      if (S.res && S.res.out === 'gol' && S.ph === 'res' && S.fly) netFx(Gq);
      /* portero / tirador */
      var kx = Gq.x + Gq.w / 2, ky = Gq.y + Gq.h, kh = Gq.h * 1.02, rot = 0, arms = .3, lean = 0, kcol = mode === 'shoot' ? '#fb7185' : col;
      if (S.keeper) { var u = clamp((S.t - S.keeper.t0) / .38, 0, 1), e = 1 - Math.pow(1 - u, 3); kx = lerp(kx, S.keeper.x, e); ky = lerp(ky, S.keeper.y + kh * .35, e); rot = (S.keeper.x - Gq.x - Gq.w / 2) / Gq.w * 1.9 * e; arms = .4 + .6 * e; lean = (S.keeper.x - Gq.x - Gq.w / 2) / Gq.w * e; }
      else if (mode === 'shoot') { kx += Math.sin(S.t * 2.2) * Gq.w * .018; arms = .3 + .1 * Math.sin(S.t * 5); }
      person(kx, ky, kh, kcol, lean, arms, rot);
      var bs = ballStart(), bp = { x: bs.x, y: bs.y, r: Math.max(8, W * .02) };
      if (mode === 'save' || mode === 'pick') { var run = S.ph === 'wait' ? Math.min(1, S.t / 1.0) : 1; person(bs.x + (S.tell || 0) * 26 * run, H * .9, Gq.h * .62, '#fb7185', (S.tell || 0) * run, .1, 0); bp.x = bs.x; bp.y = bs.y - 4; }
      if (S.fly) { var f = S.fly, u2 = clamp((S.t - f.t0) / f.T, 0, 1), e2 = u2 * u2 * (3 - 2 * u2) * .35 + u2 * .65; if (f.fk) { var tt = u2 * (f.tmax || 1), pp = fkPath(f.u, f.v, f.e, tt), q3 = fkXY(pp.xn, pp.h, tt); bp.x = q3.x; bp.y = q3.y; bp.r *= lerp(1, .55, tt); } else { bp.x = lerp(f.x0, f.x1, e2); bp.y = lerp(f.y0, f.y1, e2) - Math.sin(Math.PI * e2) * H * .05; bp.r *= 1 - .5 * e2; } if (u2 >= 1 && S.ph === 'fly') settle(); if (S.res && S.res.out === 'parada' && S.ph === 'res') { bp.x = f.x1 + (S.res.dx || 0) * (S.t - S.rt) * 60; bp.y = f.y1 + (S.t - S.rt) * 70; } if (S.res && S.res.why === 'barrera' && S.ph === 'res') { bp.y += (S.t - S.rt) * 90; bp.x += (S.t - S.rt) * 46 * (f.u < .5 ? 1 : -1); } }
      ball(bp.x, bp.y, bp.r);
    }
    function reticle(x, y, c) { g.save(); g.strokeStyle = c; g.shadowColor = c; g.shadowBlur = 12; g.lineWidth = 2.5; var r = 11 + Math.sin(S.t * 8) * 1.5; g.beginPath(); g.arc(x, y, r, 0, TWO); g.moveTo(x - r - 7, y); g.lineTo(x - 4, y); g.moveTo(x + 4, y); g.lineTo(x + r + 7, y); g.moveTo(x, y - r - 7); g.lineTo(x, y - 4); g.moveTo(x, y + 4); g.lineTo(x, y + r + 7); g.stroke(); g.restore(); }
    function ball(x, y, r) {
      var bc = sp === 'futbol' ? '#f8fafc' : sp === 'baloncesto' ? '#f97316' : '#d9f24b'; S.trail = S.trail || []; if (S.ph === 'fly') { S.trail.push([x, y, r]); if (S.trail.length > 16) S.trail.shift(); } else if (S.trail.length) S.trail.shift();
      for (var ti = 0; ti < S.trail.length; ti++) { var tp0 = S.trail[ti]; g.globalAlpha = ti / S.trail.length * .32; g.fillStyle = bc; g.beginPath(); g.arc(tp0[0], tp0[1], tp0[2] * (.35 + .6 * ti / S.trail.length), 0, TWO); g.fill(); } g.globalAlpha = 1;
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y + r * 1.5, r * 1.1, r * .35, 0, 0, TWO); g.fill(); g.save(); g.shadowColor = bc; g.shadowBlur = 14; g.fillStyle = bc; g.beginPath(); g.arc(x, y, r, 0, TWO); g.fill(); g.restore();
      g.strokeStyle = sp === 'baloncesto' ? '#5a2a08' : sp === 'futbol' ? '#0b1018' : '#fff'; g.lineWidth = Math.max(1, r * .14); g.beginPath(); g.arc(x, y, r, 0, TWO); if (sp === 'baloncesto') { g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); } else if (sp === 'futbol') { g.moveTo(x - r * .3, y - r * .3); g.lineTo(x + r * .3, y - r * .3); g.lineTo(x + r * .4, y + r * .25); g.lineTo(x, y + r * .5); g.lineTo(x - r * .4, y + r * .25); g.closePath(); } g.stroke();
    }
    /* disparo de fútbol */
    function castFut() {
      var s0 = stages[0], s1 = stages[1], Gq = GL(), p = S.vals[2], ux = (S.vals[0] - s0.inner[0]) / (s0.inner[1] - s0.inner[0]), vy = (S.vals[1] - s1.inner[0]) / (s1.inner[1] - s1.inner[0]);
      var zs = stages[2].zone, q = p < zs[0] ? p / zs[0] : p <= zs[1] ? 1 : Math.max(0, 1 - (p - zs[1]) / (1 - zs[1])), sg = (1 - q) * .18;
      var u = ux + gauss() * sg, v = vy + gauss() * sg * .7; if (p > .93) v += (p - .93) * 3; if (p < .3) v -= .12;
      var pRead = clamp(.18 + (rating - 70) / 220, .1, .42), kz, ku, kv;
      if (Math.random() < pRead) { ku = clamp(u + gauss() * .05, .1, .9); kv = clamp(v + gauss() * .06, .15, .85); } else { var cs = [.18, .5, .82], pr = Math.random(); ku = cs[pr < .38 ? 0 : pr < .62 ? 1 : 2]; kv = Math.random() < .65 ? .28 : .7; }
      void kz;
      var rho = (.14 + (rating - 75) / 520) * (p > .78 ? .9 : 1) * (p < .3 ? 1.6 : 1); if (Math.abs(u - .5) > .38 && v > .72) rho *= .62;
      var out = 'gol', why = ''; if (u < -.005 || u > 1.005 || v > 1.005) { out = 'fuera'; why = (u < -.03 || u > 1.03 || v > 1.04) ? '' : 'poste'; } else if (Math.hypot((u - ku) * 1, (v - kv) * 1.25) < rho) out = 'parada';
      S.perfect = out === 'gol' && q > .9 && (u < .16 || u > .84) && v > .45;
      var tx = Gq.x + u * Gq.w, ty = Gq.y + Gq.h - v * Gq.h, bs = ballStart(); S.fly = { x0: bs.x, y0: bs.y, x1: tx, y1: ty, t0: S.t, T: lerp(.62, .34, clamp(p, 0, 1)) }; S.keeper = { x: Gq.x + ku * Gq.w, y: Gq.y + Gq.h - kv * Gq.h, t0: S.t + .06 };
      S.res = { out: out, why: why, col: 1, u: u, v: v, p: p, perfect: S.perfect, dx: (ku - u) * 2 }; S.ph = 'fly';
    }
    /* duelo: el tirador fija su disparo y lo entrega sin resolver */
    function deferred() {
      var aim;
      if (sp === 'baloncesto') aim = { u: S.vals[0], v: S.vals[1], p: S.vals[2], b: BTYPE.indexOf(btype) };
      else if (sp === 'tenis') { var q0 = stages[0], pT = S.vals[1], zT = stages[1].zone, qT = pT < zT[0] ? pT / zT[0] : pT <= zT[1] ? 1 : Math.max(0, 1 - (pT - zT[1]) / (1 - zT[1])); aim = { u: (S.vals[0] - q0.inner[0]) / (q0.inner[1] - q0.inner[0]) + gauss() * (1 - qT) * .14, v: 0, p: pT }; }
      else {
        var s0 = stages[0], s1 = stages[1], p = S.vals[stages.length - 1], ux = (S.vals[0] - s0.inner[0]) / (s0.inner[1] - s0.inner[0]), vy = (S.vals[1] - s1.inner[0]) / (s1.inner[1] - s1.inner[0]), zs = stages[stages.length - 1].zone;
        var q = p < zs[0] ? p / zs[0] : p <= zs[1] ? 1 : Math.max(0, 1 - (p - zs[1]) / (1 - zs[1])), sg = (1 - q) * .18, u = ux + gauss() * sg, v = vy + gauss() * sg * .7; if (p > .93) v += (p - .93) * 3; if (p < .3) v -= .12;
        aim = { u: u, v: v, p: p, e: FK ? (S.vals[2] - .5) * 2 : 0 };
      }
      Object.keys(aim).forEach(function (k) { aim[k] = +aim[k].toFixed(3); });
      S.ph = 'sent'; say('¡DISPARADO!', col); KG.beep(300, .15, 'sawtooth', .05); done0 = true; setTimeout(function () { root.classList.add('out'); setTimeout(function () { var cb = o.done; stop(); if (cb) cb({ aim: aim }); }, 220); }, 450);
    }
    function commit() {
      if (done0) return; done0 = true; var sel = S.sel || { c: Math.floor(Math.random() * 3), r: sp === 'futbol' ? Math.floor(Math.random() * 2) : 0 }; KG.beep(420, .08, 'triangle', .05); root.classList.add('out'); setTimeout(function () { var cb = o.done; stop(); if (cb) cb({ c: sel.c, r: sel.r }); }, 220);
    }
    function setupReveal() {
      var sh = o.shot, zi = o.zi != null ? o.zi : (o.kz.c + 3 * o.kz.r), r = resolve(sp, o.kind, sh, zi);
      if (sp === 'baloncesto') {
        btype = BTYPE[r.b]; S.D = btype.D; S.sim = r.sim; S.dx = .9 + zi * 1.3;
        S.res = { out: r.out, col: btype.col, why: r.why, perfect: r.perfect, swish: r.perfect, contested: r.contested, p: sh.p }; S.ph = 'wait'; return;
      }
      if (sp === 'tenis') {
        S.box = o.box || 0; var bx0 = S.box ? .5 : 0, bx1 = S.box ? 1 : .5, long = r.why === 'larga', net = r.why === 'red', tp = TP(lerp(bx0, bx1, clamp(sh.u, -.15, 1.15)), long ? -.05 : net ? .55 : .17), pl = TP(.5 + (S.box ? .18 : -.18), 1);
        S.fly = { x0: pl.x, y0: pl.y - 30, x1: tp.x, y1: tp.y, t0: S.t + .7, T: lerp(.9, .5, clamp(sh.p, 0, 1)) }; S.res = { out: r.out, why: r.why, perfect: r.perfect, ace: r.perfect, reach: r.out === 'parada', col: 1 }; S.ph = 'fly'; return;
      }
      var Gq = GL(), kz = { c: zi % 3, r: Math.floor(zi / 3) }, ku = KZ.cx[kz.c], kv = KZ.cy[kz.r], bs = ballStart();
      if (FK) { var fx = fkXY(sh.u, sh.v, 1); S.fly = { fk: 1, u: sh.u, v: sh.v, e: sh.e || 0, x0: bs.x, y0: bs.y, x1: fx.x, y1: fx.y, t0: S.t + .85, T: lerp(1.1, .75, clamp(sh.p, 0, 1)) * (r.why === 'barrera' ? .5 : 1), tmax: r.why === 'barrera' ? WALL.t : 1 }; S.keeper = { x: Gq.x + ku * Gq.w, y: Gq.y + Gq.h - kv * Gq.h, t0: S.t + .95 }; }
      else { S.fly = { x0: bs.x, y0: bs.y, x1: Gq.x + sh.u * Gq.w, y1: Gq.y + Gq.h - sh.v * Gq.h, t0: S.t + .7, T: lerp(.62, .34, clamp(sh.p, 0, 1)) }; S.keeper = { x: Gq.x + ku * Gq.w, y: Gq.y + Gq.h - kv * Gq.h, t0: S.t + .76 }; }
      S.res = { out: r.out, why: r.why, col: 1, perfect: r.perfect, exact: r.exact, dx: (ku - sh.u) * 2 }; S.ph = 'fly';
    }
    /* parar el disparo rival */
    function launchFut() {
      var Gq = GL(), tcol = Math.floor(Math.random() * 3), trow = Math.random() < .4 ? 1 : 0, off = Math.random() < .13, honest = Math.random() < .6; S.tell = honest ? tcol - 1 : [-1, 0, 1][Math.floor(Math.random() * 3)];
      S.tt = { c: tcol, r: trow, off: off }; S.ph = 'wait'; S.t = 0; hint.textContent = 'Toca una zona de la portería: ¡lee al tirador!'; S.sel = null;
    }
    function resolveFutSave() {
      var Gq = GL(), tg = S.tt, my = S.sel || { c: 1, r: 0 }, out, p = 0;
      if (tg.off) out = 'fuera'; else { if (my.c === tg.c) p = .82 + (rating - 75) / 260 - (tg.r === 1 ? .16 : 0) - (my.r === tg.r ? 0 : .26); else if (Math.abs(my.c - tg.c) === 1 && my.c === 1) p = .1 + (rating - 70) / 400; out = Math.random() < clamp(p, 0, .93) ? 'parada' : 'gol'; }
      var u = [.17, .5, .83][tg.c] + (Math.random() - .5) * .1, v = tg.r ? .72 : .28, bs = ballStart(); if (tg.off) { u = Math.random() < .5 ? -.08 : 1.08; v = .5; }
      S.fly = { x0: bs.x, y0: bs.y - 4, x1: Gq.x + u * Gq.w, y1: Gq.y + Gq.h - v * Gq.h, t0: S.t, T: .55 }; var ku = [.17, .5, .83][my.c], kv = my.r ? .72 : .28;
      S.keeper = { x: Gq.x + ku * Gq.w, y: Gq.y + Gq.h - kv * Gq.h, t0: S.t + .1 }; S.res = { out: out, col: 1, dx: (ku - u) * 2 }; S.ph = 'fly'; hint.textContent = '';
    }

    /* ═════════ BALONCESTO ═════════ */
    function BW() { var D = S.D, s = Math.min(W * .86 / (D + 2.5), H * .74 / 6.1); return { s: s, ox: W * .07 + s * .6, gy: H * .88 }; }
    function w2c(x, y) { var b = BW(); return { x: b.ox + x * b.s, y: b.gy - y * b.s }; }
    S.D = btype ? btype.D : 5;
    function drawBask(now) {
      var b = BW(), D = S.D, i, gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#04070d'); gr.addColorStop(1, '#101b2e'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      for (var r = 0; r < 5; r++) for (i = 0; i < 40; i++) { var h1 = hash(r * 51 + i), x = (i + (r % 2) * .5) * W / 40, y = H * .03 + r * H * .05 + Math.sin(S.t * (2 + 9 * (S.cheer || 0)) + h1 * 6.3) * (1.2 + 6 * (S.cheer || 0)); g.fillStyle = ['#e11d48', '#2563eb', '#f1f5f9', '#f59e0b', '#16a34a', '#7c3aed'][Math.floor(h1 * 6)]; g.globalAlpha = .45; g.fillRect(x, y, W / 40 * .75, H * .035); } g.globalAlpha = 1;
      gr = g.createLinearGradient(0, b.gy, 0, H); gr.addColorStop(0, '#b27234'); gr.addColorStop(1, '#6e3e15'); g.fillStyle = gr; g.fillRect(0, b.gy, W, H - b.gy); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, b.gy); g.lineTo(W, b.gy); g.stroke();
      var fl = w2c(D - 4.6, 0); g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(fl.x, b.gy); g.lineTo(fl.x, b.gy + 8); g.stroke();
      /* canasta */
      var pole = w2c(D + .23 + .5, 0), bt = w2c(D + .43, 3.98), bb = w2c(D + .43, 2.85), rimL = w2c(D - .23, 3.05), rimR = w2c(D + .23, 3.05);
      g.strokeStyle = '#4b5563'; g.lineWidth = 6; g.beginPath(); g.moveTo(pole.x, b.gy); g.lineTo(pole.x, bt.y + 10); g.lineTo(bt.x + 2, bt.y + 10); g.stroke();
      g.fillStyle = 'rgba(210,230,255,.2)'; g.strokeStyle = '#cbd5e1'; g.lineWidth = 3; g.fillRect(bt.x - 4, bt.y, 8, bb.y - bt.y); g.strokeRect(bt.x - 4, bt.y, 8, bb.y - bt.y);
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.2; for (i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(rimL.x + (rimR.x - rimL.x) * i / 6, rimL.y); g.lineTo(rimL.x + (rimR.x - rimL.x) * (.2 + .6 * i / 6), rimL.y + b.s * .45); g.stroke(); }
      g.strokeStyle = '#f97316'; g.shadowColor = '#f97316'; g.shadowBlur = 10; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(rimL.x, rimL.y); g.lineTo(rimR.x, rimR.y); g.stroke(); g.shadowBlur = 0;
      /* jugador */
      var rel = S.ph === 'fly' || S.ph === 'res', pose = rel ? 1 : S.ph === 'cast' ? .6 : .2, px = w2c(0, 0), ph = b.s * 1.95, crouch = S.ph === 'cast' ? .08 : 0;
      g.save(); g.lineCap = 'round'; g.strokeStyle = mode === 'shoot' ? col : '#fb7185'; g.shadowColor = g.strokeStyle; g.shadowBlur = 12; g.lineWidth = ph * .17; g.beginPath(); g.moveTo(px.x, px.y - ph * (.34 - crouch)); g.lineTo(px.x + ph * .03, px.y - ph * (.72 - crouch)); g.stroke(); g.lineWidth = ph * .09; g.beginPath(); g.moveTo(px.x, px.y - ph * (.34 - crouch)); g.lineTo(px.x - ph * .08, px.y); g.moveTo(px.x, px.y - ph * (.34 - crouch)); g.lineTo(px.x + ph * .1, px.y); g.stroke(); g.shadowBlur = 0;
      g.fillStyle = '#e0b08c'; g.beginPath(); g.arc(px.x + ph * .05, px.y - ph * (.83 - crouch), ph * .085, 0, TWO); g.fill(); g.strokeStyle = '#e0b08c'; g.lineWidth = ph * .06; g.beginPath(); g.moveTo(px.x + ph * .03, px.y - ph * (.66 - crouch)); g.lineTo(px.x + ph * (.14 + .12 * pose), px.y - ph * (.62 + .3 * pose - crouch)); g.stroke(); g.restore();
      /* trayectoria */
      var bp = w2c(.32, 2.15), br = Math.max(7, b.s * .12);
      if (S.ph === 'fly') { var path = S.sim.path, idx = Math.min(path.length - 1, Math.floor((S.t - S.f0) / .0167 * (mode === 'reveal' ? .95 : .6))), pp = path[idx]; bp = w2c(pp.x, pp.y); for (var k = Math.max(0, idx - 14); k < idx; k += 2) { var q2 = w2c(path[k].x, path[k].y); g.fillStyle = 'rgba(249,115,22,' + (.04 + (k - idx + 14) / 14 * .22) + ')'; g.beginPath(); g.arc(q2.x, q2.y, br * .6, 0, TWO); g.fill(); } if (idx >= path.length - 1) settle(); }
      else if (S.ph === 'res') { var pe = S.sim.path[S.sim.path.length - 1]; bp = w2c(pe.x, pe.y); }
      ball(bp.x, bp.y, br);
      if (mode === 'save') drawContest(b); else if (mode === 'pick' || mode === 'reveal') drawDefender(b);
    }
    function drawDefender(b) {
      var tx = .9 + (mode === 'pick' ? (S.sel ? S.sel.c : 1) : o.zi) * 1.3, j = 0, i;
      if (mode === 'pick') {
        S.dx = S.dx == null ? 2.2 : S.dx + (tx - S.dx) * .14;
        for (i = 0; i < 3; i++) { var m = w2c(.9 + i * 1.3, 0), on = S.sel && S.sel.c === i; g.fillStyle = 'rgba(' + rgb + ',' + (on ? .35 : .1) + ')'; g.strokeStyle = 'rgba(' + rgb + ',' + (on ? .95 : .4) + ')'; g.lineWidth = on ? 3 : 1.2; g.beginPath(); g.ellipse(m.x, m.y + 4, b.s * .5, b.s * .15, 0, 0, TWO); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '700 ' + Math.max(9, b.s * .2) + 'px Inter,sans-serif'; g.textAlign = 'center'; g.fillText(['BANDEJA', 'MEDIA', 'TRIPLE'][i], m.x, m.y + b.s * .5); }
      } else { S.dx = tx; if (S.res && S.res.contested && S.ph === 'fly') j = Math.sin(clamp((S.t - S.f0) / .7, 0, 1) * Math.PI); }
      var jx = w2c(S.dx, 0); person(jx.x, jx.y - j * b.s * .55, b.s * 2.1, col, -.3, .2 + j * .8, 0);
    }
    function castBask() {
      var yS2 = stages[1], theta = (40 + S.vals[1] * 26) * Math.PI / 180, L = (S.vals[0] - .5) * 2 * .55, p = S.vals[2], noise = .004 + Math.max(0, rating - 65) / 3500;
      S.sim = simB(S.D, theta, p, L, gauss() * noise); void yS2; var m = S.sim.made;
      var okx = Math.abs(S.vals[0] - .5) < .12, oky = S.vals[1] >= stages[1].zone[0] && S.vals[1] <= stages[1].zone[1], okp = Math.abs(p - .5) < .05; S.perfect = m && okx && oky && okp;
      S.res = { out: m ? 'gol' : 'fuera', col: btype.col, why: !m && S.sim.rim ? 'aro' : !m && S.sim.board ? 'tablero' : '', perfect: S.perfect, swish: m && !S.sim.rim && !S.sim.board, p: p }; S.ph = 'fly'; S.f0 = S.t;
    }
    /* contestar el tiro rival (timing de salto) */
    function startContest() {
      S.D = [3.2, 5.2, 7.2][Math.floor(Math.random() * 3)]; btype = BTYPE[S.D === 3.2 ? 0 : S.D === 5.2 ? 1 : 2]; S.rel = 1.15 + Math.random() * .35; S.ph = 'wait'; S.t = 0; S.jump = null; hint.textContent = 'Pulsa SALTAR justo cuando el aro de luz se cierre sobre el tirador';
    }
    function jump() { if (S.ph !== 'wait' || S.jump != null) return; S.jump = S.t; KG.beep(380, .06, 'triangle', .05); }
    function releaseOpp() {
      var q = S.jump == null ? 0 : clamp(1 - Math.abs(S.jump + .22 - S.rel) / .3, 0, 1), blocked = q > .72 && Math.random() < .58, made = Math.random() < clamp(.52 - (rating - 75) / 220, .28, .62);
      var p = .5 + (made ? gauss() * .05 : (Math.random() < .5 ? -1 : 1) * (.09 + Math.random() * .1)) * (1 + q * .8); var th = (50 + gauss() * 3) * Math.PI / 180, L = (made ? .02 : .12) * gauss();
      S.sim = simB(S.D, th, p, L, 0); if (blocked) { S.sim = simB(S.D, th, .2, 0, 0); S.sim.made = false; S.blocked = true; }
      S.res = { out: blocked ? 'parada' : S.sim.made ? 'gol' : 'fuera', col: btype.col, q: q }; S.ph = 'fly'; S.f0 = S.t; hint.textContent = '';
    }
    function drawContest(b) {
      if (S.ph === 'wait') { var u = clamp(S.t / S.rel, 0, 1), rr = (1 - u) * b.s * 1.8 + b.s * .35, c0 = w2c(0, 1.2); g.strokeStyle = u > .8 ? '#fff' : 'rgba(' + rgb + ',.9)'; g.lineWidth = 3; g.shadowColor = col; g.shadowBlur = 12; g.beginPath(); g.arc(c0.x, c0.y, rr, 0, TWO); g.stroke(); g.setLineDash([4, 5]); g.beginPath(); g.arc(c0.x, c0.y, b.s * .35, 0, TWO); g.stroke(); g.setLineDash([]); g.shadowBlur = 0; if (S.t >= S.rel) releaseOpp(); }
      var j = S.jump == null ? 0 : clamp(1 - Math.abs(S.t - S.jump - .22) / .3, 0, 1), jx = w2c(.9, 0); person(jx.x, jx.y - j * b.s * .5, b.s * 2.1, col, -.3, .25 + j * .75, 0);
    }

    /* ═════════ TENIS (saque) ═════════ */
    function TP(u, z) { var top = H * .22, bot = H * .86, wn = W * .26, wf = W * .76, y = lerp(top, bot, z), w = lerp(wn, wf, z); return { x: W / 2 + (u - .5) * w, y: y }; }
    function drawTen(now) {
      var gr = g.createLinearGradient(0, 0, 0, H * .3); gr.addColorStop(0, '#04070d'); gr.addColorStop(1, '#101d33'); g.fillStyle = gr; g.fillRect(0, 0, W, H); crowd(H * .02, H * .2); g.fillStyle = '#12402b'; g.fillRect(0, H * .22, W, H);
      var a = TP(0, 0), b2 = TP(1, 0), c = TP(1, 1), d = TP(0, 1); g.fillStyle = '#1f62ad'; g.beginPath(); g.moveTo(a.x - 40, a.y); g.lineTo(b2.x + 40, b2.y); g.lineTo(c.x + 60, c.y); g.lineTo(d.x - 60, d.y); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; function ln(u1, z1, u2, z2) { var p1 = TP(u1, z1), p2 = TP(u2, z2); g.beginPath(); g.moveTo(p1.x, p1.y); g.lineTo(p2.x, p2.y); g.stroke(); } ln(0, 0, 1, 0); ln(1, 0, 1, 1); ln(1, 1, 0, 1); ln(0, 1, 0, 0); ln(0, .36, 1, .36); ln(.5, 0, .5, .36); ln(0, .62, 1, .62);
      var box = S.box || 0, bx0 = box ? .5 : 0, bx1 = box ? 1 : .5, t1 = TP(bx0, 0), t2 = TP(bx1, 0), t3 = TP(bx1, .36), t4 = TP(bx0, .36); g.fillStyle = 'rgba(' + rgb + ',.18)'; g.beginPath(); g.moveTo(t1.x, t1.y); g.lineTo(t2.x, t2.y); g.lineTo(t3.x, t3.y); g.lineTo(t4.x, t4.y); g.closePath(); g.fill(); g.strokeStyle = 'rgba(' + rgb + ',.9)'; g.lineWidth = 2.5; g.stroke();
      var n1 = TP(-.05, .62), n2 = TP(1.05, .62); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(n1.x, n1.y - 14); g.lineTo(n2.x, n2.y - 14); g.stroke(); g.fillStyle = 'rgba(235,242,255,.12)'; g.fillRect(n1.x, n1.y - 14, n2.x - n1.x, 14);
      if (S.st > 0) { var xv = S.vals[0], u = (xv - stages[0].inner[0]) / (stages[0].inner[1] - stages[0].inner[0]), tp = TP(lerp(bx0, bx1, u), .17); reticle(tp.x, tp.y, col); }
      if (mode === 'pick') for (var c3 = 0; c3 < 3; c3++) { var a0 = lerp(bx0, bx1, c3 / 3), a1 = lerp(bx0, bx1, (c3 + 1) / 3), z1 = TP(a0, 0), z2 = TP(a1, 0), z3 = TP(a1, .36), z4 = TP(a0, .36), on2 = S.sel && S.sel.c === c3; g.fillStyle = 'rgba(' + rgb + ',' + (on2 ? .38 : .08) + ')'; g.beginPath(); g.moveTo(z1.x, z1.y); g.lineTo(z2.x, z2.y); g.lineTo(z3.x, z3.y); g.lineTo(z4.x, z4.y); g.closePath(); g.fill(); g.strokeStyle = 'rgba(' + rgb + ',' + (on2 ? .95 : .4) + ')'; g.lineWidth = on2 ? 3 : 1.2; g.setLineDash(on2 ? [] : [5, 6]); g.stroke(); g.setLineDash([]); }
      var op = TP(.5 + (box ? -.12 : .12), .02), opx = op.x, swing = .1;
      if (mode === 'pick') { if (S.sel) { var tgt = TP(lerp(bx0, bx1, (S.sel.c + .5) / 3), .02).x; S.ox = (S.ox == null ? op.x : S.ox) + (tgt - (S.ox == null ? op.x : S.ox)) * .14; opx = S.ox; } }
      else if (mode === 'reveal' && S.fly && S.res) { var rt = clamp((S.t - S.fly.t0 + .25) / S.fly.T, 0, 1), tg2 = TP(lerp(bx0, bx1, (o.zi + .5) / 3), .02).x; opx = lerp(op.x, tg2, rt * rt * (3 - 2 * rt)); if (S.res.reach && rt >= 1) swing = .9; }
      person(opx, op.y + 26, H * .2, mode === 'pick' ? col : '#fb7185', 0, swing, 0);
      var pl = TP(.5 + (box ? .18 : -.18), 1.0), bs = { x: pl.x, y: pl.y - 6 }, bp = { x: bs.x, y: bs.y, r: Math.max(5, W * .013) };
      person(pl.x, pl.y + 18, H * .3, mode === 'pick' ? '#fb7185' : col, 0, S.ph === 'cast' || (S.ph === 'fly' && mode === 'reveal') ? .8 : .15, 0); bp.y = pl.y - H * (S.ph === 'cast' ? .22 : .05) - (S.ph === 'cast' ? Math.sin(Math.min(1, (S.t - S.castT) * 2) * Math.PI) * H * .06 : 0);
      if (S.fly) { var f = S.fly, u3 = clamp((S.t - f.t0) / f.T, 0, 1); bp.x = lerp(f.x0, f.x1, u3); bp.y = lerp(f.y0, f.y1, u3) - Math.sin(Math.PI * u3) * H * .16; bp.r *= 1 - .35 * u3; if (u3 >= 1 && S.ph === 'fly') settle(); if (S.ph === 'res' && S.res && S.res.reach) { var rr2 = clamp((S.t - S.rt) / .6, 0, 1); bp.x = lerp(f.x1, f.x0, rr2); bp.y = lerp(f.y1, f.y0, rr2) - Math.sin(Math.PI * rr2) * H * .14; bp.r = Math.max(5, W * .013) * (.65 + .35 * rr2); } }
      ball(bp.x, bp.y, bp.r);
    }
    function castTen() {
      var s0 = stages[0], p = S.vals[1], zs = stages[1].zone, q = p < zs[0] ? p / zs[0] : p <= zs[1] ? 1 : Math.max(0, 1 - (p - zs[1]) / (1 - zs[1])), u = (S.vals[0] - s0.inner[0]) / (s0.inner[1] - s0.inner[0]) + gauss() * (1 - q) * .14, long = p > .94, net = p < .22;
      var ok = u >= 0 && u <= 1 && !long && !net, ace = ok && q > .9 && (u < .15 || u > .85), box = S.box || 0, bx0 = box ? .5 : 0, bx1 = box ? 1 : .5, tp = TP(lerp(bx0, bx1, clamp(u, -.15, 1.15)), long ? -.05 : net ? .55 : .17), pl = TP(.5 + (box ? .18 : -.18), 1);
      S.fly = { x0: pl.x, y0: pl.y - 30, x1: tp.x, y1: tp.y, t0: S.t, T: lerp(.9, .5, clamp(p, 0, 1)) }; S.res = { out: ok ? 'gol' : 'fuera', ace: ace, q: q, fault: !ok, why: long ? 'larga' : net ? 'red' : !ok ? 'fuera' : '', perfect: ace, col: 1 }; S.ph = 'fly';
    }

    /* ═════════ bucle y desenlace ═════════ */
    function cast() { S.ph = 'cast'; }
    function settle() {
      if (S.ph === 'res') return; S.ph = 'res'; S.rt = S.t; var r = S.res, txt, c2; S.cheer = r.out === 'fuera' ? .4 : 1; S.fx = { t: S.t, mag: r.out === 'gol' ? (r.perfect ? 1.7 : 1.1) : r.out === 'parada' ? 1.3 : .4, c: r.out === 'gol' ? rgb : r.out === 'parada' ? '251,191,36' : '' };
      if (sp === 'futbol') txt = r.out === 'gol' ? (r.perfect ? (FK ? '¡GOLAZO!' : '¡ESCUADRA!') : '¡GOL!') : r.out === 'parada' ? '¡PARADA!' : r.why === 'barrera' ? '¡BARRERA!' : r.why === 'poste' ? '¡AL POSTE!' : '¡FUERA!';
      else if (sp === 'baloncesto') txt = r.out === 'gol' ? (r.swish ? '¡LIMPIA!' : btype.pts === 3 ? '¡TRIPLE!' : '¡CANASTA!') : r.out === 'parada' ? '¡TAPÓN!' : r.why === 'aro' ? '¡AL ARO!' : r.why === 'tablero' ? '¡TABLERO!' : '¡FALLO!';
      else txt = mode === 'reveal' ? (r.out === 'gol' ? (r.perfect ? '¡ACE!' : '¡SAQUE GANADOR!') : r.out === 'parada' ? '¡BUEN RESTO!' : r.why === 'red' ? '¡A LA RED!' : '¡FALTA!') : r.ace ? '¡ACE!' : r.out === 'gol' ? '¡SAQUE DENTRO!' : r.why === 'red' ? '¡A LA RED!' : '¡FALTA!';
      c2 = (mode === 'shoot' || mode === 'reveal') ? (r.out === 'gol' ? col : '#fbbf24') : (r.out === 'gol' ? '#fb7185' : col); say(txt, c2); if (r.out === 'gol' && (mode === 'shoot' || mode === 'reveal')) { KG.sfx.ok(); } else if (mode === 'save' && r.out === 'parada') KG.sfx.ok(); else KG.sfx.bad();
      if (r.perfect || (mode === 'save' && r.out === 'parada') || (mode === 'reveal' && r.out !== 'fuera')) { var bb = pop.getBoundingClientRect(); KG.burst(bb.left + bb.width / 2, bb.top + 10, col, 22); }
      setTimeout(function () { if (done0) return; done0 = true; root.classList.add('out'); setTimeout(function () { var cb = o.done; stop(); if (cb) cb(r); }, 220); }, mode === 'reveal' ? 1900 : 1250);
    }
    function frame(now) {
      raf = requestAnimationFrame(frame); var dt = Math.min(.05, (now - (S.last || now)) / 1000); S.last = now; if (mode === 'reveal' && S.fly && S.ph === 'fly' && sp !== 'baloncesto') { var uq = (S.t - S.fly.t0) / S.fly.T; if (uq > .7 && uq < 1) dt *= .5; } S.t += dt; S.cheer = (S.cheer || 0) * Math.pow(.5, dt / 1.1);
      if (mode === 'shoot') {
        if (S.ph === 'aim') { S.cv = val(S.st); if (S.t - S.bt0 > 7) lock(); setMark(); }
        else if (S.ph === 'cast' && S.t - S.castT > .35) { if (o.defer) deferred(); else if (sp === 'futbol') castFut(); else if (sp === 'baloncesto') castBask(); else castTen(); setMark(); }
      } else if (mode === 'pick') { var left = Math.max(0, (o.time || 9) - S.t); if (hint) var PH = sp === 'futbol' ? ['Toca una zona de la portería', 'Pulsa ¡ME LANZO! o espera'] : sp === 'baloncesto' ? ['Adivina desde dónde tira y cierra esa distancia', 'Pulsa ¡ME PLANTO! o espera'] : ['Elige hacia dónde te mueves para restar', 'Pulsa ¡VOY! o espera']; hint.textContent = PH[S.sel ? 1 : 0] + ' · ' + Math.ceil(left) + ' s'; if (left <= 0) commit(); }
      else if (mode === 'reveal') { if (sp === 'baloncesto' && S.ph === 'wait' && S.t > .7) { S.ph = 'fly'; S.f0 = S.t; } }
      else {
        if (sp === 'futbol') { if (S.ph === 'wait' && S.t > 1.0 && !S.fly) resolveFutSave(); }
      }
      var ox = 0, oy = 0; if (S.fx) { var ft = S.t - S.fx.t; if (ft < .5) { var sk = (1 - ft / .5) * S.fx.mag; ox = (Math.random() - .5) * 7 * sk; oy = (Math.random() - .5) * 7 * sk; } }
      g.save(); g.translate(ox, oy); if (sp === 'futbol') drawFut(now); else if (sp === 'baloncesto') drawBask(now); else drawTen(now); g.restore();
      if (S.fx && S.fx.c) { var fa = Math.max(0, .26 * S.fx.mag * (1 - (S.t - S.fx.t) / .4)); if (fa > 0) { g.fillStyle = 'rgba(' + S.fx.c + ',' + fa + ')'; g.fillRect(0, 0, W, H); } }
    }
    /* arranque */
    if (mode === 'shoot') { S.t = 0; S.bt0 = .55; S.lockAt = .55; setMark(); hint && 0; }
    else if (mode === 'pick') { S.ph = 'wait'; S.tell = 0; S.sel = null; if (sp === 'baloncesto') S.D = 5.2; }
    else if (mode === 'reveal') setupReveal();
    else if (sp === 'futbol') launchFut(); else startContest();
    if (sp === 'tenis') S.box = o.box != null ? o.box : Math.round(Math.random());
    if (mode === 'shoot') { var hints = KG.$$('.kt-chips i', root); void hints; }
    raf = requestAnimationFrame(frame);
    return S;
  }
  window.KGT = { shot: shot, stop: stop, simB: simB, penalty: penalty, KZ: KZ, resolve: resolve, BTYPE: BTYPE, freekick: freekick };
})();
