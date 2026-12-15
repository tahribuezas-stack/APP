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
    stop(); var sp = o.sport, mode = o.mode, host = o.host, col = KG.sports[sp].c, rgb = KG.sports[sp].rgb, rating = o.rating || 75, S, FK = sp === 'futbol' && o.kind === 'falta';
    /* G1b · cámara angulada (Modo carrera): el partido pasa o.ang (-1 izquierda … 1 derecha, visto por quien tira) y o.dist */
    var ANGM = sp === 'futbol' && !o.defer && !FK && (mode === 'shoot' || mode === 'save') && o.ang != null;
    var SIDE = FK ? (o.side | 0) : (!ANGM && mode === 'shoot' && sp === 'futbol' && o.side ? (o.side < 0 ? -.7 : .7) : 0), stages = mode === 'shoot' ? (sp === 'tenis' && o.btype === 2 ? [STG.tenis[0], { k: 'p', n: 'TOQUE', zone: [.3, .62], sp: .9 }] : STG[FK ? 'falta' : sp]) : [], done0 = false;
    /* Lanzamiento con LÍNEA (fútbol y baloncesto): la línea barre de lado, luego arriba/abajo, y la potencia se carga
       manteniendo pulsado (gris/azul = flojo, verde = óptimo, rojo = exceso). Tenis sigue con barras (bloque G3). */
    var LINE = mode === 'shoot' && (sp === 'futbol' || sp === 'baloncesto');
    /* Tiro en llamas: la línea se curva y aparece una zona de fuego en un sitio al azar; hay que soltar dentro. */
    var FIRE = mode === 'shoot' && sp === 'futbol' && !FK && !!o.fire; if (FIRE) { var fa0 = .3 + Math.random() * .42; stages = stages.concat([{ k: 'f', n: 'LLAMAS', zone: [fa0, fa0 + .13], sp: 1.55, hold: 1, curve: Math.random() < .5 ? -1 : 1 }]); }
    /* G1b · «Tiro con efecto»: barra de efecto antes de la potencia (como la falta del Duelo) y balón con curva */
    var CURVE = mode === 'shoot' && sp === 'futbol' && !FK && !o.defer && !!o.curve;
    if (CURVE) { var ipc = stages.map(function (s0) { return s0.k; }).indexOf('p'); stages = stages.slice(0, ipc).concat([{ k: 'e', n: 'EFECTO', gold: [[.06, .24], [.76, .94]], sp: .8 }], stages.slice(ipc)); }
    var btype = sp === 'baloncesto' ? (typeof o.btype === 'number' ? BTYPE[o.btype] : o.btype || BTYPE[(function () { var q = Math.random(); return q < .2 ? 0 : q < .6 ? 1 : 2; })()]) : null;
    /* Dificultad según la distancia: lejos = más rápido y zona verde más fina; cerca = más lento y más gorda. */
    var DN = 0, DF = 0, BSK = o.bsk || {}, BD = btype ? btype.D : 5;
    if (sp === 'futbol' && mode === 'shoot') { DN = clamp(((o.dist != null ? o.dist : FK ? 240 : 105) - 90) / 290, 0, 1); DF = Math.pow(clamp(((o.dist != null ? o.dist : FK ? 240 : 105) - 190) / 190, 0, 1), 1.25); }
    if (sp === 'futbol' && mode === 'save' && o.dist != null) DN = clamp((o.dist - 90) / 290, 0, 1);
    if (sp === 'baloncesto' && mode === 'shoot') { var bi0 = BTYPE.indexOf(btype); if (o.dist != null && !o.defer && bi0 >= 0) BD = clamp(o.dist / 33.5, [2.5, 3.45, 7.1][bi0], [3.45, 7.1, 8.6][bi0]); DN = clamp((BD - 2.6) / 5.6, 0, 1); }
    if (LINE) stages = stages.map(function (s0) {
      /* G1c · desde muy lejos (DF) la línea de apuntar va mucho más rápida y la zona verde se estrecha más (fútbol) */
      if (!s0.zone || s0.k === 'f') return Object.assign({}, s0, { sp: s0.sp * lerp(.88, 1.22, DN) * (1 + (s0.k === 'f' ? .25 : .95) * DF) });
      var z = s0.zone, m = (z[0] + z[1]) / 2, h = (z[1] - z[0]) / 2 * lerp(1.3, .66, DN) * (1 - .24 * DF) * (sp === 'baloncesto' && BSK.tirador && BD > 6.5 ? 1.35 : 1);
      return Object.assign({}, s0, { zone: [Math.max(.02, m - h), Math.min(.98, m + h)], sp: s0.sp * lerp(.82, 1.22, DN) * (1 + .3 * DF) });
    });
    var title = mode === 'reveal' ? (o.title || '') : mode === 'pick' ? (o.title || 'Elige tu lanzamiento') : mode === 'shoot' ? (sp === 'futbol' ? (FK ? 'Tu falta' : 'Tu disparo') : sp === 'baloncesto' ? btype.n + ' · ' + btype.pts + ' pts' : 'Tu saque') : (sp === 'futbol' ? 'Defiende el disparo' : sp === 'baloncesto' && btype && o.pm != null ? 'Defiende: ' + btype.n.toLowerCase() : 'Contesta el tiro');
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
    var WAIT = sp === 'futbol' && mode === 'save' && !!o.wait;   /* G1b · pausa de 5 s antes del tiro rival */
    if (WAIT) title = 'Para el disparo';
    /* G1b · nombres de quien tira y del portero */
    var VSB = sp === 'baloncesto' && !o.defer && o.who && (mode === 'shoot' || mode === 'save');   /* G2 · quién tira y quién salta */
    var vs = VSB ? '<div class="kt-vs"><span><i>' + (mode === 'save' ? 'Tira' : 'Tiras') + '</i><b>' + KG.esc(o.who) + '</b></span>' + (o.gk ? '<span><i>Salta</i><b>' + KG.esc(o.gk) + '</b></span>' : '') + '</div>' : sp === 'futbol' && (o.who || o.gk) ? '<div class="kt-vs">' + (o.who ? '<span><i>' + (mode === 'save' ? 'Tira' : 'Tiras') + '</i><b>' + KG.esc(o.who) + '</b></span>' : '') + (o.gk ? '<span><i>' + (mode === 'save' ? 'Tu portero' : 'Portero') + '</i><b>' + KG.esc(o.gk) + '</b></span>' : '') + '</div>' : '';
    var html = '<div class="kt-top"><small class="kg-mono">' + KG.esc(o.label || '') + '</small><b>' + KG.esc(title) + '</b></div>' + vs +
      '<div class="kt-sc"><canvas></canvas>' + (yS ? '<div class="kt-by" data-i="' + stages.indexOf(yS) + '"><span>' + yS.n + '</span><div class="kt-bar v">' + segs(yS) + '<b class="kt-k"></b></div></div>' : '') + '<div class="kt-pop"></div></div>' +
      (mode === 'shoot' ? '<div class="kt-chips">' + chips + '</div><div class="kt-pn">' + hStages.map(function (s) { return barH(s, stages.indexOf(s)); }).join('') + '</div><button type="button" class="kt-go" id="kt-go">PARAR</button>' : mode === 'reveal' ? '' : mode === 'pick' ? '<div class="kt-hint" id="kt-hint"></div>' + opts + '<button type="button" class="kt-go" id="kt-go">' + (sp === 'baloncesto' ? '¡ME PLANTO!' : sp === 'tenis' ? '¡VOY!' : '¡ME LANZO!') + '</button>' : '<div class="kt-hint" id="kt-hint"></div><button type="button" class="kt-go" id="kt-go"' + (sp === 'baloncesto' ? '>SALTAR' : WAIT ? ' disabled>ELIGE DÓNDE TIRARTE' : ' style="display:none">OK') + '</button>');
    var root = KG.el('div', 'kt kt-' + sp + ' kt-' + mode + (o.fs ? ' kt-fs' : '') + (LINE ? ' kt-line' : ''), html); host.appendChild(root);
    if (LINE || WAIT) { var nt0 = KG.el('div', 'kt-note', ''); KG.$('.kt-sc', root).appendChild(nt0); }
    var cvs = KG.$('canvas', root), g = cvs.getContext('2d'), sc = KG.$('.kt-sc', root), W = 300, H = 300, DPR = 1, hint = KG.$('#kt-hint', root), pop = KG.$('.kt-pop', root);
    S = { st: 0, vals: [], t: 0, ph: mode === 'shoot' ? 'aim' : 'wait', lockAt: 0, bt0: 0, res: null, fly: null, last: 0, sel: null, bk: null, perfect: false };
    function size() { var r = sc.getBoundingClientRect(); DPR = Math.min(2, devicePixelRatio || 1); W = Math.max(240, r.width); H = Math.max(200, r.height); cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR); g.setTransform(DPR, 0, 0, DPR, 0, 0); }
    size(); var rs = function () { size(); }; window.addEventListener('resize', rs);
    S.off = function () { window.removeEventListener('resize', rs); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', kup); window.removeEventListener('pointerup', pup); window.removeEventListener('pointercancel', pup); root.remove(); };
    cur = S;
    var DIF = clamp(1 + (rating - 72) / 90, .85, 1.35);
    function say(t, c, tip) { pop.classList.toggle('tip', !!tip); pop.textContent = t; pop.style.color = c || '#fff'; pop.classList.remove('on'); void pop.offsetWidth; pop.classList.add('on'); }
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
      if (tip) say(tip, tip.indexOf('Fuera') === 0 || tip === 'DEMASIADO FUERTE' || tip === 'Sin llamas' ? '#fb7185' : tip === 'FLOJO' ? '#7dd3fc' : tip === '¡FUEGO!' ? '#fb923c' : col, LINE);
      S.st++; S.bt0 = S.t; S.ph0 = Math.random() * 2; if (S.st >= stages.length) { S.ph = 'cast'; S.castT = S.t; } setMark();
    }
    function kd(e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (e.repeat) return; act(); } }
    function kup(e) { if (e.key === ' ' || e.key === 'Enter') release(); }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', kup);
    function act() { if (mode === 'shoot') press(); else if (mode === 'pick') commit(); else if (sp === 'baloncesto') jump(); else if (WAIT && S.sel && S.ph === 'wait' && S.t < S.wEnd - KRUN) { S.wEnd = S.t + KRUN; KG.beep(600, .06, 'triangle', .05); } }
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
      var r = cvs.getBoundingClientRect(), x = (e.clientX - r.left) * (W / r.width), y = (e.clientY - r.top) * (H / r.height); if (S.ph === 'done' || S.ph === 'res' || S.fly) return;
      var uv = invGU(x, y);
      if (WAIT) { if (uv.u > -.12 && uv.u < 1.12 && uv.v > -.25 && uv.v < 1.3) { S.sel = { u: clamp(uv.u, .03, .97), v: clamp(uv.v, .04, .96), c: clamp(Math.floor(uv.u * 3), 0, 2), r: uv.v > .5 ? 1 : 0 }; KG.beep(440 + uv.v * 260, .04, 'triangle', .04); if (goB) { goB.disabled = false; goB.textContent = '¡LISTO!'; } } return; }
      if (uv.u >= -.02 && uv.u <= 1.02 && uv.v >= -.06 && uv.v <= 1.06) { S.sel = { c: clamp(Math.floor(uv.u * 3), 0, 2), r: uv.v > .5 ? 1 : 0 }; KG.beep(440, .04, 'triangle', .04); }
    });

    /* ═════════ FÚTBOL ═════════ */
    /* ───── G1b · cámara 3D: la portería (7,32 × 2,44 m, 2 m de fondo) se proyecta desde detrás del que tira.
       Con o.ang la cámara gira según el lado y la distancia; sin él (Duelo) mira de frente, como antes. ───── */
    var CAM = null, FIT = null;
    function v3(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function nrm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
    (function camInit() {
      var lat = ANGM ? clamp(+o.ang || 0, -1, 1) : 0, dm = clamp((o.dist != null ? o.dist : 105) / 9.5, 9, 38);
      var yaw = ANGM ? clamp(Math.asin(clamp(lat * 24 / Math.max(dm, 13), -1, 1)), -.7, .7) : 0, Dv = 15 + dm * .18, chh = 1.5 + dm * .03;
      var P = [Math.sin(yaw) * Dv, chh, Math.cos(yaw) * Dv], F = nrm(v3([0, 1.05, 0], P)), R = nrm([-F[2], 0, F[0]]), U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]];
      CAM = { P: P, F: F, R: R, U: U, yaw: yaw, dm: dm };
    })();
    function proj(X, Y, Z) { var d = v3([X, Y, Z], CAM.P), zc = dot3(d, CAM.F); if (zc < .3) zc = .3; return [dot3(d, CAM.R) / zc, -dot3(d, CAM.U) / zc, zc]; }
    /* rectángulo de referencia del encuadre (el de siempre) y ajuste de la proyección a él */
    /* G1c · la portería se ve más pequeña cuanto más lejos se tira (al parar, la reducción es menor para poder tocarla bien) */
    var GS = ANGM ? (mode === 'save' ? lerp(1.08, .7, DN) : lerp(1.1, .48, DN)) : FK ? .88 : 1;
    function RB() { var w0 = Math.min(W * .56, H * 1.0), h0 = Math.min(H * .34, w0 * .36), w = w0 * GS, h = h0 * GS; return { x: (W - w) / 2 - (yS ? 10 : 0) - (SIDE ? (fkStart(SIDE) - .5) * w * 1.1 : 0), y: H * .15 + Math.max(0, h0 - h) * .8, w: w, h: h, h0: h0 }; }
    function camFit() {
      if (FIT && FIT.W === W && FIT.H === H) return FIT; var B = RB(), c = [proj(-3.66, 0, 0), proj(3.66, 0, 0), proj(3.66, 2.44, 0), proj(-3.66, 2.44, 0)], x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      c.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      var k = Math.min(B.w / (x1 - x0), B.h * 1.18 / (y1 - y0)); FIT = { W: W, H: H, k: k, ox: B.x + B.w / 2 - (x0 + x1) / 2 * k, oy: B.y + B.h / 2 - (y0 + y1) / 2 * k + (ANGM ? B.h * .08 : 0) }; FIT.bb = null; return FIT;
    }
    function PJ(X, Y, Z) { var f = camFit(), p = proj(X, Y, Z); return { x: f.ox + p[0] * f.k, y: f.oy + p[1] * f.k, z: p[2] }; }
    /* punto de la portería: u 0..1 de palo a palo (visto por quien tira), v 0..1 del suelo al larguero, d metros de fondo */
    function GU(u, v, d) { return PJ((u - .5) * 7.32, v * 2.44, -(d || 0)); }
    function GL() { var f = camFit(); if (f.bb) return f.bb; var c = [GU(0, 0), GU(1, 0), GU(1, 1), GU(0, 1)], x0 = Math.min(c[0].x, c[3].x), x1 = Math.max(c[1].x, c[2].x), y0 = Math.min(c[2].y, c[3].y), y1 = Math.max(c[0].y, c[1].y); f.bb = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; return f.bb; }
    /* de la pantalla a la portería (homografía del plano de la portería) */
    function invGU(x, y) {
      var a = GU(0, 0), b = GU(1, 0), c = GU(1, 1), d = GU(0, 1), dx1 = b.x - c.x, dx2 = d.x - c.x, dy1 = b.y - c.y, dy2 = d.y - c.y, sx = a.x - b.x + c.x - d.x, sy = a.y - b.y + c.y - d.y, den = dx1 * dy2 - dx2 * dy1 || 1e-9;
      var G = (sx * dy2 - dx2 * sy) / den, Hh = (dx1 * sy - sx * dy1) / den, A = b.x - a.x + G * b.x, Bq = d.x - a.x + Hh * d.x, C = a.x, D = b.y - a.y + G * b.y, E = d.y - a.y + Hh * d.y, Fq = a.y;
      /* inversa de [[A,B,C],[D,E,F],[G,H,1]] aplicada a (x,y,1) */
      var i00 = E - Fq * Hh, i01 = C * Hh - Bq, i02 = Bq * Fq - C * E, i10 = Fq * G - D, i11 = A - C * G, i12 = C * D - A * Fq, i20 = D * Hh - E * G, i21 = Bq * G - A * Hh, i22 = A * E - Bq * D, w = i20 * x + i21 * y + i22 || 1e-9;
      return { u: (i00 * x + i01 * y + i02) / w, v: (i10 * x + i11 * y + i12) / w };
    }
    function GH(u) { var a = GU(u, 0), b = GU(u, 1); return a.y - b.y; }
    function ballStart() { var B = GL(); return { x: B.x + B.w / 2 + (SIDE ? (fkStart(SIDE) - .5) * B.w * 1.5 : 0), y: H * .86 }; }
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
    /* posición del balón en su vuelo: de la zona del tirador (abajo) al punto de la portería proyectado */
    function fkXY(xn, h, t) { var B = GL(), bs = ballStart(), sc = lerp(1.5, 1, t), F = GU(xn, h), nx = B.x + B.w / 2 + (xn - .5) * B.w * 1.5, ny = bs.y - h * B.h * 1.5; return { x: lerp(nx, F.x, t), y: lerp(ny, F.y, t), s: sc }; }
    function fPath(f, t) { return fkPath(f.u, f.v, f.e || 0, t, f.fk ? 2.2 : f.L || .28, SIDE); }
    /* G1c · balón con peso: más pequeño, sale rápido y frena con la distancia (perspectiva), cae con gravedad */
    function loft(p) { return .28 + (ANGM ? .5 * DN : .06) + .2 * (1 - clamp(p == null ? .6 : p, 0, 1)); }
    function warp(u) { return 1.9 * u / (1 + .9 * u); }
    function ballR(t) { var r0 = clamp(Math.min(W * .021, H * .019), 7.5, 14), r1 = Math.min(r0 * .8, Math.max(3.4, GL().w * .0205)); return 1 / lerp(1 / r0, 1 / r1, clamp(t, 0, 1)); }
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
    /* red: techo desde el larguero y pared de fondo hasta el suelo (2 m), con ondas al recibir el balón */
    function NB(i2, j2, NX, NY) { var t = j2 / NY; return GU(i2 / NX, lerp(.9, 0, t), lerp(1.05, 2, Math.sqrt(t))); }
    function netMesh(Gq) {
      var i, j, NX = 16, NY = 7, nh = S.netHit, age = nh ? S.t - nh.t : -1, c00 = GU(0, 0), c10 = GU(1, 0), c11 = GU(1, 1), c01 = GU(0, 1), k0 = GU(0, 0, 2), k1 = GU(1, 0, 2);
      /* fondo de la portería: frente + interior visible hasta la pared de fondo */
      g.fillStyle = 'rgba(1,4,8,.62)'; g.beginPath(); g.moveTo(c01.x, c01.y); g.lineTo(c11.x, c11.y); g.lineTo(c10.x, c10.y); g.lineTo(k1.x, k1.y); g.lineTo(k0.x, k0.y); g.lineTo(c00.x, c00.y); g.closePath(); g.fill();
      g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.moveTo(c00.x, c00.y); g.lineTo(c10.x, c10.y); g.lineTo(k1.x, k1.y); g.lineTo(k0.x, k0.y); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1;
      for (i = 0; i <= 8; i++) { var f0 = GU(i / 8, 1), b0 = NB(i * 2, 0, NX, NY); g.beginPath(); g.moveTo(f0.x, f0.y); g.lineTo(b0.x, b0.y); g.stroke(); }
      for (j = 0; j <= 5; j++) { var vv = 1 - j / 5, jj = j / 5 * NY, l0 = GU(0, vv), r0 = GU(1, vv), lb = NB(0, jj, NX, NY), rb = NB(NX, jj, NX, NY); g.beginPath(); g.moveTo(l0.x, l0.y); g.lineTo(lb.x, lb.y); g.moveTo(r0.x, r0.y); g.lineTo(rb.x, rb.y); g.stroke(); }
      function V(i2, j2) {
        var q = NB(i2, j2, NX, NY), x = q.x, y = q.y; if (age > 0) { var d = Math.hypot(x - nh.x, y - nh.y), w = Math.sin(age * 24 - d * .07) * Math.exp(-Math.pow(d / (Gq.w * .38), 2)) * Math.exp(-age * 2.3) * 15; x += (x - nh.x) / (d + 10) * w; y += (y - nh.y) / (d + 10) * w + w * .35; } return [x, y];
      }
      g.strokeStyle = 'rgba(255,255,255,' + (age > 0 ? .38 : .26) + ')'; g.lineWidth = 1;
      for (j = 0; j <= NY; j++) { g.beginPath(); for (i = 0; i <= NX; i++) { var p2 = V(i, j); if (i) g.lineTo(p2[0], p2[1]); else g.moveTo(p2[0], p2[1]); } g.stroke(); }
      for (i = 0; i <= NX; i++) { g.beginPath(); for (j = 0; j <= NY; j++) { var p3 = V(i, j); if (j) g.lineTo(p3[0], p3[1]); else g.moveTo(p3[0], p3[1]); } g.stroke(); }
    }
    function goalFrame(Gq) {
      var wf = S.wood && S.t - S.wood.t < .35 ? 1 - (S.t - S.wood.t) / .35 : 0, a = GU(0, 0), b = GU(0, 1), c = GU(1, 1), d = GU(1, 0);
      function bar(p1, p2, on, tp) {
        tp = tp || Math.max(4, Math.abs(p2.y - p1.y) * .055);
        g.save(); g.lineCap = 'round'; g.shadowColor = on ? '#fff' : 'rgba(255,255,255,.6)'; g.shadowBlur = on ? 30 : 10; g.strokeStyle = '#e7edf5'; g.lineWidth = tp; g.beginPath(); g.moveTo(p1.x, p1.y); g.lineTo(p2.x, p2.y); g.stroke();
        g.shadowBlur = 0; g.strokeStyle = 'rgba(120,135,155,.7)'; g.lineWidth = tp * .35; g.beginPath(); g.moveTo(p1.x + tp * .22, p1.y + tp * .22); g.lineTo(p2.x + tp * .22, p2.y + tp * .22); g.stroke(); g.restore();
      }
      /* soportes de atrás (finos) y marco */
      g.save(); g.strokeStyle = 'rgba(200,210,225,.45)'; g.lineWidth = 1.6; [0, 1].forEach(function (u) { var p0 = GU(u, 1), p1 = GU(u, .9, 1.05), p2 = GU(u, 0, 2); g.beginPath(); g.moveTo(p0.x, p0.y); g.lineTo(p1.x, p1.y); g.lineTo(p2.x, p2.y); g.stroke(); }); var q0 = GU(0, 0, 2), q1 = GU(1, 0, 2); g.beginPath(); g.moveTo(q0.x, q0.y); g.lineTo(q1.x, q1.y); g.stroke(); g.restore();
      /* el poste más lejano primero */
      var farL = CAM.yaw > 0; if (farL) bar(a, b, wf && S.wood.side < 0); else bar(d, c, wf && S.wood.side > 0);
      bar(b, c, wf && S.wood.side === 0, Math.max(4, (GH(0) + GH(1)) * .5 * .055));
      if (farL) bar(d, c, wf && S.wood.side > 0); else bar(a, b, wf && S.wood.side < 0);
    }
    /* trayectoria tras el plano de la portería: gol, parada, poste, fuera */
    function startPP() {
      var f = S.fly, r = S.res, tm = f.tmax || 1, p1 = fPath(f, tm), p0 = fPath(f, tm - .04), a = fkXY(p0.xn, p0.h, tm - .04), b = fkXY(p1.xn, p1.h, tm), dts = .04 / tm * f.T * 1.9, KV = clamp(GL().h / 100, .45, 1.6), vx = (b.x - a.x) / dts, vy = (b.y - a.y) / dts, Gq = GL(), R0 = ballR(tm), pp = { x: b.x, y: b.y, vx: vx, vy: vy, r: R0, r0: R0, age: 0, floor: null, inn: 0 }, dir;
      if (r.why === 'barrera') { pp.vx = (f.u < .5 ? 1 : -1) * 90; pp.vy = -170; pp.floor = b.y + 40; }
      else if (r.out === 'gol') { pp.inn = 1; pp.vx *= .22; pp.vy *= .22; S.netHit = { x: b.x, y: Math.min(b.y, Gq.y + Gq.h * .84), t: S.t + (r.why === 'poste-dentro' ? .3 : .05) }; }
      else if (r.out === 'parada') {
        dir = r.dx > 0 ? -1 : 1; pp.vx = dir * (170 + Math.abs(r.dx) * 90); pp.vy = -270; pp.floor = Gq.y + Gq.h * 1.1;
        /* G1b · blocaje: el balón se queda en los guantes; despeje: sale fuerte hacia fuera (a veces a córner) */
        if (r.saveKind === 'blocaje') { pp.hold = 1; pp.vx = pp.vy = 0; }
        else if (r.saveKind === 'despeje') { var sd = (r.u != null ? r.u : .5) < .5 ? -1 : 1; pp.vx = sd * (r.corner ? 420 : 260); pp.vy = r.corner ? -260 : -380; pp.floor = Gq.y + Gq.h * (r.corner ? 1.5 : 1.25); }
        var cr1 = cvs.getBoundingClientRect(); KG.burst(cr1.left + b.x * cr1.width / W, cr1.top + b.y * cr1.height / H, '#fde68a', r.saveKind === 'despeje' ? 16 : 9); KG.beep(r.saveKind === 'blocaje' ? 180 : 420, .08, 'triangle', .07);
      }
      else if (r.why === 'poste' || r.why === 'larguero') {
        var wd = r.wood || { side: 0, goIn: 0 };
        if (r.why === 'larguero') { pp.vy = -330; pp.vx *= .3; } else { pp.vx = (wd.side < 0 ? -1 : 1) * 190; pp.vy = -140; }
        pp.floor = Gq.y + Gq.h * 1.15;
      }
      if (r.out === 'gol' && r.why === 'poste-dentro') { var wd2 = r.wood || { side: 0 }; pp.inn = 0; pp.vx = (wd2.side < 0 ? 1 : wd2.side > 0 ? -1 : 0) * 120 + vx * .15; pp.vy = wd2.side === 0 ? 220 : -80; pp.later = 1; }
      if (r.why === 'poste' || r.why === 'larguero' || r.why === 'poste-dentro') { var wd3 = r.wood || { side: 0 }; S.wood = { side: wd3.side, t: S.t }; KG.beep(1300, .07, 'square', .07); S.fx = { t: S.t, mag: 1.5, c: '255,255,255' }; var cr = cvs.getBoundingClientRect(); KG.burst(cr.left + b.x * cr.width / W, cr.top + b.y * cr.height / H, '#ffffff', 12); }
      if (r.out !== 'gol' || pp.later) { pp.vx *= KV; pp.vy *= KV; }
      S.pp = pp;
    }
    function stepPP() {
      var p = S.pp, dt = Math.min(.04, S.dt || .016), Gq = GL(), G = Math.max(260, Gq.h * 8.5), fl = Gq.y + Gq.h * .93; p.age += dt;
      if (p.hold && S.kHand) { var kk = Math.min(1, p.age * 9); p.x = lerp(p.x, S.kHand.x, kk); p.y = lerp(p.y, S.kHand.y, kk); p.r = p.r0 * .92; return; }
      p.vy += G * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.later && !p.inn && p.age > .22 && S.res.out === 'gol') { p.inn = 1; p.later = 0; }
      if (p.inn) {
        p.r = p.r0 * (1 - .16 * Math.min(1, p.age * 2.5)); if (p.x < Gq.x + p.r + 6) { p.x = Gq.x + p.r + 6; p.vx = Math.abs(p.vx) * .25; } if (p.x > Gq.x + Gq.w - p.r - 6) { p.x = Gq.x + Gq.w - p.r - 6; p.vx = -Math.abs(p.vx) * .25; }
        if (p.y < Gq.y + Gq.h * .08 + p.r) { p.y = Gq.y + Gq.h * .08 + p.r; p.vy = Math.abs(p.vy) * .2; } if (p.y > fl - p.r) { p.y = fl - p.r; p.vy = -p.vy * .35; p.vx *= .75; }
      } else if (p.floor != null) { if (p.y > p.floor - p.r && p.vy > 0) { p.y = p.floor - p.r; p.vy = p.vy < 45 ? 0 : -p.vy * .52; p.vx *= .84; } }
      else p.r = p.r0 * Math.max(.45, 1 - .5 * p.age);
    }
    /* recorta un segmento 3D por delante de la cámara y lo proyecta (null si no se ve) */
    function seg3(A, B) {
      var za = dot3(v3(A, CAM.P), CAM.F), zb = dot3(v3(B, CAM.P), CAM.F), m = 1.2; if (za < m && zb < m) return null;
      if (za < m) { var t = (m - za) / (zb - za); A = [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)]; }
      else if (zb < m) { var t2 = (m - zb) / (za - zb); B = [lerp(B[0], A[0], t2), lerp(B[1], A[1], t2), lerp(B[2], A[2], t2)]; }
      return [PJ(A[0], A[1], A[2]), PJ(B[0], B[1], B[2])];
    }
    function yAt(s, x) { var a = s[0], b = s[1]; return Math.abs(b.x - a.x) < 1e-3 ? a.y : a.y + (b.y - a.y) * (x - a.x) / (b.x - a.x); }
    function shortN(n) { n = String(n || ''); var p = n.trim().split(/\s+/); return p.length > 1 ? p.slice(1).join(' ') : n; }
    function tag(txt, x, y, c) { g.save(); g.font = '800 ' + Math.round(clamp(W * .024, 10, 13)) + 'px Inter,sans-serif'; var w = g.measureText(txt).width + 12; g.fillStyle = 'rgba(4,8,14,.78)'; g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); if (g.roundRect) g.roundRect(x - w / 2, y - 9, w, 18, 9); else g.rect(x - w / 2, y - 9, w, 18); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + .5); g.restore(); }
    /* ═════════ G1c · PORTERO ARTICULADO: un solo cuerpo con rodillas, codos y guantes que buscan el balón (cinemática inversa).
       Fases: agacharse → empujar → vuelo con las manos al punto → caída con gravedad, pequeño rebote y deslizamiento. ═════════ */
    var KRUN = 1.4;   /* segundos desde que arranca el tirador hasta que golpea el balón */
    var KTC = .34;   /* segundos desde que arranca hasta que las manos llegan al punto */
    function sm(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
    function ik(ax, ay, bx, by, l1, l2, s) { var dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-6, m = (l1 + l2) * .995; if (d > m) { bx = ax + dx / d * m; by = ay + dy / d * m; dx = bx - ax; dy = by - ay; d = m; } var a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)); return { jx: ax + dx / d * a - dy / d * h * s, jy: ay + dy / d * a + dx / d * h * s, x: bx, y: by }; }
    function keeperFut(Gq) {
      var h = GH(.5) * .84, kpre = S.kpre != null ? S.kpre : .5, K = S.keeper, dtK = S.dt || .016;
      if (WAIT && S.sel && !K) { kpre = S.kpre = lerp(kpre, .5 + (S.sel.u - .5) * .3, Math.min(1, dtK * 3)); }
      var sway = K ? 0 : Math.sin(S.t * 2.2) * .02, ready = WAIT && S.sel, hop = K ? 0 : Math.abs(Math.sin(S.t * (ready ? 6.5 : 3.2))) * (ready ? .03 : .014);
      if (K && K.u0 == null) K.u0 = kpre + (S.kSw || 0); S.kSw = K ? S.kSw : sway;
      var g0 = GU(K ? K.u0 : kpre + sway, 0), gnd = g0.y - h * .015, HY = .425, hx = 0, hy = 0, rot = 0, crouch = .03, i;
      var tau = K ? S.t - K.t0 : -1, saved = K && S.res && S.res.out === 'parada' && S.fly, T = K ? (saved ? GU(S.fly.u, S.fly.v) : GU(K.u, K.v)) : null;
      var X0 = g0.x, Y0 = gnd - HY * h, dv = 0, sg = 1, ea = 0, land = 0, wl = [0, 0], cl = null, hold = saved && S.res.saveKind === 'blocaje';
      if (K) {
        var dx = (T.x - X0) / h, dy = (Y0 - T.y) / h, dist = Math.hypot(dx, dy) || .001, over = Math.max(0, dist - .6); sg = dx < 0 ? -1 : 1; dv = sm((Math.abs(dx) - .2) / .42);
        var Cx = dx / dist * over, Cy = dy / dist * over; if (dv > .4 && dy < .12) Cy = Math.min(Cy, dy + .1); Cy = Math.max(Cy, -.29); if (dv <= .4 && dy < .12) Cy = Math.max(-.24, Math.min(Cy, dy - .05));
        var rC = clamp(Math.atan2(dx - Cx, Math.max(.02, dy - Cy)), -1.5, 1.5) * lerp(.3, 1, dv), c = clamp((tau - .07) / (KTC - .07), 0, 1), e = 1 - Math.pow(1 - c, 1.65), t2 = tau - KTC;
        hx = Cx * e; hy = Cy * e + Math.sin(Math.PI * e) * .05 * dv; rot = rC * sm(c * 1.05); crouch = .03 * (1 - c) + (tau < .13 ? Math.sin(clamp(tau / .13, 0, 1) * Math.PI) * .09 : 0); ea = sm((tau - .05) / (KTC * .82 - .05));
        wl = [sm((tau - (sg > 0 ? .08 : .15)) / .16) * dv, sm((tau - (sg > 0 ? .15 : .08)) / .16) * dv];
        if (t2 > 0) {
          if (dv > .3) { var tf = .15 + .24 * Math.sqrt(Math.max(0, Cy + .3)), k = clamp(t2 / tf, 0, 1), ks = clamp(t2 / (tf + .3), 0, 1); hy = lerp(Cy, -.305, k * k); hx = Cx + sg * .26 * dv * (1 - (1 - ks) * (1 - ks)); rot = lerp(rC, sg * 1.5, sm(k)); land = clamp((t2 - tf) / .3, 0, 1); if (k >= 1) { var kb = clamp((t2 - tf) / .2, 0, 1); hy += Math.sin(kb * Math.PI) * .032; rot -= sg * Math.sin(kb * Math.PI) * .07; }
            if (k >= 1 && !K.landed) { K.landed = true; S.fx = { t: S.t, mag: .35 + .45 * dv, c: '' }; KG.beep(110, .08, 'triangle', .05); var cr0 = cvs.getBoundingClientRect(); KG.burst(cr0.left + (X0 + hx * h) * cr0.width / W, cr0.top + gnd * cr0.height / H, '#a3e635', 8); } }
          else { var kk = sm(t2 / .38); hy = lerp(Cy, Cy < -.1 ? -.16 : -.03, kk); hx = Cx; rot = rC * (1 - kk); land = kk; }
        }
        cl = { x: dx - Cx, y: -(dy - Cy), r: rC };
      }
      var HX = clamp(X0 + hx * h, Gq.x + h * .12, Gq.x + Gq.w - h * .12), HYp = Y0 - (hy - crouch + hop) * h, cs = Math.cos(rot), sn = Math.sin(rot);
      function loc(px, py) { var a = (px - HX) / h, b = (py - HYp) / h; return [a * cs + b * sn, -a * sn + b * cs]; }
      /* pies: pegados al suelo hasta que empuja; en el aire, la pierna de abajo estirada y la de arriba recogida */
      var st = K ? 0 : Math.sin(S.t * (ready ? 13 : 6.4)) * .012, feet = [-1, 1].map(function (q, n) { var G0 = loc(X0 + q * h * (.135 + st * q), gnd), low = q === sg, F = low ? [sg * .05, .445 - land * .03] : [-sg * .17, .3 + land * .05]; return [lerp(G0[0], F[0], wl[n]), lerp(G0[1], F[1], wl[n])]; });
      /* manos: en guardia → al balón → a pecho (blocaje) o estiradas */
      var bob = K ? 0 : Math.sin(S.t * 5) * .012, hands = [-1, 1].map(function (q) {
        var I = [q * .27, -.07 + bob * q], o1 = I; if (!K) return I;
        var tg = tau <= KTC ? loc(T.x, T.y) : [cl.x * Math.cos(cl.r) + cl.y * Math.sin(cl.r), -cl.x * Math.sin(cl.r) + cl.y * Math.cos(cl.r)];
        o1 = [lerp(I[0], tg[0] + q * .05, ea), lerp(I[1], tg[1], ea)];
        if (tau > KTC) { var ka = sm((tau - KTC) / .26), R = hold ? [q * .055, -.2] : dv > .3 ? [q * .09 + sg * .02, -.56] : [q * .2, -.2]; o1 = [lerp(o1[0], R[0], ka), lerp(o1[1], R[1], ka)]; } return o1;
      });
      var bend = sg * dv * .07 * sm(tau / .2) * (1 - land * .6), lw = h, sk = '#e0b08c', JC = '#fbbf24', JD = '#c2820c', SH = '#17120a';
      /* sombra en el suelo: se alarga al tumbarse y se aclara al volar */
      var up = clamp((gnd - HYp) / h - .1, 0, 1.2); g.fillStyle = 'rgba(0,0,0,' + (.36 - .2 * up) + ')'; g.beginPath(); g.ellipse(HX, gnd + h * .012, h * lerp(.17, .42, Math.abs(sn)), h * .045, 0, 0, TWO); g.fill();
      g.save(); g.translate(HX, HYp); g.rotate(rot); g.scale(h, h); g.lineCap = 'round'; g.lineJoin = 'round';
      function limb(a, J, w1, w2, c1, c2, cut) { g.strokeStyle = c2; g.lineWidth = w2; g.beginPath(); g.moveTo(J.jx, J.jy); g.lineTo(J.x, J.y); g.stroke(); g.strokeStyle = c1; g.lineWidth = w1; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(J.jx, J.jy); if (cut) g.lineTo(lerp(J.jx, J.x, cut), lerp(J.jy, J.y, cut)); g.stroke(); }
      function leg(n) { var q = n ? 1 : -1, a = [q * .06, .005], J = ik(a[0], a[1], feet[n][0], feet[n][1], .22, .212, -q), ang = Math.atan2(J.y - J.jy, J.x - J.jx);
        g.strokeStyle = sk; g.lineWidth = .075; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(J.jx, J.jy); g.stroke(); g.strokeStyle = JC; g.lineWidth = .068; g.beginPath(); g.moveTo(lerp(J.jx, J.x, .18), lerp(J.jy, J.y, .18)); g.lineTo(J.x, J.y); g.stroke();
        g.strokeStyle = SH; g.lineWidth = .112; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(lerp(a[0], J.jx, .6), lerp(a[1], J.jy, .6)); g.stroke();
        g.save(); g.translate(J.x, J.y); g.rotate(ang - Math.PI / 2); g.fillStyle = '#f1f5f9'; g.beginPath(); g.ellipse(q * .028, .01, .062, .03, 0, 0, TWO); g.fill(); g.fillStyle = '#0b1018'; g.fillRect(q * .028 - .05, .026, .1, .012); g.restore(); }
      function arm(n) { var q = n ? 1 : -1, a = [q * .125 + bend, -.265], J = ik(a[0], a[1], hands[n][0], hands[n][1], .175, .17, q * lerp(.9, .6, ea)); limb(a, J, .078, .056, JC, sk, .25);
        var an = Math.atan2(J.y - J.jy, J.x - J.jx); g.save(); g.translate(J.x, J.y); g.rotate(an); g.fillStyle = '#e2e8f0'; g.beginPath(); g.ellipse(.028, 0, .052, .042, 0, 0, TWO); g.fill(); g.strokeStyle = '#0f172a'; g.lineWidth = .02; g.beginPath(); g.moveTo(-.018, -.036); g.lineTo(-.018, .036); g.stroke(); g.strokeStyle = 'rgba(15,23,42,.35)'; g.lineWidth = .008; g.beginPath(); for (i = -1; i <= 1; i++) { g.moveTo(.035, i * .016); g.lineTo(.072, i * .018); } g.stroke(); g.restore(); return J; }
      var fn = sg > 0 ? 0 : 1; leg(fn); leg(1 - fn); var A1 = dv > .2 ? arm(fn) : null;
      /* tronco: se arquea hacia el balón */
      var tg = g.createLinearGradient(-.14, -.3, .14, .02); tg.addColorStop(0, '#fde68a'); tg.addColorStop(.45, JC); tg.addColorStop(1, JD); g.fillStyle = tg; g.beginPath(); g.moveTo(-.098, .03); g.quadraticCurveTo(-.118 - bend * .3, -.13, -.15 + bend, -.275); g.quadraticCurveTo(-.06 + bend, -.325, bend, -.318); g.quadraticCurveTo(.06 + bend, -.325, .15 + bend, -.275); g.quadraticCurveTo(.118 - bend * .3, -.13, .098, .03); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(23,18,10,.5)'; g.lineWidth = .014; g.beginPath(); g.moveTo(-.128 + bend * .7, -.2); g.quadraticCurveTo(bend * .6, -.18, .128 + bend * .7, -.2); g.stroke();
      g.fillStyle = SH; g.beginPath(); g.moveTo(-.102, -.005); g.lineTo(.102, -.005); g.lineTo(.116, .075); g.lineTo(-.116, .075); g.closePath(); g.fill();
      /* cabeza: mira hacia el balón */
      var hdx = bend * 1.5, look = K ? sg * .02 * (dv + .3) : S.sel && S.sel.u != null ? (S.sel.u - .5) * .04 : 0; g.fillStyle = sk; g.fillRect(hdx * .85 - .028, -.35, .056, .06); g.beginPath(); g.ellipse(hdx, -.4, .07, .08, 0, 0, TWO); g.fill(); g.fillStyle = '#2a1c12'; g.beginPath(); g.ellipse(hdx, -.415, .074, .075, 0, Math.PI * 1.0, Math.PI * 2.0); g.quadraticCurveTo(hdx, -.45, hdx - .074, -.415); g.fill();
      if (h > 46) { g.fillStyle = '#1a1208'; [-1, 1].forEach(function (q) { g.beginPath(); g.arc(hdx + q * .026 + look, -.398, .0085, 0, TWO); g.fill(); }); g.strokeStyle = 'rgba(90,45,25,.7)'; g.lineWidth = .009; g.beginPath(); g.moveTo(hdx - .018 + look, -.358); g.lineTo(hdx + .018 + look, -.358); g.stroke(); }
      if (!A1) A1 = arm(fn); var B1 = arm(1 - fn); g.restore();
      var mx = (A1.x + B1.x) / 2 * h, my = ((A1.y + B1.y) / 2 - .02) * h; S.kHand = { x: HX + mx * cs - my * sn, y: HYp + mx * sn + my * cs }; S.kPose = { x: HX, y: HYp, rot: rot, h: h, dv: dv };
      if (o.gk && !K) tag(shortN(o.gk), X0, gnd + 15, 'rgba(251,191,36,.8)');
    }
    /* G1c · árbitro en la línea de fondo: pita y señala antes del tiro */
    function refPos() {
      /* al lado de la portería que tenga sitio; si no cabe en ninguno, no se dibuja */
      var h = GH(.5) * .8, B = GL(), sd = CAM.yaw > 0 ? -1 : 1, r = null; [sd, -sd].forEach(function (k) { [5.6, 6.8].forEach(function (m) { if (r) return; var P = PJ(m * k, 0, 1.6); if (P.x > h * .28 && P.x < W - h * .28 && (P.x < B.x - h * .26 || P.x > B.x + B.w + h * .26)) r = { x: P.x, y: P.y, h: h }; }); }); return r;
    }
    function refFut(Gq) {
      var P = refPos(), h = P && P.h; if (!P) return;
      var w = clamp(1 - Math.abs(S.t - .45) / .45, 0, 1), done = S.ph === 'res', gol = done && S.res.out === 'gol', pk = sm(w * 1.6);
      person(P.x, P.y, h, '#1f2937', 0, gol ? .8 : .05 + .8 * pk, 0, { sh: '#05070b' }); g.fillStyle = '#e5e7eb'; g.fillRect(P.x - h * .05, P.y - h * .765, h * .1, h * .03); if (w > .2) { g.fillStyle = '#facc15'; g.beginPath(); g.arc(P.x + h * .03, P.y - h * .83, h * .022, 0, TWO); g.fill(); }
    }
    /* ═════════ G1c·13 · TIRADOR ARTICULADO, visto desde atrás: arranque, cuatro pasos, pie de apoyo, golpeo, seguimiento y reacción.
       Los pies pisan puntos fijos del césped (no patinan) y el contacto con el balón llega siempre en KRUN segundos, en todos los móviles. ═════════ */
    function kf(T, V, t) {   /* curva suave por puntos clave */
      var n = T.length - 1, i = 0; if (t <= T[0]) return V[0]; if (t >= T[n]) return V[n]; while (t > T[i + 1]) i++;
      var d = T[i + 1] - T[i], u = (t - T[i]) / d, m0 = i ? (V[i + 1] - V[i - 1]) / (T[i + 1] - T[i - 1]) : 0, m1 = i < n - 1 ? (V[i + 2] - V[i]) / (T[i + 2] - T[i]) : 0, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * V[i] + (u3 - 2 * u2 + u) * d * m0 + (3 * u2 - 2 * u3) * V[i + 1] + (u3 - u2) * d * m1;
    }
    /* t = segundos desde que arranca (0 = quieto) · dir 1 llega por la izquierda, -1 por la derecha · mood 1 gol, -1 fallo, mt = desde cuándo */
    function kicker(ox, oy, h, color, t, dir, tell, mood, mt) {
      t = clamp(t, 0, 2.6); var room = (dir > 0 ? ox : W - ox) / h - .36, pa = lerp(.42, .85, clamp((room - .6) / 1.1, 0, 1)), D = clamp((room - .15) / Math.sin(pa), .5, 1.75), dx = Math.sin(pa), dz = Math.cos(pa), E = [-.15, -.03], sk = '#e0b08c', SH = '#0a0f18';
      function PT(s, side) { return [E[0] - (1 - s) * D * dx + (side - -1) * .075 * dz, E[1] - (1 - s) * D * dz - (side - -1) * .075 * dx]; }
      /* cadera: coge peso atrás, acelera, frena sobre el pie de apoyo y acompaña el golpeo */
      var bt = [0, .24, .46, .71, .95, 1.2, KRUN, 1.7, 2.1], bs = [-.01, -.035, .1, .33, .58, .84, 1.0, 1.1, 1.14], B = PT(kf(bt, bs, t), 0), br = t <= 0 || t > 2 ? Math.sin(S.t * 2.6) * .005 : 0;
      var run = sm(t / .4) * (1 - sm((t - 1.12) / .2)), hipY = .46 + br + kf([0, .24, .46, .58, .71, .83, .95, 1.07, 1.2, KRUN, 1.62, 2.1], [0, -.03, -.018, .014, -.018, .016, -.018, .018, -.04, -.012, .018, 0], t);
      var ps = kf([0, .3, 1.1, KRUN, 1.65, 2.1], [pa * .7, pa * .9, pa * .95, pa * .45, -.12, 0], t), tw = kf([0, .9, 1.2, KRUN, 1.6, 2.1], [0, 0, .5, .05, -.5, 0], t), F = [Math.sin(ps), Math.cos(ps)], Q = [Math.cos(ps), -Math.sin(ps)];
      function wl(f, y, l) { return [B[0] + F[0] * f + Q[0] * l, y, B[1] + F[1] * f + Q[1] * l]; }
      function lc(X, Z) { var a = X - B[0], b = Z - B[1]; return [a * F[0] + b * F[1], a * Q[0] + b * Q[1]]; }
      function pr(P) { return [ox + dir * P[0] * h, oy - P[1] * h - P[2] * h * .25]; }
      /* pisadas: [instante, avance]; entre dos, el pie vuela */
      function foot(side, L) {
        for (var i = L.length - 1; i > 0; i--) { var a = L[i - 1], b = L[i], dur = b[2]; if (t >= b[0]) { var p1 = PT(b[1], side); return [p1[0], 0, p1[1], 0]; } if (t > b[0] - dur) { var u = (t - b[0] + dur) / dur, e = sm(u), pA = PT(a[1], side), pB = PT(b[1], side); return [lerp(pA[0], pB[0], e), Math.sin(Math.PI * Math.pow(u, .75)) * b[3], lerp(pA[1], pB[1], e), (1 - u) * .9 * Math.sin(Math.PI * Math.min(1, u * 1.3))]; } }
        var p0 = PT(L[0][1], side); return [p0[0], 0, p0[1], 0];
      }
      var fl = foot(-1, [[0, .0], [.71, .42, .36, .16], [1.2, 1, .38, .17]]), fr = foot(1, [[0, -.03], [.46, .2, .25, .11], [.95, .68, .37, .17]]), T1 = 1.04;
      if (t > T1) {   /* pierna que golpea: atrás y doblada → latigazo al balón → arriba y al frente → apoya */
        var P0 = PT(.68, 1), l0 = lc(P0[0], P0[1]), lb = lc(-.02, -.12), KT = [T1, 1.14, 1.25, KRUN, 1.49, 1.63, 1.86, 2.1];
        var ff = kf(KT, [l0[0], -.34, -.32, lb[0], .3, .37, .24, .06], t), fy = kf(KT, [0, .17, .27, .035, .13, .31, .1, 0], t), flt = kf(KT, [l0[1], .1, .12, lb[1], .03, -.03, .06, .08], t), w0 = wl(ff, fy, flt); fr = [w0[0], Math.max(0, w0[1]), w0[2], t < KRUN ? .9 * sm((t - T1) / .15) : kf([KRUN, 1.63, 2.1], [.9, -.35, 0], t)];
      }
      var parts = [];
      function line(a, b, w, c, al) { var p = pr(a), q = pr(b); g.globalAlpha = al || 1; g.strokeStyle = c; g.lineWidth = w * h; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); g.globalAlpha = 1; }
      function mix(a, b, k) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }
      /* articulación en el plano del cuerpo: fw 1 = rodilla (hacia delante), -1 = codo (hacia atrás) */
      function bend(a, b, l1, l2, fw) { var x = b[0] - a[0], y = b[1] - a[1], d = Math.hypot(x, y) || 1e-6, m = (l1 + l2) * .995, k = d > m ? m / d : 1; x *= k; y *= k; d *= k; var c = (l1 * l1 - l2 * l2 + d * d) / (2 * d), q = Math.sqrt(Math.max(0, l1 * l1 - c * c)), s1 = -y * fw >= 0 ? 1 : -1; return { j: [a[0] + x / d * c - y / d * q * s1, a[1] + y / d * c + x / d * q * s1], e: [a[0] + x, a[1] + y] }; }
      function leg(side, W0) {
        var lp = lc(W0[0], W0[2]), hl = side * .06, J = bend([0, hipY], [lp[0], W0[1] + .045], .24, .235, 1), H0 = wl(0, hipY, hl), Kn = wl(J.j[0], J.j[1], lerp(hl, lp[1], .5)), A = wl(J.e[0], J.e[1], lp[1]), pt = W0[3], toe = wl(J.e[0] + .1 * Math.cos(pt), J.e[1] - .02 - .1 * Math.sin(pt), lp[1] + side * .012);
        parts.push({ z: 50 + (Kn[2] + A[2]) / 2, f: function () { line(H0, Kn, .085, sk); line(Kn, A, .068, sk); line(mix(Kn, A, .28), A, .074, SH); line(mix(Kn, A, .28), A, .07, color, .8); line(H0, mix(H0, Kn, .62), .118, SH); line(mix(A, toe, -.15), toe, .056, '#0b1018'); line(mix(A, toe, .1), mix(A, toe, .75), .014, '#e2e8f0', .7); } });
      }
      leg(-1, fl); leg(1, fr);
      /* tronco: inclinado al correr, atrás y hacia el apoyo al armar, encima del balón al golpear */
      var ln = kf([0, .24, .5, 1.05, 1.22, KRUN, 1.63, 2.1], [.01, -.02, .075, .07, -.03, .03, .05, .01], t), sd = kf([0, 1.0, 1.25, KRUN, 1.63, 2.1], [0, 0, -.06, -.075, -.03, 0], t) + dir * (tell || 0) * .035, shY = hipY + .31, ca = Math.cos(tw), sa = Math.sin(tw);
      function sh(side) { return [ln - side * sa * .14, shY + (side < 0 ? -1 : 1) * sd * -.2, sd + side * ca * .14]; }
      var sL = sh(-1), sR = sh(1), up = mood ? sm((mt - .1) / .35) : 0;
      /* brazos: contrarios a las piernas al correr; al golpear, el contrario se abre para equilibrar */
      function arm(side, s0) {
        var leg2 = side < 0 ? fr : fl, lf = lc(leg2[0], leg2[2])[0], o2 = kf([0, 1.08, 1.24, KRUN, 1.65, 2.1], [0, 0, 1, .85, .45, 0], t), hf = lerp(.02, clamp(lf * .75, -.24, .26) + .05, run), hy2 = lerp(shY - .3, shY - .2 + Math.max(0, hf) * .35, run), hl = side * lerp(.2, .17, run);
        if (side < 0) { hf = lerp(hf, .12 - .2 * sm((t - KRUN) / .25), o2); hy2 = lerp(hy2, shY + .03, o2); hl = lerp(hl, -.4, o2); } else { hf = lerp(hf, -.16 + .22 * sm((t - KRUN) / .25), o2); hy2 = lerp(hy2, shY - .14, o2); hl = lerp(hl, .33, o2); }
        if (up > 0) { if (mood > 0) { hf = lerp(hf, .02, up); hy2 = lerp(hy2, shY + .29 + Math.sin(S.t * 11 + side) * .012, up); hl = lerp(hl, side * .25, up); } else { hf = lerp(hf, .0, up); hy2 = lerp(hy2, shY + .14, up); hl = lerp(hl, side * .085, up); } }
        var a = wl(s0[0], s0[1] - .02, s0[2]), b = wl(hf, hy2, hl), v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], d = Math.hypot(v[0], v[1], v[2]) || 1e-6, m = .335; if (d > m) { b = [a[0] + v[0] / d * m, a[1] + v[1] / d * m, a[2] + v[2] / d * m]; d = m; }
        /* codo hacia atrás, abajo y afuera */
        var q = Math.sqrt(Math.max(0, .17 * .17 - d * d / 4)), e = mix(a, b, .5), n = up > .3 ? [Q[0] * side, .1, Q[1] * side] : [-F[0] * .7 + Q[0] * side * .5, -.5, -F[1] * .7 + Q[1] * side * .5], nd = Math.hypot(n[0], n[1], n[2]); e = [e[0] + n[0] / nd * q, e[1] + n[1] / nd * q, e[2] + n[2] / nd * q];
        parts.push({ z: up > .3 ? B[1] - .2 : e[2], f: function () { line(a, e, .07, sk); line(e, b, .058, sk); line(a, mix(a, e, .72), .09, color); var p = pr(b); g.fillStyle = sk; g.beginPath(); g.arc(p[0], p[1], h * .038, 0, TWO); g.fill(); } });
      }
      arm(-1, sL); arm(1, sR);
      parts.push({ z: B[1], f: function () {
        var a = pr(wl(sL[0], sL[1], sL[2] * .86)), b = pr(wl(sR[0], sR[1], lerp(sd, sR[2], .86))), c = pr(wl(0, hipY + .01, .075)), d = pr(wl(0, hipY + .01, -.075)), nk = pr(wl(ln, shY + .03, sd)), hd = pr(wl(ln * 1.25 + .012, shY + .125, sd * 1.1));
        g.strokeStyle = g.fillStyle = SH; g.lineWidth = h * .08; g.beginPath(); g.moveTo(d[0], d[1] + h * .015); g.lineTo(c[0], c[1] + h * .015); g.stroke();
        g.save(); g.shadowColor = color; g.shadowBlur = 10; g.strokeStyle = g.fillStyle = color; g.lineWidth = h * .07; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(nk[0], nk[1] + h * .025); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1] - h * .03); g.lineTo(d[0], d[1] - h * .03); g.closePath(); g.fill(); g.stroke(); g.restore();
        /* sombra del costado y franja de la espalda */
        g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = h * .035; g.beginPath(); g.moveTo(b[0], b[1] + h * .05); g.lineTo(c[0], c[1] - h * .03); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = h * .035; g.beginPath(); g.moveTo(nk[0], nk[1] + h * .06); g.lineTo((c[0] + d[0]) / 2, c[1] - h * .05); g.stroke();
        g.strokeStyle = sk; g.lineWidth = h * .055; g.beginPath(); g.moveTo(nk[0], nk[1]); g.lineTo(hd[0], hd[1]); g.stroke(); g.fillStyle = sk; g.beginPath(); g.ellipse(hd[0], hd[1], h * .066, h * .076, 0, 0, TWO); g.fill();
        g.fillStyle = '#2a1c12'; g.beginPath(); g.ellipse(hd[0], hd[1] - h * .014, h * .07, h * .07, 0, Math.PI * .9, Math.PI * 2.1); g.quadraticCurveTo(hd[0], hd[1] + h * .065, hd[0] - h * .067, hd[1] + h * .008); g.fill();
      } });
      var gp = pr([B[0], 0, B[1]]); g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(gp[0], gp[1], h * .2, h * .045, 0, 0, TWO); g.fill();
      parts.sort(function (a, b) { return b.z - a.z; }).forEach(function (p) { p.f(); }); g.restore();
      /* golpeo seco y briznas de césped, una sola vez */
      if (t >= KRUN && t < KRUN + .2 && !S.kicked) { S.kicked = 1; KG.beep(130, .07, 'triangle', .09); var cr = cvs.getBoundingClientRect(); KG.burst(cr.left + ox * cr.width / W, cr.top + oy * cr.height / H, '#86efac', 6); }
      return gp;
    }
    function kMood(won, lost) { return S.ph === 'res' && S.res ? (S.res.out === 'gol' ? won : lost) : 0; }
    /* cada modo dice cuándo arranca; en todos el contacto es KRUN segundos después */
    function drawKicker(bs, r0) {
      var dir = SIDE < 0 ? -1 : 1, gy = bs.y + r0 * .8, hS, t, p;
      if (mode === 'reveal' || mode === 'shoot') { t = mode === 'reveal' ? S.t : S.castT != null ? S.t - S.castT : 0; kicker(bs.x, gy, H * .3, col, t, dir, 0, kMood(1, -1), S.t - (S.rt || 0)); return; }
      hS = Math.max(RB().h0 * .62, H * .13) * (WAIT ? 1.1 : 1); t = mode === 'pick' ? 0 : S.fly ? KRUN + S.t - S.fly.t0 : S.t - ((WAIT ? S.wEnd : KRUN) - KRUN);
      p = kicker(bs.x, gy, hS, '#fb7185', t, dir, (S.tell || 0) * sm(t / .9), kMood(1, -1), S.t - (S.rt || 0));
      if (o.who && S.ph === 'wait') tag(shortN(o.who), clamp(p[0], 40, W - 40), Math.min(H - 12, p[1] + 16), 'rgba(251,113,133,.8)');
    }
    function drawFut(now) {
      var Gq = GL(), bs = ballStart(), i, r0 = ballR(0), gr = g.createLinearGradient(0, 0, 0, H * .45);
      gr.addColorStop(0, '#02040a'); gr.addColorStop(1, '#0e1a2e'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      [.07, .93].forEach(function (lx) { var rg = g.createRadialGradient(W * lx, H * .03, 4, W * lx, H * .03, W * .55); rg.addColorStop(0, 'rgba(255,255,255,.34)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H * .7); });
      /* vallas LED detrás de la portería: siguen el ángulo de la cámara */
      var BZ = -4.6, sb0 = seg3([-38, 0, BZ], [38, 0, BZ]), st0 = seg3([-38, 1.05, BZ], [38, 1.05, BZ]);
      var yb0 = yAt(sb0, 0), ybW = yAt(sb0, W), yt0 = yAt(st0, 0), ytW = yAt(st0, W), crowdBot = Math.max(yt0, ytW);
      crowd(H * .01, crowdBot); g.fillStyle = 'rgba(2,4,8,.3)'; g.fillRect(0, 0, W, crowdBot);
      g.beginPath(); g.moveTo(0, yt0); g.lineTo(W, ytW); g.lineTo(W, ybW); g.lineTo(0, yb0); g.closePath(); gr = g.createLinearGradient(0, Math.min(yt0, ytW), 0, Math.max(yb0, ybW)); gr.addColorStop(0, '#0d1626'); gr.addColorStop(1, '#070b14'); g.fillStyle = gr; g.fill();
      g.strokeStyle = 'rgba(' + rgb + ',.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, yt0); g.lineTo(W, ytW); g.stroke();
      /* G1c · paneles de 8 m separados: cada texto cabe en el suyo y detrás de la portería no hay texto (antes se encimaban) */
      var pnW = 8, gx0 = Gq.x - 6, gx1 = Gq.x + Gq.w + 6, pk = Math.ceil(30 / pnW), pi, rfx = refPos(); g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
      for (pi = -pk; pi <= pk; pi++) {
        var pa0 = seg3([(pi - .5) * pnW, .5, BZ], [(pi + .5) * pnW, .5, BZ]); if (!pa0 || pa0[1].x < 0 || pa0[0].x > W) continue;
        var A0 = pa0[0], B0 = pa0[1], pw0 = B0.x - A0.x, ph0 = yAt(sb0, (A0.x + B0.x) / 2) - yAt(st0, (A0.x + B0.x) / 2), odd = Math.abs(pi) % 2, tx0 = odd ? KG.BRAND_OS : KG.BRAND_WEB;
        g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1; g.beginPath(); g.moveTo(B0.x, yAt(st0, B0.x)); g.lineTo(B0.x, yAt(sb0, B0.x)); g.stroke();
        var fz0 = ph0 * .56; g.font = '800 ' + fz0 + 'px Orbitron,Inter,sans-serif'; var tw0 = g.measureText(tx0).width; if (tw0 > pw0 * .8) { fz0 *= pw0 * .8 / tw0; tw0 = pw0 * .8; g.font = '800 ' + fz0 + 'px Orbitron,Inter,sans-serif'; } if (fz0 < 5) continue;
        var mx0 = (A0.x + B0.x) / 2; if (mx0 + tw0 / 2 > gx0 && mx0 - tw0 / 2 < gx1 || rfx && Math.abs(mx0 - rfx.x) < tw0 / 2 + rfx.h * .24) continue;
        g.save(); g.translate(mx0, (A0.y + B0.y) / 2); g.rotate(Math.atan2(B0.y - A0.y, pw0)); g.fillStyle = odd ? 'rgba(' + rgb + ',.85)' : 'rgba(255,255,255,.6)'; g.fillText(tx0, 0, 0); g.restore();
      }
      g.restore();
      /* césped con franjas de corte paralelas a la línea de gol y líneas del área, en perspectiva */
      g.beginPath(); g.moveTo(0, yb0); g.lineTo(W, ybW); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); gr = g.createLinearGradient(0, Math.min(yb0, ybW), 0, H); gr.addColorStop(0, '#0b4a24'); gr.addColorStop(1, '#0d5a2b'); g.fillStyle = gr; g.fill();
      for (var zz = BZ, k2 = 0; zz < 46; zz += 4.2, k2++) { var e0 = seg3([-40, 0, zz], [40, 0, zz]), e1 = seg3([-40, 0, zz + 4.2], [40, 0, zz + 4.2]); if (!e0 || !e1) continue; g.fillStyle = k2 % 2 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.09)'; g.beginPath(); g.moveTo(e0[0].x, e0[0].y); g.lineTo(e0[1].x, e0[1].y); g.lineTo(e1[1].x, e1[1].y); g.lineTo(e1[0].x, e1[0].y); g.closePath(); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2;
      [[[-40, 0, 0], [40, 0, 0]], [[-9.16, 0, 0], [-9.16, 0, 5.5]], [[-9.16, 0, 5.5], [9.16, 0, 5.5]], [[9.16, 0, 5.5], [9.16, 0, 0]], [[-20.16, 0, 0], [-20.16, 0, 16.5]], [[-20.16, 0, 16.5], [20.16, 0, 16.5]], [[20.16, 0, 16.5], [20.16, 0, 0]]].forEach(function (L, li) { var s2 = seg3(L[0], L[1]); if (!s2) return; g.globalAlpha = li ? .55 : .75; g.beginPath(); g.moveTo(s2[0].x, s2[0].y); g.lineTo(s2[1].x, s2[1].y); g.stroke(); });
      g.beginPath(); for (i = 0; i < 72; i++) { var da0 = -.925 + i * 1.85 / 72, da1 = da0 + 1.85 / 72, dq = seg3([Math.sin(da0) * 9.15, 0, 11 + Math.cos(da0) * 9.15], [Math.sin(da1) * 9.15, 0, 11 + Math.cos(da1) * 9.15]); if (dq) { g.moveTo(dq[0].x, dq[0].y); g.lineTo(dq[1].x, dq[1].y); } } g.stroke();
      if (ANGM) { var pq = seg3([-.15, 0, 11], [.15, 0, 11]); if (pq && pq[0].y < H) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(pq[0].x, pq[0].y, 3, 1.4, 0, 0, TWO); g.fill(); } } g.globalAlpha = 1;
      g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(bs.x, bs.y + r0, r0 * .55, r0 * .2, 0, 0, TWO); g.fill();
      netMesh(Gq);
      /* zonas (Duelo: elegir zona) */
      if (mode === 'pick' && S.ph !== 'res' && S.ph !== 'done') { for (var cc = 0; cc < 3; cc++) for (var rr = 0; rr < 2; rr++) { var on = S.sel && S.sel.c === cc && S.sel.r === (rr ? 0 : 1), va = rr ? 0 : .5, vb = rr ? .5 : 1, q1 = GU(cc / 3 + .012, vb - .02), q2 = GU((cc + 1) / 3 - .012, vb - .02), q3 = GU((cc + 1) / 3 - .012, va + .02), q4 = GU(cc / 3 + .012, va + .02); g.fillStyle = on ? 'rgba(' + rgb + ',.34)' : 'rgba(' + rgb + ',.07)'; g.strokeStyle = 'rgba(' + rgb + ',' + (on ? .95 : .38) + ')'; g.lineWidth = on ? 3 : 1.4; g.setLineDash(on ? [] : [5, 6]); g.beginPath(); g.moveTo(q1.x, q1.y); g.lineTo(q2.x, q2.y); g.lineTo(q3.x, q3.y); g.lineTo(q4.x, q4.y); g.closePath(); g.fill(); g.stroke(); g.setLineDash([]); } }
      /* parar con pausa: punto elegido y alcance del portero */
      if (WAIT && S.ph === 'wait') {
        if (S.sel) { var sp0 = GU(S.sel.u, S.sel.v), rpx = Gq.w * reachW() * .9; g.save(); g.fillStyle = 'rgba(' + rgb + ',.14)'; g.strokeStyle = 'rgba(' + rgb + ',.85)'; g.lineWidth = 2; g.setLineDash([6, 6]); g.lineDashOffset = -S.t * 30; g.beginPath(); g.ellipse(sp0.x, sp0.y, rpx, rpx * .62, 0, 0, TWO); g.fill(); g.stroke(); g.setLineDash([]); g.fillStyle = '#fff'; g.shadowColor = col; g.shadowBlur = 14; g.beginPath(); g.arc(sp0.x, sp0.y, 6, 0, TWO); g.fill(); g.restore(); }
        else { g.save(); g.globalAlpha = .45 + .25 * Math.sin(S.t * 5); g.strokeStyle = col; g.lineWidth = 2; g.setLineDash([8, 7]); var z0 = GU(0, 0), z1 = GU(1, 0), z2 = GU(1, 1), z3 = GU(0, 1); g.beginPath(); g.moveTo(z0.x, z0.y); g.lineTo(z1.x, z1.y); g.lineTo(z2.x, z2.y); g.lineTo(z3.x, z3.y); g.closePath(); g.stroke(); g.restore(); }
      }
      /* portero: se mueve en coordenadas de la portería (u de palo a palo, v de altura) */
      keeperFut(Gq);
      var inGoal = S.res && S.res.out === 'gol' && S.ph === 'res' && S.pp;
      if (inGoal) { S.gy = GU(clamp((S.pp.x - Gq.x) / Gq.w, 0, 1), 0, 1).y + 2; ball(S.pp.x, S.pp.y, S.pp.r); }
      goalFrame(Gq); refFut(Gq);
      if (FK) fkScene();
      /* balón y, delante (más cerca de la cámara), el tirador */
      var bp = { x: bs.x, y: bs.y, r: r0 };
      if (S.fly) {
        var f = S.fly, u2 = clamp((S.t - f.t0) / f.T, 0, 1), tt = warp(u2) * (f.tmax || 1), pa = fPath(f, tt), q3 = fkXY(pa.xn, pa.h, tt), gq = fkXY(pa.xn, 0, tt); bp.x = q3.x; bp.y = q3.y; bp.r = ballR(tt); S.gy = gq.y + bp.r;
        if (u2 >= 1 && S.ph === 'fly') { settle(); startPP(); }
        if (S.ph === 'res' && S.pp) { stepPP(); bp.x = S.pp.x; bp.y = S.pp.y; bp.r = S.pp.r; S.gy = S.pp.floor != null ? S.pp.floor : (S.pp.inn ? GU(.5, 0, 1).y : null); }
      }
      if (!inGoal) ball(bp.x, bp.y, bp.r);
      drawKicker(bs, r0);
      if (LINE && (S.ph === 'aim' || S.ph === 'cast' && S.t - S.castT < .4)) aimFut(Gq, bs);
      /* cuenta atrás antes del tiro rival */
      if (WAIT && S.ph === 'wait') { var rem = Math.max(0, S.wEnd - S.t), nn = Math.ceil(rem), fr = rem - Math.floor(rem); if (nn > 0) { g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; var cy0 = Gq.y + Gq.h + (H - Gq.y - Gq.h) * .42, R = Math.min(W, H) * .085, hK = Math.max(RB().h0 * .62, H * .13) * 1.1, cxq = cy0 + R > bs.y - hK ? bs.x + (SIDE < 0 ? -1 : 1) * (R + hK * .45) : W / 2; g.globalAlpha = .9; g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 5; g.beginPath(); g.arc(cxq, cy0, R, 0, TWO); g.stroke(); g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 14; g.beginPath(); g.arc(cxq, cy0, R, -Math.PI / 2, -Math.PI / 2 + TWO * (rem / 5)); g.stroke(); g.shadowBlur = 0; g.fillStyle = '#fff'; g.font = '900 ' + Math.round(R * (1.05 + .25 * fr)) + 'px Orbitron,Inter,sans-serif'; g.fillText(nn, cxq, cy0 + 2); g.restore(); } }
      /* G1b · idea 6: cámara lenta en las ocasiones claras */
      if (S.slow && S.fly && (S.ph === 'fly' || (S.ph === 'res' && S.t - S.rt < .5))) { var sa = S.ph === 'fly' ? clamp(((S.t - S.fly.t0) / S.fly.T - .4) * 4, 0, 1) : clamp(1 - (S.t - S.rt) * 2, 0, 1); if (sa > 0) { g.save(); var vg = g.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .25, W / 2, H * .45, Math.max(W, H) * .7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (.55 * sa) + ')'); g.fillStyle = vg; g.fillRect(0, 0, W, H); g.globalAlpha = sa; g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(0, 0, W, 22); g.fillRect(0, H - 22, W, 22); g.font = '900 ' + Math.round(clamp(W * .026, 10, 14)) + 'px Orbitron,Inter,sans-serif'; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OCASIÓN CLARA · CÁMARA LENTA', W / 2, 11); g.restore(); } }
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
      var u = (sv('x', .5) - s0.inner[0]) / (s0.inner[1] - s0.inner[0]), vv = sv('y', null), v = vv == null ? .45 : (vv - s1.inner[0]) / (s1.inner[1] - s1.inner[0]), e = FK || CURVE ? (sv('e', .5) - .5) * 2 : 0;
      var TP0 = GU(u, clamp(v, -.1, 1.2)), Tx = TP0.x, Ty = TP0.y, out = u < 0 || u > 1 || v > 1, i, N = 30, pts = [];
      for (i = 0; i <= N; i++) { var t = i / N, pp = fkPath(u, clamp(v, -.1, 1.2), e, t, FK ? null : loft(.7), SIDE); pts.push(fkXY(pp.xn, pp.h, t)); }
      /* escuadras: brillo dorado mientras apuntas */
      if (S.st <= 1 && S.ph === 'aim') { g.save(); g.strokeStyle = 'rgba(251,191,36,' + (.55 + .3 * Math.sin(S.t * 6)) + ')'; g.lineWidth = 3; g.shadowColor = '#fbbf24'; g.shadowBlur = 12; [[.015, 1], [.985, -1]].forEach(function (c) { var a1 = GU(c[0], .58), a2 = GU(c[0], .965), a3 = GU(c[0] + c[1] * .14, .965); g.beginPath(); g.moveTo(a1.x, a1.y); g.lineTo(a2.x, a2.y); g.lineTo(a3.x, a3.y); g.stroke(); }); g.restore(); }
      /* barra de efecto: el balón se curva a un lado u otro; los extremos dorados = efecto máximo */
      var ie = stIdx('e'); if (CURVE && ie >= 0 && S.st >= ie && S.st <= ip && S.ph === 'aim') { var gw = Math.min(W * .5, 230), gx = W / 2 - gw / 2, gy = Math.min(H - 12, bs.y + 32), ev = S.st === ie ? S.cv : S.vals[ie]; g.save(); g.globalAlpha = S.st === ie ? 1 : .6; g.fillStyle = 'rgba(3,6,11,.78)'; g.beginPath(); if (g.roundRect) g.roundRect(gx - 4, gy - 9, gw + 8, 18, 9); else g.rect(gx - 4, gy - 9, gw + 8, 18); g.fill(); g.fillStyle = 'rgba(251,191,36,.55)'; stages[ie].gold.forEach(function (z) { g.fillRect(gx + z[0] * gw, gy - 6, (z[1] - z[0]) * gw, 12); }); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(gx + gw / 2 - 1, gy - 6, 2, 12); g.fillStyle = '#fff'; g.shadowColor = Math.abs(ev - .5) > .26 ? '#fbbf24' : col; g.shadowBlur = 12; g.fillRect(gx + ev * gw - 3, gy - 9, 6, 18); g.shadowBlur = 0; g.font = '800 10px "JetBrains Mono",monospace'; g.textAlign = 'left'; g.fillStyle = '#fde68a'; g.fillText('EFECTO', gx, gy - 14); g.restore(); }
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
      var bc = sp === 'futbol' ? '#f8fafc' : sp === 'baloncesto' ? '#f97316' : '#d9f24b', i, fut = sp === 'futbol'; S.trail = S.trail || []; if (S.ph === 'fly') { S.trail.push([x, y, r]); if (S.trail.length > (fut ? 9 : 16)) S.trail.shift(); } else if (S.trail.length) S.trail.shift();
      if (fut) { g.save(); g.lineCap = 'round'; for (i = 1; i < S.trail.length; i++) { var q0 = S.trail[i - 1], q1 = S.trail[i], fk = i / S.trail.length; g.strokeStyle = S.fire ? (i % 3 === 0 ? 'rgba(253,224,71,' : i % 3 === 1 ? 'rgba(251,146,60,' : 'rgba(239,68,68,') + .75 * fk + ')' : 'rgba(255,255,255,' + .2 * fk + ')'; g.lineWidth = q1[2] * (S.fire ? 1.7 : 1.1) * fk; g.beginPath(); g.moveTo(q0[0], q0[1]); g.lineTo(q1[0], q1[1]); g.stroke(); } g.restore(); }
      else { for (var ti = 0; ti < S.trail.length; ti++) { var tp0 = S.trail[ti]; g.globalAlpha = ti / S.trail.length * .3; g.fillStyle = bc; g.beginPath(); g.arc(tp0[0], tp0[1], tp0[2] * (.35 + .6 * ti / S.trail.length), 0, TWO); g.fill(); } g.globalAlpha = 1; }
      var gy = S.gy != null ? S.gy : y + r * (fut ? 1 : 1.5); S.gy = null; var up = Math.max(0, gy - r - y) / r, ha = fut ? clamp(.46 - up * .03, .1, .46) : clamp(1 - (gy - y) / (r * 16), .1, .36); g.fillStyle = 'rgba(0,0,0,' + ha + ')'; g.beginPath(); g.ellipse(x, gy, Math.max(.5, r * (1.1 + Math.max(0, gy - y) / (r * 30))), Math.max(.5, r * .34), 0, 0, TWO); g.fill();
      if (fut && window.KGA && KGA.futBall) {
        /* el giro depende de la velocidad: hacia atrás en el tiro, lateral con efecto, rodando en los rebotes */
        var mv = S.bp0 ? [x - S.bp0[0], y - S.bp0[1]] : [0, 0]; S.bp0 = [x, y]; S.bM = S.bM || KGA.ballM(); if (S.ph === 'fly') S.bM = KGA.ballSpin(S.bM, 1, -(S.fly && S.fly.e || 0) * 1.6, 0, (S.dt || .016) * 15); else { var ml = Math.hypot(mv[0], mv[1]); if (ml > .1 && ml < 80) S.bM = KGA.ballSpin(S.bM, -mv[1], mv[0], 0, ml / r); }
        KGA.futBall(g, x, y, r, S.bM); return;
      }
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
      var ce = CURVE ? (S.vals[stIdx('e')] - .5) * 2 : 0, ae = Math.abs(ce);   /* efecto: -1 … 1 */
      var pc = clamp(p, 0, 1), T0 = lerp(.62, .34, pc) + .12 + (ANGM ? .14 * DN : 0), sgK = .07 + .11 * pc - (rating - 75) / 1100 + .09 * ae;   /* la curva engaña al portero */
      var eu = u + gauss() * sgK, ev = v + gauss() * sgK * .8;
      if (Math.random() < .28) { var sdK = eu < .5 ? -1 : 1; if (Math.random() > .7) sdK = -sdK; eu = .5 + sdK * (.25 + Math.random() * .17); }
      var reachK = .34 + (rating - 75) / 600 + .4 * (T0 - .5), dxk = eu - .5, dyk = (ev - .32) * .5, dk = Math.hypot(dxk, dyk), fk = dk > 0 ? Math.min(1, reachK / dk) : 1;
      var ku = clamp(.5 + dxk * fk, .08, .92), kv = clamp(.32 + dyk / .5 * fk, .12, .9), hand = .095 + (rating - 75) / 1200 + (ANGM ? .02 * DN : 0);   /* de lejos el balón tarda más: el portero llega a más sitios */
      if (q >= 1) hand *= Math.abs(u - .5) > .25 ? .55 : .8;   /* en verde solo para lo que va cerca de él */
      hand *= 1 - .25 * ae;
      var inF = u >= 0 && u <= 1 && v <= 1, escuadra = q >= 1 && inF && (u < .16 || u > .84) && v > .45;
      var out = 'gol', why = '', wd = null; if (u < -.03 || u > 1.03 || v > 1.075) out = 'fuera'; else if (!escuadra && Math.hypot(u - ku, (v - kv) * 1.25) < hand) out = 'parada'; else { wd = wood(u, v); if (wd) { if (wd.goIn) why = 'poste-dentro'; else { out = 'fuera'; why = wd.why; } } }
      if (escuadra && out === 'gol') { ku = u < .5 ? clamp(u + .2, .1, .9) : clamp(u - .2, .1, .9); kv = Math.min(kv, v - .1); }
      if (FIRE) { var fz = stages[stIdx('f')].zone, fv = S.vals[stIdx('f')]; S.fire = fv >= fz[0] && fv <= fz[1]; if (S.fire && inF) { out = 'gol'; why = ''; wd = null; ku = u < .5 ? clamp(u + .22, .1, .9) : clamp(u - .22, .1, .9); } }
      S.perfect = out === 'gol' && !why && q >= 1 && (u < .16 || u > .84) && v > .45;
      var note = out === 'gol' ? (S.fire ? 'Imparable: remate en llamas' : S.perfect ? 'Escuadra con la potencia perfecta' : q < 1 ? 'Ha entrado, pero la potencia no era la buena' : '') :
        out === 'parada' ? (p < zs[0] ? 'Tiro flojo: el portero llega de sobra' : 'Te lo ha leído el portero: busca la escuadra') :
        (ux < 0 || ux > 1 || vy > 1) ? 'Apuntaste fuera de la portería' : p > zs[1] ? (why ? 'Al palo: te pasaste de potencia' : 'Demasiada potencia: se fue alta') : 'Potencia fuera de la zona verde';
      if (out === 'gol' && ae > .5 && !S.perfect && !S.fire && !why) note = 'El efecto ha engañado al portero';
      var vis = out === 'parada' ? { u: lerp(ku, u, .85), v: lerp(kv, v, .85) } : { u: ku, v: kv };
      /* tipo de parada: blocaje (tiro flojo y cerca), despeje (fuerte o lejos del cuerpo; a veces a córner) o mano */
      var svK = out === 'parada' ? saveKind(p, Math.hypot(u - .5, v - .35)) : '', corner = svK === 'despeje' && Math.random() < .6;
      if (svK === 'blocaje') note = 'Blocado: tiro flojo o al cuerpo'; else if (corner) note = 'Despeje a córner';
      S.slow = !o.defer && inF && (S.fire || S.perfect || (q >= 1 && DN < .28)) && !RM();
      S.fly = { u: u, v: v, e: ce, L: loft(p), t0: S.t, T: lerp(.62, .34, clamp(p, 0, 1)) + .12 + .05 * ae + (ANGM ? .14 * DN : 0), tmax: 1 }; S.keeper = { u: vis.u, v: vis.v, t0: S.t + .06 };
      S.res = { out: out, why: why, wood: wd, col: 1, u: u, v: v, e: +ce.toFixed(2), p: p, perfect: S.perfect || !!S.fire, fire: !!S.fire, fireTried: FIRE, dx: (ku - u) * 2, note: note, saveKind: svK, corner: corner, clear: !!S.slow }; S.ph = 'fly';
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
      if (FK) { S.fly = { fk: 1, u: sh.u, v: sh.v, e: sh.e || 0, t0: S.t + KRUN, T: lerp(1.1, .75, clamp(sh.p, 0, 1)) * (r.why === 'barrera' ? .5 : 1) + .1, tmax: r.why === 'barrera' ? WALL.t : 1 }; S.keeper = { u: vk.u, v: vk.v, t0: S.t + KRUN + .1 }; }
      else { S.fly = { u: sh.u, v: sh.v, e: 0, L: loft(sh.p), t0: S.t + KRUN, T: lerp(.62, .34, clamp(sh.p, 0, 1)) + .12, tmax: 1 }; S.keeper = { u: vk.u, v: vk.v, t0: S.t + KRUN + .06 }; }
      S.res = { out: r.out, why: r.why, wood: r.wood, col: 1, perfect: r.perfect, exact: r.exact, dx: (ku - sh.u) * 2 }; S.ph = 'fly';
    }
    /* parar el disparo rival */
    function RM() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
    function saveKind(p, off) { return p < .42 && off < .32 ? 'blocaje' : p > .7 || off > .42 ? 'despeje' : 'mano'; }
    /* alcance del portero propio (en anchos de portería): mejor nivel = más alcance; los tiros lejanos dan más tiempo */
    function reachW() { return clamp(.17 + (rating - 75) / 500 + .1 * DN, .12, .34); }
    function launchFut() {
      var tcol = Math.floor(Math.random() * 3), trow = Math.random() < .4 ? 1 : 0, off = Math.random() < .13, honest = Math.random() < .6; S.tell = honest ? tcol - 1 : [-1, 0, 1][Math.floor(Math.random() * 3)];
      S.tt = { c: tcol, r: trow, off: off }; S.ph = 'wait'; S.t = 0; S.sel = null;
      if (WAIT) {
        /* G1b · el rival elige con cabeza: más listo = más escuadras y menos tiros fuera; desde lejos falla más */
        var iq = o.iq != null ? clamp(o.iq, .05, .98) : .5, offP = .05 + .3 * Math.pow(DN, 1.2) + .08 * (1 - iq), corner = Math.random() < (.3 + .4 * iq) * (1 - .45 * DN), side = Math.random() < .5 ? -1 : 1;
        var tu = corner ? .5 + side * (.3 + Math.random() * .14) : .2 + Math.random() * .6, tv = corner ? (Math.random() < .55 ? .62 + Math.random() * .3 : .08 + Math.random() * .22) : .1 + Math.random() * .75;
        off = Math.random() < offP; if (off) { tu = Math.random() < .5 ? -.08 - Math.random() * .1 : 1.08 + Math.random() * .1; tv = .3 + Math.random() * .6; if (Math.random() < .35) { tu = .2 + Math.random() * .6; tv = 1.12 + Math.random() * .2; } }
        S.tt = { u: tu, v: tv, off: off, c: clamp(Math.floor(tu * 3), 0, 2), r: tv > .5 ? 1 : 0, p: .45 + Math.random() * .5 }; S.tell = honest ? clamp((tu - .5) * 2.4, -1, 1) : (Math.random() * 2 - 1);
        S.wEnd = 5; hint.textContent = 'Toca la portería: tu portero se lanzará ahí cuando tire';
        S.slow = !off && DN < .22 && !RM();
        return;
      }
      hint.textContent = 'Toca una zona de la portería: ¡lee al tirador!';
    }
    function resolveFutSave() {
      var tg = S.tt, out, u, v, ku, kv, p = 0, svK = '', corner = false, pw = tg.p || .7;
      if (WAIT) {
        var my = S.sel;
        /* sin elegir: el portero adivina (a veces bien) */
        if (!my) { var gu = Math.random() < .3 ? tg.u + (Math.random() - .5) * .2 : .15 + Math.random() * .7; my = { u: clamp(gu, .05, .95), v: .25 + Math.random() * .5 }; }
        u = tg.u + (tg.off ? 0 : (Math.random() - .5) * .04); v = tg.v;
        if (o.autoSave && !tg.off) { my = { u: u, v: v }; S.auto = true; }
        var R = reachW() * ((u < .15 || u > .85) && v > .6 ? .8 : 1), d = Math.hypot(u - my.u, (v - my.v) * .7);
        p = d < R * .5 ? .92 : d < R ? .92 - .55 * (d - R * .5) / (R * .5) : d < R * 1.6 ? .37 * (1 - (d - R) / (R * .6)) : 0;
        if (tg.off) out = 'fuera'; else if (o.autoSave || Math.random() < p) out = 'parada'; else out = 'gol';
        if (out === 'gol') { var wd0 = wood(u, v); if (wd0 && !wd0.goIn) { out = 'fuera'; } }
        ku = out === 'parada' ? lerp(my.u, u, .85) : my.u; kv = out === 'parada' ? lerp(my.v, v, .85) : my.v;
        if (out === 'parada') { svK = saveKind(pw, Math.hypot(u - .5, v - .35)); corner = svK === 'despeje' && Math.random() < .5; }
        S.sel = { u: my.u, v: my.v, c: clamp(Math.floor(my.u * 3), 0, 2), r: my.v > .5 ? 1 : 0 };
      } else {
        var my2 = S.sel || { c: 1, r: 0 };
        if (o.autoSave && !tg.off) { my2 = { c: tg.c, r: tg.r }; S.sel = my2; out = 'parada'; S.auto = true; } else
        if (tg.off) out = 'fuera'; else { if (my2.c === tg.c) p = .82 + (rating - 75) / 260 - (tg.r === 1 ? .16 : 0) - (my2.r === tg.r ? 0 : .26); else if (Math.abs(my2.c - tg.c) === 1 && my2.c === 1) p = .1 + (rating - 70) / 400; out = Math.random() < clamp(p, 0, .93) ? 'parada' : 'gol'; }
        u = [.17, .5, .83][tg.c] + (Math.random() - .5) * .1; v = tg.r ? .72 : .28; if (tg.off) { u = Math.random() < .5 ? -.08 : 1.08; v = .5; }
        ku = [.17, .5, .83][my2.c]; kv = my2.r ? .72 : .28;
      }
      S.fly = { u: u, v: v, e: 0, L: loft(pw), t0: S.t, T: lerp(.62, .4, pw) + (WAIT ? .14 * DN : 0), tmax: 1 };
      S.keeper = { u: ku, v: kv, t0: S.t + .1 }; S.res = { out: out, col: 1, dx: (ku - u) * 2, u: u, v: v, saveKind: svK, corner: corner, clear: !!S.slow, note: WAIT ? (out === 'parada' ? (svK === 'blocaje' ? 'Blocaje seguro' : corner ? 'Despeje a córner' : 'Gran estirada') : out === 'gol' ? (S.sel && Math.hypot(u - S.sel.u, v - S.sel.v) < .3 ? 'Casi: te faltó un palmo' : 'Te tiraste al otro lado') : 'El rival la mandó fuera') : '' }; S.ph = 'fly'; hint.textContent = '';
      if (goB && WAIT) goB.style.visibility = 'hidden';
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
      person(px.x, px.y - jmp + crouch, b.s * 1.95, mode === 'shoot' ? col : o.pm != null ? '#60a5fa' : '#fb7185', .25, arms, 0, { st: rel ? .12 : 0 });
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
      /* G2 · en el partido el rival tira desde donde está de verdad (o.dist) */
      if (o.pm != null) { S.D = clamp(o.dist / 33.5, 2.5, 8.6); S.rel = 1.05 + Math.random() * (.35 + .35 * (o.iq == null ? .5 : o.iq)); S.ph = 'wait'; S.t = 0; S.jump = null; hint.textContent = 'Pulsa SALTAR justo cuando el aro de luz se cierre: si clavas el salto, taponas seguro'; return; }
      S.D = [3.2, 5.2, 7.2][Math.floor(Math.random() * 3)]; btype = BTYPE[S.D === 3.2 ? 0 : S.D === 5.2 ? 1 : 2]; S.rel = 1.15 + Math.random() * .35; S.ph = 'wait'; S.t = 0; S.jump = null; hint.textContent = 'Pulsa SALTAR justo cuando el aro de luz se cierre sobre el tirador';
    }
    function jump() { if (S.ph !== 'wait' || S.jump != null) return; S.jump = S.t; KG.beep(380, .06, 'triangle', .05); }
    function releaseOpp() {
      if (o.pm != null) {
        /* G2 · sin lotería: salto clavado = tapón siempre; cerca = le molestas; «Muro» tiene más margen y llegar tarde, menos */
        var far = clamp(((o.gap || 40) - 60) / 120, 0, 1), win = (BSK.tapon ? .16 : .095) * (1 - .35 * far), er = S.jump == null ? 9 : S.jump + .22 - S.rel, ae = Math.abs(er), blk = ae <= win, q1 = clamp(1 - ae / .38, 0, 1), mk = !blk && Math.random() < o.pm * (1 - .5 * q1), th1 = (50 + gauss() * 3) * Math.PI / 180, k1 = 0;
        if (blk) { blockPath(); } else if (mk) S.sim = makeSim(S.D, th1, .5 + gauss() * .012, gauss() * .02); else { var sg1 = Math.random() < .5 ? -1 : 1; do { S.sim = simB(S.D, th1, .5 + sg1 * (.1 + k1 * .04 + Math.random() * .06), .1 * gauss(), 0); } while (S.sim.made && k1++ < 8); }
        var mdB = !blk && S.sim.made; S.res = { out: blk ? 'parada' : mdB ? 'gol' : 'fuera', col: btype.col, q: q1, note: blk ? 'Salto clavado: tapón' : S.jump == null ? 'No has saltado' : ae < .2 ? (er < 0 ? 'Casi: un pelín pronto' : 'Casi: un pelín tarde') : er < 0 ? 'Has saltado demasiado pronto' : 'Has saltado demasiado tarde' }; S.ph = 'fly'; S.f0 = S.t; hint.textContent = S.res.note; return;
      }
      var q = S.jump == null ? 0 : clamp(1 - Math.abs(S.jump + .22 - S.rel) / .3, 0, 1), blocked = (o.bsk || {}).tapon ? q > .5 && Math.random() < .85 : q > .72 && Math.random() < .58, made = Math.random() < clamp(.52 - (rating - 75) / 220, .28, .62);
      var p = .5 + (made ? gauss() * .05 : (Math.random() < .5 ? -1 : 1) * (.09 + Math.random() * .1)) * (1 + q * .8); var th = (50 + gauss() * 3) * Math.PI / 180, L = (made ? .02 : .12) * gauss();
      S.sim = simB(S.D, th, p, L, 0); if (blocked) { blockPath(); }
      S.res = { out: blocked ? 'parada' : S.sim.made ? 'gol' : 'fuera', col: btype.col, q: q }; S.ph = 'fly'; S.f0 = S.t; hint.textContent = '';
    }
    function blockPath() { var bp0 = [], k0, x0 = .32, y0 = 2.15; for (k0 = 0; k0 <= 10; k0++) bp0.push({ x: x0 + k0 * .045, y: y0 + k0 * .09 - k0 * k0 * .002 }); var hx0 = bp0[10].x, hy0 = bp0[10].y; for (k0 = 1; k0 <= 46; k0++) { var tt0 = k0 / 46; bp0.push({ x: hx0 - tt0 * 3.4, y: Math.max(.12, hy0 + tt0 * 1.1 - tt0 * tt0 * (hy0 + 1.2)) }); } S.sim = { path: bp0, made: false, rim: 0, board: 0 }; S.blocked = true; S.blockI = 10; }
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
      if (sp === 'futbol') txt = r.fire && r.out === 'gol' ? '¡TIRO EN LLAMAS!' : r.out === 'gol' ? (r.why === 'poste-dentro' ? '¡POSTE Y DENTRO!' : r.perfect ? (FK ? '¡GOLAZO!' : '¡ESCUADRA!') : '¡GOL!') : r.out === 'parada' ? (r.corner ? '¡A CÓRNER!' : r.saveKind === 'blocaje' ? '¡BLOCADO!' : r.saveKind === 'despeje' ? '¡DESPEJE!' : '¡PARADA!') : r.why === 'barrera' ? '¡BARRERA!' : r.why === 'poste' ? '¡AL POSTE!' : r.why === 'larguero' ? '¡AL LARGUERO!' : '¡FUERA!';
      else if (sp === 'baloncesto') txt = r.out === 'gol' ? (r.swish ? '¡LIMPIA!' : btype.pts === 3 ? '¡TRIPLE!' : '¡CANASTA!') : r.out === 'parada' ? '¡TAPÓN!' : r.why === 'aro' ? '¡AL ARO!' : r.why === 'tablero' ? '¡TABLERO!' : '¡FALLO!';
      else txt = mode === 'reveal' ? (r.out === 'gol' ? (r.b === 2 ? '¡DEJADA!' : r.perfect ? '¡ACE!' : '¡PUNTAZO!') : r.out === 'parada' ? (r.b === 2 ? '¡LLEGA A LA DEJADA!' : '¡BUEN RESTO!') : r.why === 'red' ? '¡A LA RED!' : '¡FALTA!') : r.ace ? '¡ACE!' : r.out === 'gol' ? '¡SAQUE DENTRO!' : r.why === 'red' ? '¡A LA RED!' : '¡FALTA!';
      c2 = (mode === 'shoot' || mode === 'reveal') ? (r.out === 'gol' ? col : '#fbbf24') : (r.out === 'gol' ? '#fb7185' : col); say(txt, c2); if (r.out === 'gol' && (mode === 'shoot' || mode === 'reveal') && o.fav !== false) { KG.sfx.ok(); } else if (mode === 'save' && r.out === 'parada') KG.sfx.ok(); else KG.sfx.bad();
      var big = (mode === 'shoot' || mode === 'reveal') && r.out === 'gol' && o.cel !== false && window.KGA && sp !== 'tenis';
      if (big) KGA.celebrate({ color: o.celColor || rgb2hex(), sub: txt, style: o.celStyle, ms: mode === 'reveal' ? 1800 : 2500 });
      if (mode !== 'pick' && o.fav !== false) { if ((mode === 'shoot' || mode === 'reveal') && r.out === 'gol') { if (!big || r.perfect) celebrate(r.perfect ? 3 : 2, rgb2hex()); } else if (mode === 'save' && r.out === 'parada') celebrate(2, rgb2hex()); else if (mode === 'reveal' && r.out === 'parada') celebrate(1, rgb2hex()); }
      var nt = KG.$('.kt-note', root); if (nt && r.note) { nt.textContent = r.note; nt.style.color = (mode === 'save' ? r.out !== 'gol' : r.out === 'gol') ? '#fff' : '#fecaca'; nt.classList.add('on'); }
      if (o.fav !== false && (r.perfect || (mode === 'save' && r.out === 'parada') || (mode === 'reveal' && r.out !== 'fuera'))) { var bb = pop.getBoundingClientRect(); KG.burst(bb.left + bb.width / 2, bb.top + 10, col, 22); }
      setTimeout(function () { if (done0) return; done0 = true; root.classList.add('out'); setTimeout(function () { var cb = o.done; stop(); if (cb) cb(r); }, 220); }, mode === 'reveal' ? 1900 : big ? 2500 : r.note && mode === 'shoot' ? 1900 : WAIT ? 1800 : 1250);
    }
    function syncK() { if (S.keeper && S.fly) S.keeper.t0 = S.fly.t0 + S.fly.T - KTC; }
    function frame(now) {
      raf = requestAnimationFrame(frame); var dt = Math.min(.05, (now - (S.last || now)) / 1000); S.last = now; if (mode === 'reveal' && S.fly && S.ph === 'fly' && sp !== 'baloncesto') { var uq = (S.t - S.fly.t0) / S.fly.T; if (uq > .7 && uq < 1) dt *= .5; }
      if (S.slow && S.fly && S.ph === 'fly' && sp === 'futbol') { var uq2 = (S.t - S.fly.t0) / S.fly.T; if (uq2 > .45 && uq2 < 1) dt *= .3; } S.dt = dt; S.spin = (S.spin || 0) + dt * (S.ph === 'fly' ? 16 : 1.2); S.t += dt; S.cheer = (S.cheer || 0) * Math.pow(.5, dt / 1.1);
      if (mode === 'shoot') {
        if (S.ph === 'aim') { var cs2 = stages[S.st]; S.cv = val(S.st); if (cs2.hold) { if (S.holding && S.t - S.hT0 > 2.6) release(); else if (!S.holding && S.t - S.bt0 > 8) { S.cv = .3 * (cs2.zone ? cs2.zone[0] : .5); lock(); } } else if (S.t - S.bt0 > 7) lock(); setMark(); }
        else if (S.ph === 'cast' && S.t - S.castT >= (sp === 'futbol' && !o.defer ? KRUN : .35)) { if (o.defer) deferred(); else if (sp === 'futbol') castFut(); else if (sp === 'baloncesto') castBask(); else castTen(); setMark(); }
      } else if (mode === 'pick') { var left = Math.max(0, (o.time || 9) - S.t); if (hint) var PH = sp === 'futbol' ? ['Toca una zona de la portería', 'Pulsa ¡ME LANZO! o espera'] : sp === 'baloncesto' ? ['Adivina desde dónde tira y cierra esa distancia', 'Pulsa ¡ME PLANTO! o espera'] : ['Elige lado y profundidad: fondo (golpes largos) o red (dejadas)', 'Pulsa ¡VOY! o espera']; hint.textContent = PH[S.sel ? 1 : 0] + ' · ' + Math.ceil(left) + ' s'; if (left <= 0) commit(); }
      else if (mode === 'reveal') { if (sp === 'baloncesto' && S.ph === 'wait' && S.t > .7) { S.ph = 'fly'; S.f0 = S.t; } }
      else {
        if (sp === 'futbol') { if (S.ph === 'wait' && S.t > (WAIT ? S.wEnd : KRUN) && !S.fly) resolveFutSave(); if (WAIT && S.ph === 'wait' && hint) { var hs = S.sel ? 'Puedes cambiarlo hasta que tire · ' + Math.ceil(Math.max(0, S.wEnd - S.t)) + ' s' : 'Toca la portería: tu portero se lanzará ahí · ' + Math.ceil(Math.max(0, S.wEnd - S.t)) + ' s'; if (hint.textContent !== hs) hint.textContent = hs; } }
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
