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

  /* ───────── efectos de celebración: confeti y fuegos artificiales (capa propia sobre toda la pantalla) ───────── */
  var FX = { c: null, g: null, p: [], raf: 0, last: 0, tm: [] };
  function fxEnsure() {
    if (FX.c && FX.c.isConnected) return; var c = document.createElement('canvas'); c.setAttribute('aria-hidden', 'true'); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000';
    document.body.appendChild(c); FX.c = c; FX.g = c.getContext('2d'); var dpr = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(innerWidth * dpr); c.height = Math.round(innerHeight * dpr); FX.k = dpr;
  }
  function fxLoop(now) {
    var g = FX.g, k = FX.k, dt = Math.min(.05, (now - (FX.last || now)) / 1000), i, p; FX.last = now; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight);
    for (i = FX.p.length - 1; i >= 0; i--) {
      p = FX.p[i]; p.life -= dt; if (p.life <= 0 || p.y > innerHeight + 40) { FX.p.splice(i, 1); continue; }
      p.vy += p.g * dt; p.vx *= Math.pow(p.dr, dt * 60); p.vy *= p.dr < 1 && p.k === 's' ? Math.pow(p.dr, dt * 60) : 1; p.x += p.vx * dt; p.y += p.vy * dt;
      var a = Math.min(1, p.life / (p.max * .45)); g.globalAlpha = a;
      if (p.k === 'c') { p.r += p.vr * dt; p.fl += dt * 9; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.fl)), p.w, p.h * Math.abs(Math.cos(p.fl)) + .6); g.restore(); }
      else { g.fillStyle = p.c; g.shadowColor = p.c; g.shadowBlur = 8; g.beginPath(); g.arc(p.x, p.y, p.w * (.5 + .5 * a), 0, TWO); g.fill(); g.shadowBlur = 0; if (p.tr) { g.strokeStyle = p.c; g.globalAlpha = a * .4; g.lineWidth = p.w * .6; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .04, p.y - p.vy * .04); g.stroke(); } }
    }
    g.globalAlpha = 1;
    if (FX.p.length || FX.tm.length) FX.raf = requestAnimationFrame(fxLoop); else { FX.raf = 0; if (FX.c) { FX.c.remove(); FX.c = null; } }
  }
  function fxKick() { fxEnsure(); if (!FX.raf) { FX.last = 0; FX.raf = requestAnimationFrame(fxLoop); } }
  var PAL = ['#fbbf24', '#f43f5e', '#38bdf8', '#34d399', '#a78bfa', '#fb923c', '#f8fafc'];
  function confetti(n, x, y, spread, cols) {
    if (!document.body) return; fxKick(); cols = cols || PAL; x = x == null ? innerWidth / 2 : x; y = y == null ? innerHeight * .3 : y; spread = spread || 1;
    for (var i = 0; i < n; i++) { var an = -Math.PI / 2 + (Math.random() - .5) * 2.2 * spread, sp = 260 + Math.random() * 560; FX.p.push({ k: 'c', x: x + (Math.random() - .5) * 40, y: y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, g: 780, dr: .985, c: cols[Math.floor(Math.random() * cols.length)], w: 6 + Math.random() * 6, h: 9 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - .5) * 14, fl: Math.random() * 6, life: 2.2 + Math.random() * 1.6, max: 3 }); }
  }
  function rain(n, cols) { if (!document.body) return; fxKick(); cols = cols || PAL; for (var i = 0; i < n; i++) FX.p.push({ k: 'c', x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * .5, vx: (Math.random() - .5) * 90, vy: 90 + Math.random() * 160, g: 90, dr: .995, c: cols[Math.floor(Math.random() * cols.length)], w: 6 + Math.random() * 6, h: 9 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - .5) * 10, fl: Math.random() * 6, life: 5 + Math.random() * 2, max: 6 }); }
  function firework(x, y, col) {
    if (!document.body) return; fxKick(); var n = 70, hue = col ? [col, '#ffffff', '#fbbf24'] : ['#fbbf24', '#f43f5e', '#38bdf8', '#34d399', '#fff'], i, an, sp;
    for (i = 0; i < n; i++) { an = Math.random() * TWO; sp = 80 + Math.random() * 260; FX.p.push({ k: 's', tr: 1, x: x, y: y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, g: 220, dr: .965, c: hue[Math.floor(Math.random() * hue.length)], w: 2 + Math.random() * 2.6, life: 1 + Math.random() * .9, max: 1.6 }); }
    try { if (window.KG && KG.beep) { KG.beep(160 + Math.random() * 80, .1, 'sawtooth', .04); } } catch (e) { }
  }
  function fireworks(ms, col) {
    var n = Math.max(3, Math.round((ms || 2500) / 380)), i; fxKick();
    for (i = 0; i < n; i++) (function (i) { var t = setTimeout(function () { FX.tm = FX.tm.filter(function (q) { return q !== t; }); firework(innerWidth * (.12 + Math.random() * .76), innerHeight * (.12 + Math.random() * .38), col); }, i * 380 + Math.random() * 160); FX.tm.push(t); })(i);
  }
  function celebrate(level, col) {
    if (level >= 3) { confetti(120, innerWidth * .5, innerHeight * .62, 1.5); fireworks(3200, col); rain(70); }
    else if (level === 2) { confetti(70, innerWidth * .5, innerHeight * .5, 1.2); firework(innerWidth * (.3 + Math.random() * .4), innerHeight * .25, col); }
    else confetti(36, innerWidth * (.35 + Math.random() * .3), innerHeight * .55, .9);
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; if (cur && cur.off) cur.off(); cur = null; }

  /* ───────── definición de las barras por deporte ───────── */
  var STG = {
    futbol: [{ k: 'x', n: 'DIRECCIÓN', inner: [.1, .9], gold: [[.1, .2], [.8, .9]], sp: .78 }, { k: 'y', n: 'ALTURA', inner: [.12, .86], gold: [[.62, .86]], sp: .9, v: 1 }, { k: 'p', n: 'POTENCIA', zone: [.62, .86], sp: 1.02, hold: 1 }],
    baloncesto: [{ k: 'x', n: 'ALINEACIÓN', zone: [.38, .62], sp: .74 }, { k: 'y', n: 'ARCO', zone: [.4, .66], sp: .8, v: 1 }, { k: 'p', n: 'POTENCIA', zone: [.44, .56], sp: .92, hold: 1 }],
    tenis: [{ k: 'x', n: 'DIRECCIÓN', inner: [.1, .9], gold: [[.1, .2], [.8, .9]], sp: .8 }, { k: 'p', n: 'POTENCIA', zone: [.62, .86], sp: 1.02 }],
    falta: [{ k: 'x', n: 'DIRECCIÓN', inner: [.1, .9], gold: [[.1, .2], [.8, .9]], sp: .74 }, { k: 'y', n: 'ALTURA', inner: [.12, .86], gold: [[.62, .86]], sp: .86, v: 1 }, { k: 'e', n: 'EFECTO', gold: [[.06, .24], [.76, .94]], sp: .8 }, { k: 'p', n: 'POTENCIA', zone: [.62, .86], sp: 1.0, hold: 1 }]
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
      for (var i = 0; i < (made ? 0 : pts.length); i++) {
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
  /* palos: el balón (radio .12 m) toca poste/larguero; si el centro está dentro puede colarse tras el rebote */
  function wood(u, v) {
    var pl = u >= -.03 && u <= .012, pr = u >= .988 && u <= 1.03, bar = v >= .988 && v <= 1.075 && u > -.03 && u < 1.03;
    if (!(pl || pr || bar)) return null;
    var inside = u > .004 && u < .996 && v < .985; return { why: pl || pr ? 'poste' : 'larguero', side: pl ? -1 : pr ? 1 : 0, goIn: inside && hash(u * 57.3 + v * 31.7) < .5 };
  }
  function penalty(u, v, p, kz, sk) {
    var ku = KZ.cx[kz.c], kv = KZ.cy[kz.r], out = 'gol', why = '', wd = null;
    var sc = u < .333 ? 0 : u < .667 ? 1 : 2, sr = v < .5 ? 0 : 1;
    if (u < -.03 || u > 1.03 || v > 1.075) out = 'fuera';
    else {
      var rho = (p > .8 ? .85 : p < .3 ? 1.5 : 1) * (sk || 1), du = (u - ku) / (.19 * rho), dv = (v - kv) / (.6 * rho);
      /* Si el portero se lanza a la zona exacta del balón, la para aunque el tiro vaya muy ajustado al palo (antes entraba igualmente).
         Solo se libra si el balón se estrella en el palo y sale fuera. */
      var zc = clamp(u, 0, .999) < .333 ? 0 : clamp(u, 0, .999) < .667 ? 1 : 2;
      if (kz.c === zc && kz.r === sr) { wd = wood(u, v); if (wd && !wd.goIn && (u < -.005 || u > 1.005 || v > 1)) { out = 'fuera'; why = wd.why; } else { out = 'parada'; wd = null; } }
      else if (du * du + dv * dv < 1) out = 'parada'; else { wd = wood(u, v); if (wd) { if (wd.goIn) why = 'poste-dentro'; else { out = 'fuera'; why = wd.why; } } }
    }
    return { out: out, why: why, wood: wd, perfect: out === 'gol' && !why && (u < .14 || u > .86) && v > .45 && p >= .55 && p <= .9, exact: kz.c === sc && kz.r === sr };
  }

  /* ───────── falta con efecto: barrera + curva ───────── */
  var WALL = { t: .42, hw: .15, h: .74 };
  /* side: -1 falta desde la izquierda · 0 frontal · 1 desde la derecha (el balón sale de fuera del ancho de la portería) */
  var FK_SIDE = .45;
  function fkStart(side) { return .5 + (side || 0) * FK_SIDE; }
  function fkPath(u, v, e, t, L, side) { var xs = fkStart(side); return { xn: xs + (u - xs) * t + e * .3 * Math.sin(Math.PI * t), h: v * t + (L == null ? 2.2 : L) * t * (1 - t) }; }
  /* la barrera tapa el palo cercano: va entre la línea balón-centro y la línea balón-palo cercano */
  function wallX(side) { if (!side) return .5; var xs = fkStart(side), t = WALL.t, near = side < 0 ? 0 : 1; return ((xs + (.5 - xs) * t) + (xs + (near - xs) * t)) / 2; }
  function freekick(u, v, p, e, kz, side) {
    var w = fkPath(u, v, e, WALL.t, null, side);
    if (Math.abs(w.xn - wallX(side)) < WALL.hw && w.h < WALL.h) return { out: 'fuera', why: 'barrera', perfect: false, exact: false };
    var r = penalty(u, v, p, kz, 1 - .25 * Math.abs(e)); r.perfect = r.out === 'gol' && !r.why && Math.abs(e) > .45 && Math.abs(u - .5) > .28 && v > .45; return r;
  }
  /* ───────── baloncesto: el rival se planta a una distancia; si la adivina, el tiro sale contestado ───────── */
  function bball(a, pick) {
    var b = clamp(Math.round(a.b || 0), 0, 2), bt = BTYPE[b], theta = (40 + a.v * 26) * Math.PI / 180, L = (a.u - .5) * 2 * .55, con = pick === b, sgn = hash(a.u * 91 + a.v * 37 + a.p * 53) < .5 ? -1 : 1;
    var sim = a.ok && !con ? makeSim(bt.D, theta, a.p, L) : simB(bt.D, theta, a.p, L, con ? sgn * .03 : 0), made = sim.made;
    return { out: made ? 'gol' : con ? 'parada' : 'fuera', why: !made && sim.rim ? 'aro' : !made && sim.board ? 'tablero' : '', pts: bt.pts, perfect: made && !sim.rim && !sim.board, exact: false, contested: con, sim: sim, b: b };
  }
  /* ───────── tenis: saque contra resto (3 zonas) ───────── */
  function serve(a, pick) {
    var bt = a.b | 0, u = a.u, p = a.p, pc = pick % 3, pr = pick >= 3 ? 1 : 0, dj = bt === 2, q = dj ? (p < .3 ? p / .3 * .6 : p <= .62 ? 1 : Math.max(0, 1 - (p - .62) / .38)) : (p < .62 ? p / .62 : p <= .86 ? 1 : Math.max(0, 1 - (p - .86) / .14)),
      long = dj ? p > .8 : p > (bt === 0 ? .9 : .97), net = dj ? p < .26 : p < (bt === 1 ? .16 : .24), pts = bt === 1 ? 2 : 3;
    if (u < 0 || u > 1 || long || net) return { out: 'fuera', why: long ? 'larga' : net ? 'red' : 'fuera', perfect: false, exact: false, b: bt };
    var sc = u < .3333 ? 0 : u < .6667 ? 1 : 2, adj = Math.abs(pc - sc) === 1, row = dj ? 1 : 0, reach;
    if (pr === row) reach = pc === sc || (adj && (dj ? p > .45 : bt === 1 ? p < .62 : p < .4)); else reach = pc === sc && p < .35;
    return { out: reach ? 'parada' : 'gol', why: '', perfect: !reach && q > .9 && (dj || u < .15 || u > .85), exact: pc === sc && pr === row, sc: sc, q: q, b: bt, pts: pts };
  }
  function resolve(sp, kind, a, zi, side) {
    if (sp === 'baloncesto') return bball(a, zi); if (sp === 'tenis') return serve(a, zi);
    var kz = { c: zi % 3, r: Math.floor(zi / 3) }; return kind === 'falta' ? freekick(a.u, a.v, a.p, a.e || 0, kz, side || 0) : penalty(a.u, a.v, a.p, kz);
  }

  /* Disparo de fútbol a partir de lo que fijó el jugador. Regla: con la potencia en VERDE el balón va EXACTAMENTE donde
     apuntaste (sin azar y sin tocar los palos si apuntaste dentro). Fuera del verde hay desvío: flojo = más bajo y lento,
     exceso = se va alto. Así «aciertas y no entra» solo puede ser una parada que se ve (o la lectura del rival en el duelo). */
  function aimFrom(ux, vy, p, zs) {
    var q = p < zs[0] ? p / zs[0] : p <= zs[1] ? 1 : Math.max(0, 1 - (p - zs[1]) / (1 - zs[1])), u, v;
    if (q >= 1) { u = ux; v = vy; if (ux >= 0 && ux <= 1) u = clamp(ux, .045, .955); if (vy >= 0 && vy <= 1) v = clamp(vy, .04, .93); return { u: u, v: v, q: 1 }; }
    var sg = (1 - q) * .18; u = ux + gauss() * sg; v = vy + gauss() * sg * .7; if (ux >= 0 && ux <= 1) u = clamp(u, .02, .98); if (vy >= 0 && vy <= 1) v = clamp(v, .02, .97);
    if (p > zs[1]) v += (p - zs[1]) * 2.6; if (p < zs[0] * .55) v -= .12; return { u: u, v: v, q: q };
  }
  /* Baloncesto: si todo está en verde, la canasta entra siempre; se busca (sin azar) una trayectoria real que entre. */
  function makeSim(D, th, p, L) {
    var sm = simB(D, th, p, L * .5, 0); if (sm.made) return sm;
    for (var a = 0; a < 9; a++) for (var b = 0; b < 4; b++) { var t2 = (52 + [0, -2, 2, -4, 4, -6, 6, -8, 8][a]) * Math.PI / 180, p2 = .5 + [0, -.02, .02, -.04][b]; sm = simB(D, t2, p2, 0, 0); if (sm.made) return sm; }
    return sm;
  }

  /* ───────── API ───────── */
  function shot(o) {
    stop(); var sp = o.sport, mode = o.mode, host = o.host, col = KG.sports[sp].c, rgb = KG.sports[sp].rgb, rating = o.rating || 75, S, FK = sp === 'futbol' && o.kind === 'falta', SIDE = FK ? (o.side | 0) : (mode === 'shoot' && sp === 'futbol' && o.side ? (o.side < 0 ? -.7 : .7) : 0), stages = mode === 'shoot' ? (sp === 'tenis' && o.btype === 2 ? [STG.tenis[0], { k: 'p', n: 'TOQUE', zone: [.3, .62], sp: .9 }] : STG[FK ? 'falta' : sp]) : [], done0 = false;
    /* Lanzamiento con LÍNEA (fútbol y baloncesto): la línea barre de lado, luego arriba/abajo, y la potencia se carga
       manteniendo pulsado (gris/azul = flojo, verde = óptimo, rojo = exceso). Tenis sigue con barras (bloque G3). */
    var LINE = mode === 'shoot' && (sp === 'futbol' || sp === 'baloncesto');
    /* Tiro en llamas: la línea se curva y aparece una zona de fuego en un sitio al azar; hay que soltar dentro. */
    var FIRE = mode === 'shoot' && sp === 'futbol' && !FK && !!o.fire; if (FIRE) { var fa0 = .3 + Math.random() * .42; stages = stages.concat([{ k: 'f', n: 'LLAMAS', zone: [fa0, fa0 + .13], sp: 1.55, hold: 1, curve: Math.random() < .5 ? -1 : 1 }]); }
    var btype = sp === 'baloncesto' ? (typeof o.btype === 'number' ? BTYPE[o.btype] : o.btype || BTYPE[(function () { var q = Math.random(); return q < .2 ? 0 : q < .6 ? 1 : 2; })()]) : null;
    /* Dificultad según la distancia: lejos = más rápido y zona verde más fina; cerca = más lento y más gorda. */
    var DN = 0, BSK = o.bsk || {}, BD = btype ? btype.D : 5;
    if (sp === 'futbol' && mode === 'shoot') DN = clamp(((o.dist != null ? o.dist : FK ? 240 : 105) - 90) / 290, 0, 1);
    if (sp === 'baloncesto' && mode === 'shoot') { var bi0 = BTYPE.indexOf(btype); if (o.dist != null && !o.defer && bi0 >= 0) BD = clamp(o.dist / 33.5, [2.5, 3.45, 7.1][bi0], [3.45, 7.1, 8.6][bi0]); DN = clamp((BD - 2.6) / 5.6, 0, 1); }
    if (LINE) stages = stages.map(function (s0) {
      if (!s0.zone || s0.k === 'f') return Object.assign({}, s0, { sp: s0.sp * lerp(.88, 1.22, DN) });
      var z = s0.zone, m = (z[0] + z[1]) / 2, h = (z[1] - z[0]) / 2 * lerp(1.3, .66, DN) * (sp === 'baloncesto' && BSK.tirador && BD > 6.5 ? 1.35 : 1);
      return Object.assign({}, s0, { zone: [Math.max(.02, m - h), Math.min(.98, m + h)], sp: s0.sp * lerp(.82, 1.22, DN) });
    });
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
    var OPTL = sp === 'baloncesto' ? [['BANDEJA', 'cerca'], ['MEDIA', '2 pts'], ['TRIPLE', '3 pts']] : sp === 'tenis' ? [['IZQUIERDA', 'fondo'], ['CENTRO', 'fondo'], ['DERECHA', 'fondo'], ['IZQUIERDA', 'red'], ['CENTRO', 'red'], ['DERECHA', 'red']] : null;
    var opts = mode === 'pick' && OPTL ? '<div class="kt-opts">' + OPTL.map(function (x, i) { return '<button type="button" data-c="' + (i % 3) + '" data-r="' + Math.floor(i / 3) + '"><b>' + x[0] + '</b><small>' + x[1] + '</small></button>'; }).join('') + '</div>' : '';
    var html = '<div class="kt-top"><small class="kg-mono">' + KG.esc(o.label || '') + '</small><b>' + KG.esc(title) + '</b></div>' +
      '<div class="kt-sc"><canvas></canvas>' + (yS ? '<div class="kt-by" data-i="' + stages.indexOf(yS) + '"><span>' + yS.n + '</span><div class="kt-bar v">' + segs(yS) + '<b class="kt-k"></b></div></div>' : '') + '<div class="kt-pop"></div></div>' +
      (mode === 'shoot' ? '<div class="kt-chips">' + chips + '</div><div class="kt-pn">' + hStages.map(function (s) { return barH(s, stages.indexOf(s)); }).join('') + '</div><button type="button" class="kt-go" id="kt-go">PARAR</button>' : mode === 'reveal' ? '' : mode === 'pick' ? '<div class="kt-hint" id="kt-hint"></div>' + opts + '<button type="button" class="kt-go" id="kt-go">' + (sp === 'baloncesto' ? '¡ME PLANTO!' : sp === 'tenis' ? '¡VOY!' : '¡ME LANZO!') + '</button>' : '<div class="kt-hint" id="kt-hint"></div><button type="button" class="kt-go" id="kt-go"' + (sp === 'baloncesto' ? '>SALTAR' : ' style="display:none">OK') + '</button>');
    var root = KG.el('div', 'kt kt-' + sp + ' kt-' + mode + (o.fs ? ' kt-fs' : '') + (LINE ? ' kt-line' : ''), html); host.appendChild(root);
    if (LINE) { var nt0 = KG.el('div', 'kt-note', ''); KG.$('.kt-sc', root).appendChild(nt0); }
    var cvs = KG.$('canvas', root), g = cvs.getContext('2d'), sc = KG.$('.kt-sc', root), W = 300, H = 300, DPR = 1, hint = KG.$('#kt-hint', root), pop = KG.$('.kt-pop', root);
    S = { st: 0, vals: [], t: 0, ph: mode === 'shoot' ? 'aim' : 'wait', lockAt: 0, bt0: 0, res: null, fly: null, last: 0, sel: null, bk: null, perfect: false };
    function size() { var r = sc.getBoundingClientRect(); DPR = Math.min(2, devicePixelRatio || 1); W = Math.max(240, r.width); H = Math.max(200, r.height); cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR); g.setTransform(DPR, 0, 0, DPR, 0, 0); }
    size(); var rs = function () { size(); }; window.addEventListener('resize', rs);
    S.off = function () { window.removeEventListener('resize', rs); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', kup); window.removeEventListener('pointerup', pup); window.removeEventListener('pointercancel', pup); root.remove(); };
    cur = S;
    var DIF = clamp(1 + (rating - 72) / 90, .85, 1.35);
    function say(t, c) { pop.textContent = t; pop.style.color = c || '#fff'; pop.classList.remove('on'); void pop.offsetWidth; pop.classList.add('on'); }
    function val(i) { var s = stages[i]; if (s.hold) return S.holding ? Math.min(1, (S.t - S.hT0) * s.sp * (.72 + .28 * DIF) * .9) : 0; return tri((S.t - S.bt0) * s.sp * DIF + S.ph0); }
    function stIdx(k) { for (var i = 0; i < stages.length; i++) if (stages[i].k === k) return i; return -1; }
    /* valor de una etapa: fijado, en curso o por defecto */
    function sv(k, d) { var i = stIdx(k); if (i < 0) return d; if (i < S.st) return S.vals[i]; if (i === S.st && (S.ph === 'aim')) return S.cv; return d; }
    /* color de la potencia: gris y azul = flojo, verde = óptimo, rojo = exceso */
    function zcol(p, z) { return p > z[1] ? '239,68,68' : p >= z[0] ? '34,197,94' : p >= z[0] * .55 ? '56,189,248' : '148,163,184'; }
    function setMark() {
      if (goB && mode === 'shoot') { var cs = stages[S.st], lb = S.ph !== 'aim' ? '…' : cs && cs.hold ? (S.holding ? 'SUELTA EN VERDE' : 'MANTÉN PULSADO') : 'PARAR'; if (cs && cs.k === 'f' && S.ph === 'aim') lb = S.holding ? 'SUELTA EN EL FUEGO' : 'MANTÉN: ¡LLAMAS!'; if (goB.textContent !== lb) goB.textContent = lb; goB.classList.toggle('hold', !!(cs && cs.hold && S.ph === 'aim')); }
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
      var tip = ''; if (s.k === 'f') tip = v >= s.zone[0] && v <= s.zone[1] ? '¡FUEGO!' : 'Sin llamas'; else if (s.hold && s.zone) tip = v > s.zone[1] ? 'DEMASIADO FUERTE' : v >= s.zone[0] ? '¡POTENCIA PERFECTA!' : 'FLOJO'; else if (s.zone) tip = v >= s.zone[0] && v <= s.zone[1] ? '¡EN LA ZONA!' : ''; else if (s.k === 'x') tip = v < s.inner[0] || v > s.inner[1] ? (sp === 'tenis' ? 'Fuera del cuadro' : 'Fuera de la portería') : (v < .2 || v > .8) ? '¡ESCUADRA!' : ''; else if (s.k === 'e') tip = Math.abs(v - .5) > .34 ? '¡CON EFECTO!' : 'Sin efecto';
      if (tip) say(tip, tip.indexOf('Fuera') === 0 || tip === 'DEMASIADO FUERTE' || tip === 'Sin llamas' ? '#fb7185' : tip === 'FLOJO' ? '#7dd3fc' : tip === '¡FUEGO!' ? '#fb923c' : col);
      S.st++; S.bt0 = S.t; S.ph0 = Math.random() * 2; if (S.st >= stages.length) { S.ph = 'cast'; S.castT = S.t; } setMark();
    }
    function kd(e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (e.repeat) return; act(); } }
    function kup(e) { if (e.key === ' ' || e.key === 'Enter') release(); }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', kup);
    function act() { if (mode === 'shoot') press(); else if (mode === 'pick') commit(); else if (sp === 'baloncesto') jump(); }
    /* pulsar: en las etapas de barrido fija el valor; en las de carga empieza a cargar (se fija al soltar) */
    function press() { if (S.ph !== 'aim') return; var s = stages[S.st]; if (s && s.hold) { if (S.holding || S.t - S.lockAt < .18) return; S.holding = true; S.hT0 = S.t; KG.beep(300, .05, 'triangle', .04); setMark(); return; } lock(); }
    function release() { if (!S.holding) return; S.holding = false; lock(); }
    var pup = function () { release(); }; window.addEventListener('pointerup', pup); window.addEventListener('pointercancel', pup);
    var goB = KG.$('#kt-go', root); if (goB) goB.addEventListener('pointerdown', function (e) { e.preventDefault(); act(); });
    function setOpt(c, r) { r = r || 0; S.sel = { c: c, r: r }; KG.beep(440, .04, 'triangle', .04); KG.$$('.kt-opts button', root).forEach(function (x) { x.classList.toggle('on', +x.dataset.c === c && (+x.dataset.r || 0) === r); }); }
    KG.$$('.kt-opts button', root).forEach(function (b) { b.addEventListener('pointerdown', function (e) { e.preventDefault(); setOpt(+b.dataset.c, +b.dataset.r || 0); }); });
    cvs.addEventListener('pointerdown', function (e) {
      e.preventDefault(); if (mode === 'shoot') { press(); return; } if (mode === 'reveal') return;
      if (sp === 'baloncesto') { if (mode === 'pick') { var rb = cvs.getBoundingClientRect(), bw = BW(), mx = ((e.clientX - rb.left) * (W / rb.width) - bw.ox) / bw.s, bi = 0, bd = 99; for (var q4 = 0; q4 < 3; q4++) { var dd = Math.abs(mx - (.9 + q4 * 1.3)); if (dd < bd) { bd = dd; bi = q4; } } setOpt(bi); } else jump(); return; }
      if (sp === 'tenis') { if (mode === 'pick') { var rt2 = cvs.getBoundingClientRect(), cx2 = (e.clientX - rt2.left) * (W / rt2.width), bx = S.box ? .5 : 0, xl = TP(bx, .19).x, xr = TP(bx + .5, .19).x; setOpt(clamp(Math.floor((cx2 - xl) / (xr - xl) * 3), 0, 2), ((e.clientY - rt2.top) * (H / rt2.height) - H * .22) / (H * .64) > .18 ? 1 : 0); } return; }
      var r = cvs.getBoundingClientRect(), x = (e.clientX - r.left) * (W / r.width), y = (e.clientY - r.top) * (H / r.height), Gq = GL(); if (S.ph === 'done' || S.ph === 'res') return;
      if (x >= Gq.x && x <= Gq.x + Gq.w && y >= Gq.y - 6 && y <= Gq.y + Gq.h + 10) { S.sel = { c: clamp(Math.floor((x - Gq.x) / (Gq.w / 3)), 0, 2), r: y < Gq.y + Gq.h * .5 ? 1 : 0 }; KG.beep(440, .04, 'triangle', .04); }
    });

    /* ═════════ FÚTBOL ═════════ */
    function GL() { var w = Math.min(W * .56, H * 1.0); return { x: (W - w) / 2 - (yS ? 10 : 0) - (SIDE ? (fkStart(SIDE) - .5) * w * 1.1 : 0), y: H * .15, w: w, h: Math.min(H * .34, w * .36) }; }
    function ballStart() { return { x: GL().x + GL().w / 2 + (SIDE ? (fkStart(SIDE) - .5) * GL().w * 1.5 : 0), y: H * .86 }; }
    function rgb2hex() { var q = rgb.split(',').map(Number); return '#' + q.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); }
    /* grada por niveles: escalones con sombra y afición (cabeza y cuerpo) que se mueve con la emoción del tiro */
    function crowd(top, bot) {
      var rows = document.documentElement.classList.contains('kx-low') ? 5 : 8, rh = (bot - top) / rows, ch = S.cheer || 0, r, i, PALC = ['#e11d48', '#2563eb', '#f1f5f9', '#f59e0b', col, '#7c3aed', '#94a3b8'];
      var sg = g.createLinearGradient(0, top, 0, bot); sg.addColorStop(0, '#060a12'); sg.addColorStop(1, '#0f1a2c'); g.fillStyle = sg; g.fillRect(0, top, W, bot - top);
      for (r = 0; r < rows; r++) {
        var y = top + r * rh, sc = .55 + .45 * (r / (rows - 1)), n = Math.round(W / (12 * sc)), wq = W / n;
        g.fillStyle = r % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.18)'; g.fillRect(0, y + rh * .72, W, rh * .28);
        for (i = 0; i < n; i++) {
          var h1 = hash(r * 77 + i), x = (i + .5 + (r % 2) * .5) * wq, bob = Math.sin(S.t * (2 + 11 * ch) + h1 * 6.3) * (.8 + 7 * ch) * sc - Math.max(0, Math.sin(S.t * 6 - i * .35 + r)) * 6 * ch * sc, by = y + rh * .78 + bob, bw = wq * .62, bh = rh * .5;
          if (h1 > .92 && ch < .2) continue;
          g.fillStyle = PALC[Math.floor(h1 * PALC.length)]; g.globalAlpha = .55 + .35 * sc; g.fillRect(x - bw / 2, by - bh, bw, bh);
          g.fillStyle = h1 > .5 ? '#e0b08c' : '#a7785a'; g.beginPath(); g.arc(x, by - bh - bw * .32, bw * .34, 0, TWO); g.fill();
          if (ch > .35 && h1 > .55) { g.strokeStyle = PALC[Math.floor(h1 * PALC.length)]; g.lineWidth = Math.max(1, bw * .22); g.beginPath(); g.moveTo(x - bw * .45, by - bh * .8); g.lineTo(x - bw * .6, by - bh * 1.6); g.moveTo(x + bw * .45, by - bh * .8); g.lineTo(x + bw * .6, by - bh * 1.6); g.stroke(); }
        }
        g.globalAlpha = 1;
      }
      var fg = g.createLinearGradient(0, top, 0, bot); fg.addColorStop(0, 'rgba(3,5,10,.55)'); fg.addColorStop(.6, 'rgba(3,5,10,.1)'); fg.addColorStop(1, 'rgba(3,5,10,0)'); g.fillStyle = fg; g.fillRect(0, top, W, bot - top);
      if (ch > .25) { g.fillStyle = '#fff'; for (var fq = 0; fq < 12; fq++) if (Math.random() < ch) { var fx0 = Math.random() * W, fy0 = top + Math.random() * (bot - top); g.globalAlpha = .9; g.fillRect(fx0, fy0, 2.5, 2.5); g.globalAlpha = .25; g.beginPath(); g.arc(fx0, fy0, 7, 0, TWO); g.fill(); } g.globalAlpha = 1; }
    }
    /* jugador: camiseta, pantalón corto, botas, pelo y guantes; pose por parámetros (st = zancada, arms 0..1, lean, rot) */
    function person(x, y, h, color, lean, arms, rot, o) {
      o = o || {}; var st = o.st || 0, sk = '#e0b08c', dk = o.sh || '#0a0f18', hy = -h * .45, i, sx = (lean || 0) * h * .1;
      g.save(); g.translate(x, y); g.translate(0, -(o.pv || 0)); g.rotate(rot || 0); g.translate(0, o.pv || 0); g.lineCap = 'round'; g.lineJoin = 'round';
      g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(0, 2, h * .2, h * .045, 0, 0, TWO); g.fill();
      for (i = -1; i <= 1; i += 2) {
        var a = i * .07 + (i > 0 ? st : -st) * .45, fx = i * h * .06 + Math.sin(a) * h * .45, fy = hy + Math.cos(a) * h * .45 - Math.abs(st) * h * .04 * (i > 0 ? Math.max(0, st) : Math.max(0, -st));
        g.strokeStyle = sk; g.lineWidth = h * .072; g.beginPath(); g.moveTo(i * h * .06, hy); g.lineTo(fx, fy); g.stroke();
        g.strokeStyle = dk; g.lineWidth = h * .105; g.beginPath(); g.moveTo(i * h * .06, hy); g.lineTo(i * h * .06 + (fx - i * h * .06) * .42, hy + (fy - hy) * .42); g.stroke();
        g.strokeStyle = color; g.globalAlpha = .55; g.lineWidth = h * .08; g.beginPath(); g.moveTo(fx - (fx - i * h * .06) * .28, fy - (fy - hy) * .28); g.lineTo(fx, fy); g.stroke(); g.globalAlpha = 1;
        g.fillStyle = '#0b1018'; g.beginPath(); g.ellipse(fx + i * h * .02, fy + h * .01, h * .065, h * .032, 0, 0, TWO); g.fill();
      }
      g.shadowColor = color; g.shadowBlur = 12; g.fillStyle = color; g.beginPath(); g.moveTo(-h * .15 + sx, -h * .75); g.quadraticCurveTo(sx, -h * .8, h * .15 + sx, -h * .75); g.lineTo(h * .115, hy + h * .01); g.lineTo(-h * .115, hy + h * .01); g.closePath(); g.fill(); g.shadowBlur = 0;
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-h * .02 + sx * .5, -h * .7, h * .04, h * .22);
      g.fillStyle = dk; g.fillRect(-h * .12, hy - h * .015, h * .24, h * .1);
      var arm = arms || 0, k;
      for (i = -1; i <= 1; i += 2) {
        var shx = i * h * .15 + sx, shy = -h * .73, hx = i * h * (.19 + .2 * arm), hyy = -h * (.5 + .38 * arm);
        g.strokeStyle = sk; g.lineWidth = h * .066; g.beginPath(); g.moveTo(shx, shy); g.lineTo(hx, hyy); g.stroke(); g.strokeStyle = color; g.lineWidth = h * .085; g.beginPath(); g.moveTo(shx, shy); g.lineTo(shx + (hx - shx) * .3, shy + (hyy - shy) * .3); g.stroke();
        g.fillStyle = o.gl ? '#f1f5f9' : sk; g.beginPath(); g.arc(hx, hyy, h * (o.gl ? .085 : .055), 0, TWO); g.fill();
        if (o.rq && i > 0) { var ra = -.6 - arm * 1.1, rx = hx + Math.cos(ra) * h * .2, ry = hyy + Math.sin(ra) * h * .2; g.strokeStyle = '#111827'; g.lineWidth = h * .03; g.beginPath(); g.moveTo(hx, hyy); g.lineTo(rx, ry); g.stroke(); g.save(); g.translate(rx + Math.cos(ra) * h * .09, ry + Math.sin(ra) * h * .09); g.rotate(ra + Math.PI / 2); g.strokeStyle = '#e5e7eb'; g.lineWidth = h * .022; g.fillStyle = 'rgba(217,242,75,.12)'; g.beginPath(); g.ellipse(0, 0, h * .075, h * .1, 0, 0, TWO); g.fill(); g.stroke(); g.restore(); }
      }
      g.fillStyle = sk; g.fillRect(-h * .025 + sx, -h * .79, h * .05, h * .05); g.beginPath(); g.arc(sx * 1.3, -h * .855, h * .085, 0, TWO); g.fill();
      g.fillStyle = '#2a1c12'; g.beginPath(); g.arc(sx * 1.3, -h * .875, h * .088, Math.PI * 1.02, Math.PI * 1.98); g.fill(); void k;
      g.restore();
    }
    function fkXY(xn, h, t) { var Gq = GL(), bs = ballStart(), sc = lerp(1.5, 1, t); return { x: Gq.x + Gq.w / 2 + (xn - .5) * Gq.w * sc, y: lerp(bs.y, Gq.y + Gq.h, t) - h * Gq.h * sc, s: sc }; }
    function fPath(f, t) { return fkPath(f.u, f.v, f.e || 0, t, f.fk ? 2.2 : .28, SIDE); }
    function ballR(t) { return Math.max(11, W * .026) * lerp(1, .64, t); }
    function fkScene() {
      var Gq = GL(), t = WALL.t, sc = lerp(1.5, 1, t), fy = fkXY(.5, 0, t).y, hop = 0, fl = S.fly;
      if (fl && fl.fk) hop = Math.sin(clamp((S.t - fl.t0) / .55, 0, 1) * Math.PI) * Gq.h * .14;
      var wx = wallX(SIDE);
      [-.11, -.055, 0, .055, .11].forEach(function (off, i) { person(Gq.x + Gq.w / 2 + (wx - .5 + off) * Gq.w * sc, fy - hop, Gq.h * WALL.h * sc * .9, '#fb7185', 0, -.5, 0, { st: hop > 1 ? .15 * (i % 2 ? 1 : -1) : 0 }); });
      if (mode === 'shoot' && S.ph === 'aim' && S.st >= 2 && !LINE) {
        var s0 = stages[0], s1 = stages[1], u = (S.vals[0] - s0.inner[0]) / (s0.inner[1] - s0.inner[0]), v = (S.vals[1] - s1.inner[0]) / (s1.inner[1] - s1.inner[0]), e = S.st === 2 ? (S.cv - .5) * 2 : (S.vals[2] - .5) * 2;
        g.save(); g.strokeStyle = 'rgba(' + rgb + ',.8)'; g.lineWidth = 2.5; g.setLineDash([3, 6]); g.shadowColor = col; g.shadowBlur = 8; g.beginPath();
        for (var i = 0; i <= 22; i++) { var tt = i / 22, pp = fkPath(u, v, e, tt, null, SIDE), q = fkXY(pp.xn, pp.h, tt); if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); } g.stroke(); g.restore();
      }
    }
    /* red: malla con ondas al recibir el balón */
    function netMesh(Gq) {
      var yaw = SIDE ? -SIDE * Gq.w * .09 : 0, bl = Gq.x + Gq.w * .06 + yaw, br = Gq.x + Gq.w * .94 + yaw, bt = Gq.y + Gq.h * .07, bb = Gq.y + Gq.h * .88, i, j, NX = 16, NY = 7, nh = S.netHit, age = nh ? S.t - nh.t : -1;
      g.fillStyle = 'rgba(1,4,8,.62)'; g.beginPath(); g.moveTo(Gq.x, Gq.y); g.lineTo(Gq.x + Gq.w, Gq.y); g.lineTo(Gq.x + Gq.w, Gq.y + Gq.h); g.lineTo(Gq.x, Gq.y + Gq.h); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1;
      for (i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(Gq.x + i * Gq.w / 8, Gq.y); g.lineTo(bl + i * (br - bl) / 8, bt); g.stroke(); }
      for (j = 0; j <= 5; j++) { g.beginPath(); g.moveTo(Gq.x, Gq.y + j * Gq.h / 5); g.lineTo(bl, bt + j * (bb - bt) / 5); g.moveTo(Gq.x + Gq.w, Gq.y + j * Gq.h / 5); g.lineTo(br, bt + j * (bb - bt) / 5); g.stroke(); }
      function V(i2, j2) {
        var x = bl + i2 * (br - bl) / NX, y = bt + j2 * (bb - bt) / NY; if (age > 0) { var d = Math.hypot(x - nh.x, y - nh.y), w = Math.sin(age * 24 - d * .07) * Math.exp(-Math.pow(d / (Gq.w * .38), 2)) * Math.exp(-age * 2.3) * 15; x += (x - nh.x) / (d + 10) * w; y += (y - nh.y) / (d + 10) * w + w * .35; } return [x, y];
      }
      g.strokeStyle = 'rgba(255,255,255,' + (age > 0 ? .38 : .26) + ')'; g.lineWidth = 1;
      for (j = 0; j <= NY; j++) { g.beginPath(); for (i = 0; i <= NX; i++) { var p2 = V(i, j); if (i) g.lineTo(p2[0], p2[1]); else g.moveTo(p2[0], p2[1]); } g.stroke(); }
      for (i = 0; i <= NX; i++) { g.beginPath(); for (j = 0; j <= NY; j++) { var p3 = V(i, j); if (j) g.lineTo(p3[0], p3[1]); else g.moveTo(p3[0], p3[1]); } g.stroke(); }
    }
    function goalFrame(Gq) {
      var tp = Math.max(5, Gq.w * .018), wf = S.wood && S.t - S.wood.t < .35 ? 1 - (S.t - S.wood.t) / .35 : 0;
      function bar(x1, y1, x2, y2, on) {
        g.save(); g.lineCap = 'square'; g.shadowColor = on ? '#fff' : 'rgba(255,255,255,.6)'; g.shadowBlur = on ? 30 : 10; g.strokeStyle = '#e7edf5'; g.lineWidth = tp; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        g.shadowBlur = 0; g.strokeStyle = 'rgba(120,135,155,.7)'; g.lineWidth = tp * .35; g.beginPath(); g.moveTo(x1 + (x2 === x1 ? tp * .25 : 0), y1 + (y2 === y1 ? tp * .25 : 0)); g.lineTo(x2 + (x2 === x1 ? tp * .25 : 0), y2 + (y2 === y1 ? tp * .25 : 0)); g.stroke(); g.restore();
      }
      bar(Gq.x, Gq.y + Gq.h, Gq.x, Gq.y, wf && S.wood.side < 0); bar(Gq.x + Gq.w, Gq.y + Gq.h, Gq.x + Gq.w, Gq.y, wf && S.wood.side > 0); bar(Gq.x - tp / 2, Gq.y, Gq.x + Gq.w + tp / 2, Gq.y, wf && S.wood.side === 0);
    }
    /* trayectoria tras el plano de la portería: gol, parada, poste, fuera */
    function startPP() {
      var f = S.fly, r = S.res, tm = f.tmax || 1, p1 = fPath(f, tm), p0 = fPath(f, tm - .04), a = fkXY(p0.xn, p0.h, tm - .04), b = fkXY(p1.xn, p1.h, tm), dts = .04 / tm * f.T, vx = (b.x - a.x) / dts, vy = (b.y - a.y) / dts, Gq = GL(), R0 = ballR(tm), pp = { x: b.x, y: b.y, vx: vx, vy: vy, r: R0, r0: R0, age: 0, floor: null, inn: 0 }, dir;
      if (r.why === 'barrera') { pp.vx = (f.u < .5 ? 1 : -1) * 90; pp.vy = -170; pp.floor = b.y + 40; }
      else if (r.out === 'gol') { pp.inn = 1; pp.vx *= .22; pp.vy *= .22; S.netHit = { x: b.x, y: Math.min(b.y, Gq.y + Gq.h * .84), t: S.t + (r.why === 'poste-dentro' ? .3 : .05) }; }
      else if (r.out === 'parada') { dir = r.dx > 0 ? -1 : 1; pp.vx = dir * (170 + Math.abs(r.dx) * 90); pp.vy = -270; pp.floor = Gq.y + Gq.h * 1.1; }
      else if (r.why === 'poste' || r.why === 'larguero') {
        var wd = r.wood || { side: 0, goIn: 0 };
        if (r.why === 'larguero') { pp.vy = -330; pp.vx *= .3; } else { pp.vx = (wd.side < 0 ? -1 : 1) * 190; pp.vy = -140; }
        pp.floor = Gq.y + Gq.h * 1.15;
      }
      if (r.out === 'gol' && r.why === 'poste-dentro') { var wd2 = r.wood || { side: 0 }; pp.inn = 0; pp.vx = (wd2.side < 0 ? 1 : wd2.side > 0 ? -1 : 0) * 120 + vx * .15; pp.vy = wd2.side === 0 ? 220 : -80; pp.later = 1; }
      if (r.why === 'poste' || r.why === 'larguero' || r.why === 'poste-dentro') { var wd3 = r.wood || { side: 0 }; S.wood = { side: wd3.side, t: S.t }; KG.beep(1300, .07, 'square', .07); S.fx = { t: S.t, mag: 1.5, c: '255,255,255' }; var cr = cvs.getBoundingClientRect(); KG.burst(cr.left + b.x * cr.width / W, cr.top + b.y * cr.height / H, '#ffffff', 12); }
      S.pp = pp;
    }
    function stepPP() {
      var p = S.pp, dt = Math.min(.04, S.dt || .016), Gq = GL(), G = H * 1.7, fl = Gq.y + Gq.h * .93; p.age += dt; p.vy += G * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.later && !p.inn && p.age > .22 && S.res.out === 'gol') { p.inn = 1; p.later = 0; }
      if (p.inn) {
        p.r = p.r0 * (1 - .16 * Math.min(1, p.age * 2.5)); if (p.x < Gq.x + p.r + 6) { p.x = Gq.x + p.r + 6; p.vx = Math.abs(p.vx) * .25; } if (p.x > Gq.x + Gq.w - p.r - 6) { p.x = Gq.x + Gq.w - p.r - 6; p.vx = -Math.abs(p.vx) * .25; }
        if (p.y < Gq.y + Gq.h * .08 + p.r) { p.y = Gq.y + Gq.h * .08 + p.r; p.vy = Math.abs(p.vy) * .2; } if (p.y > fl - p.r) { p.y = fl - p.r; p.vy = -p.vy * .35; p.vx *= .75; }
      } else if (p.floor != null) { if (p.y > p.floor - p.r && p.vy > 0) { p.y = p.floor - p.r; p.vy = -p.vy * .45; p.vx *= .82; } }
      else p.r = p.r0 * Math.max(.45, 1 - .5 * p.age);
    }
    function drawFut(now) {
      var Gq = GL(), bs = ballStart(), yg = Gq.y + Gq.h, i, r0 = ballR(0), gr = g.createLinearGradient(0, 0, 0, H * .45);
      gr.addColorStop(0, '#02040a'); gr.addColorStop(1, '#0e1a2e'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      [.07, .93].forEach(function (lx) { var rg = g.createRadialGradient(W * lx, H * .03, 4, W * lx, H * .03, W * .55); rg.addColorStop(0, 'rgba(255,255,255,.34)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H * .7); });
      var top = Gq.y + Gq.h * .86, bd = top - Gq.h * .2; crowd(H * .01, bd - 2); g.fillStyle = 'rgba(2,4,8,.3)'; g.fillRect(0, 0, W, bd);
      gr = g.createLinearGradient(0, bd, 0, top); gr.addColorStop(0, '#0d1626'); gr.addColorStop(1, '#070b14'); g.fillStyle = gr; g.fillRect(0, bd, W, top - bd); g.fillStyle = 'rgba(' + rgb + ',.85)'; g.fillRect(0, bd, W, 2);
      g.save(); g.font = '800 ' + Math.max(10, Gq.h * .09) + 'px Orbitron,Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (i = 0; i * 190 < W + 190; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.55)' : 'rgba(' + rgb + ',.8)'; g.fillText(i % 2 ? 'KINETOS.ES' : 'KINET OS', i * 190 + 80, (bd + top) / 2 + 1); } g.restore(); gr = g.createLinearGradient(0, top, 0, H); gr.addColorStop(0, '#0b4a24'); gr.addColorStop(1, '#0d5a2b'); g.fillStyle = gr; g.fillRect(0, top, W, H - top);
      var y0 = top; for (i = 0; i < 10; i++) { var y1 = top + (H - top) * Math.pow((i + 1) / 10, 1.5); g.fillStyle = i % 2 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.09)'; g.fillRect(0, y0, W, y1 - y0); y0 = y1; }
      g.strokeStyle = 'rgba(255,255,255,.62)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, yg); g.lineTo(W, yg); g.stroke();
      var y6 = lerp(yg, bs.y, .5); g.strokeStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(0, y6); g.lineTo(W, y6); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(bs.x, bs.y + 3, 6, 2.4, 0, 0, TWO); g.fill();
      netMesh(Gq);
      if ((mode === 'save' || mode === 'pick') && S.ph !== 'res' && S.ph !== 'done') { for (var cc = 0; cc < 3; cc++) for (var rr = 0; rr < 2; rr++) { var on = S.sel && S.sel.c === cc && S.sel.r === (rr ? 0 : 1); g.fillStyle = on ? 'rgba(' + rgb + ',.34)' : 'rgba(' + rgb + ',.07)'; g.strokeStyle = 'rgba(' + rgb + ',' + (on ? .95 : .38) + ')'; g.lineWidth = on ? 3 : 1.4; g.setLineDash(on ? [] : [5, 6]); var zx = Gq.x + cc * Gq.w / 3 + 3, zy = Gq.y + rr * Gq.h / 2 + 3; g.fillRect(zx, zy, Gq.w / 3 - 6, Gq.h / 2 - 6); g.strokeRect(zx, zy, Gq.w / 3 - 6, Gq.h / 2 - 6); g.setLineDash([]); } }
      /* (la línea de tiro se dibuja al final, por encima del portero) */
      /* portero */
      var kx = Gq.x + Gq.w / 2, ky = yg - 2, kh = Gq.h * .82, rot = 0, arms = .3, lean = 0, kst = 0;
      if (S.keeper) {
        var K = S.keeper, u = clamp((S.t - K.t0) / .56, 0, 1), dxk = K.x - Gq.x - Gq.w / 2, sg = dxk < 0 ? -1 : 1, amp = clamp(Math.abs(dxk) / (Gq.w * .5), 0, 1.3), tgtH = Math.max(0, yg - K.y), peak = Math.min(kh * .62, tgtH * .85 + kh * .06) * clamp(amp + .35, 0, 1);
        var ex = 1 - Math.pow(1 - clamp((u - .08) / .72, 0, 1), 2), air = clamp((u - .12) / .52, 0, 1), land = clamp((u - .64) / .22, 0, 1), crouch = u < .12 ? Math.sin(u / .12 * Math.PI) * kh * .07 : 0, rT = sg * Math.min(1.5, .35 + amp * 1.1 + tgtH / kh * .25);
        kx = lerp(kx, K.x, ex) + sg * Gq.w * .02 * land; kx = clamp(kx, Gq.x + kh * .46, Gq.x + Gq.w - kh * .46); ky = yg - 2 - Math.sin(Math.PI * air) * peak + crouch + kh * .38 * land * Math.min(1, Math.abs(rT) / 1.2);
        rot = rT * (1 - Math.pow(1 - clamp((u - .1) / .5, 0, 1), 2)); arms = .35 + .65 * clamp((u - .08) / .3, 0, 1) * (1 - .5 * land); lean = rot * .5; kst = u < .12 ? -.25 * sg : Math.sin(u * 11) * .15 * (1 - ex);
        if (u >= .64 && !K.landed) { K.landed = true; S.fx = { t: S.t, mag: .35 + .5 * amp, c: '' }; KG.beep(110, .08, 'triangle', .05); }
      }
      else { kx += Math.sin(S.t * 2.2) * Gq.w * .02; arms = .3 + .12 * Math.sin(S.t * 5); kst = Math.sin(S.t * 4.4) * .1; }
      var inGoal = S.res && S.res.out === 'gol' && S.ph === 'res' && S.pp;
      person(kx, ky, kh, '#fbbf24', lean, arms, rot, { gl: 1, st: kst, sh: '#1a1405', pv: kh * .45 });
      if (inGoal) { S.gy = Gq.y + Gq.h * .93 + 2; ball(S.pp.x, S.pp.y, S.pp.r); }
      goalFrame(Gq);
      if (FK) fkScene();
      /* tirador (en el revelado) y rival que se prepara (portero) */
      var bp = { x: bs.x, y: bs.y, r: r0 };
      if (mode === 'reveal' && S.fly) { var kt = S.t - S.fly.t0, run = clamp(S.t / Math.max(.2, S.fly.t0), 0, 1), er = run * run * (3 - 2 * run), kdir = SIDE < 0 ? -1 : 1, tx2 = lerp(bs.x - kdir * Math.min(W * .3, 170), bs.x - kdir * 46, er), ty2 = lerp(bs.y + 52, bs.y + 14, er), stp = kt < 0 ? Math.sin(S.t * 13) * (1 - er * .5) : (kt < .25 ? .9 : Math.max(.3, .9 - kt)); person(tx2, ty2, H * .3, col, kt > 0 ? .8 : .3, .25, 0, { st: stp }); }
      if (mode === 'save' || mode === 'pick') { var run2 = S.ph === 'wait' ? Math.min(1, S.t / 1.0) : 1; person(bs.x + (S.tell || 0) * 26 * run2, H * .9, Gq.h * .62, '#fb7185', (S.tell || 0) * run2, .1, 0, { st: S.ph === 'wait' && run2 < 1 ? Math.sin(S.t * 14) * .7 : 0 }); bp.y = bs.y - 4; }
      if (S.fly) {
        var f = S.fly, u2 = clamp((S.t - f.t0) / f.T, 0, 1), tt = u2 * (f.tmax || 1), pa = fPath(f, tt), q3 = fkXY(pa.xn, pa.h, tt), gq = fkXY(pa.xn, 0, tt); bp.x = q3.x; bp.y = q3.y; bp.r = ballR(tt); S.gy = gq.y + bp.r * .4;
        if (u2 >= 1 && S.ph === 'fly') { settle(); startPP(); }
        if (S.ph === 'res' && S.pp) { stepPP(); bp.x = S.pp.x; bp.y = S.pp.y; bp.r = S.pp.r; S.gy = S.pp.floor != null ? S.pp.floor : (S.pp.inn ? Gq.y + Gq.h * .93 : null); }
      }
      if (!inGoal) ball(bp.x, bp.y, bp.r);
      if (LINE && (S.ph === 'aim' || S.ph === 'cast')) aimFut(Gq, bs);
    }
    /* ───── línea de tiro (fútbol): barre de lado → sube y baja → se carga con color según la potencia ───── */
    function seg(pts, f0, f1, w0, w1, st, glow) {
      var n = pts.length - 1, a = Math.max(0, Math.floor(f0 * n)), b = Math.min(n, Math.ceil(f1 * n)); if (b <= a) return;
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = st; if (glow) { g.shadowColor = glow; g.shadowBlur = 14; }
      for (var i = a; i < b; i++) { var t0 = Math.max(f0, i / n), t1 = Math.min(f1, (i + 1) / n), p0 = pts[i], p1 = pts[i + 1], q0 = { x: lerp(p0.x, p1.x, (t0 * n - i)), y: lerp(p0.y, p1.y, (t0 * n - i)) }, q1 = { x: lerp(p0.x, p1.x, (t1 * n - i)), y: lerp(p0.y, p1.y, (t1 * n - i)) }; g.lineWidth = lerp(w0, w1, (t0 + t1) / 2); g.beginPath(); g.moveTo(q0.x, q0.y); g.lineTo(q1.x, q1.y); g.stroke(); }
      g.restore();
    }
    function ptAt(pts, f) { var n = pts.length - 1, i = Math.min(n - 1, Math.floor(f * n)), k = f * n - i; return { x: lerp(pts[i].x, pts[i + 1].x, k), y: lerp(pts[i].y, pts[i + 1].y, k) }; }
    function powerTrack(pts, z, p, w0, w1) {
      /* carril: gris → azul → verde → rojo, y encima el relleno del color de la potencia actual */
      seg(pts, 0, 1, w0 + 3, w1 + 3, 'rgba(3,6,11,.55)');
      seg(pts, 0, z[0] * .55, w0, w1, 'rgba(148,163,184,.28)'); seg(pts, z[0] * .55, z[0], w0, w1, 'rgba(56,189,248,.3)'); seg(pts, z[0], z[1], w0, w1, 'rgba(34,197,94,.55)'); seg(pts, z[1], 1, w0, w1, 'rgba(239,68,68,.38)');
      [z[0], z[1]].forEach(function (f) { var q = ptAt(pts, f); g.fillStyle = '#fff'; g.beginPath(); g.arc(q.x, q.y, 2.2, 0, TWO); g.fill(); });
      if (p > 0) { var c3 = zcol(p, z); seg(pts, 0, p, w0 + 1, w1 + 1, 'rgba(' + c3 + ',.95)', 'rgb(' + c3 + ')'); var h = ptAt(pts, Math.min(.999, p)); g.save(); g.fillStyle = '#fff'; g.shadowColor = 'rgb(' + c3 + ')'; g.shadowBlur = 18; g.beginPath(); g.arc(h.x, h.y, w1 + 3, 0, TWO); g.fill(); g.restore(); }
    }
    function aimFut(Gq, bs) {
      var s0 = stages[0], s1 = stages[1], ip = stIdx('p'), iF = stIdx('f'), r0 = ballR(0);
      var u = (sv('x', .5) - s0.inner[0]) / (s0.inner[1] - s0.inner[0]), vv = sv('y', null), v = vv == null ? .45 : (vv - s1.inner[0]) / (s1.inner[1] - s1.inner[0]), e = FK ? (sv('e', .5) - .5) * 2 : 0;
      var Tx = Gq.x + u * Gq.w, Ty = Gq.y + Gq.h - clamp(v, -.1, 1.2) * Gq.h, out = u < 0 || u > 1 || v > 1, i, N = 30, pts = [];
      for (i = 0; i <= N; i++) { var t = i / N; if (FK) { var pp = fkPath(u, clamp(v, -.1, 1.2), e, t, null, SIDE), q = fkXY(pp.xn, pp.h, t); pts.push(q); } else pts.push({ x: lerp(bs.x, Tx, t), y: lerp(bs.y - r0 * .6, Ty, t) - Math.sin(Math.PI * t) * Gq.h * .12 * clamp(v + .3, 0, 1.2) }); }
      /* escuadras: brillo dorado mientras apuntas */
      if (S.st <= 1 && S.ph === 'aim') { g.save(); g.strokeStyle = 'rgba(251,191,36,' + (.55 + .3 * Math.sin(S.t * 6)) + ')'; g.lineWidth = 3; g.shadowColor = '#fbbf24'; g.shadowBlur = 12; var cw = Gq.w * .14, ch = Gq.h * .4; [[Gq.x + 5, 1], [Gq.x + Gq.w - 5, -1]].forEach(function (c) { g.beginPath(); g.moveTo(c[0], Gq.y + 5 + ch); g.lineTo(c[0], Gq.y + 5); g.lineTo(c[0] + c[1] * cw, Gq.y + 5); g.stroke(); }); g.restore(); }
      var w0 = Math.max(5, r0 * .55), w1 = Math.max(2.5, r0 * .22);
      if (S.st < ip) {
        /* fase de puntería: la línea fluye hacia la portería */
        seg(pts, 0, 1, w0 + 3, w1 + 3, 'rgba(3,6,11,.5)'); g.save(); g.setLineDash([10, 9]); g.lineDashOffset = -S.t * 60; seg(pts, 0, 1, w0, w1, 'rgba(' + (out ? '251,113,133' : rgb) + ',.95)', out ? '#fb7185' : col); g.restore();
      } else if (iF < 0 || S.st <= ip) powerTrack(pts, stages[ip].zone, S.st > ip ? S.vals[ip] : S.cv, w0, w1);
      else {
        /* llamas: la línea se curva; suelta dentro de la zona de fuego */
        var fz = stages[iF].zone, cvF = stages[iF].curve || 1, cp = [], fv = S.st > iF ? S.vals[iF] : S.cv;
        for (i = 0; i <= N; i++) { var t2 = i / N, b = pts[i], dx = pts[N].x - pts[0].x, dy = pts[N].y - pts[0].y, L = Math.hypot(dx, dy) || 1; cp.push({ x: b.x - dy / L * Math.sin(Math.PI * t2) * L * .15 * cvF, y: b.y + dx / L * Math.sin(Math.PI * t2) * L * .15 * cvF }); }
        seg(cp, 0, 1, w0 + 3, w1 + 3, 'rgba(3,6,11,.55)'); seg(cp, 0, 1, w0, w1, 'rgba(148,163,184,.28)');
        var pul = .55 + .35 * Math.sin(S.t * 12); seg(cp, fz[0], fz[1], w0 + 3, w1 + 3, 'rgba(251,146,60,' + pul + ')', '#fb923c');
        if (fv > 0) { seg(cp, 0, fv, w0 + 1, w1 + 1, fv >= fz[0] && fv <= fz[1] ? 'rgba(253,224,71,.98)' : fv > fz[1] ? 'rgba(239,68,68,.95)' : 'rgba(251,146,60,.9)', '#f97316'); var h2 = ptAt(cp, Math.min(.999, fv)); for (var k2 = 0; k2 < 3; k2++) { g.fillStyle = ['#fde047', '#fb923c', '#ef4444'][k2]; g.globalAlpha = .7; g.beginPath(); g.arc(h2.x + (Math.random() - .5) * 8, h2.y - Math.random() * 10, 3 + Math.random() * 4, 0, TWO); g.fill(); } g.globalAlpha = 1; }
      }
      reticle(Tx, Ty, out ? '#fb7185' : col);
      if (out && S.ph === 'aim' && S.st <= 1) { g.save(); g.font = '800 12px Inter,sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fecaca'; g.fillText('FUERA', Tx, Ty - 22); g.restore(); }
    }
    function reticle(x, y, c) { g.save(); g.strokeStyle = c; g.shadowColor = c; g.shadowBlur = 12; g.lineWidth = 2.5; var r = 11 + Math.sin(S.t * 8) * 1.5; g.beginPath(); g.arc(x, y, r, 0, TWO); g.moveTo(x - r - 7, y); g.lineTo(x - 4, y); g.moveTo(x + 4, y); g.lineTo(x + r + 7, y); g.moveTo(x, y - r - 7); g.lineTo(x, y - 4); g.moveTo(x, y + 4); g.lineTo(x, y + r + 7); g.stroke(); g.restore(); }
    function ball(x, y, r) {
      var bc = sp === 'futbol' ? '#f8fafc' : sp === 'baloncesto' ? '#f97316' : '#d9f24b', i; S.trail = S.trail || []; if (S.ph === 'fly') { S.trail.push([x, y, r]); if (S.trail.length > 16) S.trail.shift(); } else if (S.trail.length) S.trail.shift();
      for (var ti = 0; ti < S.trail.length; ti++) { var tp0 = S.trail[ti]; g.globalAlpha = ti / S.trail.length * (S.fire ? .85 : .3); g.fillStyle = S.fire ? (ti % 3 === 0 ? '#fde047' : ti % 3 === 1 ? '#fb923c' : '#ef4444') : bc; g.beginPath(); g.arc(tp0[0], tp0[1], tp0[2] * (.35 + .6 * ti / S.trail.length), 0, TWO); g.fill(); } g.globalAlpha = 1;
      var gy = S.gy != null ? S.gy : y + r * 1.5; S.gy = null; var ha = clamp(1 - (gy - y) / (r * 16), .1, .36); g.fillStyle = 'rgba(0,0,0,' + ha + ')'; g.beginPath(); g.ellipse(x, gy, Math.max(.5, r * (1.1 + Math.max(0, gy - y) / (r * 30))), Math.max(.5, r * .34), 0, 0, TWO); g.fill();
      g.save(); g.shadowColor = bc; g.shadowBlur = 14; var rg = g.createRadialGradient(x - r * .35, y - r * .35, r * .1, x, y, r); rg.addColorStop(0, '#ffffff'); rg.addColorStop(1, sp === 'futbol' ? '#bcc6d4' : sp === 'baloncesto' ? '#d4570a' : '#aecb24'); g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, TWO); g.fill(); g.restore();
      g.save(); g.beginPath(); g.arc(x, y, r, 0, TWO); g.clip(); g.translate(x, y); g.rotate(S.spin || 0);
      if (sp === 'futbol') { g.fillStyle = '#0b1018'; for (i = 0; i < 4; i++) { var an = i * 1.571 + .4, px = Math.cos(an) * r * .62, py = Math.sin(an) * r * .62; g.beginPath(); for (var k = 0; k < 5; k++) { var ak = k * 1.2566 + an; g.lineTo(px + Math.cos(ak) * r * .3, py + Math.sin(ak) * r * .3); } g.closePath(); g.fill(); } g.beginPath(); for (var k2 = 0; k2 < 5; k2++) g.lineTo(Math.cos(k2 * 1.2566) * r * .28, Math.sin(k2 * 1.2566) * r * .28); g.closePath(); g.fill(); }
      else if (sp === 'baloncesto') { g.strokeStyle = '#5a2a08'; g.lineWidth = Math.max(1, r * .12); g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.stroke(); g.beginPath(); g.arc(-r * 1.15, 0, r * .85, -1, 1); g.stroke(); g.beginPath(); g.arc(r * 1.15, 0, r * .85, Math.PI - 1, Math.PI + 1); g.stroke(); }
      else { g.strokeStyle = '#fff'; g.lineWidth = Math.max(1, r * .16); g.beginPath(); g.arc(-r * 1.1, 0, r * .95, -.9, .9); g.stroke(); g.beginPath(); g.arc(r * 1.1, 0, r * .95, Math.PI - .9, Math.PI + .9); g.stroke(); }
      g.restore(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = Math.max(1, r * .08); g.beginPath(); g.arc(x, y, r, 0, TWO); g.stroke();
    }
    /* disparo de fútbol (modo carrera) */
    function castFut() {
      var s0 = stages[0], s1 = stages[1], Gq = GL(), ip = stIdx('p'), p = S.vals[ip], ux = (S.vals[0] - s0.inner[0]) / (s0.inner[1] - s0.inner[0]), vy = (S.vals[1] - s1.inner[0]) / (s1.inner[1] - s1.inner[0]);
      var zs = stages[ip].zone, am = aimFrom(ux, vy, p, zs), u = am.u, v = am.v, q = am.q;
      /* Portero de la IA: lee la dirección REAL del balón con un error que crece con la potencia y baja con su nivel; a veces se
         anticipa a un lado y se estira solo hasta donde le da el tiempo de vuelo. Una escuadra con potencia verde no la para nunca. */
      var pc = clamp(p, 0, 1), T0 = lerp(.62, .34, pc) + .12, sgK = .07 + .11 * pc - (rating - 75) / 1100;
      var eu = u + gauss() * sgK, ev = v + gauss() * sgK * .8;
      if (Math.random() < .28) { var sdK = eu < .5 ? -1 : 1; if (Math.random() > .7) sdK = -sdK; eu = .5 + sdK * (.25 + Math.random() * .17); }
      var reachK = .34 + (rating - 75) / 600 + .4 * (T0 - .5), dxk = eu - .5, dyk = (ev - .32) * .5, dk = Math.hypot(dxk, dyk), fk = dk > 0 ? Math.min(1, reachK / dk) : 1;
      var ku = clamp(.5 + dxk * fk, .08, .92), kv = clamp(.32 + dyk / .5 * fk, .12, .9), hand = .095 + (rating - 75) / 1200;
      if (q >= 1) hand *= Math.abs(u - .5) > .25 ? .55 : .8;   /* en verde solo para lo que va cerca de él */
      var inF = u >= 0 && u <= 1 && v <= 1, escuadra = q >= 1 && inF && (u < .16 || u > .84) && v > .45;
      var out = 'gol', why = '', wd = null; if (u < -.03 || u > 1.03 || v > 1.075) out = 'fuera'; else if (!escuadra && Math.hypot(u - ku, (v - kv) * 1.25) < hand) out = 'parada'; else { wd = wood(u, v); if (wd) { if (wd.goIn) why = 'poste-dentro'; else { out = 'fuera'; why = wd.why; } } }
      if (escuadra && out === 'gol') { ku = u < .5 ? clamp(u + .2, .1, .9) : clamp(u - .2, .1, .9); kv = Math.min(kv, v - .1); }
      if (FIRE) { var fz = stages[stIdx('f')].zone, fv = S.vals[stIdx('f')]; S.fire = fv >= fz[0] && fv <= fz[1]; if (S.fire && inF) { out = 'gol'; why = ''; wd = null; ku = u < .5 ? clamp(u + .22, .1, .9) : clamp(u - .22, .1, .9); } }
      S.perfect = out === 'gol' && !why && q >= 1 && (u < .16 || u > .84) && v > .45;
      var note = out === 'gol' ? (S.fire ? 'Imparable: remate en llamas' : S.perfect ? 'Escuadra con la potencia perfecta' : q < 1 ? 'Ha entrado, pero la potencia no era la buena' : '') :
        out === 'parada' ? (p < zs[0] ? 'Tiro flojo: el portero llega de sobra' : 'Te lo ha leído el portero: busca la escuadra') :
        (ux < 0 || ux > 1 || vy > 1) ? 'Apuntaste fuera de la portería' : p > zs[1] ? (why ? 'Al palo: te pasaste de potencia' : 'Demasiada potencia: se fue alta') : 'Potencia fuera de la zona verde';
      var vis = out === 'parada' ? { u: lerp(ku, u, .85), v: lerp(kv, v, .85) } : { u: ku, v: kv };
      S.fly = { u: u, v: v, e: 0, t0: S.t, T: lerp(.62, .34, clamp(p, 0, 1)) + .12, tmax: 1 }; S.keeper = { x: Gq.x + vis.u * Gq.w, y: Gq.y + Gq.h - vis.v * Gq.h, t0: S.t + .06 };
      S.res = { out: out, why: why, wood: wd, col: 1, u: u, v: v, p: p, perfect: S.perfect || !!S.fire, fire: !!S.fire, fireTried: FIRE, dx: (ku - u) * 2, note: note }; S.ph = 'fly';
    }
    /* duelo: el tirador fija su disparo y lo entrega sin resolver */
    function deferred() {
      var aim;
      if (sp === 'baloncesto') { var okB = [0, 1, 2].every(function (i) { var z = stages[i].zone; return S.vals[i] >= z[0] && S.vals[i] <= z[1]; }); aim = { u: S.vals[0], v: S.vals[1], p: S.vals[2], b: BTYPE.indexOf(btype), ok: okB ? 1 : 0 }; }
      else if (sp === 'tenis') { var q0 = stages[0], pT = S.vals[1], zT = stages[1].zone, qT = pT < zT[0] ? pT / zT[0] : pT <= zT[1] ? 1 : Math.max(0, 1 - (pT - zT[1]) / (1 - zT[1])); aim = { u: (S.vals[0] - q0.inner[0]) / (q0.inner[1] - q0.inner[0]) + gauss() * (1 - qT) * .14, v: 0, p: pT, b: o.btype | 0 }; }
      else {
        var s0 = stages[0], s1 = stages[1], ip = stIdx('p'), p = S.vals[ip], ux = (S.vals[0] - s0.inner[0]) / (s0.inner[1] - s0.inner[0]), vy = (S.vals[1] - s1.inner[0]) / (s1.inner[1] - s1.inner[0]), am = aimFrom(ux, vy, p, stages[ip].zone);
        aim = { u: am.u, v: am.v, p: p, e: FK ? (S.vals[stIdx('e')] - .5) * 2 : 0 };
      }
      Object.keys(aim).forEach(function (k) { aim[k] = +aim[k].toFixed(3); });
      S.ph = 'sent'; say('¡DISPARADO!', col); KG.beep(300, .15, 'sawtooth', .05); done0 = true; setTimeout(function () { root.classList.add('out'); setTimeout(function () { var cb = o.done; stop(); if (cb) cb({ aim: aim }); }, 220); }, 450);
    }
    function commit() {
      if (done0) return; done0 = true; var sel = S.sel || { c: Math.floor(Math.random() * 3), r: sp === 'futbol' ? Math.floor(Math.random() * 2) : 0 }; KG.beep(420, .08, 'triangle', .05); root.classList.add('out'); setTimeout(function () { var cb = o.done; stop(); if (cb) cb({ c: sel.c, r: sel.r }); }, 220);
    }
    function setupReveal() {
      var sh = o.shot, zi = o.zi != null ? o.zi : (o.kz.c + 3 * o.kz.r), r = resolve(sp, o.kind, sh, zi, SIDE);
      if (sp === 'baloncesto') {
        btype = BTYPE[r.b]; S.D = btype.D; S.sim = r.sim; S.dx = .9 + zi * 1.3;
        S.res = { out: r.out, col: btype.col, why: r.why, perfect: r.perfect, swish: r.perfect, contested: r.contested, p: sh.p }; S.ph = 'wait'; return;
      }
      if (sp === 'tenis') {
        S.box = o.box || 0; var bx0 = S.box ? .5 : 0, bx1 = S.box ? 1 : .5, long = r.why === 'larga', net = r.why === 'red', sb = sh.b | 0, tp = TP(lerp(bx0, bx1, clamp(sh.u, -.15, 1.15)), long ? -.05 : net ? .55 : sb === 2 ? .3 : sb === 0 ? .1 : .17), pl = TP(.5 + (S.box ? .18 : -.18), 1);
        S.fly = { x0: pl.x, y0: pl.y - 30, x1: tp.x, y1: tp.y, t0: S.t + .7, T: lerp(.9, .5, clamp(sh.p, 0, 1)) * (sb === 0 ? .8 : sb === 2 ? 1.2 : 1), arc: sb === 0 ? .1 : sb === 2 ? .07 : .2 }; S.res = { out: r.out, b: sb, why: r.why, perfect: r.perfect, ace: r.perfect, reach: r.out === 'parada', col: 1 }; S.ph = 'fly'; return;
      }
      var Gq = GL(), kz = { c: zi % 3, r: Math.floor(zi / 3) }, ku = KZ.cx[kz.c], kv = KZ.cy[kz.r], bs = ballStart();
      var vk = r.out === 'parada' ? { u: lerp(ku, sh.u, .85), v: lerp(kv, sh.v, .85) } : { u: ku, v: kv };
      if (FK) { S.fly = { fk: 1, u: sh.u, v: sh.v, e: sh.e || 0, t0: S.t + .85, T: lerp(1.1, .75, clamp(sh.p, 0, 1)) * (r.why === 'barrera' ? .5 : 1) + .1, tmax: r.why === 'barrera' ? WALL.t : 1 }; S.keeper = { x: Gq.x + vk.u * Gq.w, y: Gq.y + Gq.h - vk.v * Gq.h, t0: S.t + .95 }; }
      else { S.fly = { u: sh.u, v: sh.v, e: 0, t0: S.t + .7, T: lerp(.62, .34, clamp(sh.p, 0, 1)) + .12, tmax: 1 }; S.keeper = { x: Gq.x + vk.u * Gq.w, y: Gq.y + Gq.h - vk.v * Gq.h, t0: S.t + .76 }; }
      S.res = { out: r.out, why: r.why, wood: r.wood, col: 1, perfect: r.perfect, exact: r.exact, dx: (ku - sh.u) * 2 }; S.ph = 'fly';
    }
    /* parar el disparo rival */
    function launchFut() {
      var Gq = GL(), tcol = Math.floor(Math.random() * 3), trow = Math.random() < .4 ? 1 : 0, off = Math.random() < .13, honest = Math.random() < .6; S.tell = honest ? tcol - 1 : [-1, 0, 1][Math.floor(Math.random() * 3)];
      S.tt = { c: tcol, r: trow, off: off }; S.ph = 'wait'; S.t = 0; hint.textContent = 'Toca una zona de la portería: ¡lee al tirador!'; S.sel = null;
    }
    function resolveFutSave() {
      var Gq = GL(), tg = S.tt, my = S.sel || { c: 1, r: 0 }, out, p = 0;
      if (o.autoSave && !tg.off) { my = { c: tg.c, r: tg.r }; S.sel = my; out = 'parada'; S.auto = true; } else
      if (tg.off) out = 'fuera'; else { if (my.c === tg.c) p = .82 + (rating - 75) / 260 - (tg.r === 1 ? .16 : 0) - (my.r === tg.r ? 0 : .26); else if (Math.abs(my.c - tg.c) === 1 && my.c === 1) p = .1 + (rating - 70) / 400; out = Math.random() < clamp(p, 0, .93) ? 'parada' : 'gol'; }
      var u = [.17, .5, .83][tg.c] + (Math.random() - .5) * .1, v = tg.r ? .72 : .28, bs = ballStart(); if (tg.off) { u = Math.random() < .5 ? -.08 : 1.08; v = .5; }
      S.fly = { u: u, v: v, e: 0, t0: S.t, T: .62, tmax: 1 }; var ku = [.17, .5, .83][my.c], kv = my.r ? .72 : .28;
      S.keeper = { x: Gq.x + ku * Gq.w, y: Gq.y + Gq.h - kv * Gq.h, t0: S.t + .1 }; S.res = { out: out, col: 1, dx: (ku - u) * 2 }; S.ph = 'fly'; hint.textContent = '';
    }

    /* ═════════ BALONCESTO ═════════ */
    function BW() { var D = S.D, s = Math.min(W * .9 / (D + 2.7), H * .78 / 5.3), ox = W * .6 - D * s; if (ox - s * .9 < W * .04) ox = W * .04 + s * .9; if (ox + (D + 1.8) * s > W * .98) ox = W * .98 - (D + 1.8) * s; return { s: s, ox: ox, gy: H * .88 }; }
    function w2c(x, y) { var b = BW(); return { x: b.ox + x * b.s, y: b.gy - y * b.s }; }
    S.D = btype ? BD : 5;
    function drawBask(now) {
      var b = BW(), D = S.D, i, gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#03050a'); gr.addColorStop(1, '#101b2e'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      [.18, .82].forEach(function (lx) { var rg = g.createRadialGradient(W * lx, 0, 4, W * lx, 0, W * .55); rg.addColorStop(0, 'rgba(255,240,220,.3)'); rg.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H * .8); });
      crowd(H * .02, H * .3);
      g.fillStyle = 'rgba(2,4,8,.35)'; g.fillRect(0, 0, W, H * .3);
      gr = g.createLinearGradient(0, b.gy, 0, H); gr.addColorStop(0, '#c98440'); gr.addColorStop(1, '#6a3a13'); g.fillStyle = gr; g.fillRect(0, b.gy, W, H - b.gy);
      g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, b.gy, W, (H - b.gy) * .14); g.strokeStyle = 'rgba(0,0,0,.14)'; g.lineWidth = 1; for (i = 1; i < 5; i++) { g.beginPath(); g.moveTo(0, b.gy + (H - b.gy) * i / 5); g.lineTo(W, b.gy + (H - b.gy) * i / 5); g.stroke(); }
      var ft = w2c(D - 3.0, 0), bl = w2c(D + 1.6, 0), tpl = w2c(D - 6.75, 0); g.fillStyle = 'rgba(' + rgb + ',.28)'; g.fillRect(ft.x, b.gy + 2, bl.x - ft.x, 10); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, b.gy); g.lineTo(W, b.gy); g.moveTo(ft.x, b.gy); g.lineTo(ft.x, b.gy + 14); g.moveTo(bl.x, b.gy); g.lineTo(bl.x, b.gy + 14); if (tpl.x > 0) { g.moveTo(tpl.x, b.gy); g.lineTo(tpl.x, b.gy + 14); } g.stroke();
      var pole = w2c(D + 1.0, 0), bt = w2c(D + .43, 3.98), bb = w2c(D + .43, 2.85), rimL = w2c(D - .23, 3.05), rimR = w2c(D + .23, 3.05);
      /* balón (se calcula antes para dibujarlo delante o detrás de la red) */
      var rel = S.ph === 'fly' || S.ph === 'res', pre = S.ph === 'cast' ? clamp((S.t - S.castT) / .35, 0, 1) : 0, bp = w2c(.45 + .06 * pre, 1.3 + .8 * pre), br = Math.max(8, b.s * .13), idx = 0;
      if (S.ph === 'fly') {
        var path = S.sim.path; idx = Math.min(path.length - 1, Math.floor((S.t - S.f0) / .0167 * (mode === 'reveal' ? .95 : .6))); var pp = path[idx]; bp = w2c(pp.x, pp.y);
        if (idx > 0) { var pv = path[idx - 1]; if (S.rimT == null && Math.hypot(pp.x - D, pp.y - 3.05) < .36 && S.sim.rim > 0) { S.rimT = S.t; KG.beep(760, .06, 'square', .06); } if (S.netT == null && S.sim.made && pv.y >= 3.05 && pp.y < 3.05 && Math.abs(pp.x - D) < .3) { S.netT = S.t; KG.beep(1500, .05, 'sine', .05); } if (S.bbT == null && S.sim.board && pp.x > D + .15 && pv.x <= D + .15) { S.bbT = S.t; KG.beep(220, .07, 'triangle', .08); } }
        for (var k = Math.max(0, idx - 14); k < idx; k += 2) { var q2 = w2c(path[k].x, path[k].y); g.fillStyle = 'rgba(249,115,22,' + (.04 + (k - idx + 14) / 14 * .22) + ')'; g.beginPath(); g.arc(q2.x, q2.y, br * .6, 0, TWO); g.fill(); }
        if (idx >= path.length - 1) settle();
      } else if (S.ph === 'res') { var pe = S.sim.path[S.sim.path.length - 1]; bp = w2c(pe.x, pe.y); }
      /* canasta */
      var rimShake = S.rimT != null ? Math.sin((S.t - S.rimT) * 38) * Math.exp(-(S.t - S.rimT) * 5) * 3 : 0, bbShake = S.bbT != null ? Math.sin((S.t - S.bbT) * 30) * Math.exp(-(S.t - S.bbT) * 6) * 2 : 0, netAge = S.netT != null ? S.t - S.netT : -1;
      g.fillStyle = '#1f2937'; g.fillRect(pole.x - b.s * .22, b.gy - b.s * .9, b.s * .44, b.s * .9); g.fillStyle = 'rgba(' + rgb + ',.5)'; g.fillRect(pole.x - b.s * .22, b.gy - b.s * .9, b.s * .44, 4);
      g.strokeStyle = '#4b5563'; g.lineWidth = 7; g.beginPath(); g.moveTo(pole.x, b.gy - b.s * .9); g.lineTo(pole.x, bt.y + 10); g.lineTo(bt.x + 2, bt.y + 10); g.stroke();
      g.save(); g.translate(bbShake, 0); g.fillStyle = 'rgba(214,232,255,.22)'; g.strokeStyle = '#e2e8f0'; g.lineWidth = 3; g.fillRect(bt.x - 5, bt.y, 10, bb.y - bt.y); g.strokeRect(bt.x - 5, bt.y, 10, bb.y - bt.y); g.fillStyle = 'rgba(' + rgb + ',.6)'; g.fillRect(bt.x - 5, bb.y - 7, 10, 7); g.restore();
      g.strokeStyle = '#9ca3af'; g.lineWidth = 3; g.beginPath(); g.moveTo(rimR.x, rimR.y + rimShake); g.lineTo(bt.x - 3, rimR.y + rimShake); g.stroke();
      function net() {
        var ex = netAge >= 0 ? Math.exp(-netAge * 3) : 0, nl = b.s * .5 * (1 + (netAge >= 0 ? .5 * Math.sin(netAge * 16) * ex + .28 * Math.exp(-netAge * 2) : 0)), sw = netAge >= 0 ? Math.sin(netAge * 20) * ex * b.s * .07 : 0, cx = (rimL.x + rimR.x) / 2, w0 = rimR.x - rimL.x, j, c;
        g.strokeStyle = 'rgba(255,255,255,.62)'; g.lineWidth = 1.2;
        for (c = 0; c <= 6; c++) { g.beginPath(); for (j = 0; j <= 5; j++) { var t2 = j / 5, ww = lerp(w0, w0 * .52, t2), px2 = cx + (c / 6 - .5) * ww + sw * t2 * t2 + (j % 2 ? 0 : 0), py2 = rimL.y + rimShake + nl * t2; if (j) g.lineTo(px2, py2); else g.moveTo(px2, py2); } g.stroke(); }
        for (j = 1; j <= 5; j++) { var t3 = j / 5, w3 = lerp(w0, w0 * .52, t3); g.beginPath(); g.moveTo(cx - w3 / 2 + sw * t3 * t3, rimL.y + rimShake + nl * t3); g.lineTo(cx + w3 / 2 + sw * t3 * t3, rimL.y + rimShake + nl * t3); g.stroke(); }
      }
      var below = bp.y > rimL.y + 4 && S.res && S.res.out === 'gol'; if (below) { S.gy = b.gy + 6; ball(bp.x, bp.y, br); } net();
      g.strokeStyle = '#f97316'; g.shadowColor = '#f97316'; g.shadowBlur = 12; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(rimL.x, rimL.y + rimShake); g.lineTo(rimR.x, rimR.y + rimShake); g.stroke(); g.shadowBlur = 0;
      /* jugador */
      var jmp = rel ? Math.sin(clamp((S.t - (S.f0 || 0) + .12) / .75, 0, 1) * Math.PI) * b.s * .42 : 0, crouch = S.ph === 'cast' ? Math.sin(pre * Math.PI * .5) * b.s * .14 : 0, arms = rel ? 1 : S.ph === 'cast' ? .45 + pre * .4 : .22, px = w2c(0, 0);
      person(px.x, px.y - jmp + crouch, b.s * 1.95, mode === 'shoot' ? col : '#fb7185', .25, arms, 0, { st: rel ? .12 : 0 });
      if (!below) { S.gy = b.gy + 6; ball(bp.x, bp.y, br); }
      if (mode === 'save') drawContest(b); else if (mode === 'pick' || mode === 'reveal') drawDefender(b);
      if (LINE && (S.ph === 'aim' || S.ph === 'cast')) aimBask(b);
    }
    /* ───── línea de puntería (baloncesto): 1 alineación con el aro (vista de arriba), 2 arco, 3 fuerza cargando ───── */
    function arcPts(th) {
      var G0 = 9.81, x0 = .42, y0 = 2.0, D = S.D, dx = D - x0, dh = 3.05 - y0, c = Math.cos(th), sn = Math.sin(th), den = 2 * c * c * (dx * Math.tan(th) - dh), v = den > 0 ? Math.sqrt(G0 * dx * dx / den) : 8, pts = [], i;
      for (i = 0; i <= 32; i++) { var x = x0 + dx * i / 32, tt = (x - x0) / (v * c), y = y0 + v * sn * tt - G0 * tt * tt / 2; pts.push(w2c(x, y)); } return pts;
    }
    function aimBask(b) {
      var zx = stages[0].zone, zy = stages[1].zone, zp = stages[2].zone, w0 = Math.max(4, b.s * .09), w1 = Math.max(3, b.s * .06);
      /* 1 · alineación: aro visto desde arriba, el balón se mueve de lado a lado */
      var ax = sv('x', null);
      if (ax != null || S.st === 0) {
        var pw = Math.min(W * .44, 200), ph = 62, px0 = W / 2 - pw / 2, py0 = 10, cx = W / 2, cy = py0 + ph / 2 + 4, mpx = (pw * .44) / .55, act0 = S.st === 0 && S.ph === 'aim';
        g.save(); g.globalAlpha = act0 ? 1 : .7; g.fillStyle = 'rgba(3,6,11,.78)'; g.strokeStyle = act0 ? col : 'rgba(255,255,255,.25)'; g.lineWidth = 1.5; g.beginPath(); if (g.roundRect) g.roundRect(px0, py0, pw, ph, 12); else g.rect(px0, py0, pw, ph); g.fill(); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '700 9px "JetBrains Mono",monospace'; g.textAlign = 'left'; g.fillText('ALINEACIÓN', px0 + 8, py0 + 12);
        var zl = cx + (zx[0] - .5) * 2 * .55 * mpx, zr = cx + (zx[1] - .5) * 2 * .55 * mpx; g.fillStyle = 'rgba(34,197,94,.28)'; g.fillRect(zl, cy - 16, zr - zl, 32);
        g.strokeStyle = '#f97316'; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, .23 * mpx, .23 * mpx * .55, 0, 0, TWO); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + .23 * mpx + 8, cy - 14); g.lineTo(cx + .23 * mpx + 8, cy + 14); g.stroke();
        var bv = ax != null ? ax : .5, bxx = cx + (bv - .5) * 2 * .55 * mpx, okA = bv >= zx[0] && bv <= zx[1]; g.fillStyle = '#f97316'; g.shadowColor = okA ? '#22c55e' : '#fb7185'; g.shadowBlur = 12; g.beginPath(); g.arc(bxx, cy, .12 * mpx * .8, 0, TWO); g.fill(); g.shadowBlur = 0; g.restore();
      }
      if (S.st < 1) return;
      /* 2 · arco: la curva sube y baja; las guías verdes marcan el arco bueno */
      var yv = sv('y', .5), th = (40 + yv * 26) * Math.PI / 180, pts = arcPts(th);
      if (S.st === 1) { var ga = arcPts((40 + zy[0] * 26) * Math.PI / 180), gb = arcPts((40 + zy[1] * 26) * Math.PI / 180); seg(ga, 0, 1, 2, 2, 'rgba(34,197,94,.45)'); seg(gb, 0, 1, 2, 2, 'rgba(34,197,94,.45)'); g.save(); g.setLineDash([9, 8]); g.lineDashOffset = -S.t * 50; var okY = yv >= zy[0] && yv <= zy[1]; seg(pts, 0, 1, w0, w1, okY ? 'rgba(' + rgb + ',.95)' : 'rgba(255,255,255,.8)', okY ? col : null); g.restore(); }
      else powerTrack(pts, zp, S.st > 2 ? S.vals[2] : S.cv, w0, w1);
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
      S.rimT = S.netT = S.bbT = null; void yS2;
      var inZ = function (i) { var z = stages[i].zone; return S.vals[i] >= z[0] && S.vals[i] <= z[1]; }, okx = inZ(0), oky = inZ(1), okp = inZ(2), nOk = (okx ? 1 : 0) + (oky ? 1 : 0) + (okp ? 1 : 0);
      var want = nOk === 3 ? true : nOk === 2 ? ((o.bsk || {}).mate && BTYPE.indexOf(btype) === 0 ? true : Math.random() < .3) : false, tries = 0;
      S.sim = nOk === 3 ? makeSim(S.D, theta, p, L) : simB(S.D, theta, p, L, gauss() * noise);
      if (want && !S.sim.made) S.sim = makeSim(S.D, theta, p, L);
      while (!want && S.sim.made && tries++ < 6) S.sim = simB(S.D, theta, p + (p >= .5 ? 1 : -1) * (.08 + tries * .03), L + (L >= 0 ? 1 : -1) * .06, 0);
      var m = S.sim.made; S.perfect = m && nOk === 3 && Math.abs(S.vals[0] - .5) < .06 && Math.abs(p - .5) < .03;
      var z1 = stages[1].zone, z2 = stages[2].zone, noteB = m ? (nOk === 3 ? (S.perfect ? 'Alineación, arco y fuerza perfectos' : '') : 'Ha entrado con algo de suerte') : !okx ? 'Mal alineado con el aro' : !oky ? (S.vals[1] < z1[0] ? 'Arco demasiado plano' : 'Arco demasiado alto') : !okp ? (p > z2[1] ? 'Demasiada fuerza' : 'Te quedaste corto') : 'Casi: dos de tres en verde';
      S.res = { out: m ? 'gol' : 'fuera', col: btype.col, why: !m && S.sim.rim ? 'aro' : !m && S.sim.board ? 'tablero' : '', perfect: S.perfect, swish: m && !S.sim.rim && !S.sim.board, p: p, note: noteB }; S.ph = 'fly'; S.f0 = S.t;
    }
    /* contestar el tiro rival (timing de salto) */
    function startContest() {
      S.D = [3.2, 5.2, 7.2][Math.floor(Math.random() * 3)]; btype = BTYPE[S.D === 3.2 ? 0 : S.D === 5.2 ? 1 : 2]; S.rel = 1.15 + Math.random() * .35; S.ph = 'wait'; S.t = 0; S.jump = null; hint.textContent = 'Pulsa SALTAR justo cuando el aro de luz se cierre sobre el tirador';
    }
    function jump() { if (S.ph !== 'wait' || S.jump != null) return; S.jump = S.t; KG.beep(380, .06, 'triangle', .05); }
    function releaseOpp() {
      var q = S.jump == null ? 0 : clamp(1 - Math.abs(S.jump + .22 - S.rel) / .3, 0, 1), blocked = (o.bsk || {}).tapon ? q > .5 && Math.random() < .85 : q > .72 && Math.random() < .58, made = Math.random() < clamp(.52 - (rating - 75) / 220, .28, .62);
      var p = .5 + (made ? gauss() * .05 : (Math.random() < .5 ? -1 : 1) * (.09 + Math.random() * .1)) * (1 + q * .8); var th = (50 + gauss() * 3) * Math.PI / 180, L = (made ? .02 : .12) * gauss();
      S.sim = simB(S.D, th, p, L, 0); if (blocked) { var bp0 = [], k0, x0 = .32, y0 = 2.15; for (k0 = 0; k0 <= 10; k0++) bp0.push({ x: x0 + k0 * .045, y: y0 + k0 * .09 - k0 * k0 * .002 }); var hx0 = bp0[10].x, hy0 = bp0[10].y; for (k0 = 1; k0 <= 46; k0++) { var tt0 = k0 / 46; bp0.push({ x: hx0 - tt0 * 3.4, y: Math.max(.12, hy0 + tt0 * 1.1 - tt0 * tt0 * (hy0 + 1.2)) }); } S.sim = { path: bp0, made: false, rim: 0, board: 0 }; S.blocked = true; S.blockI = 10; }
      S.res = { out: blocked ? 'parada' : S.sim.made ? 'gol' : 'fuera', col: btype.col, q: q }; S.ph = 'fly'; S.f0 = S.t; hint.textContent = '';
    }
    function drawContest(b) {
      if (S.ph === 'wait') { var u = clamp(S.t / S.rel, 0, 1), rr = (1 - u) * b.s * 1.8 + b.s * .35, c0 = w2c(0, 1.2); g.strokeStyle = u > .8 ? '#fff' : 'rgba(' + rgb + ',.9)'; g.lineWidth = 3; g.shadowColor = col; g.shadowBlur = 12; g.beginPath(); g.arc(c0.x, c0.y, rr, 0, TWO); g.stroke(); g.setLineDash([4, 5]); g.beginPath(); g.arc(c0.x, c0.y, b.s * .35, 0, TWO); g.stroke(); g.setLineDash([]); g.shadowBlur = 0; if (S.t >= S.rel) releaseOpp(); }
      var j = S.jump == null ? 0 : clamp(1 - Math.abs(S.t - S.jump - .22) / .3, 0, 1), bxx = S.blocked ? .62 : .9, jx = w2c(bxx, 0); if (S.blocked && S.ph !== 'wait') j = Math.max(j, Math.sin(clamp((S.t - S.f0 + .1) / .8, 0, 1) * Math.PI));
      person(jx.x, jx.y - j * b.s * (S.blocked ? .78 : .5), b.s * 2.1, col, -.3, .25 + j * .75, 0);
      if (S.blocked && S.ph === 'fly') { var ii = Math.floor((S.t - S.f0) / .0167 * (mode === 'reveal' ? .95 : .6)); if (ii >= S.blockI && ii < S.blockI + 14) { var hp = w2c(S.sim.path[S.blockI].x, S.sim.path[S.blockI].y), a0 = 1 - (ii - S.blockI) / 14; g.save(); g.globalAlpha = a0; g.strokeStyle = '#fff'; g.shadowColor = col; g.shadowBlur = 18; g.lineWidth = 3; for (var r0 = 0; r0 < 8; r0++) { var an = r0 / 8 * TWO; g.beginPath(); g.moveTo(hp.x + Math.cos(an) * b.s * .18, hp.y + Math.sin(an) * b.s * .18); g.lineTo(hp.x + Math.cos(an) * b.s * (.3 + (1 - a0) * .4), hp.y + Math.sin(an) * b.s * (.3 + (1 - a0) * .4)); g.stroke(); } g.restore(); if (!S.blockSfx) { S.blockSfx = 1; KG.beep(140, .12, 'square', .08); } } }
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
      if (mode === 'pick') for (var c3 = 0; c3 < 3; c3++) for (var rr3 = 0; rr3 < 2; rr3++) { var za = rr3 * .18, zb = za + .18, a0 = lerp(bx0, bx1, c3 / 3), a1 = lerp(bx0, bx1, (c3 + 1) / 3), z1 = TP(a0, za), z2 = TP(a1, za), z3 = TP(a1, zb), z4 = TP(a0, zb), on2 = S.sel && S.sel.c === c3 && S.sel.r === rr3; g.fillStyle = 'rgba(' + rgb + ',' + (on2 ? .38 : .08) + ')'; g.beginPath(); g.moveTo(z1.x, z1.y); g.lineTo(z2.x, z2.y); g.lineTo(z3.x, z3.y); g.lineTo(z4.x, z4.y); g.closePath(); g.fill(); g.strokeStyle = 'rgba(' + rgb + ',' + (on2 ? .95 : .4) + ')'; g.lineWidth = on2 ? 3 : 1.2; g.setLineDash(on2 ? [] : [5, 6]); g.stroke(); g.setLineDash([]); }
      var op = TP(.5 + (box ? -.12 : .12), .02), opx = op.x, swing = .1, oyo = 0, dyN = TP(.5, .2).y - TP(.5, .02).y;
      if (mode === 'pick') { if (S.sel) { var tgt = TP(lerp(bx0, bx1, (S.sel.c + .5) / 3), .02).x; S.ox = (S.ox == null ? op.x : S.ox) + (tgt - (S.ox == null ? op.x : S.ox)) * .14; opx = S.ox; S.oy = (S.oy || 0) + (S.sel.r * dyN - (S.oy || 0)) * .14; oyo = S.oy; } }
      else if (mode === 'reveal' && S.fly && S.res) { var rt = clamp((S.t - S.fly.t0 + .25) / S.fly.T, 0, 1), tg2 = TP(lerp(bx0, bx1, ((o.zi % 3) + .5) / 3), .02).x, ez = rt * rt * (3 - 2 * rt); opx = lerp(op.x, tg2, ez); oyo = Math.floor(o.zi / 3) * dyN * ez; if (S.res.reach && rt >= 1) swing = .9; }
      person(opx, op.y + 26 + oyo, H * .2 * (1 + oyo / H * .8), mode === 'pick' ? col : '#fb7185', 0, swing, 0, { rq: 1 });
      var pl = TP(.5 + (box ? .18 : -.18), 1.0), bs = { x: pl.x, y: pl.y - 6 }, bp = { x: bs.x, y: bs.y, r: Math.max(5, W * .013) };
      person(pl.x, pl.y + 18, H * .3, mode === 'pick' ? '#fb7185' : col, 0, S.ph === 'cast' || (S.ph === 'fly' && mode === 'reveal') ? .8 : .15, 0, { rq: 1 }); bp.y = pl.y - H * (S.ph === 'cast' ? .22 : .05) - (S.ph === 'cast' ? Math.sin(Math.min(1, (S.t - S.castT) * 2) * Math.PI) * H * .06 : 0);
      if (S.fly) { var f = S.fly, u3 = clamp((S.t - f.t0) / f.T, 0, 1); bp.x = lerp(f.x0, f.x1, u3); bp.y = lerp(f.y0, f.y1, u3) - Math.sin(Math.PI * u3) * H * (f.arc || .16); bp.r *= 1 - .35 * u3; S.gy = lerp(f.y0 + 30, f.y1, u3) + 3; if (u3 >= 1 && S.ph === 'fly') { S.bnT = S.t; settle(); } if (S.ph === 'res' && S.res && S.res.reach) { var rr2 = clamp((S.t - S.rt) / .6, 0, 1); bp.x = lerp(f.x1, f.x0, rr2); bp.y = lerp(f.y1, f.y0, rr2) - Math.sin(Math.PI * rr2) * H * .14; bp.r = Math.max(5, W * .013) * (.65 + .35 * rr2); } }
      if (S.fly && S.ph === 'res' && S.res && !S.res.reach && S.bnT != null) { var bk = S.t - S.bnT, bh = H * .11 * Math.exp(-bk * 3.2) * Math.abs(Math.sin(bk * 7.5)); bp.y = S.fly.y1 - bh; bp.x = S.fly.x1 + bk * W * .05 * (S.fly.x1 < W / 2 ? -1 : 1) * .6; S.gy = S.fly.y1 + 3; if (bk < .5) { g.strokeStyle = 'rgba(255,255,255,' + (.5 * (1 - bk * 2)) + ')'; g.lineWidth = 2; g.beginPath(); g.ellipse(S.fly.x1, S.fly.y1 + 3, W * .02 * (1 + bk * 6), W * .006 * (1 + bk * 6), 0, 0, TWO); g.stroke(); } }
      ball(bp.x, bp.y, bp.r);
    }
    function castTen() {
      var s0 = stages[0], p = S.vals[1], zs = stages[1].zone, q = p < zs[0] ? p / zs[0] : p <= zs[1] ? 1 : Math.max(0, 1 - (p - zs[1]) / (1 - zs[1])), u = (S.vals[0] - s0.inner[0]) / (s0.inner[1] - s0.inner[0]) + gauss() * (1 - q) * .14, long = p > .94, net = p < .22;
      var ok = u >= 0 && u <= 1 && !long && !net, ace = ok && q > .9 && (u < .15 || u > .85), box = S.box || 0, bx0 = box ? .5 : 0, bx1 = box ? 1 : .5, tb = o.btype | 0, tp = TP(lerp(bx0, bx1, clamp(u, -.15, 1.15)), long ? -.05 : net ? .55 : tb === 2 ? .3 : tb === 0 ? .1 : .17), pl = TP(.5 + (box ? .18 : -.18), 1);
      S.fly = { x0: pl.x, y0: pl.y - 30, x1: tp.x, y1: tp.y, t0: S.t, T: lerp(.9, .5, clamp(p, 0, 1)) * (tb === 0 ? .8 : tb === 2 ? 1.2 : 1), arc: tb === 0 ? .1 : tb === 2 ? .07 : .2 }; S.res = { out: ok ? 'gol' : 'fuera', b: tb, ace: ace, q: q, fault: !ok, why: long ? 'larga' : net ? 'red' : !ok ? 'fuera' : '', perfect: ace, col: 1 }; S.ph = 'fly';
    }

    /* ═════════ bucle y desenlace ═════════ */
    function cast() { S.ph = 'cast'; }
    function settle() {
      if (S.ph === 'res') return; S.ph = 'res'; S.rt = S.t; var r = S.res, txt, c2; S.cheer = o.fav === false ? .12 : r.out === 'fuera' ? .4 : 1; S.fx = { t: S.t, mag: r.out === 'gol' ? (r.perfect ? 1.7 : 1.1) : r.out === 'parada' ? 1.3 : .4, c: r.out === 'gol' ? rgb : r.out === 'parada' ? '251,191,36' : '' };
      if (sp === 'futbol') txt = r.fire && r.out === 'gol' ? '¡TIRO EN LLAMAS!' : r.out === 'gol' ? (r.why === 'poste-dentro' ? '¡POSTE Y DENTRO!' : r.perfect ? (FK ? '¡GOLAZO!' : '¡ESCUADRA!') : '¡GOL!') : r.out === 'parada' ? '¡PARADA!' : r.why === 'barrera' ? '¡BARRERA!' : r.why === 'poste' ? '¡AL POSTE!' : r.why === 'larguero' ? '¡AL LARGUERO!' : '¡FUERA!';
      else if (sp === 'baloncesto') txt = r.out === 'gol' ? (r.swish ? '¡LIMPIA!' : btype.pts === 3 ? '¡TRIPLE!' : '¡CANASTA!') : r.out === 'parada' ? '¡TAPÓN!' : r.why === 'aro' ? '¡AL ARO!' : r.why === 'tablero' ? '¡TABLERO!' : '¡FALLO!';
      else txt = mode === 'reveal' ? (r.out === 'gol' ? (r.b === 2 ? '¡DEJADA!' : r.perfect ? '¡ACE!' : '¡PUNTAZO!') : r.out === 'parada' ? (r.b === 2 ? '¡LLEGA A LA DEJADA!' : '¡BUEN RESTO!') : r.why === 'red' ? '¡A LA RED!' : '¡FALTA!') : r.ace ? '¡ACE!' : r.out === 'gol' ? '¡SAQUE DENTRO!' : r.why === 'red' ? '¡A LA RED!' : '¡FALTA!';
      c2 = (mode === 'shoot' || mode === 'reveal') ? (r.out === 'gol' ? col : '#fbbf24') : (r.out === 'gol' ? '#fb7185' : col); say(txt, c2); if (r.out === 'gol' && (mode === 'shoot' || mode === 'reveal') && o.fav !== false) { KG.sfx.ok(); } else if (mode === 'save' && r.out === 'parada') KG.sfx.ok(); else KG.sfx.bad();
      var big = (mode === 'shoot' || mode === 'reveal') && r.out === 'gol' && o.cel !== false && window.KGA && sp !== 'tenis';
      if (big) KGA.celebrate({ color: o.celColor || rgb2hex(), sub: txt, style: o.celStyle, ms: mode === 'reveal' ? 1800 : 2500 });
      if (mode !== 'pick' && o.fav !== false) { if ((mode === 'shoot' || mode === 'reveal') && r.out === 'gol') { if (!big || r.perfect) celebrate(r.perfect ? 3 : 2, rgb2hex()); } else if (mode === 'save' && r.out === 'parada') celebrate(2, rgb2hex()); else if (mode === 'reveal' && r.out === 'parada') celebrate(1, rgb2hex()); }
      var nt = KG.$('.kt-note', root); if (nt && r.note) { nt.textContent = r.note; nt.style.color = r.out === 'gol' ? '#fff' : '#fecaca'; nt.classList.add('on'); }
      if (o.fav !== false && (r.perfect || (mode === 'save' && r.out === 'parada') || (mode === 'reveal' && r.out !== 'fuera'))) { var bb = pop.getBoundingClientRect(); KG.burst(bb.left + bb.width / 2, bb.top + 10, col, 22); }
      setTimeout(function () { if (done0) return; done0 = true; root.classList.add('out'); setTimeout(function () { var cb = o.done; stop(); if (cb) cb(r); }, 220); }, mode === 'reveal' ? 1900 : big ? 2500 : r.note && mode === 'shoot' ? 1900 : 1250);
    }
    function syncK() { if (S.keeper && S.fly) S.keeper.t0 = S.fly.t0 + S.fly.T * (S.fly.tmax || 1) - .56 * .4; }
    function frame(now) {
      raf = requestAnimationFrame(frame); var dt = Math.min(.05, (now - (S.last || now)) / 1000); S.last = now; if (mode === 'reveal' && S.fly && S.ph === 'fly' && sp !== 'baloncesto') { var uq = (S.t - S.fly.t0) / S.fly.T; if (uq > .7 && uq < 1) dt *= .5; } S.dt = dt; S.spin = (S.spin || 0) + dt * (S.ph === 'fly' ? 16 : 1.2); S.t += dt; S.cheer = (S.cheer || 0) * Math.pow(.5, dt / 1.1);
      if (mode === 'shoot') {
        if (S.ph === 'aim') { var cs2 = stages[S.st]; S.cv = val(S.st); if (cs2.hold) { if (S.holding && S.t - S.hT0 > 2.6) release(); else if (!S.holding && S.t - S.bt0 > 8) { S.cv = .3 * (cs2.zone ? cs2.zone[0] : .5); lock(); } } else if (S.t - S.bt0 > 7) lock(); setMark(); }
        else if (S.ph === 'cast' && S.t - S.castT > .35) { if (o.defer) deferred(); else if (sp === 'futbol') castFut(); else if (sp === 'baloncesto') castBask(); else castTen(); setMark(); }
      } else if (mode === 'pick') { var left = Math.max(0, (o.time || 9) - S.t); if (hint) var PH = sp === 'futbol' ? ['Toca una zona de la portería', 'Pulsa ¡ME LANZO! o espera'] : sp === 'baloncesto' ? ['Adivina desde dónde tira y cierra esa distancia', 'Pulsa ¡ME PLANTO! o espera'] : ['Elige lado y profundidad: fondo (golpes largos) o red (dejadas)', 'Pulsa ¡VOY! o espera']; hint.textContent = PH[S.sel ? 1 : 0] + ' · ' + Math.ceil(left) + ' s'; if (left <= 0) commit(); }
      else if (mode === 'reveal') { if (sp === 'baloncesto' && S.ph === 'wait' && S.t > .7) { S.ph = 'fly'; S.f0 = S.t; } }
      else {
        if (sp === 'futbol') { if (S.ph === 'wait' && S.t > 1.0 && !S.fly) resolveFutSave(); }
      }
      if (S.keeper && S.fly && !S.keeper.sy) { S.keeper.sy = 1; syncK(); }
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
  window.KGT = { shot: shot, stop: stop, simB: simB, penalty: penalty, KZ: KZ, wood: wood, resolve: resolve, BTYPE: BTYPE, freekick: freekick, confetti: confetti, fireworks: fireworks, firework: firework, rain: rain, celebrate: celebrate };
})();
