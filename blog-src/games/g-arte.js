/* KINET OS · Juegos · arte común: celebración de gol con la palabra de marca (KG.BRAND) en el color del equipo que marca.
   La usan el Modo carrera, el Duelo online y el partido en línea. Capa propia sobre toda la pantalla, sin tocar el juego. */
(function () {
  'use strict';
  var KG = window.KG = window.KG || {};
  var TWO = Math.PI * 2, cur = null, lastSt = '';
  var STYLES = ['caida', 'estampido', 'neon', 'ola', 'particulas'];
  /* G1b · cada tipo de gol tiene su celebración; los demás, al azar sin repetir la anterior */
  var BYTYPE = { fire: 'estampido', escuadra: 'neon', cabeza: 'caida', contra: 'ola' };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hexRgb(h) {
    h = String(h || '#00ff88').trim(); if (h.indexOf('rgb') === 0) { var m = h.match(/[\d.]+/g) || [0, 255, 136]; return [+m[0], +m[1], +m[2]]; }
    h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join(''); var n = parseInt(h, 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255];
  }
  function shade(rgb, k) { return 'rgb(' + rgb.map(function (v) { return Math.round(clamp(k > 0 ? v + (255 - v) * k : v * (1 + k), 0, 255)); }).join(',') + ')'; }
  function outBack(x) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
  function outBounce(x) { var n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375; }
  function reduced() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function low() { return document.documentElement.classList.contains('kx-low'); }

  /* ───── G1c · balón de fútbol: esfera con 12 pentágonos que giran de verdad (M = matriz de giro 3×3) ───── */
  var BV = (function () { var p = (1 + Math.sqrt(5)) / 2, l = Math.hypot(1, p), o = []; [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { o.push([0, a / l, b * p / l], [a / l, b * p / l, 0], [a * p / l, 0, b / l]); }); }); return o; })();
  var BN = BV.map(function (a) { var n = []; BV.forEach(function (b, j) { var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; if (d > .4 && d < .5) n.push(j); }); return n; });
  function ballM() { return [.82, .31, .48, -.2, .94, -.27, -.53, .13, .84]; }
  /* gira la matriz `ang` radianes sobre el eje (ax, ay, az) de la pantalla */
  function ballSpin(M, ax, ay, az, ang) {
    var l = Math.hypot(ax, ay, az); if (l < 1e-6 || !ang) return M; ax /= l; ay /= l; az /= l; var c = Math.cos(ang), s = Math.sin(ang), t = 1 - c, R = [t * ax * ax + c, t * ax * ay - s * az, t * ax * az + s * ay, t * ax * ay + s * az, t * ay * ay + c, t * ay * az - s * ax, t * ax * az - s * ay, t * ay * az + s * ax, t * az * az + c], o = [], i, j;
    for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) o.push(R[i * 3] * M[j] + R[i * 3 + 1] * M[3 + j] + R[i * 3 + 2] * M[6 + j]); return o;
  }
  function futBall(g, x, y, r, M) {
    var i, k, TW = Math.PI * 2, rg = g.createRadialGradient(x - r * .35, y - r * .45, r * .1, x, y, r * 1.05); rg.addColorStop(0, '#ffffff'); rg.addColorStop(.6, '#eef1f5'); rg.addColorStop(1, '#9aa5b5');
    g.save(); g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, TW); g.fill();
    var V = BV.map(function (v) { return [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]]; });
    if (r > 6) { g.strokeStyle = 'rgba(70,80,98,.55)'; g.lineWidth = Math.max(.7, r * .05); g.beginPath(); V.forEach(function (a, n) { BN[n].forEach(function (m) { if (m < n) return; var b = V[m]; if (a[2] < -.1 || b[2] < -.1) return; g.moveTo(x + a[0] * r, y + a[1] * r); var mx = a[0] + b[0], my = a[1] + b[1], mz = a[2] + b[2], ml = Math.hypot(mx, my, mz); g.quadraticCurveTo(x + (2 * mx / ml - (a[0] + b[0]) / 2) * r, y + (2 * my / ml - (a[1] + b[1]) / 2) * r, x + b[0] * r, y + b[1] * r); }); }); g.stroke(); }
    g.fillStyle = '#141a24'; V.forEach(function (c, n) {
      if (c[2] < -.28) return; var nb = V[BN[n][0]], d = nb[0] * c[0] + nb[1] * c[1] + nb[2] * c[2], t = [nb[0] - d * c[0], nb[1] - d * c[1], nb[2] - d * c[2]], tl = Math.hypot(t[0], t[1], t[2]); t = t.map(function (q) { return q / tl; });
      var w = [c[1] * t[2] - c[2] * t[1], c[2] * t[0] - c[0] * t[2], c[0] * t[1] - c[1] * t[0]], ca = Math.cos(.35), sa = Math.sin(.35), vis = 0, P = [];
      for (k = 0; k < 5; k++) { var an = k * TW / 5, px = c[0] * ca + (t[0] * Math.cos(an) + w[0] * Math.sin(an)) * sa, py = c[1] * ca + (t[1] * Math.cos(an) + w[1] * Math.sin(an)) * sa, pz = c[2] * ca + (t[2] * Math.cos(an) + w[2] * Math.sin(an)) * sa; if (pz > 0) vis++; else { var pl = Math.hypot(px, py) || 1; px /= pl; py /= pl; } P.push([px, py]); }
      if (!vis) return; g.beginPath(); P.forEach(function (q, i2) { if (i2) g.lineTo(x + q[0] * r, y + q[1] * r); else g.moveTo(x + q[0] * r, y + q[1] * r); }); g.closePath(); g.fill();
    });
    var sh = g.createRadialGradient(x - r * .3, y - r * .4, r * .35, x, y, r); sh.addColorStop(0, 'rgba(10,16,28,0)'); sh.addColorStop(1, 'rgba(10,16,28,.42)'); g.fillStyle = sh; g.beginPath(); g.arc(x, y, r, 0, TW); g.fill();
    void i; g.restore();
  }
  /* o: { color, sub, style (0-4 o nombre), type ('fire'|'escuadra'|'cabeza'|'contra'), kind ('gol'|'final'|'campeon'), ms, done } */
  function celebrate(o) {
    o = o || {}; if (cur) cur.stop(); if (!document.body) { if (o.done) setTimeout(o.done, 0); return null; }
    var word = String(KG.BRAND || 'KINET').toUpperCase(), n = word.length, col = o.color || '#00ff88', rgb = hexRgb(col), RM = reduced(), LOW = low();
    var KIND = o.kind === 'final' || o.kind === 'campeon' ? o.kind : 'gol', pool = STYLES.filter(function (x) { return x !== lastSt; });
    var st = typeof o.style === 'number' ? STYLES[((o.style % STYLES.length) + STYLES.length) % STYLES.length] : STYLES.indexOf(o.style) >= 0 ? o.style : BYTYPE[o.type] || pool[Math.floor(Math.random() * pool.length)];
    if (KIND === 'final') st = 'pase'; else if (KIND === 'campeon') st = 'campeon'; else lastSt = st;
    if (RM) st = 'suave';
    var GOLD = [251, 191, 36];
    var T = o.ms ? o.ms / 1000 : KIND === 'campeon' ? 4.6 : KIND === 'final' ? 3.4 : 2.7, c = document.createElement('canvas'), g = c.getContext('2d'), W = 0, H = 0, k = 1, t = 0, last = 0, raf = 0, parts = [], rings = [], shake = 0, ended = false;
    c.setAttribute('aria-hidden', 'true'); c.className = 'kg-cel';
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147482990';
    document.body.appendChild(c);
    var live = document.createElement('div'); live.className = 'kg-sr'; live.setAttribute('role', 'status'); live.style.cssText = 'position:fixed;left:-9999px;width:1px;height:1px;overflow:hidden'; live.textContent = (o.sub || '¡Gol!') + ' ' + word; document.body.appendChild(live);
    function size() { k = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; c.width = Math.round(W * k); c.height = Math.round(H * k); }
    size(); window.addEventListener('resize', size);
    /* tamaño de letra: la palabra entera ocupa ~86 % del ancho sin pasarse de alto */
    var fs = 0, xs = [], cy = 0, font = '';
    function layout() {
      fs = Math.min(W * .86 / (n * .78), H * .26); font = '900 ' + Math.round(fs) + 'px Orbitron, Inter, system-ui, sans-serif'; g.setTransform(1, 0, 0, 1, 0, 0); g.font = font;
      var ws = word.split('').map(function (ch) { return g.measureText(ch).width; }), tot = ws.reduce(function (a, b) { return a + b; }, 0) + fs * .08 * (n - 1), x = (W - tot) / 2; xs = [];
      ws.forEach(function (w) { xs.push(x + w / 2); x += w + fs * .08; }); cy = H * .44;
    }
    layout();
    /* partículas que forman las letras (estilo «particulas») */
    if (st === 'particulas') {
      var oc = document.createElement('canvas'), og = oc.getContext('2d'), sc = .25; oc.width = Math.max(1, Math.round(W * sc)); oc.height = Math.max(1, Math.round(H * sc)); og.scale(sc, sc); og.font = font; og.textAlign = 'center'; og.textBaseline = 'middle'; og.fillStyle = '#fff';
      word.split('').forEach(function (ch, i) { og.fillText(ch, xs[i], cy); });
      var d = og.getImageData(0, 0, oc.width, oc.height).data, step = LOW ? 4 : 2;
      for (var yy = 0; yy < oc.height; yy += step) for (var xx = 0; xx < oc.width; xx += step) if (d[(yy * oc.width + xx) * 4 + 3] > 128) { var an = Math.random() * TWO, r = Math.max(W, H) * (.6 + Math.random() * .5); parts.push({ x0: W / 2 + Math.cos(an) * r, y0: H / 2 + Math.sin(an) * r, x: xx / sc, y: yy / sc, d: Math.random() * .35 }); }
    }
    var sparks = [];
    function spark(x, y, nn, sp) { if (LOW) nn = Math.round(nn / 2); for (var i = 0; i < nn; i++) { var a = Math.random() * TWO, v = (sp || 300) * (.4 + Math.random()); sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, l: .7 + Math.random() * .6, c: Math.random() < .35 ? '#fff' : col }); } }
    /* letra con volumen: capas de extrusión, cara con degradado y brillo */
    function letter(ch, x, y, s, a, rot, neon) {
      if (a <= 0) return; g.save(); g.globalAlpha = clamp(a, 0, 1); g.translate(x, y); g.rotate(rot || 0); g.scale(s, s); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
      var dep = Math.max(3, Math.round(fs * .07)), i;
      if (!neon) { for (i = dep; i > 0; i--) { g.fillStyle = shade(rgb, -.55 - .25 * i / dep); g.fillText(ch, i * .55, i); } }
      if (neon) { g.lineWidth = Math.max(2, fs * .035); g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = fs * .5; g.strokeText(ch, 0, 0); g.shadowBlur = fs * .18; g.strokeStyle = '#fff'; g.lineWidth = Math.max(1, fs * .012); g.strokeText(ch, 0, 0); }
      else {
        var gr = g.createLinearGradient(0, -fs * .5, 0, fs * .5); gr.addColorStop(0, shade(rgb, .55)); gr.addColorStop(.45, col); gr.addColorStop(1, shade(rgb, -.35));
        g.shadowColor = col; g.shadowBlur = LOW ? 0 : fs * .35; g.fillStyle = gr; g.fillText(ch, 0, 0); g.shadowBlur = 0;
        g.lineWidth = Math.max(1.5, fs * .022); g.strokeStyle = 'rgba(255,255,255,.85)'; g.strokeText(ch, 0, 0);
      }
      g.restore();
    }
    function sound() {
      if (!KG.beep) return; var base = [523, 659, 784, 988, 1175, 1319];
      word.split('').forEach(function (_, i) { setTimeout(function () { if (!ended) KG.beep(base[i % base.length], .14, st === 'neon' ? 'square' : 'triangle', .05); }, 120 + i * (st === 'particulas' ? 60 : 130)); });
      setTimeout(function () { if (!ended) { KG.beep(1568, .3, 'triangle', .06); KG.beep(784, .4, 'sine', .05); } }, 120 + n * 130 + 80);
    }
    if (!o.mute) sound();
    if (!RM) try { if (window.KGT && KGT.confetti) setTimeout(function () { if (!ended) KGT.confetti(LOW ? 30 : 70, W / 2, H * .62, 1.4, [col, '#ffffff', shade(rgb, .5), '#fbbf24']); }, 500); } catch (e) { }
    if (!RM && KIND === 'campeon') try { if (window.KGT) { setTimeout(function () { if (!ended && KGT.fireworks) KGT.fireworks(3400, '#fbbf24'); }, 900); setTimeout(function () { if (!ended && KGT.rain) KGT.rain(LOW ? 40 : 90, ['#fbbf24', '#fde68a', col, '#ffffff']); }, 1300); } } catch (e) { }
    if (!RM && KIND === 'final') try { if (window.KGT && KGT.firework) [0, 1].forEach(function (i) { setTimeout(function () { if (!ended) KGT.firework(W * (i ? .78 : .22), H * .25, '#fbbf24'); }, 1100 + i * 260); }); } catch (e) { }
    var landed = [];
    /* trofeo dorado que sube detrás de la palabra, con rayos */
    function trophy(a) {
      if (a <= 0) return; var u = clamp(t / 1.1, 0, 1), e = 1 - Math.pow(1 - u, 3), s = Math.min(W, H) * .0042, tx = W / 2, ty = cy - fs * .62 - 64 * s - (1 - e) * H * .3;
      g.save(); g.globalAlpha = a; if (!LOW) { g.save(); g.translate(tx, ty); g.rotate(-t * .25); for (var r = 0; r < 14; r++) { g.rotate(TWO / 14); g.fillStyle = 'rgba(251,191,36,.16)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.max(W, H), -fs * .18); g.lineTo(Math.max(W, H), fs * .18); g.closePath(); g.fill(); } g.restore(); }
      g.translate(tx, ty); g.scale(s, s); var gr = g.createLinearGradient(-40, -60, 40, 60); gr.addColorStop(0, '#fff3c4'); gr.addColorStop(.45, '#fbbf24'); gr.addColorStop(1, '#a16207'); g.fillStyle = gr; g.shadowColor = '#fbbf24'; g.shadowBlur = LOW ? 0 : 30;
      g.beginPath(); g.moveTo(-34, -58); g.lineTo(34, -58); g.quadraticCurveTo(34, -6, 0, 6); g.quadraticCurveTo(-34, -6, -34, -58); g.fill();
      g.lineWidth = 7; g.strokeStyle = '#fbbf24'; g.beginPath(); g.arc(-34, -38, 15, Math.PI * .5, Math.PI * 1.5); g.stroke(); g.beginPath(); g.arc(34, -38, 15, -Math.PI * .5, Math.PI * .5); g.stroke();
      g.fillRect(-6, 4, 12, 22); g.fillRect(-24, 26, 48, 12); g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-22, -52, 7, 36); g.restore();
    }
    /* cinta con texto bajo la palabra */
    function ribbon(a, txt, gold) {
      if (a <= 0) return; var w = Math.min(W * .8, fs * 4.6), h = Math.max(30, fs * .36), y = cy + fs * .72, u = clamp(a, 0, 1), ww = w * (1 - Math.pow(1 - u, 3));
      g.save(); g.globalAlpha = Math.min(1, a * 1.4); g.fillStyle = gold ? '#b45309' : shade(rgb, -.45); g.beginPath(); g.moveTo(W / 2 - ww / 2 - h * .6, y + h * .15); g.lineTo(W / 2 - ww / 2, y + h * .5); g.lineTo(W / 2 - ww / 2 - h * .6, y + h * .85); g.lineTo(W / 2 - ww / 2 + h * .2, y + h); g.closePath(); g.fill(); g.beginPath(); g.moveTo(W / 2 + ww / 2 + h * .6, y + h * .15); g.lineTo(W / 2 + ww / 2, y + h * .5); g.lineTo(W / 2 + ww / 2 + h * .6, y + h * .85); g.lineTo(W / 2 + ww / 2 - h * .2, y + h); g.closePath(); g.fill();
      var gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, gold ? '#fde68a' : shade(rgb, .3)); gr.addColorStop(1, gold ? '#f59e0b' : col); g.fillStyle = gr; g.fillRect(W / 2 - ww / 2, y, ww, h);
      if (u > .6) { g.font = '900 ' + Math.round(h * .58) + 'px Orbitron, Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1a1203'; g.fillText(txt, W / 2, y + h * .54, ww - 16); }
      g.restore();
    }
    function frame(now) {
      if (ended) return; raf = requestAnimationFrame(frame); var dt = Math.min(.05, (now - (last || now)) / 1000); last = now; t += dt;
      if (W !== innerWidth || H !== innerHeight) { size(); layout(); }
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
      var fin = clamp((T - t) / .45, 0, 1), inn = clamp(t / .25, 0, 1), alpha = Math.min(inn, fin);
      /* fondo: viñeta y haz de luz del color del equipo */
      var vg = g.createRadialGradient(W / 2, cy, fs * .3, W / 2, cy, Math.max(W, H) * .75); vg.addColorStop(0, 'rgba(' + rgb.join(',') + ',' + (.28 * alpha) + ')'); vg.addColorStop(.5, 'rgba(3,6,11,' + (.45 * alpha) + ')'); vg.addColorStop(1, 'rgba(3,6,11,' + (.7 * alpha) + ')'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
      if (!LOW && !RM) { g.save(); g.globalAlpha = .22 * alpha; g.translate(W / 2, cy); g.rotate(t * .5); for (var b = 0; b < 10; b++) { g.rotate(TWO / 10); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.max(W, H), -fs * .25); g.lineTo(Math.max(W, H), fs * .25); g.closePath(); g.fill(); } g.restore(); }
      if (st === 'campeon') trophy(alpha); if (st === 'pase') ribbon(alpha, '¡A LA FINAL!');
      if (st === 'campeon') ribbon(clamp((t - 1.6) / .5, 0, 1) * fin, 'CAMPEONES', true);
      var sx = 0, sy = 0; if (shake > 0) { shake = Math.max(0, shake - dt * 3); sx = (Math.random() - .5) * 16 * shake; sy = (Math.random() - .5) * 16 * shake; } g.save(); g.translate(sx, sy);
      var i, li, e;
      for (i = 0; i < n; i++) {
        var ch = word[i], x = xs[i], d0 = .1 + i * .13;
        li = clamp((t - d0) / .55, 0, 1);
        if (st === 'caida') { e = outBounce(li); letter(ch, x, cy - (1 - e) * H * .8, 1, li > 0 ? 1 : 0, (1 - e) * .5 * (i % 2 ? 1 : -1)); if (li >= .36 && !landed[i]) { landed[i] = 1; spark(x, cy + fs * .4, 10, 220); shake = Math.max(shake, .35); } }
        else if (st === 'estampido') { li = clamp((t - (.1 + i * .16)) / .32, 0, 1); e = li < 1 ? 3.4 - 2.4 * outBack(li) : 1; letter(ch, x, cy, e, li * 1.6, 0); if (li >= 1 && !landed[i]) { landed[i] = 1; rings.push({ x: x, y: cy, t: 0 }); shake = Math.max(shake, .7); spark(x, cy, 14, 380); } }
        else if (st === 'neon') { var on = li <= 0 ? 0 : li < .7 ? (Math.sin(li * 70 + i) > .1 ? 1 : .15) : 1; letter(ch, x, cy, 1, on, 0, true); if (li >= .7 && !landed[i]) { landed[i] = 1; spark(x, cy - fs * .5, 6, 160); } }
        else if (st === 'ola') { e = 1 - Math.pow(1 - li, 3); letter(ch, x, cy + (1 - e) * H * .5 + Math.sin(t * 7 - i * .8) * fs * .08 * e, .9 + .1 * e + Math.sin(t * 7 - i * .8) * .04 * e, e, Math.sin(t * 5 - i) * .06 * e); }
        else if (st === 'particulas') { if (t > 1.15) letter(ch, x, cy, 1, clamp((t - 1.15) / .3, 0, 1), 0); }
        else if (st === 'pase') { li = clamp((t - (.1 + i * .11)) / .5, 0, 1); e = outBack(li); var fromL = i % 2 === 0, x0 = fromL ? -fs : W + fs; if (li > 0 && li < 1) { g.save(); g.globalAlpha = .25 * (1 - li); g.fillStyle = col; g.fillRect(Math.min(x0, x) , cy - fs * .06, Math.abs(x - x0) * li, fs * .12); g.restore(); } letter(ch, x0 + (x - x0) * e, cy - fs * .12, 1, li > 0 ? 1 : 0, (1 - li) * .25 * (fromL ? -1 : 1)); if (li >= 1 && !landed[i]) { landed[i] = 1; spark(x, cy, 8, 240); } }
        else if (st === 'campeon') { li = clamp((t - (.7 + i * .12)) / .45, 0, 1); e = outBack(li); letter(ch, x, cy + fs * .2 + (1 - e) * fs * .9, .9 + .1 * e, li, 0); if (li >= 1 && !landed[i]) { landed[i] = 1; spark(x, cy, 10, 300); } }
        else letter(ch, x, cy, 1, clamp(t / .4, 0, 1), 0);
      }
      if (st === 'particulas' && t < 1.6) { g.fillStyle = col; g.shadowColor = col; g.shadowBlur = LOW ? 0 : 8; var pa = clamp((1.6 - t) / .45, 0, 1); g.globalAlpha = pa; parts.forEach(function (p) { var q = clamp((t - p.d) / .85, 0, 1), eq = 1 - Math.pow(1 - q, 3); g.fillRect(p.x0 + (p.x - p.x0) * eq - 1.5, p.y0 + (p.y - p.y0) * eq - 1.5, 3, 3); }); g.globalAlpha = 1; g.shadowBlur = 0; if (!landed[0] && t > 1.0) { landed[0] = 1; shake = .5; } }
      /* brillo que recorre la palabra */
      if (!RM && t > .9 && t < 2.2) { var bx = (W * -.2) + (t - .9) / 1.3 * W * 1.4; var sg = g.createLinearGradient(bx - fs, 0, bx + fs, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.22)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(bx - fs, cy - fs * .6, fs * 2, fs * 1.2); }
      rings.forEach(function (r) { r.t += dt; var a = clamp(1 - r.t / .6, 0, 1); if (a <= 0) return; g.strokeStyle = 'rgba(255,255,255,' + a + ')'; g.lineWidth = 3 * a + 1; g.beginPath(); g.ellipse(r.x, r.y, fs * (.3 + r.t * 2), fs * (.15 + r.t), 0, 0, TWO); g.stroke(); });
      for (i = sparks.length - 1; i >= 0; i--) { var s = sparks[i]; s.l -= dt; if (s.l <= 0) { sparks.splice(i, 1); continue; } s.vy += 600 * dt; s.x += s.vx * dt; s.y += s.vy * dt; g.globalAlpha = clamp(s.l, 0, 1); g.fillStyle = s.c; g.fillRect(s.x - 2, s.y - 2, 4, 4); } g.globalAlpha = 1;
      if (o.sub) { var sa = clamp((t - .35 - n * .1) / .4, 0, 1) * fin; g.globalAlpha = sa; g.font = '800 ' + Math.round(clamp(fs * .22, 14, 34)) + 'px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.shadowColor = col; g.shadowBlur = 16; g.fillText(o.sub, W / 2, cy + fs * (st === 'pase' || st === 'campeon' ? 1.32 : .78)); g.shadowBlur = 0; g.globalAlpha = 1; }
      g.restore();
      if (fin < 1) c.style.opacity = String(fin);
      if (t >= T) api.stop();
    }
    var api = { style: st, stop: function (silent) { if (ended) return; ended = true; cancelAnimationFrame(raf); window.removeEventListener('resize', size); c.remove(); live.remove(); if (cur === api) cur = null; if (!silent && o.done) o.done(); } };
    cur = api; raf = requestAnimationFrame(frame);
    return api;
  }
  window.KGA = { futBall: futBall, ballM: ballM, ballSpin: ballSpin, celebrate: celebrate, STYLES: STYLES, hexRgb: hexRgb, shade: shade, running: function () { return !!cur; } };
})();
