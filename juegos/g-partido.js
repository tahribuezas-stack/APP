/* KINET OS · Modo carrera · motor del partido jugable (intro cinemática, juego en directo, repeticiones y celebraciones).
   Fútbol y baloncesto: campo visto desde arriba. Running: relevos 4×100. Tenis: puntos jugados en pista (usa la vista de disparo). */
(function () {
  'use strict';
  var raf = 0, G = null;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function stop() { cancelAnimationFrame(raf); raf = 0; if (G && G.off) G.off(); G = null; try { KG.crowd.stop(); } catch (e) {} }
  var OPPC = { futbol: '#f43f5e', baloncesto: '#60a5fa', tenis: '#fb7185', running: '#f43f5e', boxeo: '#3b82f6' };
  var CFG = {
    futbol: { W: 1000, H: 600, spd: 190, range: 380, form: [[.2, .5], [.4, .24], [.4, .76], [.62, .5]], T: 72, n: 4 },
    baloncesto: { W: 940, H: 520, spd: 205, range: 340, form: [[.3, .5], [.52, .22], [.52, .78]], T: 72, n: 3 }
  };

  /* ───────── estructura común: marcador + lienzo a pantalla completa + controles ───────── */
  function mount(o, kind) {
    var c = KG.sports[o.sport].c, host = o.host, ctl = '', sp0 = o.sport;
    if (kind === 'team') ctl = '<div class="pt-ctl"><button type="button" class="pt-b a" id="pt-pass"><b>PASE</b><small>ESPACIO</small></button><button type="button" class="pt-b b" id="pt-shoot"><b>' + (sp0 === 'futbol' ? 'TIRO' : 'LANZAR') + '</b><small>ENTER</small></button></div>';
    if (kind === 'race') ctl = '<div class="pt-ctl race"><button type="button" class="pt-b l" id="pt-l"><b>◀</b><small>IZQ · A</small></button><button type="button" class="pt-b r" id="pt-r"><b>▶</b><small>DER · L</small></button></div>';
    if (kind === 'box') ctl = '<div class="pt-ctl box"><button type="button" class="pt-b l" data-a="dl"><b>◀</b><small>ESQUIVA · A</small></button><button type="button" class="pt-b g" data-a="guard"><b>GUARDIA</b><small>S</small></button><button type="button" class="pt-b r" data-a="dr"><b>▶</b><small>ESQUIVA · D</small></button><button type="button" class="pt-b a" data-a="jab"><b>JAB</b><small>J</small></button><button type="button" class="pt-b b" data-a="hook"><b>GANCHO</b><small>K</small></button></div>';
    if (kind === 'tennis') ctl = '<div class="pt-ctl ten"><button type="button" class="pt-b l" id="pt-l"><b>◀</b></button><button type="button" class="pt-b w" id="pt-pass"><b>GOLPEAR</b><small>ESPACIO</small></button><button type="button" class="pt-b r" id="pt-r"><b>▶</b></button></div>';
    host.innerHTML = '<div class="pt pt-' + kind + '"><div class="pt-hd"><div class="cr-bd"><div class="cr-tm me"><span>' + KG.esc(o.me.name) + '</span><b id="pt-a">0</b></div><div class="cr-mid"><small class="kg-mono" id="pt-clk"></small></div><div class="cr-tm"><b id="pt-b">0</b><span>' + KG.esc(o.opp.n) + '</span></div></div><button type="button" class="pt-x" id="pt-x" aria-label="Salir del partido">✕</button></div><div class="pt-cv"><canvas></canvas>' + ctl + '<div class="pt-q" id="pt-q" hidden><div><b>¿Abandonar el partido?</b><p>Contará como derrota por 0–3.</p><div><button type="button" class="kg-btn" id="pt-qn">Seguir jugando</button><button type="button" class="kg-btn pri" id="pt-qy">Abandonar</button></div></div></div></div></div>';
    document.documentElement.classList.add('pt-lock');
    var cv = KG.$('canvas', host), g = cv.getContext('2d'), cf = Object.assign({}, CFG[o.sport] || { W: 1000, H: 520 }), area = KG.$('.pt-cv', host); if (window.__KT) cf.T = window.__KT; if (o.T) cf.T = o.T;
    var S = { o: o, cv: cv, g: g, cf: cf, c: c, rgb: KG.sports[o.sport].rgb, oc: OPPC[o.sport], gf: 0, ga: 0, shots: 0, own: 0, tt: 0, mode: 'intro', t: 0, pause: false, iv: { x: 0, y: 0 }, keys: {}, joy: null, W: cf.W, H: cf.H, DPR: 1, off: null, acts: {}, kind: kind, hold: false };
    function size() {
      var w = area.clientWidth || 800, h = area.clientHeight || 500, portrait = w < h * 1.1, z = 1, sc;
      if (kind === 'team') { if (portrait) { sc = w / S.W; z = Math.max(1.7, Math.min(2.6, .82 * h / (S.H * sc))); } else { sc = Math.min(w / S.W, h / S.H); } } else { sc = Math.min(w / S.W, h / S.H); }
      var cw = (kind === 'team' && portrait) || kind !== 'team' ? w : Math.round(S.W * sc), ch = (kind === 'team' && portrait) ? Math.min(h, Math.round(S.H * sc * z)) : kind !== 'team' ? h : Math.round(S.H * sc);
      cv.style.width = cw + 'px'; cv.style.height = ch + 'px'; S.DPR = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(cw * S.DPR); cv.height = Math.round(ch * S.DPR); S.sc = sc; S.zoom = z; S.cw = cw; S.ch = ch; S.aw = w; S.ah = h; S.portrait = portrait; S.vh = ch / sc / z; S.vw = cw / sc / z; S.bg = null; S.cx = null;
    }
    size(); S.size = size; window.addEventListener('resize', size); window.addEventListener('orientationchange', size); var ro = null; try { if (window.ResizeObserver) { ro = new ResizeObserver(function () { if (area.clientWidth !== S.aw || area.clientHeight !== S.ah) size(); }); ro.observe(area); } } catch (x) {}
    function kd(e) {
      var k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'enter'].indexOf(k) >= 0) e.preventDefault(); S.keys[k] = 1; if (e.repeat) return;
      if (kind === 'team') { if (k === ' ' || k === 'j') S.acts.pass = 1; if (k === 'enter' || k === 'k' || k === 'l') S.acts.shoot = 1; if (k === 'x') S.acts.shoot = 1; }
      else if (kind === 'race') { if (k === 'arrowleft' || k === 'a' || k === 'q') S.acts.tapL = 1; else if (k === 'arrowright' || k === 'd' || k === 'l') S.acts.tapR = 1; else if (k === 'enter') S.acts.pass = 1; else if (k === ' ') S.acts.tapAny = 1; }
      else if (kind === 'tennis') { if (k === ' ' || k === 'enter') S.acts.swing = 1; }
      else if (kind === 'box') { if (k === 'j' || k === ' ') S.acts.jab = 1; else if (k === 'k' || k === 'enter' || k === 'l') S.acts.hook = 1; }
    }
    function ku(e) { S.keys[e.key.toLowerCase()] = 0; }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    function pt(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / S.sc / (S.zoom || 1), y: (e.clientY - r.top) / S.sc / (S.zoom || 1), sx: e.clientX - r.left, sy: e.clientY - r.top }; }
    area.addEventListener('pointerdown', function (e) { if (e.target && e.target.closest && e.target.closest('.pt-q, .pt-ht, .pt-b')) return; if (S.mode === 'intro') { if (S.t > .9) S.skip = 1; return; } var p = pt(e); S.p0 = p; if (kind === 'team') { S.joy = { ox: p.sx, oy: p.sy, x: p.sx, y: p.sy, id: e.pointerId }; } if (S.onDown) S.onDown(p, e); try { area.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
    area.addEventListener('pointermove', function (e) { var p = pt(e); if (S.joy && e.pointerId === S.joy.id) { S.joy.x = p.sx; S.joy.y = p.sy; } if (S.onMove) S.onMove(p, e); });
    function up(e) { if (S.joy && e.pointerId === S.joy.id) S.joy = null; if (S.onUp) S.onUp(pt(e), e); } area.addEventListener('pointerup', up); area.addEventListener('pointercancel', up);
    [['#pt-pass', 'pass'], ['#pt-shoot', 'shoot'], ['#pt-l', 'tapL'], ['#pt-r', 'tapR']].forEach(function (a) {
      var b = KG.$(a[0], host); if (!b) return; var key = a[1];
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (kind === 'tennis' && (a[0] === '#pt-l' || a[0] === '#pt-r')) { S.keys[a[0] === '#pt-l' ? 'arrowleft' : 'arrowright'] = 1; return; } if (kind === 'tennis' && a[1] === 'pass') key = 'swing'; S.acts[key] = 1; b.classList.add('dn'); });
      var rel = function () { b.classList.remove('dn'); if (kind === 'tennis') { if (a[0] === '#pt-l') S.keys.arrowleft = 0; if (a[0] === '#pt-r') S.keys.arrowright = 0; } };
      b.addEventListener('pointerup', rel); b.addEventListener('pointerleave', rel); b.addEventListener('pointercancel', rel);
    });
    KG.$$('[data-a]', host).forEach(function (b) { var a = b.dataset.a; b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (a === 'guard') S.keys.guardB = 1; else S.acts[a] = 1; b.classList.add('dn'); }); var rl = function () { b.classList.remove('dn'); if (a === 'guard') S.keys.guardB = 0; }; b.addEventListener('pointerup', rl); b.addEventListener('pointerleave', rl); b.addEventListener('pointercancel', rl); });
    var q = KG.$('#pt-q', host); KG.$('#pt-x', host).addEventListener('click', function () { S.hold = true; q.hidden = false; });
    KG.$('#pt-qn', host).addEventListener('click', function () { q.hidden = true; S.hold = false; });
    KG.$('#pt-qy', host).addEventListener('click', function () { var d = S.done; stop(); if (d) d({ gf: 0, ga: 3, shots: S.shots || 0, poss: 40, quit: true }); });
    S.off = function () { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('resize', size); window.removeEventListener('orientationchange', size); if (ro) ro.disconnect(); document.documentElement.classList.remove('pt-lock'); };
    S.board = function () { var a = KG.$('#pt-a'), b = KG.$('#pt-b'); if (a) a.textContent = S.gf; if (b) b.textContent = S.ga; };
    S.clock = function (t) { var e = KG.$('#pt-clk'); if (e) e.textContent = t; };
    S.bump = function (id) { var e = KG.$(id); if (e) { e.classList.remove('pulse'); void e.offsetWidth; e.classList.add('pulse'); } };
    S.banner = function (txt, sub, cls, ms, cb, burst) {
      var h = KG.el('div', 'cr-goal ' + cls, '<div><b>' + KG.esc(txt) + '</b><span>' + KG.esc(sub) + '</span></div>'); area.appendChild(h);
      if (burst) { var r = h.getBoundingClientRect(); [.3, .5, .7].forEach(function (f, i) { setTimeout(function () { KG.burst(r.left + r.width * f, r.top + r.height * .45, c, 26); }, i * 160); }); }
      setTimeout(function () { h.classList.add('out'); setTimeout(function () { h.remove(); if (cb) cb(); }, 300); }, ms);
    };
    return S;
  }

  /* ───────── intro cinemática ───────── */
  function drawIntro(S, t) {
    var g = S.g, o = S.o, c = S.c, i, k, pr = S.portrait, W = pr ? 560 : S.W, H = pr ? Math.min(980, Math.max(700, 560 * S.ch / S.cw)) : S.H, f = Math.min(S.cw / W, S.ch / H);
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#03060b'; g.fillRect(0, 0, S.cv.width, S.cv.height); g.setTransform(S.DPR * f, 0, 0, S.DPR * f, (S.cw - W * f) / 2 * S.DPR, (S.ch - H * f) / 2 * S.DPR);
    var gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#03060b'); gr.addColorStop(1, '#0e1a2a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    /* focos que barren el estadio */
    for (i = 0; i < 5; i++) { var a = Math.sin(t * .9 + i * 1.3) * .5, x0 = W * (.1 + i * .2), bg = g.createLinearGradient(x0, 0, x0 + a * 500, H); bg.addColorStop(0, 'rgba(' + S.rgb + ',.34)'); bg.addColorStop(1, 'rgba(' + S.rgb + ',0)'); g.fillStyle = bg; g.beginPath(); g.moveTo(x0 - 18, 0); g.lineTo(x0 + 18, 0); g.lineTo(x0 + a * 500 + 120, H); g.lineTo(x0 + a * 500 - 120, H); g.closePath(); g.fill(); }
    /* gradas */
    for (k = 0; k < 4; k++) for (i = 0; i < 46; i++) { var h = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; h -= Math.floor(h); g.fillStyle = 'rgba(' + (h < .33 ? '255,90,120' : h < .66 ? '90,140,255' : '255,214,90') + ',' + (.07 + .1 * Math.max(0, Math.sin(t * 3 + i + k))) + ')'; g.fillRect(i * W / 46 + 2, H - 70 + k * 16, W / 46 - 5, 11); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    var u = Math.min(1, t / .9); g.globalAlpha = u; g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 24; g.font = '900 ' + Math.round(H * .075) + 'px Orbitron,Inter,sans-serif'; g.fillText(o.label.toUpperCase(), W / 2, H * .14 - (1 - u) * 20); g.shadowBlur = 0; g.globalAlpha = 1;
    if (t > .9) {
      var e = Math.min(1, (t - .9) / .6), ease = 1 - Math.pow(1 - e, 3), py = H * .46, ph = H * .2;
      function panel(x, w, col, name, sub, dirx, py, ph, fa, fb) { g.save(); g.translate(dirx * (1 - ease) * 700, 0); g.fillStyle = 'rgba(8,14,22,.92)'; g.strokeStyle = col; g.lineWidth = 3; g.shadowColor = col; g.shadowBlur = 22; g.beginPath(); g.rect(x, py - ph / 2, w, ph); g.fill(); g.stroke(); g.shadowBlur = 0; g.fillStyle = '#fff'; g.font = '800 ' + Math.round(fa) + 'px Inter,sans-serif'; g.fillText(name.length > 18 ? name.slice(0, 17) + '…' : name, x + w / 2, py - ph * .1); g.fillStyle = col; g.font = '700 ' + Math.round(fb) + 'px "JetBrains Mono",monospace'; g.fillText(sub, x + w / 2, py + ph * .27); g.restore(); }
      if (pr) { panel(W * .06, W * .88, c, o.me.name, 'VALORACIÓN ' + Math.round(o.me.r), -1, H * .34, H * .13, W * .075, W * .042); panel(W * .06, W * .88, S.oc, o.opp.n, 'VALORACIÓN ' + Math.round(o.opp.r), 1, H * .6, H * .13, W * .075, W * .042); } else { panel(W * .05, W * .38, c, o.me.name, 'VALORACIÓN ' + Math.round(o.me.r), -1, py, ph, H * .052, H * .03); panel(W * .57, W * .38, S.oc, o.opp.n, 'VALORACIÓN ' + Math.round(o.opp.r), 1, py, ph, H * .052, H * .03); }
      var vs = Math.max(0, Math.min(1, (t - 1.35) / .25)); g.save(); g.translate(W / 2, pr ? H * .47 : py); g.scale(.3 + vs * 1.1 - Math.max(0, vs - 1) * .1, .3 + vs * 1.1); g.globalAlpha = vs; g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 20; g.font = '900 ' + Math.round(H * .09) + 'px Orbitron,Inter,sans-serif'; g.fillText('VS', 0, 0); g.restore();
    }
    if (t > 2.2) { var n = 3 - Math.floor((t - 2.2) / .5), f = ((t - 2.2) % .5) / .5; g.save(); g.globalAlpha = 1 - f * .6; g.fillStyle = '#fff'; g.shadowColor = c; g.shadowBlur = 40; g.font = '900 ' + Math.round(H * (.2 + .1 * (1 - f))) + 'px Orbitron,Inter,sans-serif'; g.fillText(n > 0 ? n : '¡YA!', W / 2, pr ? H * .84 : H * .76); g.restore(); if (n !== S.lastN) { S.lastN = n; KG.beep(n > 0 ? 440 : 880, .12, 'square', .06); } }
  }

  /* ───────── fútbol y baloncesto: partido jugable desde arriba ───────── */
  function team(S) {
    var cf = S.cf, ps = [], t, i; for (t = 0; t < 2; t++) for (i = 0; i < cf.form.length; i++) { var f = cf.form[i]; ps.push({ t: t, i: i, bx: (t ? 1 - f[0] : f[0]) * cf.W, by: f[1] * cf.H, x: 0, y: 0, vx: 0, vy: 0, fx: t ? -1 : 1, fy: 0, stun: 0, run: 0 }); }
    S.oppShotCd = 10; S.ps = ps; S.ball = { x: cf.W / 2, y: cf.H / 2, vx: 0, vy: 0, owner: null, target: null, noPick: null, noT: 0 };
  }
  function reset(S, poss) {
    var cf = S.cf; S.ps.forEach(function (p) { p.x = p.bx; p.y = p.by; p.vx = p.vy = 0; p.stun = 0; }); var mine = S.ps.filter(function (p) { return p.t === poss; }), pick = mine[mine.length - 1], dir = poss ? -1 : 1;
    pick.x = cf.W / 2 - dir * 36; pick.y = cf.H / 2; S.ball.owner = pick; S.ball.vx = S.ball.vy = 0; S.ball.target = null; S.freeze = .9; S.aiT = .6; S.hist = []; S.act = null;
  }
  function bgTeam(S) {
    var cf = S.cf, sp = S.o.sport, cv = document.createElement('canvas'), k = S.sc * Math.min(2, devicePixelRatio || 1) * (S.zoom || 1), g, i; cv.width = Math.round(cf.W * k); cv.height = Math.round(cf.H * k); g = cv.getContext('2d'); g.scale(k, k);
    g.fillStyle = '#05080e'; g.fillRect(0, 0, cf.W, cf.H);
    for (i = 0; i < 60; i++) { var h = Math.sin(i * 91.7) * 43758.5; h -= Math.floor(h); g.fillStyle = 'rgba(' + (h < .33 ? '255,90,120' : h < .66 ? '90,140,255' : '255,214,90') + ',.16)'; g.fillRect(i * cf.W / 60 + 2, 3, cf.W / 60 - 4, 9); g.fillRect(i * cf.W / 60 + 2, cf.H - 12, cf.W / 60 - 4, 9); }
    var m = 18;
    if (sp === 'futbol') {
      for (i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#10653a' : '#0d5a33'; g.fillRect(m + i * (cf.W - 2 * m) / 12, m, (cf.W - 2 * m) / 12 + 1, cf.H - 2 * m); }
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; g.strokeRect(m, m, cf.W - 2 * m, cf.H - 2 * m); g.beginPath(); g.moveTo(cf.W / 2, m); g.lineTo(cf.W / 2, cf.H - m); g.stroke(); g.beginPath(); g.arc(cf.W / 2, cf.H / 2, 70, 0, 6.3); g.stroke();
      [0, 1].forEach(function (s) { var x = s ? cf.W - m : m, d = s ? -1 : 1; g.strokeRect(s ? x - 150 : x, cf.H / 2 - 130, 150, 260); g.strokeRect(s ? x - 55 : x, cf.H / 2 - 65, 55, 130); g.beginPath(); g.arc(x + d * 105, cf.H / 2, 50, d > 0 ? -1 : Math.PI - 1, d > 0 ? 1 : Math.PI + 1); g.stroke(); });
    } else {
      for (i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#b7752f' : '#ad6c28'; g.fillRect(m + i * (cf.W - 2 * m) / 14, m, (cf.W - 2 * m) / 14 + 1, cf.H - 2 * m); }
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.strokeRect(m, m, cf.W - 2 * m, cf.H - 2 * m); g.beginPath(); g.moveTo(cf.W / 2, m); g.lineTo(cf.W / 2, cf.H - m); g.stroke(); g.beginPath(); g.arc(cf.W / 2, cf.H / 2, 62, 0, 6.3); g.stroke();
      [0, 1].forEach(function (s) { var hx = s ? cf.W - 48 : 48, d = s ? -1 : 1; g.fillStyle = 'rgba(255,90,30,.18)'; g.fillRect(s ? cf.W - m - 190 : m, cf.H / 2 - 80, 190, 160); g.strokeRect(s ? cf.W - m - 190 : m, cf.H / 2 - 80, 190, 160); g.beginPath(); g.arc(hx, cf.H / 2, 235, d > 0 ? -1.12 : Math.PI - 1.12, d > 0 ? 1.12 : Math.PI + 1.12); g.stroke(); g.strokeStyle = '#f97316'; g.lineWidth = 5; g.beginPath(); g.arc(hx + d * 14, cf.H / 2, 14, 0, 6.3); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(hx - d * 4, cf.H / 2 - 30); g.lineTo(hx - d * 4, cf.H / 2 + 30); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; });
    }
    return cv;
  }
  function inRange(S, p) { return Math.hypot(S.cf.W - p.x, S.cf.H / 2 - p.y) <= S.cf.range; }
  function moveTo(p, tx, ty, sp, dt) { var dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), k = clamp(10 * dt, 0, 1); if (d < 4) { p.vx *= 1 - k; p.vy *= 1 - k; } else { var s = sp * clamp(d / 70, .3, 1); p.vx += (dx / d * s - p.vx) * k; p.vy += (dy / d * s - p.vy) * k; } }
  function pass(S, from, tgt) { var b = S.ball, dx = tgt.x - from.x, dy = tgt.y - from.y, d = Math.hypot(dx, dy) || 1, sp = 560; b.owner = null; b.vx = dx / d * sp; b.vy = dy / d * sp; b.target = tgt; b.noPick = from; b.noT = .22; S.passT = .6; KG.beep(300, .05, 'triangle', .05); }
  function stepTeam(S, dt) {
    var o = S.o, cf = S.cf, ps = S.ps, b = S.ball, i, p, sMe = cf.spd * (1 + clamp((o.me.r - o.opp.r) / 260, -.12, .12)), sOp = cf.spd * .93 * (1 + clamp((o.opp.r - o.me.r) / 260, -.12, .12));
    if (S.freeze > 0) { S.freeze -= dt; return; }
    S.t += dt; if (b.owner) { if (b.owner.t === 0) S.own += dt; S.tt += dt; }
    if (b.noT > 0) b.noT -= dt; if (S.passT > 0) S.passT -= dt; if (S.oppShotCd > 0) S.oppShotCd -= dt;
    ps.forEach(function (q) { if (q.stun > 0) q.stun -= dt; if (q.dash > 0 && q !== S.act) q.dash = 0; });
    /* jugador controlado */
    var kx = (S.keys.arrowright || S.keys.d ? 1 : 0) - (S.keys.arrowleft || S.keys.a || S.keys.q ? 1 : 0), ky = (S.keys.arrowdown || S.keys.s ? 1 : 0) - (S.keys.arrowup || S.keys.w || S.keys.z ? 1 : 0), ix = kx, iy = ky;
    if (S.joy) { var jx = S.joy.x - S.joy.ox, jy = S.joy.y - S.joy.oy, jd = Math.hypot(jx, jy), mx = 52; if (jd > 5) { ix = jx / Math.max(jd, mx * .5) ; iy = jy / Math.max(jd, mx * .5); var l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; } if (jd > mx) { S.joy.ox += jx / jd * (jd - mx); S.joy.oy += jy / jd * (jd - mx); } } }
    var il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
    /* Movimiento 360°: la dirección pedida gira de forma continua (también con teclado, que solo da 8 direcciones) */
    S.sd = S.sd || { x: 0, y: 0 }; var sk2 = clamp((S.joy ? 18 : 12) * dt, 0, 1); S.sd.x += (ix - S.sd.x) * sk2; S.sd.y += (iy - S.sd.y) * sk2;
    if (il < .05 && Math.hypot(S.sd.x, S.sd.y) < .08) { S.sd.x = S.sd.y = 0; }
    ix = S.sd.x; iy = S.sd.y; il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; il = 1; } S.iv = { x: ix, y: iy };
    if (S.tackleCd > 0) S.tackleCd -= dt;
    var mine = ps.filter(function (q) { return q.t === 0; }), opp = ps.filter(function (q) { return q.t === 1; });
    if (b.owner && b.owner.t === 0) S.act = b.owner; else { var ref = b.target && b.target.t === 0 ? b.target : b, best = null, bd = 1e9; mine.forEach(function (q) { var d = Math.hypot(q.x - ref.x, q.y - ref.y); if (d < bd) { bd = d; best = q; } }); if (!S.act || !S.actHold || S.actHold <= 0) { if (!S.act || S.act !== best && Math.hypot(S.act.x - ref.x, S.act.y - ref.y) > bd + 30) { S.act = best; S.actHold = .3; } } else S.actHold -= dt; }
    var act = S.act;
    /* IA de compañeros y rivales */
    var meOwn = b.owner && b.owner.t === 0, opOwn = b.owner && b.owner.t === 1, loose = !b.owner;
    /* Anti pérdida de tiempo: si tu equipo tiene el balón y no progresa hacia la portería, la presión rival crece cada segundo */
    if (meOwn) { var px = b.owner.x; if (S.progX == null || px > S.progX + 28 || b.owner !== S.progOwner && px > S.progX - 10) { S.progX = px; S.stall = 0; } else S.stall = (S.stall || 0) + dt; S.progOwner = b.owner; if (S.stall > 2.6 && !S.pressTip) { S.pressTip = 1; S.tip = '¡El rival aprieta! Avanza o pásala'; S.tipT = 1.4; } }
    else { S.progX = null; S.stall = 0; S.pressTip = 0; }
    var press = meOwn && S.stall > 2.2 ? clamp((S.stall - 2.2) / 3, 0, 1) : 0;
    ps.forEach(function (q) {
      var sp = q.t ? sOp : sMe * .92, tx = q.bx, ty = q.by;
      if (q === act && q.dash > 0) { q.dash -= dt; var tg2 = b.owner && b.owner.t === 1 ? b.owner : b, ddx = tg2.x - q.x, ddy = tg2.y - q.y, ddd = Math.hypot(ddx, ddy) || 1; q.vx += (ddx / ddd * sMe * 2.4 - q.vx) * clamp(18 * dt, 0, 1); q.vy += (ddy / ddd * sMe * 2.4 - q.vy) * clamp(18 * dt, 0, 1); q.fx = ddx / ddd; q.fy = ddy / ddd; if (!S.tackled && b.owner && b.owner.t === 1 && ddd < 32) { S.tackled = true; var prr = clamp(.62 * o.me.def / o.opp.att * 1.25, .3, .88); if (Math.random() < prr) { b.owner.stun = .8; b.owner = q; KG.sfx.ok(); S.tip = '¡Balón robado!'; } else { q.stun = .9; S.tip = 'Entrada fallida'; KG.sfx.bad(); } S.tipT = 1.1; } if (q.dash <= 0 && !S.tackled) q.stun = .35; return; }
      if (q === act) {
        var ws = q.stun > 0 ? .35 : 1, wb = b.owner === q ? .94 : 1, tvx = ix * sMe * ws * wb, tvy = iy * sMe * ws * wb, cs = Math.hypot(q.vx, q.vy);
        /* acelera más despacio que frena y cuesta más girar a toda velocidad: sensación de peso */
        var acc = Math.hypot(tvx, tvy) > cs ? (b.owner === q ? 7 : 8.5) : 12; q.vx += (tvx - q.vx) * clamp(acc * dt, 0, 1); q.vy += (tvy - q.vy) * clamp(acc * dt, 0, 1);
        var vv0 = Math.hypot(q.vx, q.vy);
        if (vv0 > 12) { var ta = Math.atan2(q.vy, q.vx), fa = Math.atan2(q.fy, q.fx), da = Math.atan2(Math.sin(ta - fa), Math.cos(ta - fa)), mt = (b.owner === q ? 7 : 11) * dt; fa += clamp(da, -mt, mt); q.fx = Math.cos(fa); q.fy = Math.sin(fa); }
        else if (il > .1) { q.fx = ix / il; q.fy = iy / il; }
        return;
      }
      var dirA = q.t ? -1 : 1, mate = q.t ? opp : mine, foe = q.t ? mine : opp;
      if (b.owner === q) {
        /* rival con balón: regatea hacia nuestra portería */
        var tgx = q.t ? 30 : cf.W - 30, tgy = cf.H / 2 + Math.sin(S.t * 1.4 + q.i) * cf.H * .18, rx = 0, ry = 0;
        foe.forEach(function (f) { var d = Math.hypot(f.x - q.x, f.y - q.y); if (d < 110) { rx += (q.x - f.x) / d * (110 - d); ry += (q.y - f.y) / d * (110 - d); } });
        var vx = tgx - q.x, vy = tgy - q.y, vl = Math.hypot(vx, vy) || 1; vx = vx / vl * 100 + rx * 1.4; vy = vy / vl * 100 + ry * 1.4; var ll = Math.hypot(vx, vy) || 1; q.vx += (vx / ll * sp * .86 - q.vx) * clamp(8 * dt, 0, 1); q.vy += (vy / ll * sp * .86 - q.vy) * clamp(8 * dt, 0, 1); q.fx = q.vx / (Math.hypot(q.vx, q.vy) || 1); q.fy = q.vy / (Math.hypot(q.vx, q.vy) || 1); return;
      }
      if (b.owner && b.owner.t === q.t) { var ow = b.owner; tx = clamp(ow.x + dirA * (110 + q.i * 28), 70, cf.W - 70); ty = q.by + (ow.y - cf.H / 2) * .25; if (q.i === 0) tx = ow.x - dirA * 60; }
      else if (opOwn !== !!q.t && b.owner) { /* defendemos */ var ow2 = b.owner, rank = 0, dq = Math.hypot(q.x - ow2.x, q.y - ow2.y); mate.forEach(function (m2) { if (m2 !== q && Math.hypot(m2.x - ow2.x, m2.y - ow2.y) < dq) rank++; });
        var presser = rank === 0 || (q.t && press > 0 && rank === 1);   /* con presión, el segundo más cercano también va a por el balón */
        if (presser) { var lead = q.t && press > 0 ? .35 : 0; tx = ow2.x + ow2.vx * lead + (q.t ? -1 : 1) * -10; ty = ow2.y + ow2.vy * lead; sp *= 1.02 + (q.t ? press * .16 : 0); } else { tx = q.bx + (ow2.x - q.bx) * .38; ty = q.by + (ow2.y - q.by) * .38; } }
      else if (loose) { var nn = true; mate.forEach(function (m2) { if (m2 !== q && Math.hypot(m2.x - b.x, m2.y - b.y) < Math.hypot(q.x - b.x, q.y - b.y)) nn = false; }); if (nn || (b.target === q)) { tx = b.x + b.vx * .25; ty = b.y + b.vy * .25; } }
      if (q.stun > 0) sp *= .4; moveTo(q, tx, ty, sp, dt); if (Math.hypot(q.vx, q.vy) > 20) { var vv = Math.hypot(q.vx, q.vy); q.fx = q.vx / vv; q.fy = q.vy / vv; }
    });
    ps.forEach(function (q) { q.x = clamp(q.x + q.vx * dt, 26, cf.W - 26); q.y = clamp(q.y + q.vy * dt, 26, cf.H - 26); });
    /* balón */
    if (b.owner) { var ow3 = b.owner; b.x = ow3.x + ow3.fx * 17; b.y = ow3.y + ow3.fy * 17; b.vx = b.vy = 0; }
    else { b.x += b.vx * dt; b.y += b.vy * dt; var fr = Math.pow(.45, dt * 1.6); b.vx *= fr; b.vy *= fr; if (b.target && S.passT > 0) { var tdx = b.target.x - b.x, tdy = b.target.y - b.y, td = Math.hypot(tdx, tdy) || 1, sp2 = Math.hypot(b.vx, b.vy); b.vx += (tdx / td * sp2 - b.vx) * clamp(3 * dt, 0, 1); b.vy += (tdy / td * sp2 - b.vy) * clamp(3 * dt, 0, 1); }
      if (b.x < 26 || b.x > cf.W - 26) { b.vx *= -.6; b.x = clamp(b.x, 26, cf.W - 26); } if (b.y < 26 || b.y > cf.H - 26) { b.vy *= -.6; b.y = clamp(b.y, 26, cf.H - 26); }
      var bestP = null, bdp = 1e9; ps.forEach(function (q) { if (q.stun > 0 || (q === b.noPick && b.noT > 0)) return; var d = Math.hypot(q.x - b.x, q.y - b.y), reach = (b.target === q ? 26 : 21); if (d < reach && d < bdp && Math.hypot(b.vx, b.vy) < 640) { bdp = d; bestP = q; } }); if (bestP) { b.owner = bestP; b.target = null; if (bestP.t === 0) S.act = bestP; } }
    /* entradas y robos */
    if (b.owner) { var car = b.owner, foes = car.t ? mine : opp, defR = car.t ? o.me.def : o.opp.def, attR = car.t ? o.opp.att : o.me.att;
      foes.forEach(function (f) { if (b.owner !== car || f.stun > 0 || car.stun > .01) return; var d = Math.hypot(f.x - car.x, f.y - car.y); if (d < 28) { var SK = o.skills || {}, pr = clamp(.85 * (car.t ? o.me.def / o.opp.att : o.opp.def / o.me.att), .35, 1.6) * (f === act ? 1.7 : 1) * (!car.t ? 1 + press * 1.6 : (S.pressMul || 1)) * (car.t && SK.robo ? 1.3 : 1) * (!car.t && SK.control ? .7 : 1); if (Math.random() < pr * dt * 2.2) { b.owner = f; car.stun = .7; car.vx = -car.fx * 60; car.vy = -car.fy * 60; if (f.t === 0) S.act = f; KG.beep(180, .07, 'sawtooth', .04); S.tipT = .01; } } }); }
    /* acciones del jugador */
    if (S.acts.pass) { S.acts.pass = 0; if (b.owner && b.owner.t === 0) { var c0 = b.owner, bt = null, bs = -1e9; mine.forEach(function (m3) { if (m3 === c0) return; var dx = m3.x - c0.x, dy = m3.y - c0.y, d = Math.hypot(dx, dy); if (d < 40) return; var al = il > .2 ? (dx * ix + dy * iy) / d : (dx > 0 ? 1 : .2); var sc = al * 220 - d * .25 + (m3.x - c0.x) * .12; if (sc > bs) { bs = sc; bt = m3; } }); if (bt) pass(S, c0, bt); } else { var rf = b.target && b.target.t === 0 ? b.target : b, alt = null, ad = 1e9; mine.forEach(function (m5) { if (m5 === S.act) return; var d5 = Math.hypot(m5.x - rf.x, m5.y - rf.y); if (d5 < ad) { ad = d5; alt = m5; } }); if (alt) { S.act = alt; S.actHold = 2.4; KG.beep(520, .04, 'triangle', .04); } } }
    if (S.acts.shoot) { S.acts.shoot = 0; if (b.owner && b.owner.t === 0) { if (inRange(S, b.owner)) return shootMine(S); S.tip = 'Demasiado lejos: avanza o pasa'; S.tipT = 1.4; } else if (S.act && S.act.stun <= 0 && !S.act.dash) { if (S.tackleCd > 0) { S.tip = 'Recuperando para otra entrada…'; S.tipT = .6; } else { S.act.dash = .3; S.tackled = false; S.tackleCd = S.tackleCdMax = (S.o.sport === 'baloncesto' ? .9 : 1.2) * ((S.o.skills || {}).robo ? .65 : 1); KG.beep(210, .09, 'sawtooth', .04); } } }
    /* ataque rival */
    if (b.owner && b.owner.t === 1) { S.aiT -= dt; if (S.aiT <= 0) { S.aiT = .3; var q1 = b.owner, d1 = Math.hypot(q1.x - 0, q1.y - cf.H / 2); var free1 = !mine.some(function (m6) { return Math.hypot(m6.x - q1.x, m6.y - q1.y) < 46; }); if (d1 <= cf.range * .85 && S.oppShotCd <= 0 && Math.random() < clamp((free1 ? .62 : .34) * o.opp.att / o.me.def, .22, .85)) { S.oppShotCd = 6.5; return shootOpp(S); } var near = mine.some(function (m4) { return Math.hypot(m4.x - q1.x, m4.y - q1.y) < 60; }); if (near && Math.random() < .35) { var tt = null, ts = 1e9; opp.forEach(function (m5) { if (m5 === q1) return; var sc = m5.x + Math.abs(m5.y - cf.H / 2) * .2 - Math.hypot(m5.x - q1.x, m5.y - q1.y) * .0; if (Math.hypot(m5.x - q1.x, m5.y - q1.y) > 70 && sc < ts) { ts = sc; tt = m5; } }); if (tt) pass(S, q1, tt); } } }
    if (S.tipT > 0) { S.tipT -= dt; if (S.tipT <= 0) S.tip = ''; }
    S.hist.push({ p: ps.map(function (q) { return [q.x, q.y, q.fx, q.fy]; }), b: [b.x, b.y] }); if (S.hist.length > 96) S.hist.shift();
    if (o.sport === 'futbol') KG.crowd.tension(b.owner && b.owner.t === 0 ? clamp((b.x - cf.W * .45) / (cf.W * .5), 0, 1) : b.owner && b.owner.t === 1 ? clamp((cf.W * .4 - b.x) / (cf.W * .4), 0, .6) : .15);
    var left = Math.max(0, cf.T - S.t); S.clock(S.o.sport === 'futbol' ? Math.min(90, Math.floor(S.t / cf.T * 90)) + '′' : 'C' + Math.min(4, 1 + Math.floor(S.t / cf.T * 4)) + ' · ' + Math.ceil(left) + 's');
    if (S.t >= cf.T) endTeam(S);
  }
  function shootMine(S) { S.pause = true; S.mode = 'shot'; KG.beep(240, .08, 'square', .06); var sh0 = S.ball.owner || S.act, cf0 = S.cf, dB = sh0 ? Math.hypot((S.o.sport === 'baloncesto' ? cf0.W - 48 : cf0.W - 18) - sh0.x, cf0.H / 2 - sh0.y) : 200, side0 = sh0 ? clamp((sh0.y - cf0.H / 2) / (cf0.H * .42), -1, 1) : 0; S.o.shot('shoot', { rating: S.o.opp.gk + (S.o.sport === 'futbol' ? Math.round(clamp((dB - 150) / 25, 0, 8)) : 0), label: S.o.label, btype: S.o.sport === 'baloncesto' ? (dB < 115 ? 0 : dB < 238 ? 1 : 2) : undefined, side: Math.abs(side0) > .45 ? (side0 < 0 ? -1 : 1) : 0, dist: dB }, function (res) { S.pause = false; S.shots++; if (res.out === 'gol') { if (S.o.sport === 'futbol') KG.crowd.roar(true); S.gf += S.o.val(res.col); S.board(); S.bump('#pt-a'); replay(S, res, 0); } else { S.tip = res.out === 'parada' ? '¡Paradón del rival!' : '¡Fuera!'; S.tipT = 1.4; reset(S, 1); S.mode = 'play'; } }); }
  function shootOpp(S) { S.pause = true; S.mode = 'shot'; S.o.shot('save', { rating: S.o.me.gk, label: S.o.label }, function (res) { S.pause = false; if (res.out === 'gol') { S.ga += S.o.val(res.col); S.board(); S.bump('#pt-b'); S.banner(S.o.sport === 'futbol' ? 'GOL RIVAL' : 'CANASTA RIVAL', S.o.opp.n + ' · ' + S.gf + ' – ' + S.ga, 'theirs', 1300, function () { reset(S, 0); S.mode = 'play'; }); KG.sfx.bad(); } else { if (S.o.sport === 'futbol') KG.crowd.roar(false); S.tip = '¡Defendido!'; S.tipT = 1.4; KG.sfx.ok(); reset(S, 0); S.mode = 'play'; } }); }
  function replay(S, res, who) {
    S.mode = 'replay'; S.ri = 0; S.rh = S.hist.slice(-84); KG.sfx.win();
    /* la repetición termina con el balón entrando, no solo con la conducción */
    var lf = S.rh[S.rh.length - 1]; if (lf) { var cf1 = S.cf, gx = S.o.sport === 'futbol' ? cf1.W - 20 : cf1.W - 62, gy = cf1.H / 2 + (S.o.sport === 'futbol' ? ((res.col == null ? 1 : res.col) - 1) * 42 : 0), k1; for (k1 = 1; k1 <= 16; k1++) { var t1 = k1 / 16; S.rh.push({ p: lf.p, b: [lf.b[0] + (gx - lf.b[0]) * t1, lf.b[1] + (gy - lf.b[1]) * t1 - Math.sin(t1 * Math.PI) * (S.o.sport === 'futbol' ? 10 : 70)] }); } for (k1 = 0; k1 < 10; k1++) S.rh.push({ p: lf.p, b: [gx, gy] }); }
    S.afterReplay = function () { kCel(S, function () { S.afterReplay2(); }); };
    S.afterReplay2 = function () { S.banner(S.o.sport === 'futbol' ? '¡GOOOL!' : res.col === 1 ? '¡CANASTA!' : '¡TRIPLE!', S.o.me.name + ' · ' + S.gf + ' – ' + S.ga, 'mine', 1500, function () { reset(S, 1); S.mode = 'play'; }, true); S.mode = 'wait'; };
  }
  function kCel(S, cb) {
    var cf = S.cf, mine = S.ps.filter(function (q) { return q.t === 0; }), cx = cf.W / 2, cy = cf.H / 2, h = cf.H * .27, w = h * .78;
    var TL = [cx - w * .55, cy - h], BL = [cx - w * .55, cy + h], J = [cx - w * .55, cy], TR = [cx + w * .6, cy - h], BR = [cx + w * .6, cy + h];
    var tg = mine.length >= 4 ? [TL, BL, TR, BR, J] : [J, TR, BR, TL, BL];
    S.kc = { t: 0, cb: cb, from: mine.map(function (q) { return [q.x, q.y]; }), tg: tg, mine: mine, L: [TL, BL, J, TR, BR] };
    S.ps.forEach(function (q) { q.vx = q.vy = 0; }); S.ball.owner = null; S.ball.target = null; S.ball.x = J[0]; S.ball.y = J[1]; S.tip = ''; S.act = null; S.mode = 'kcel';
  }
  function drawK(S, dt) {
    var K = S.kc, cf = S.cf, e, i; K.t += dt; e = clamp(K.t / 1.1, 0, 1); e = 1 - Math.pow(1 - e, 3);
    K.mine.forEach(function (q, ix) { var f = K.from[ix], t2 = K.tg[ix] || K.tg[0]; q.x = f[0] + (t2[0] - f[0]) * e; q.y = f[1] + (t2[1] - f[1]) * e; var dx = t2[0] - f[0], dy = t2[1] - f[1], d = Math.hypot(dx, dy) || 1; if (e < 1) { q.fx = dx / d; q.fy = dy / d; } else { q.fx = 1; q.fy = 0; } });
    S.ps.forEach(function (q) { if (q.t === 1) { var ox = cf.W * .86, oy = cf.H * (.2 + .6 * q.i / Math.max(1, cf.form.length - 1)); q.x += (ox - q.x) * .05; q.y += (oy - q.y) * .05; q.fx = -1; q.fy = 0; } });
    drawTeam(S, { ps: S.ps, ball: S.ball }, false);
    var g = S.g, k = S.sc * S.DPR, z = S.zoom || 1, L = K.L, pr = clamp((K.t - .9) / .7, 0, 1);
    if (pr > 0) {
      g.save(); g.setTransform(k * z, 0, 0, k * z, -S.cx * k * z, -S.cy * k * z); g.lineCap = 'round'; g.strokeStyle = S.c; g.shadowColor = S.c; g.shadowBlur = 26; g.lineWidth = 12; g.globalAlpha = .9;
      var seg = function (a, b, p) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p); g.stroke(); };
      seg(L[0], L[1], clamp(pr * 3, 0, 1)); seg(L[2], L[3], clamp(pr * 3 - 1, 0, 1)); seg(L[2], L[4], clamp(pr * 3 - 2, 0, 1));
      if (pr >= 1) { g.globalAlpha = .25 + .2 * Math.sin(K.t * 9); g.lineWidth = 26; seg(L[0], L[1], 1); seg(L[2], L[3], 1); seg(L[2], L[4], 1); }
      g.restore(); if (!K.snd) { K.snd = 1; KG.beep(660, .12, 'triangle', .06); setTimeout(function () { KG.beep(990, .16, 'triangle', .06); }, 140); }
    }
    if (K.t > 2.7) { S.mode = 'wait'; var cb = K.cb; K.cb = null; if (cb) cb(); }
  }
  function endTeam(S) { if (S.mode === 'end') return; S.mode = 'end'; S.pause = true; KG.sfx.tick(); S.banner('FINAL', S.o.me.name + ' ' + S.gf + ' – ' + S.ga + ' ' + S.o.opp.n, S.gf > S.ga ? 'mine' : 'theirs', 1500, function () { var d = S.done; stop(); d({ gf: S.gf, ga: S.ga, shots: S.shots, poss: Math.round(S.own / Math.max(1, S.tt) * 100) }); }, S.gf > S.ga); }
  function drawTeam(S, st, repl) {
    var g = S.g, cf = S.cf, k = S.sc * S.DPR, ps = st.ps, b = st.ball, i;
    var z = S.zoom || 1, fx = repl ? st.sb[0] : b.x, fy = repl ? st.sb[1] : b.y, vw = S.vw, vh = S.vh, tcx = vw >= cf.W ? (cf.W - vw) / 2 : clamp(fx - vw / 2 + (S.o.sport === 'futbol' || 1 ? (b.owner && b.owner.t === 0 ? 60 : 0) : 0), 0, cf.W - vw), tcy = vh >= cf.H ? (cf.H - vh) / 2 : clamp(fy - vh / 2, 0, cf.H - vh); if (S.cx == null) { S.cx = tcx; S.cy = tcy; } else { S.cx += (tcx - S.cx) * .16; S.cy += (tcy - S.cy) * .16; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#05080e'; g.fillRect(0, 0, S.cv.width, S.cv.height); if (!S.bg) S.bg = bgTeam(S); g.setTransform(k * z, 0, 0, k * z, -S.cx * k * z, -S.cy * k * z); g.drawImage(S.bg, 0, 0, cf.W, cf.H);
    /* porterías / aros resplandecientes */
    g.save(); g.shadowBlur = 24; g.shadowColor = S.c; g.fillStyle = S.c; if (S.o.sport === 'futbol') { g.fillRect(cf.W - 18, cf.H / 2 - 66, 6, 132); g.shadowColor = S.oc; g.fillStyle = S.oc; g.fillRect(12, cf.H / 2 - 66, 6, 132); } else { g.beginPath(); g.arc(cf.W - 62, cf.H / 2, 17, 0, 6.3); g.strokeStyle = S.c; g.lineWidth = 4; g.stroke(); g.shadowColor = S.oc; g.beginPath(); g.arc(62, cf.H / 2, 17, 0, 6.3); g.strokeStyle = S.oc; g.stroke(); } g.restore();
    var order = ps.map(function (p, ix) { return { p: p, ix: ix }; }).sort(function (a, c2) { return a.p.y - c2.p.y; });
    order.forEach(function (e) {
      var p = repl ? { x: st.sp[e.ix][0], y: st.sp[e.ix][1], fx: st.sp[e.ix][2], fy: st.sp[e.ix][3], t: e.p.t, i: e.p.i } : e.p, col = p.t ? S.oc : S.c, act = !repl && S.act === e.p;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(p.x, p.y + 9, 15, 6, 0, 0, 6.3); g.fill();
      g.save(); g.shadowColor = col; g.shadowBlur = act ? 26 : 12; g.fillStyle = col; g.beginPath(); g.arc(p.x, p.y, 14, 0, 6.3); g.fill(); g.restore();
      g.fillStyle = 'rgba(5,10,16,.85)'; g.beginPath(); g.arc(p.x, p.y, 9.5, 0, 6.3); g.fill(); g.fillStyle = '#fff'; g.font = '800 11px Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.i + 1, p.x, p.y + .5);
      g.strokeStyle = col; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x + p.fx * 12, p.y + p.fy * 12); g.lineTo(p.x + p.fx * 19, p.y + p.fy * 19); g.stroke();
      if (act) { g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(p.x, p.y, 21 + Math.sin(S.t * 8) * 1.5, 0, 6.3); g.stroke();
        if (S.tackleCd > 0 && S.tackleCdMax) { var fr0 = 1 - S.tackleCd / S.tackleCdMax; g.save(); g.strokeStyle = 'rgba(250,204,21,.95)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(p.x, p.y, 27, -Math.PI / 2, -Math.PI / 2 + fr0 * 6.283); g.stroke(); g.restore(); } g.fillStyle = '#fff'; g.beginPath(); g.moveTo(p.x, p.y - 34); g.lineTo(p.x - 6, p.y - 44); g.lineTo(p.x + 6, p.y - 44); g.closePath(); g.fill(); }
    });
    var bx = repl ? st.sb[0] : b.x, by = repl ? st.sb[1] : b.y, bc = S.o.sport === 'futbol' ? '#fff' : '#f97316';
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(bx, by + 7, 8, 3.5, 0, 0, 6.3); g.fill(); g.save(); g.shadowColor = bc; g.shadowBlur = 14; g.fillStyle = bc; g.beginPath(); g.arc(bx, by, 7.5, 0, 6.3); g.fill(); g.restore(); g.strokeStyle = S.o.sport === 'futbol' ? '#0b1018' : '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(bx, by, 7.5, 0, 6.3); g.stroke();
    g.setTransform(S.DPR, 0, 0, S.DPR, 0, 0); var CW = S.cw, CH = S.ch;
    if (!repl) {
      var hasB = b.owner && b.owner.t === 0, rng = hasB && inRange(S, b.owner), oOwn = b.owner && b.owner.t === 1, near = false;
      if (oOwn && S.act) near = Math.hypot(S.act.x - b.owner.x, S.act.y - b.owner.y) < 70;
      var sb = KG.$('#pt-shoot', S.o.host), pb = KG.$('#pt-pass', S.o.host), lb = (hasB ? (S.o.sport === 'futbol' ? 'TIRO' : 'LANZAR') : 'ENTRADA') + (hasB ? '' : (S.o.sport === 'futbol' ? '' : '')), lp = hasB ? 'PASE' : 'CAMBIAR';
      if (sb && S.lb !== lb) { S.lb = lb; sb.firstChild.textContent = lb; sb.classList.toggle('def', !hasB); } if (pb && S.lp !== lp) { S.lp = lp; pb.firstChild.textContent = lp; pb.classList.toggle('def', !hasB); }
      if (sb) sb.classList.toggle('hot', !!rng || (near && !hasB));
      if (S.joy) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.arc(S.joy.ox, S.joy.oy, 52, 0, 6.3); g.stroke(); g.fillStyle = 'rgba(' + S.rgb + ',.55)'; var jx = S.joy.x - S.joy.ox, jy = S.joy.y - S.joy.oy, jl = Math.hypot(jx, jy) || 1, m = Math.min(jl, 52); g.beginPath(); g.arc(S.joy.ox + jx / jl * m, S.joy.oy + jy / jl * m, 22, 0, 6.3); g.fill(); }
      if (S.freeze > 0 && S.t < 1) { g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '900 ' + Math.round(clamp(CW * .05, 18, 34)) + 'px Orbitron,Inter,sans-serif'; g.fillText('Arrastra para moverte', CW / 2, CH * .36); g.font = '600 ' + Math.round(clamp(CW * .032, 13, 19)) + 'px Inter,sans-serif'; g.fillStyle = S.c; g.fillText('Con balón: llega al área y pulsa ' + (S.o.sport === 'futbol' ? 'TIRO' : 'LANZAR') + ' · PASE para combinar', CW / 2, CH * .36 + 28); g.fillText('Sin balón: ENTRADA para robar · CAMBIAR para elegir jugador', CW / 2, CH * .36 + 52); }
      if (S.tip) { var tw = Math.min(CW - 24, 420); g.fillStyle = 'rgba(5,10,16,.82)'; g.fillRect(CW / 2 - tw / 2, CH * .2, tw, 38); g.fillStyle = '#fff'; g.font = '700 ' + Math.round(clamp(CW * .036, 14, 19)) + 'px Inter,sans-serif'; g.textAlign = 'center'; g.fillText(S.tip, CW / 2, CH * .2 + 24); }
    } else {
      var a = .5 + .5 * Math.sin(S.ri * .3); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, 0, CW, 46); g.fillRect(0, CH - 46, CW, 46); g.fillStyle = 'rgba(255,255,255,' + (.7 + .3 * a) + ')'; g.font = '900 22px Orbitron,Inter,sans-serif'; g.textAlign = 'left'; g.fillText('● REPETICIÓN', 22, 26);
      var vg = g.createRadialGradient(CW / 2, CH / 2, CH * .3, CW / 2, CH / 2, CW * .7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = vg; g.fillRect(0, 0, CW, CH);
    }
  }
  /* Descanso: marcador al medio tiempo y ajuste táctico para la segunda parte */
  function halfTime(S) {
    S.htDone = 1; S.hold = true; var o = S.o, host = o.host, d = document.createElement('div'); d.className = 'pt-ht';
    var opts = [['press', 'Presionar', 'Robas antes · +4 ataque, −2 defensa'], ['off', 'Ofensiva', '+6 ataque · −5 defensa'], ['low', 'Replegar', '+5 defensa · −3 ataque'], ['keep', 'Seguir igual', 'Sin cambios']];
    d.innerHTML = '<div class="pt-ht-in"><small class="kg-mono">Descanso</small><b class="pt-ht-sc">' + (S.gf || 0) + ' – ' + (S.ga || 0) + '</b><p>Elige cómo salís en la segunda parte.</p><div class="pt-ht-o">' + opts.map(function (x) { return '<button type="button" data-k="' + x[0] + '"><b>' + x[1] + '</b><span>' + x[2] + '</span></button>'; }).join('') + '</div></div>';
    (host.querySelector('.pt') || host).appendChild(d); KG.sfx.tick();
    d.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var k = b.dataset.k, me = o.me;
      if (k === 'press') { me.att += 4; me.def -= 2; S.pressMul = 1.35; } else if (k === 'off') { me.att += 6; me.def -= 5; } else if (k === 'low') { me.def += 5; me.att -= 3; }
      d.remove(); S.hold = false; S.freeze = .8; KG.sfx.ok();
    });
  }
  function playTeam(o, done) {
    if (o.sport === 'futbol') KG.crowd.start();
    var S = mount(o, 'team'); G = S; S.done = done; team(S); reset(S, 0); S.freeze = 0; S.t = 0; S.hist = []; S.clock(o.sport === 'futbol' ? '0′' : 'C1'); S.board(); var last = 0, tm = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame); if (!G) return; var dt = Math.min(.033, (now - (last || now)) / 1000); last = now; tm += dt;
      if (S.mode === 'intro') { S.t += dt; drawIntro(S, S.t); if (S.t > 3.2 || S.skip) { S.mode = 'play'; S.t = 0; S.hist = []; reset(S, 0); S.freeze = 1.1; KG.sfx.ok(); } return; }
      if (S.mode === 'play' && o.half && !S.htDone && S.t >= S.cf.T / 2) halfTime(S);
      if (S.mode === 'play') { if (!S.hold) stepTeam(S, dt); if (S.mode === 'play') { var live = { ps: S.ps, ball: S.ball }; drawTeam(S, live, false); if (S.freeze > 0) { /* saque */ } } else if (S.mode === 'end') drawTeam(S, { ps: S.ps, ball: S.ball }, false); }
      else if (S.mode === 'kcel') drawK(S, dt);
      else if (S.mode === 'replay') { S.ri += .5; var fi = Math.min(S.rh.length - 1, Math.floor(S.ri)); drawTeam(S, { ps: S.ps, ball: S.ball, sp: S.rh[fi].p, sb: S.rh[fi].b }, true); if (S.ri >= S.rh.length + 6) { S.afterReplay(); } }
      else if (S.mode === 'shot' || S.mode === 'wait' || S.mode === 'end') drawTeam(S, { ps: S.ps, ball: S.ball }, false);
    }
    raf = requestAnimationFrame(frame);
  }

  /* ───────── running: relevos 4×100 (ritmo alterno, salida, cambio de testigo) ───────── */
  function playRace(o, done) {
    var S = mount(o, 'race'); G = S; S.done = done; var g = S.g, c = S.c, oc = S.oc, t = 0, last = 0, st = 'intro', leg = 0, won = 0, lost = 0, tm = { me: 0, op: 0 }, legT = [], fx = [];
    var SKR = o.skills || {}, me = { d: 0, v: 0, vmax: 12.6 + (o.me.r - 60) / 9 + (SKR.punta ? .7 : 0), stam: 1, side: 0, lastTap: 0, pen: 0, taps: 0, rate: 0 }, ai = { d: 0, v: 0, vt: 0 }, L = 100, cl = 0, flash = 0, msg = '', msgT = 0, gun = 0, react = 0, fs = false, handoff = 1, doneMe = false, doneAi = false, tt = 0, pops = [];
    S.clock('SERIE 1 DE 3');
    function say(m, d) { msg = m; msgT = d || 1.6; }
    function aiLeg() { ai.vt = 10.3 + (o.opp.r - 60) / 9 + (Math.random() * 1.4 - .7); }
    function startLeg() { me.d = 0; me.v = 0; me.v0 = 0; me.stam = 1; me.pen = 0; me.side = 0; ai.d = 0; ai.v = 0; ai.v0 = 0; aiLeg(); st = 'set'; cl = 0; gun = 1.3 + Math.random() * 1.5; react = 0; fs = false; doneMe = doneAi = false; tt = 0; S.acts = {}; S.clock('SERIE ' + (leg + 1) + ' DE 3'); }
    function tap(side) {
      if (st === 'set' || (st === 'go' && cl < .0)) { if (st === 'set') { fs = true; me.pen = .6; say('¡SALIDA NULA! −0,6 s', 1.2); KG.sfx.bad(); gun += .5; } return; }
      if (st === 'go' && react === 0) { react = cl; if (SKR.salida && cl < .35) { me.v = Math.max(me.v, 4.5); pops.push({ x: .5, y: .45, tx: 'SALIDA EXPLOSIVA', c: c, a: 1 }); } }
      if (st !== 'go' || doneMe || me.pen > 0) return; var iv = t - me.lastTap; me.lastTap = t; me.taps++;
      if (side === me.side && me.taps > 1) { me.v *= .86; pops.push({ x: .5, y: .5, tx: 'TROPIEZO', c: '#fb7185', a: 1 }); KG.beep(160, .05, 'square', .03); return; } me.side = side;
      var good = iv > (SKR.cadencia ? .1 : .13) && iv < (SKR.cadencia ? .4 : .34), fin2 = SKR.remate && me.d > 70 ? 1.12 : 1, kick = (good ? 2.9 : iv <= .13 ? 1.4 : 2.1) * (.78 + .22 * me.stam) * fin2; me.v = Math.min(me.vmax * (.8 + .2 * me.stam) * fin2, me.v + kick); if (iv <= .1) me.stam = Math.max(0, me.stam - (SKR.fondo ? .025 : .05)); else if (good) me.stam = Math.min(1, me.stam + .012); KG.beep(300 + me.v * 22, .02, 'triangle', .015);
    }
    function pass() {
      return;
      if (me.d >= L - 20 && me.d <= L + 1) { var q = 1 - Math.abs(me.d - (L - 9)) / 12; q = clamp(q, 0, 1); me.v0 = me.v * (.45 + .45 * q); handoff = q; say(q > .75 ? '¡CAMBIO PERFECTO!' : q > .4 ? 'Buen cambio' : 'Cambio justo', 1.3); if (q > .75) { KG.sfx.ok(); pops.push({ x: .5, y: .4, tx: 'PERFECTO', c: c, a: 1 }); } fin(q > .75 ? 0 : q > .4 ? .05 : .15); }
      else if (me.d > 28) { me.v *= .35; me.v0 = me.v * .3; say(me.d < L - 20 ? '¡CAMBIO ANTICIPADO!' : '¡FUERA DE ZONA!', 1.3); KG.sfx.bad(); fin(.5); }
    }
    function fin(pen) { doneMe = true; me.fin = tt + Math.max(0, L - me.d) / Math.max(me.v, 6) + (pen || 0); me.coast = true; }
    function endLeg() {
      var a = me.fin, b = ai.fin, w = a <= b; if (w) won++; else lost++; S.gf = won; S.ga = lost; S.board(); S.bump(w ? '#pt-a' : '#pt-b'); legT.push([a, b]); tm.op += b; tm.me += a; if (w) KG.sfx.ok(); else KG.sfx.bad();
      st = 'between'; S.hold2 = 1.5; say(w ? 'Ganas la serie: ' + a.toFixed(2) + ' s' : 'Pierdes la serie por ' + (a - b).toFixed(2) + ' s', 1.6); leg++;
    }
    function finish() {
      st = 'end'; var gf = won, ga = lost, by = ''; if (gf === ga) { if (tm.me <= tm.op) gf++; else ga++; by = ' · por tiempo total'; }
      S.gf = gf; S.ga = ga; S.board(); S.banner('FINAL', o.me.name + ' ' + gf + ' – ' + ga + ' ' + o.opp.n + by, gf > ga ? 'mine' : 'theirs', 1800, function () { stop(); done({ gf: gf, ga: ga, shots: 3, poss: 50, perf: legT.filter(function (x) { return x[0] < x[1]; }).length }); }, gf > ga);
    }
    S.getSt = function () { return st + ':' + leg + ':' + (me ? me.d.toFixed(0) : 0); }; if (window.__KT) window.__KP = S;
    S.onDown = function (p, e) { if (st === 'intro') return; if (e.target && e.target.closest && e.target.closest('.pt-b')) return; if (st === 'set' || st === 'go') tap(p.sx < S.cw / 2 ? 0 : 1); };
    function geo() {
      var pr = S.cw < S.ch * 1.1, CW = S.cw, CH = S.ch, X0 = pr ? 56 : 70, X1 = CW - (pr ? 56 : 70), Y0 = pr ? 120 : 110, Y1 = pr ? CH - 190 : CH - 150, pad = 0;
      return { pr: pr, pos: function (d, lane, total) { var f = clamp(d, -2, 102) / 100; if (pr) { var lx = CW / 2 + (lane ? 46 : -46); return { x: lx, y: Y1 - f * (Y1 - Y0) }; } var ly = CH * .5 + (lane ? 40 : -40) - 6; return { x: X0 + f * (X1 - X0), y: ly }; }, X0: X0, X1: X1, Y0: Y0, Y1: Y1 };
    }
    function drawRunner(x, y, col, v, wait, big, ph, pr, hasBaton) {
      var sc = big ? 1.75 : 1.5, sw = wait ? 0 : Math.sin(ph * (6 + v * .9)), R = 13 * sc; g.save(); g.translate(x, y); g.shadowColor = col; g.shadowBlur = big ? 22 : 8; g.lineCap = 'round'; g.strokeStyle = col; g.lineWidth = 5.5 * sc;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(-R * .5 * sw - 3, R * 1.1); g.moveTo(0, 0); g.lineTo(R * .5 * sw + 3, R * 1.1); g.stroke(); g.beginPath(); g.moveTo(0, 0); g.lineTo(R * .15, -R * 1.15); g.stroke();
      g.lineWidth = 3.5 * sc; g.beginPath(); g.moveTo(R * .1, -R * .9); g.lineTo(R * .1 + R * .55 * sw, -R * .35); g.moveTo(R * .1, -R * .9); g.lineTo(R * .1 - R * .55 * sw, -R * .35); g.stroke(); g.shadowBlur = 0; g.fillStyle = '#e0b08c'; g.beginPath(); g.arc(R * .22, -R * 1.45, R * .38, 0, 6.3); g.fill(); if (hasBaton) { g.strokeStyle = '#fbbf24'; g.shadowColor = '#fbbf24'; g.shadowBlur = 10; g.lineWidth = 3.5; g.beginPath(); g.moveTo(R * .6, -R * .35); g.lineTo(R * 1.2, -R * .55); g.stroke(); } g.restore();
    }
    function frame(now) {
      raf = requestAnimationFrame(frame); if (!G) return; var dt = Math.min(.033, (now - (last || now)) / 1000); last = now; t += dt;
      if (st === 'intro') { drawIntro(S, t); if (t > 3.2 || S.skip) { KG.sfx.ok(); startLeg(); S.t = 5; } return; }
      if (S.hold) { /* en pausa: solo redibujar */ } else {
        if (S.acts.tapL) { S.acts.tapL = 0; tap(0); } if (S.acts.tapR) { S.acts.tapR = 0; tap(1); } if (S.acts.tapAny) { S.acts.tapAny = 0; tap(me.side ^ 1); } if (S.acts.pass) { S.acts.pass = 0; pass(); }
        if (st === 'set') { gun -= dt; if (gun <= 0) { st = 'go'; cl = 0; KG.beep(900, .25, 'square', .07); say('¡YA!', .7); flash = 1; } }
        else if (st === 'go') {
          cl += dt; tt += dt; me.pen = Math.max(0, me.pen - dt);
          if (!doneMe) { me.v *= Math.pow(.3, dt); if (me.v < 0) me.v = 0; if (me.pen > 0) me.v *= Math.pow(.2, dt); me.d += me.v * dt; me.stam = Math.min(1, me.stam + dt * .02); if (cl > 1.2 && react === 0) react = 9; if (me.d >= L) { me.d = L; fin(0); } }
          if (!doneAi) { ai.v += (ai.vt * (cl < .35 ? .1 : 1) - ai.v) * clamp(1.6 * dt, 0, 1); ai.d += ai.v * dt; if (ai.d >= L) { ai.d = L; ai.fin = tt; doneAi = true; } }
          if (doneMe && me.coast && me.d < L) { me.d = Math.min(L, me.d + Math.max(me.v, 6) * dt); me.v *= Math.pow(.6, dt); } if (doneAi && !doneMe && tt > 25) { me.fin = 25; doneMe = true; }
          if (doneMe && doneAi && tt >= Math.min(me.fin, 40) && (me.d >= L - .01 || !me.coast)) { endLeg(); }
        }
        else if (st === 'between') { S.hold2 -= dt; if (S.hold2 <= 0) { if (leg >= 3 || won >= 2 || lost >= 2) finish(); else startLeg(); } }
      }
      draw(dt);
    }
    function draw(dt) {
      var CW = S.cw, CH = S.ch, G2 = geo(), pr = G2.pr, i, k; g.setTransform(S.DPR, 0, 0, S.DPR, 0, 0);
      var gr = g.createLinearGradient(0, 0, 0, CH); gr.addColorStop(0, '#03060b'); gr.addColorStop(1, '#0b1422'); g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
      for (i = 0; i < 60; i++) { var h = Math.sin(i * 91.7) * 43758.5; h -= Math.floor(h); g.fillStyle = 'rgba(' + (h < .33 ? '255,90,120' : h < .66 ? '90,140,255' : '255,214,90') + ',.16)'; if (pr) { g.fillRect(3, i * CH / 60 + 2, 12, CH / 60 - 4); g.fillRect(CW - 15, i * CH / 60 + 2, 12, CH / 60 - 4); } else { g.fillRect(i * CW / 60 + 2, 4, CW / 60 - 4, 12); g.fillRect(i * CW / 60 + 2, CH - 16, CW / 60 - 4, 12); } }
      /* pista */
      var a = G2.pos(0, 0), b = G2.pos(100, 1), tw = 64; g.save(); g.fillStyle = '#9c3a2b'; if (pr) g.fillRect(CW / 2 - 78, G2.Y0 - 30, 156, G2.Y1 - G2.Y0 + 60); else g.fillRect(G2.X0 - 28, CH * .5 - 78, G2.X1 - G2.X0 + 60, 156); g.restore();
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; [-78, 0, 78].forEach(function (off) { g.beginPath(); if (pr) { g.moveTo(CW / 2 + off, G2.Y0 - 30); g.lineTo(CW / 2 + off, G2.Y1 + 30); } else { g.moveTo(G2.X0 - 28, CH * .5 + off); g.lineTo(G2.X1 + 32, CH * .5 + off); } g.stroke(); });
      g.font = '700 11px "JetBrains Mono",monospace'; g.textAlign = 'center'; for (i = 0; i <= 10; i++) { var pp = G2.pos(i * 10, 0), fin3 = i === 10, lab = i === 0 ? 'SALIDA' : fin3 ? 'META' : i === 5 ? '50 m' : ''; g.fillStyle = fin3 ? '#fff' : i === 0 ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.14)'; if (pr) { g.fillRect(CW / 2 - 78, pp.y - (fin3 ? 2 : 0), 156, fin3 ? 5 : 1); if (lab) { g.fillStyle = 'rgba(255,255,255,.7)'; g.textAlign = 'left'; g.fillText(lab, CW / 2 + 84, pp.y + 4); } } else { g.fillRect(pp.x - (fin3 ? 2 : 0), CH * .5 - 78, fin3 ? 5 : 1, 156); if (lab) { g.fillStyle = 'rgba(255,255,255,.7)'; g.textAlign = 'center'; g.fillText(lab, pp.x, CH * .5 - 86); } } }
      /* corredores */
      var lanes = [{ col: oc, ob: ai, lane: 0 }, { col: c, ob: me, lane: 1 }];
      lanes.forEach(function (ln) { var act = st === 'go' || st === 'set', d = st === 'between' || st === 'end' ? 100 : clamp(ln.ob.d, 0, 100), p = G2.pos(d, ln.lane), isMe = ln.ob === me; drawRunner(p.x, p.y, ln.col, act ? ln.ob.v : 0, !act || st === 'set', isMe, t + ln.lane, pr, false); g.font = '700 11px Inter,sans-serif'; g.fillStyle = 'rgba(255,255,255,.75)'; g.textAlign = 'center'; g.fillText(isMe ? 'TÚ' : (o.opp.n || 'RIVAL').toUpperCase().slice(0, 14), p.x, p.y + (pr ? 34 : 38)); if (isMe && st === 'go') { for (k = 1; k < 6; k++) { var tp2 = G2.pos(d - k * 1.2, 1); g.fillStyle = 'rgba(' + S.rgb + ',' + (.18 - k * .03) * clamp(me.v / 8, 0, 1.2) + ')'; g.fillRect(tp2.x - (pr ? 0 : 6), tp2.y - 2, 6, 4); } } });
      /* HUD */
      g.textAlign = 'center'; g.font = '700 ' + (pr ? 13 : 15) + 'px "JetBrains Mono",monospace'; g.fillStyle = 'rgba(255,255,255,.85)'; g.textAlign = 'left'; g.fillText((st === 'go' ? tt.toFixed(2) : '0.00') + ' s', 14, 26); g.textAlign = 'center';
      var bw = Math.min(CW - 40, 340), bx = (CW - bw) / 2, by = 46; g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(bx, by, bw, 9); g.fillStyle = c; g.fillRect(bx, by, bw * clamp(me.v / me.vmax, 0, 1), 9); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(bx, by + 14, bw, 5); g.fillStyle = me.stam > .4 ? '#fbbf24' : '#fb7185'; g.fillRect(bx, by + 14, bw * me.stam, 5); g.font = '600 9px "JetBrains Mono",monospace'; g.fillStyle = 'rgba(255,255,255,.55)'; g.textAlign = 'left'; g.fillText('VELOCIDAD', bx, by - 4); g.textAlign = 'right'; g.fillText('ENERGÍA', bx + bw, by - 4);
      if (st === 'go' && !doneMe) { var nx = me.side ^ 1; g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = c; g.shadowBlur = 14; g.font = '900 ' + (pr ? 26 : 22) + 'px Orbitron,sans-serif'; g.fillText(nx ? '▶' : '◀', CW / 2, by + 56); g.shadowBlur = 0; }
      if (false) { flash += dt; g.textAlign = 'center'; g.fillStyle = 'rgba(0,255,136,' + (.55 + .45 * Math.sin(flash * 24)) + ')'; g.font = '900 ' + (pr ? 30 : 34) + 'px Orbitron,sans-serif'; g.fillText('¡TESTIGO!', CW / 2, CH * (pr ? .3 : .32)); }
      if (st === 'set') { g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '900 ' + (pr ? 26 : 32) + 'px Orbitron,sans-serif'; g.fillText(gun > .9 ? 'A SUS PUESTOS' : 'LISTOS…', CW / 2, CH * .3); g.font = '600 13px Inter,sans-serif'; g.fillStyle = S.c; g.fillText('Espera la señal · luego toca ◀ ▶ alternando', CW / 2, CH * .3 + 26); }
      if (msgT > 0) { msgT -= dt; g.textAlign = 'center'; g.globalAlpha = clamp(msgT * 3, 0, 1); g.fillStyle = 'rgba(5,10,16,.85)'; g.fillRect(CW / 2 - 170, CH * .38 - 20, 340, 38); g.fillStyle = '#fff'; g.font = '800 ' + (pr ? 15 : 17) + 'px Inter,sans-serif'; g.fillText(msg, CW / 2, CH * .38 + 5); g.globalAlpha = 1; }
      pops = pops.filter(function (q) { return q.a > 0; }); pops.forEach(function (q) { q.a -= dt * 1.6; q.y -= dt * .1; g.globalAlpha = clamp(q.a, 0, 1); g.fillStyle = q.c; g.font = '900 20px Orbitron,sans-serif'; g.textAlign = 'center'; g.fillText(q.tx, CW * q.x, CH * q.y); g.globalAlpha = 1; });
    }
    raf = requestAnimationFrame(frame);
  }

  /* ───────── tenis: partido en pista (saque con barras + peloteo con timing) ───────── */
  function playTennis(o, done) {
    var S = mount(o, 'tennis'); G = S; S.done = done; var g = S.g, c = S.c, t = 0, last = 0, st = 'intro', n = 0, pts = [0, 0], px = 0, ox = 0, tgt = null, rally = 0, best = 0, aces = 0, ball = null, trail = [], swing = 0, cd = 0, kdir = 0, dirH = 0, pops = [], over = false, stT = 0, serveBox = 0, msg = '', REACH = .22, tn = ['0', '15', '30', '40', 'GAME'], touch = null, faults = 0;
    var lvl = clamp((o.opp.r - o.me.r) / 60, -.3, .3), SKT = o.skills || {}; if (SKT.fondo) REACH = .3;
    function lerp(a, b, u) { return a + (b - a) * u; } function ease(u) { return u * u * (3 - 2 * u); }
    function disp() { var a = KG.$('#pt-a'), b = KG.$('#pt-b'); if (a) a.textContent = tn[Math.min(4, pts[0])]; if (b) b.textContent = tn[Math.min(4, pts[1])]; S.gf = pts[0]; S.ga = pts[1]; }
    function pop(tx, col, sub) { pops.push({ tx: tx, c: col || '#fff', a: 1, y: .34, sub: sub }); }
    function geo() { var CW = S.cw, CH = S.ch, hn = Math.min(CW * .44, CH * .8), hz = .17; return { CW: CW, CH: CH, hn: hn, tp: function (xw, zw, hg) { var d = 1 + (1 - zw) * 2.3, s = 1 / d; return { x: CW / 2 + xw * hn * s, y: CH * hz + CH * .6 / d - (hg || 0) * hn * s, s: s }; } }; }
    function pointEnd(me, txt) {
      pts[me ? 0 : 1]++; best = Math.max(best, rally); ball = null; st = 'point'; stT = 1.5; disp(); S.bump(me ? '#pt-a' : '#pt-b'); pop(txt, me ? c : '#fb7185'); if (me) KG.sfx.ok(); else KG.sfx.bad(); if (pts[0] >= 4 || pts[1] >= 4) over = true; n++;
    }
    function nextPoint() {
      if (over) { st = 'end'; var w = pts[0] > pts[1]; S.banner('FINAL', o.me.name + ' ' + pts[0] + ' – ' + pts[1] + ' ' + o.opp.n, w ? 'mine' : 'theirs', 1600, function () { stop(); done({ gf: pts[0], ga: pts[1], shots: n, poss: 50, perf: aces }); }, w); return; }
      rally = 0; ox = 0; ball = null; trail = []; faults = 0; var mine = n % 2 === 0; S.clock((mine ? 'TU SAQUE' : 'RESTA') + ' · PUNTO ' + (n + 1));
      if (mine) { st = 'serve'; stT = .6; } else { st = 'rcv'; stT = 1.4; msg = 'Resta: colócate y golpea cuando la bola entre en el aro'; }
    }
    function serveMine() {
      st = 'bars'; S.hold = true; serveBox = n % 4 < 2 ? 0 : 1;
      KGT.shot({ host: S.o.host.querySelector('.pt'), sport: 'tenis', mode: 'shoot', rating: o.opp.gk, label: faults ? 'Segundo saque' : 'Primer saque', box: serveBox, done: function (r) {
        S.hold = false; if (!G) return;
        if (r.out !== 'gol' && SKT.mental && faults >= 1) r = { out: 'gol', q: .35 }; if (r.out !== 'gol') { faults++; if (faults >= 2) { pointEnd(false, 'DOBLE FALTA'); } else { pop('FALTA', '#fbbf24'); st = 'serve'; stT = .7; } return; }
        if (r.ace || (SKT.saque && r.q > .72 && Math.random() < .55)) { aces++; pop('¡ACE!', '#fff'); KG.sfx.win(); pts[0]++; best = Math.max(best, 1); ball = null; st = 'point'; stT = 1.4; disp(); S.bump('#pt-a'); n++; if (pts[0] >= 4) over = true; return; }
        var pRet = clamp(.94 - r.q * .2 + lvl * .4, .62, .96); if (Math.random() > pRet) { aces++; pop('SAQUE GANADOR', c); pts[0]++; st = 'point'; stT = 1.4; disp(); S.bump('#pt-a'); KG.sfx.ok(); n++; if (pts[0] >= 4) over = true; return; }
        incoming(true, Math.random() * 1.2 - .6);
      } });
    }
    function incoming(serve, x1) { var diff = clamp(rally * .05 + (pts[0] + pts[1]) * .05 + lvl + .1, 0, 1); ball = { dir: 'in', u: 0, T: serve ? 1.25 : lerp(1.55, 1.0, diff), x0: ox, x1: clamp(x1 != null ? x1 : -px * .6 + (Math.random() * 2 - 1) * .65, -.9, .9), net: Math.random() < (serve ? .03 : .06) }; trail = []; st = 'rally'; msg = ''; if (serve) KG.beep(240, .07, 'triangle', .05); }
    function doSwing() {
      if (cd > 0 || st !== 'rally') return; cd = .34; swing = .28; if (!ball || ball.dir !== 'in' || ball.u < .8 || ball.u > 1.1) { KG.beep(300, .04, 'square', .02); return; }
      var bx = lerp(ball.x0, ball.x1, Math.min(ball.u, 1)), dxn = Math.abs(bx - px) / REACH, tq = 1 - Math.abs(ball.u - .975) / (SKT.toque ? .2 : .14); if (dxn > 1) { pop('LEJOS', '#fbbf24'); return; } if (tq <= 0) return;
      var q = clamp(.5 * (1 - dxn) + .5 * tq, 0, 1), held = dirH || kdir, aim = held ? held * (.5 + .4 * q) : (ox > .1 ? -1 : ox < -.1 ? 1 : (Math.random() < .5 ? -1 : 1)) * (.4 + .4 * q); aim = clamp(aim + (Math.random() - .5) * .12 * (1 - q), -.92, .92);
      var Tout = lerp(1.15, .85, q), vOpp = .8 + .05 * (pts[0] + pts[1]) + .015 * rally + lvl * .4, rOpp = .26 * (1.3 - .8 * q) * (SKT.zurdo ? .72 : 1), travel = vOpp * Tout, oppEnd = clamp(aim, ox - travel, ox + travel), ret = Math.abs(oppEnd - aim) < rOpp, err = Math.random() < clamp(.55 * (1 - q) * (1 + Math.abs(aim) * .3) - .02, 0, .7);
      rally++; px = lerp(px, bx, .5); ball = { dir: 'out', u: 0, T: Tout, x0: bx, x1: aim, ox0: ox, ox1: oppEnd, ret: ret && !err, err: err }; trail = [];
      pop(q > .8 ? '¡PERFECTO!' : q > .5 ? 'BIEN' : 'FLOJO', q > .8 ? '#fff' : q > .5 ? c : '#fbbf24'); KG.beep(380 + q * 300, .07, 'triangle', .05); if (q > .8) KG.sfx.ok();
    }
    function bpos(b) { var u = b.u, zw = b.dir === 'in' ? lerp(.03, .97, u) : lerp(.97, .03, u), xw = lerp(b.x0, b.x1, clamp(u, 0, 1.12)), ub = .72, h; if (u < ub) { var v = u / ub; h = (b.dir === 'in' ? .3 : .3) * (1 - v) + 2 * v * (1 - v); } else { var w = (u - ub) / (1 - ub); h = .3 * Math.sin(w * 1.4); } return { xw: xw, zw: clamp(zw, -.1, 1.15), h: Math.max(0, h) }; }
    S.onDown = function (p, e) { if (e.pointerType === 'mouse') { mvTo(p); doSwing(); } else { touch = { t: performance.now(), x: p.sx, y: p.sy, mv: 0 }; mvTo(p); } };
    S.onMove = function (p, e) { if (S.joy === null && touch === null && e.pointerType !== 'mouse') return; if (touch || e.pointerType === 'mouse') { mvTo(p); if (touch) touch.mv = Math.max(touch.mv, Math.hypot(p.sx - touch.x, p.sy - touch.y)); } };
    S.onUp = function (p, e) { if (touch && performance.now() - touch.t < 260 && touch.mv < 14) doSwing(); touch = null; dirH = 0; };
    function mvTo(p) { var G2 = geo(), nt = clamp((p.sx - G2.CW / 2) / G2.hn, -1.15, 1.15); if (tgt != null) { var dx = nt - tgt; if (Math.abs(dx) > .012) dirH = dx > 0 ? 1 : -1; } tgt = nt; }
    function frame(now) {
      raf = requestAnimationFrame(frame); if (!G) return; var dt = Math.min(.033, (now - (last || now)) / 1000); last = now; t += dt;
      if (st === 'intro') { drawIntro(S, t); if (t > 3.2 || S.skip) { st = 'start'; disp(); S.acts = {}; nextPoint(); } return; }
      if (!S.hold) {
        cd = Math.max(0, cd - dt); swing = Math.max(0, swing - dt); var kd2 = (S.keys.arrowright || S.keys.d ? 1 : 0) - (S.keys.arrowleft || S.keys.a || S.keys.q ? 1 : 0); kdir = kd2; if (S.acts.swing) { S.acts.swing = 0; doSwing(); }
        if (kd2) { px = clamp(px + kd2 * 2.1 * dt, -1.15, 1.15); tgt = null; } else if (tgt != null) px += clamp(tgt - px, -2.5 * dt, 2.5 * dt); px = clamp(px, -1.15, 1.15);
        if (st === 'serve') { stT -= dt; if (stT <= 0) serveMine(); } else if (st === 'rcv') { stT -= dt; if (stT <= 0) incoming(true, null); }
        else if (st === 'point') { stT -= dt; if (stT <= 0) nextPoint(); }
        else if (st === 'rally' && ball) { var b = ball; b.u += dt / b.T; trail.push(bpos(b)); if (trail.length > 7) trail.shift();
          if (b.dir === 'in') { if (b.net && b.u >= .5) pointEnd(true, 'ERROR DEL RIVAL'); else if (b.u >= 1.14) pointEnd(false, 'DEMASIADO TARDE'); }
          else { ox = lerp(b.ox0, b.ox1, ease(Math.min(1, b.u))); if (b.err && b.u >= .5) pointEnd(false, Math.random() < .5 ? 'A LA RED' : 'FUERA'); else if (b.u >= 1) { if (b.ret) { ox = b.ox1; incoming(false, null); } else pointEnd(true, rally <= 1 ? '¡WINNER!' : '¡PUNTAZO!'); } } }
      }
      draw(dt);
    }
    function draw(dt) {
      var G2 = geo(), CW = G2.CW, CH = G2.CH, hn = G2.hn, tp = G2.tp, i; g.setTransform(S.DPR, 0, 0, S.DPR, 0, 0);
      var gr = g.createLinearGradient(0, 0, 0, CH * .4); gr.addColorStop(0, '#04070d'); gr.addColorStop(1, '#101d33'); g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
      for (var r = 0; r < 4; r++) for (i = 0; i < 46; i++) { var h1 = Math.sin((r * 77 + i) * 127.1) * 43758.5; h1 -= Math.floor(h1); g.fillStyle = ['#facc15', '#f1f5f9', '#2563eb', '#e11d48', '#16a34a', '#a855f7'][Math.floor(h1 * 6)]; g.globalAlpha = .3; g.fillRect((i + (r % 2) * .5) * CW / 46, CH * .02 + r * CH * .035, CW / 46 * .75, CH * .028); } g.globalAlpha = 1;
      g.fillStyle = '#12402b'; g.fillRect(0, CH * .33, CW, CH * .67);
      var c1 = tp(-1.28, 0), c2 = tp(1.28, 0), c3 = tp(1.28, 1), c4 = tp(-1.28, 1); g.fillStyle = '#1b5ea8'; g.beginPath(); g.moveTo(c1.x, c1.y); g.lineTo(c2.x, c2.y); g.lineTo(c3.x, c3.y); g.lineTo(c4.x, c4.y); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2.2; g.lineJoin = 'round'; function ln(xa, za, xb, zb) { var a = tp(xa, za), b = tp(xb, zb); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } ln(-1, 0, 1, 0); ln(1, 0, 1, 1); ln(1, 1, -1, 1); ln(-1, 1, -1, 0); ln(-1, .23, 1, .23); ln(-1, .77, 1, .77); ln(0, .23, 0, .77); ln(-1.28, 0, -1.28, 1); ln(1.28, 0, 1.28, 1);
      var n1 = tp(-1.2, .5, 0), n2 = tp(1.2, .5, 0), t1 = tp(-1.2, .5, .22), t2 = tp(1.2, .5, .22); g.fillStyle = 'rgba(235,242,255,.2)'; g.beginPath(); g.moveTo(t1.x, t1.y); g.lineTo(t2.x, t2.y); g.lineTo(n2.x, n2.y); g.lineTo(n1.x, n1.y); g.closePath(); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(t1.x, t1.y); g.lineTo(t2.x, t2.y); g.stroke();
      /* rival */
      var op = tp(ox, .03, 0), oh = .44 * hn * op.s * .95; g.save(); g.lineCap = 'round'; g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(op.x, op.y + 1, oh * .3, oh * .05, 0, 0, 6.3); g.fill(); g.strokeStyle = '#1a2230'; g.lineWidth = oh * .09; g.beginPath(); g.moveTo(op.x - oh * .08, op.y); g.lineTo(op.x - oh * .05, op.y - oh * .45); g.moveTo(op.x + oh * .08, op.y); g.lineTo(op.x + oh * .05, op.y - oh * .45); g.stroke(); g.strokeStyle = S.oc; g.lineWidth = oh * .22; g.beginPath(); g.moveTo(op.x, op.y - oh * .45); g.lineTo(op.x, op.y - oh * .78); g.stroke(); g.fillStyle = '#e0b08c'; (function () { var hx = op.x - oh * .2, hy = op.y - oh * .6, sw2 = ball && ball.dir === 'out' && ball.u > .8 ? Math.sin((ball.u - .8) * 15) : 0; g.save(); g.strokeStyle = '#e0b08c'; g.lineWidth = oh * .06; g.beginPath(); g.moveTo(op.x - oh * .1, op.y - oh * .74); g.lineTo(hx, hy); g.stroke(); g.strokeStyle = '#e5e7eb'; g.lineWidth = oh * .035; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx - oh * .1, hy - oh * .14 - sw2 * oh * .1); g.stroke(); g.beginPath(); g.ellipse(hx - oh * .16, hy - oh * .26 - sw2 * oh * .1, oh * .08, oh * .11, -.4, 0, 6.3); g.stroke(); g.restore(); })(); g.beginPath(); g.arc(op.x, op.y - oh * .93, oh * .1, 0, 6.3); g.fill(); g.restore();
      /* bola */
      if (ball) { var bp = bpos(ball), p = tp(bp.xw, bp.zw, bp.h), sh = tp(bp.xw, bp.zw, 0), rr = Math.max(3.5, hn * .05 * p.s); trail.forEach(function (q, k) { var qq = tp(q.xw, q.zw, q.h); g.fillStyle = 'rgba(217,242,75,' + (k / trail.length * .25) + ')'; g.beginPath(); g.arc(qq.x, qq.y, rr * (.5 + k / trail.length * .5), 0, 6.3); g.fill(); }); g.fillStyle = 'rgba(0,0,0,' + (.42 - bp.h * .3) + ')'; g.beginPath(); g.ellipse(sh.x, sh.y, rr * 1.4, rr * .5, 0, 0, 6.3); g.fill(); g.save(); g.shadowColor = '#d9f24b'; g.shadowBlur = 14; g.fillStyle = '#d9f24b'; g.beginPath(); g.arc(p.x, p.y, rr, 0, 6.3); g.fill(); g.restore();
        if (ball.dir === 'in' && ball.u > .55 && ball.u < 1.12) { var hp = tp(lerp(ball.x0, ball.x1, Math.min(ball.u, 1)), .97, .3), kk = clamp((ball.u - .55) / .42, 0, 1), inW = Math.abs(ball.u - .975) < .1; g.strokeStyle = inW ? c : 'rgba(255,255,255,.55)'; g.lineWidth = inW ? 4 : 2; g.shadowColor = c; g.shadowBlur = inW ? 18 : 0; g.beginPath(); g.ellipse(hp.x, hp.y, hn * .2 * hp.s * (1 + (1 - kk) * 1.1), hn * .05 * hp.s * (1 + (1 - kk) * 1.1), 0, 0, 6.3); g.stroke(); g.shadowBlur = 0; } }
      /* jugador */
      var pp = tp(px, .97, 0), ph = .44 * hn * pp.s * .95, sw = swing > 0 ? 1 - swing / .28 : 0, ang = swing > 0 ? lerp(-1.2, 1.2, ease(sw)) : -.5; g.save(); g.lineCap = 'round'; g.fillStyle = 'rgba(0,0,0,.32)'; g.beginPath(); g.ellipse(pp.x, pp.y + 2, ph * .32, ph * .06, 0, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(' + S.rgb + ',.35)'; g.lineWidth = 2; g.beginPath(); g.ellipse(pp.x, pp.y + 2, REACH * hn * pp.s, REACH * hn * pp.s * .16, 0, 0, 6.3); g.stroke();
      g.strokeStyle = '#1a2230'; g.lineWidth = ph * .09; g.beginPath(); g.moveTo(pp.x - ph * .1, pp.y); g.lineTo(pp.x - ph * .06, pp.y - ph * .46); g.moveTo(pp.x + ph * .1, pp.y); g.lineTo(pp.x + ph * .06, pp.y - ph * .46); g.stroke(); g.shadowColor = c; g.shadowBlur = 16; g.strokeStyle = c; g.lineWidth = ph * .26; g.beginPath(); g.moveTo(pp.x, pp.y - ph * .46); g.lineTo(pp.x, pp.y - ph * .8); g.stroke(); g.shadowBlur = 0; g.fillStyle = '#e0b08c'; g.beginPath(); g.arc(pp.x, pp.y - ph * .96, ph * .11, 0, 6.3); g.fill();
      var sx = pp.x + ph * .13, sy = pp.y - ph * .72, ex = sx + Math.cos(ang) * ph * .38, ey = sy - Math.sin(ang) * ph * .16 - ph * .2; g.strokeStyle = '#e0b08c'; g.lineWidth = ph * .06; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke(); g.strokeStyle = '#e5e7eb'; g.lineWidth = ph * .035; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + Math.cos(ang) * ph * .14, ey - ph * .1); g.stroke(); g.shadowColor = '#fff'; g.shadowBlur = swing > 0 ? 14 : 0; g.beginPath(); g.ellipse(ex + Math.cos(ang) * ph * .22, ey - ph * .16, ph * .1, ph * .13, ang * .5, 0, 6.3); g.stroke(); g.restore();
      if (st === 'rcv' || (st === 'rally' && rally === 0 && ball && ball.u < .5)) { g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '700 ' + (CW < 700 ? 13 : 16) + 'px Inter,sans-serif'; g.fillText('Arrastra para moverte · toca o GOLPEAR cuando la bola entre en el aro', CW / 2, CH * .93 - 120); }
      pops = pops.filter(function (q) { return q.a > 0; }); pops.forEach(function (q) { q.a -= dt * 1.2; q.y -= dt * .05; g.globalAlpha = clamp(q.a * 1.6, 0, 1); g.fillStyle = q.c; g.shadowColor = q.c; g.shadowBlur = 16; g.font = '900 ' + Math.round(clamp(CW * .07, 22, 44)) + 'px Orbitron,sans-serif'; g.textAlign = 'center'; g.fillText(q.tx, CW / 2, CH * q.y); g.shadowBlur = 0; g.globalAlpha = 1; });
      if (rally > 1 && st === 'rally') { g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '700 13px "JetBrains Mono",monospace'; g.fillText('RALLY ' + rally, CW - 14, 26); }
    }
    raf = requestAnimationFrame(frame);
  }

  /* ───────── boxeo: velada a 3 asaltos vista desde tu esquina (esquiva, guardia, jab y gancho) ───────── */
  function playBox(o, done) {
    var S = mount(o, 'box'); G = S; S.done = done; var g = S.g, c = S.c, oc = S.oc, RND = o.rng || Math.random;
    var SKB = o.skills || {}, duel = !!o.duel, ROUNDS = duel ? 1 : (o.rounds || 3), T = duel ? 25 : (o.T || 30), lvl = clamp(((o.opp.r || 78) - 76) / 40, -.35, .45);
    var me = { hp: 100, st: 100, dodge: 0, dside: 0, dT: 0, punch: null, cd: 0, dealt: 0, taken: 0 }, op = { hp: 100, s: 'idle', t: 0, side: 0, sway: 0, open: 0, perf: 0, gd: 0, hitF: 0, pT: 0 };
    var st = 'intro', t = 0, last = 0, rd = 0, rt = 0, won = 0, lost = 0, rDealt = 0, rTaken = 0, pops = [], shake = 0, red = 0, nextAtk = 1.6, nextDrop = 3, ko = 0, cam = 0, msg = '', msgT = 0, perfects = 0;
    var WIN = SKB.estilista ? .5 : .34, PUN = SKB.pegador ? 1.35 : 1, TAK = SKB.fajador ? .7 : 1, FAST = SKB.rapido ? .7 : 1;
    function pop(tx, col, x) { pops.push({ tx: tx, c: col || '#fff', a: 1, y: .3, x: x == null ? .5 : x }); }
    function hud() { var a = KG.$('#pt-a'), b = KG.$('#pt-b'); if (a) a.textContent = duel ? Math.round(me.dealt) : won; if (b) b.textContent = duel ? Math.round(me.taken) : lost; S.clock(duel ? 'ASALTO ÚNICO · ' + Math.max(0, Math.ceil(T - rt)) + ' s' : 'ASALTO ' + (rd + 1) + ' DE ' + ROUNDS + ' · ' + Math.max(0, Math.ceil(T - rt)) + ' s'); }
    function diff() { return clamp(.25 + lvl + rd * .12 + rt / T * .12, 0, 1); }
    function startRound() { st = 'fight'; rt = 0; rDealt = rTaken = 0; op.s = 'idle'; op.t = 0; nextAtk = 1.2 + RND() * .8; nextDrop = 2.5 + RND() * 2; hud(); KG.beep(880, .25, 'square', .06); msg = duel ? '¡A PELEAR!' : 'ASALTO ' + (rd + 1); msgT = 1.1; }
    function endRound() {
      if (st !== 'fight') return; st = 'between'; S.hold2 = 2.2; KG.beep(660, .3, 'square', .06); setTimeout(function () { KG.beep(660, .3, 'square', .06); }, 260);
      if (duel) { finish(); return; }
      if (rDealt >= rTaken) won++; else lost++; hud(); msg = rDealt >= rTaken ? 'Asalto para ti' : 'Asalto para ' + (o.opp.n || 'el rival'); msgT = 1.8; rd++;
      me.hp = Math.min(100, me.hp + 14); op.hp = Math.min(100, op.hp + 12); me.st = 100;
    }
    function finish() {
      st = 'end'; var gf = won, ga = lost; if (ko === 1) { gf = Math.max(gf, ga + 1, 3); ga = Math.min(ga, gf - 1); } if (ko === -1) { ga = Math.max(ga, gf + 1, 3); gf = Math.min(gf, ga - 1); }
      var score = Math.max(0, Math.round(me.dealt * 10 - me.taken * 4 + (ko === 1 ? 400 : 0) + perfects * 25)), win = duel ? me.dealt >= me.taken : gf > ga;
      S.gf = gf; S.ga = ga; S.board();
      S.banner(ko === 1 ? '¡KO!' : ko === -1 ? 'KO' : 'FINAL', duel ? score + ' puntos · ' + Math.round(me.dealt) + ' de daño' : o.me.name + ' ' + gf + ' – ' + ga + ' ' + o.opp.n, win ? 'mine' : 'theirs', 1900, function () { stop(); done({ gf: gf, ga: ga, shots: perfects, poss: 50, perf: perfects, score: score, ko: ko, dealt: Math.round(me.dealt), taken: Math.round(me.taken) }); }, win);
    }
    function hitOp(dmg, txt, col) { dmg *= PUN * (me.st < 15 ? .45 : 1); op.hp = Math.max(0, op.hp - dmg); me.dealt += dmg; rDealt += dmg; op.hitF = 1; pop(txt, col || c, .5 + (RND() - .5) * .2); KG.beep(120 + dmg * 6, .09, 'square', .06); if (op.hp <= 0 && !ko) { ko = 1; KG.sfx.win(); st = 'kotime'; S.hold2 = 1.4; } }
    function throwP(kind) {
      if (st !== 'fight' || me.cd > 0 || me.dodge > 0) return; var cost = (kind === 'jab' ? 5 : 12) * FAST; me.st = Math.max(0, me.st - cost); me.cd = (kind === 'jab' ? .24 : .48) * FAST; me.punch = { k: kind, t: 0, T: (kind === 'jab' ? .13 : .22) * FAST, done: false };
    }
    function landP(p) {
      var open = op.open > 0, contra = open && op.perf > 0 && SKB.contra ? 2 : 1;
      if (p.k === 'jab') { if (open) hitOp(6 * contra, contra > 1 ? '¡CONTRA!' : 'JAB'); else if (op.gd > 0) hitOp(5, 'JAB'); else if (op.s === 'tell') { hitOp(3.5, 'JAB'); if (RND() < .3) { op.s = 'recover'; op.t = .45; pop('¡CORTADO!', '#fff'); } } else { op.sway = (RND() < .5 ? -1 : 1) * .5; hitOp(.8, 'BLOQUEADO', '#94a3b8'); } }
      else { if (open) hitOp(13 * contra, contra > 1 ? '¡CONTRA DOBLE!' : '¡GANCHO!', '#fff'); else if (op.gd > 0) hitOp(11, '¡GANCHO!', '#fff'); else if (op.s === 'tell') { hitOp(9, '¡AL CONTRAGOLPE!', '#fff'); if (RND() < .7) { op.s = 'recover'; op.t = .6; } } else { hitOp(1.8, 'BLOQUEADO', '#94a3b8'); nextAtk = Math.min(nextAtk, .45); } }
    }
    function dodge(side) { if (st !== 'fight' || me.dodge > 0) return; me.dodge = .38; me.dside = side; me.dT = t; KG.beep(520, .03, 'triangle', .03); }
    function impact() {
      var dmg = (op.kind === 'J' ? 7 : 11) * (1 + lvl * .5 + rd * .08) * TAK, ok = me.dodge > 0 && t - me.dT <= WIN + .05 && (op.side === 0 ? me.dside !== 0 : me.dside === -op.side), guard = !!(S.keys.s || S.keys.arrowdown || S.keys.guardB);
      if (ok) { var perfect = t - me.dT < WIN * .6; op.open = perfect ? 1.25 : .85; op.perf = perfect ? 1 : 0; op.s = 'open'; op.t = op.open; if (perfect) perfects++; pop(perfect ? '¡ESQUIVA PERFECTA!' : '¡ESQUIVA!', perfect ? '#fff' : c); KG.sfx.ok(); return; }
      if (guard) { dmg *= .22; pop('GUARDIA', '#cbd5e1'); KG.beep(200, .06, 'square', .04); } else { red = 1; shake = 1; pop('¡TE ALCANZA!', '#fb7185'); KG.sfx.bad(); }
      me.hp = Math.max(0, me.hp - dmg); me.taken += dmg; rTaken += dmg; op.s = 'recover'; op.t = .5;
      if (me.hp <= 0 && !ko) { ko = -1; st = 'kotime'; S.hold2 = 1.4; }
    }
    S.onDown = function () {};
    function frame(now) {
      raf = requestAnimationFrame(frame); if (!G) return; var dt = Math.min(.033, (now - (last || now)) / 1000); last = now; t += dt;
      if (st === 'intro') { drawIntro(S, t); if (t > 3.2 || S.skip) startRound(); return; }
      if (!S.hold) {
        var k = S.keys; if (S.acts.dl || k.a || k.arrowleft) { if (S.acts.dl || !S.kL) dodge(-1); S.acts.dl = 0; } S.kL = !!(k.a || k.arrowleft); if (S.acts.dr || k.d || k.arrowright) { if (S.acts.dr || !S.kR) dodge(1); S.acts.dr = 0; } S.kR = !!(k.d || k.arrowright);
        if (S.acts.jab) { S.acts.jab = 0; throwP('jab'); } if (S.acts.hook) { S.acts.hook = 0; throwP('hook'); }
        me.cd = Math.max(0, me.cd - dt); me.dodge = Math.max(0, me.dodge - dt); me.st = Math.min(100, me.st + dt * 20); red = Math.max(0, red - dt * 2.2); shake = Math.max(0, shake - dt * 3); op.hitF = Math.max(0, op.hitF - dt * 4); op.sway *= Math.pow(.02, dt);
        if (me.punch) { me.punch.t += dt; if (!me.punch.done && me.punch.t >= me.punch.T) { me.punch.done = true; landP(me.punch); } if (me.punch.t > me.punch.T * 2.2) me.punch = null; }
        cam += ((me.dodge > 0 ? me.dside : 0) - cam) * clamp(dt * 16, 0, 1);
        if (st === 'fight') {
          rt += dt; if (Math.floor(rt * 4) !== S.lq) { S.lq = Math.floor(rt * 4); hud(); }
          op.gd = Math.max(0, op.gd - dt);
          if (op.s === 'idle') { nextAtk -= dt; nextDrop -= dt; if (nextDrop <= 0) { op.gd = .75; nextDrop = 3 + RND() * 3; } if (nextAtk <= 0) { var q = RND(); op.kind = q < .38 ? 'L' : q < .76 ? 'R' : 'J'; op.side = op.kind === 'L' ? -1 : op.kind === 'R' ? 1 : 0; op.s = 'tell'; op.t = op.tell = lerp(.95, .5, diff()) * (RND() < .15 ? .75 : 1); op.gd = 0; } }
          else if (op.s === 'tell') { op.t -= dt; if (op.t <= 0) { op.s = 'punch'; op.t = .12; } }
          else if (op.s === 'punch') { op.t -= dt; if (op.t <= 0) impact(); }
          else if (op.s === 'open' || op.s === 'recover') { op.t -= dt; op.open = Math.max(0, op.open - dt); if (op.t <= 0) { op.s = 'idle'; op.open = 0; op.perf = 0; nextAtk = (.9 + RND() * 1.2) * (1 - diff() * .35); } }
          if (rt >= T) endRound();
        } else if (st === 'between') { S.hold2 -= dt; if (S.hold2 <= 0) { if (rd >= ROUNDS) finish(); else startRound(); } }
        else if (st === 'kotime') { S.hold2 -= dt; if (S.hold2 <= 0) finish(); }
      }
      draw(dt);
    }
    function lerp(a, b, u) { return a + (b - a) * u; }
    function glove(x, y, r, col, glow) { g.save(); if (glow) { g.shadowColor = glow; g.shadowBlur = 30; } var gr = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, col); gr.addColorStop(1, '#1b0b10'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 1.08, 0, 0, 6.3); g.fill(); g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x - r * .55, y + r * .55, r * 1.1, r * .22); g.restore(); }
    function draw(dt) {
      var CW = S.cw, CH = S.ch, i; g.setTransform(S.DPR, 0, 0, S.DPR, 0, 0);
      var sx = (shake ? (RND() - .5) * 14 * shake : 0) - cam * CW * .1;
      var gr = g.createLinearGradient(0, 0, 0, CH); gr.addColorStop(0, '#05060c'); gr.addColorStop(1, '#14101c'); g.fillStyle = gr; g.fillRect(0, 0, CW, CH);
      g.save(); g.translate(sx, 0);
      for (var r = 0; r < 5; r++) for (i = 0; i < 40; i++) { var h1 = Math.sin((r * 61 + i) * 127.1) * 43758.5; h1 -= Math.floor(h1); g.fillStyle = ['#e11d48', '#2563eb', '#f1f5f9', '#f59e0b', '#94a3b8'][Math.floor(h1 * 5)]; g.globalAlpha = .18 + .1 * Math.max(0, Math.sin(t * 3 + i + r)); g.fillRect(-CW * .1 + (i + (r % 2) * .5) * CW * 1.2 / 40, CH * .04 + r * CH * .05, CW * 1.2 / 40 * .7, CH * .035); } g.globalAlpha = 1;
      var sp = g.createRadialGradient(CW / 2, -CH * .2, 10, CW / 2, CH * .3, CH * .9); sp.addColorStop(0, 'rgba(255,240,220,.28)'); sp.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = sp; g.fillRect(-CW * .2, 0, CW * 1.4, CH);
      /* lona y cuerdas */
      var fy = CH * .62; g.fillStyle = '#1d2433'; g.beginPath(); g.moveTo(-CW * .3, CH); g.lineTo(CW * .12, fy); g.lineTo(CW * .88, fy); g.lineTo(CW * 1.3, CH); g.closePath(); g.fill();
      g.fillStyle = 'rgba(' + S.rgb + ',.12)'; g.beginPath(); g.ellipse(CW / 2, fy + CH * .12, CW * .3, CH * .06, 0, 0, 6.3); g.fill();
      [.36, .45, .54].forEach(function (y, k) { g.strokeStyle = k === 1 ? 'rgba(255,255,255,.75)' : 'rgba(' + S.rgb + ',.85)'; g.shadowColor = g.strokeStyle; g.shadowBlur = 10; g.lineWidth = 4; g.beginPath(); g.moveTo(CW * .1, CH * y); g.lineTo(CW * .9, CH * y); g.stroke(); }); g.shadowBlur = 0;
      [.1, .9].forEach(function (x) { g.fillStyle = '#0b0f17'; g.fillRect(CW * x - 7, CH * .32, 14, fy - CH * .32); g.fillStyle = 'rgba(' + S.rgb + ',.8)'; g.fillRect(CW * x - 9, CH * .32, 18, 16); });
      /* rival */
      var u = op.s === 'tell' ? 1 - op.t / (op.tell || .8) : 0, pu = op.s === 'punch' ? 1 - op.t / .12 : 0, bx = CW / 2 + Math.sin(t * 1.7) * CW * .015 + op.sway * CW * .06 - op.hitF * CW * .01 * (RND() - .5) * 4, by = CH * .64, s = Math.min(CW * .9, CH) * .52, lean = op.s === 'open' ? .12 : 0, bob = Math.sin(t * 4) * s * .012;
      g.save(); g.translate(bx, by + bob); g.rotate(op.hitF * .06 * (RND() < .5 ? -1 : 1));
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, s * .02, s * .34, s * .05, 0, 0, 6.3); g.fill();
      g.fillStyle = oc; g.beginPath(); g.moveTo(-s * .2, -s * .3); g.lineTo(s * .2, -s * .3); g.lineTo(s * .23, 0); g.lineTo(-s * .23, 0); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(-s * .2, -s * .32, s * .4, s * .035);
      g.fillStyle = '#c98e68'; g.beginPath(); g.moveTo(-s * .26, -s * .78); g.quadraticCurveTo(0, -s * .86, s * .26, -s * .78); g.lineTo(s * .2, -s * .32); g.lineTo(-s * .2, -s * .32); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -s * .72); g.lineTo(0, -s * .4); g.stroke();
      var hx = lean * s * (op.side || 1), hy = -s * 1.04 + (op.s === 'open' ? s * .05 : 0); g.fillStyle = '#b57c58'; g.fillRect(-s * .055, -s * .94, s * .11, s * .14); g.fillStyle = '#c98e68'; g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.beginPath(); g.ellipse(hx, hy, s * .115, s * .14, 0, 0, 6.3); g.fill(); g.stroke(); g.fillStyle = '#1c130d'; g.beginPath(); g.ellipse(hx, hy - s * .065, s * .12, s * .085, 0, Math.PI, 0); g.fill(); g.fillStyle = '#2a1a12'; g.fillRect(hx - s * .06, hy - s * .005, s * .035, s * .012); g.fillRect(hx + s * .025, hy - s * .005, s * .035, s * .012); g.fillStyle = 'rgba(120,40,40,.55)'; g.fillRect(hx - s * .03, hy + s * .07, s * .06, s * .012);
      if (op.open > 0 || op.gd > 0) { g.strokeStyle = op.perf ? '#fff' : c; g.shadowColor = c; g.shadowBlur = 20; g.lineWidth = 3; g.beginPath(); g.arc(hx, hy, s * .19 + Math.sin(t * 14) * 3, 0, 6.3); g.stroke(); g.shadowBlur = 0; }
      var gl = [{ sd: -1 }, { sd: 1 }]; gl.forEach(function (q) { var isAtk = (op.s === 'tell' || op.s === 'punch') && (op.side === q.sd || (op.side === 0 && q.sd === 1)), gx = q.sd * s * .17, gy = -s * .8, gr2 = s * .085;
        if (op.gd > 0 || op.s === 'open') { gx = q.sd * s * .3; gy = -s * .55; }
        if (isAtk && op.s === 'tell') { gx = q.sd * s * (.32 + u * .1) * (op.side === 0 ? .4 : 1); gy = -s * (.82 - u * .08); gr2 *= 1 + u * .15; }
        if (isAtk && op.s === 'punch') { gx = lerp(q.sd * s * .3 * (op.side === 0 ? .4 : 1), -op.side * s * .05, pu); gy = lerp(-s * .8, -s * .62, pu); gr2 *= 1 + pu * 2.6; }
        glove(gx, gy, gr2, '#3b82f6', isAtk ? (op.s === 'punch' ? '#fff' : '#facc15') : null); });
      g.restore();
      /* aviso de golpe: de dónde viene y hacia dónde esquivar */
      if (op.s === 'tell' && st === 'fight') { var ax = op.side === 0 ? null : CW / 2 - op.side * CW * .28, al = .55 + .45 * Math.sin(t * 22); g.save(); g.globalAlpha = al; g.fillStyle = '#facc15'; g.font = '900 ' + Math.round(clamp(CW * .045, 16, 30)) + 'px Orbitron,sans-serif'; g.textAlign = 'center'; if (ax == null) { g.fillText('◀  ESQUIVA  ▶', CW / 2, CH * .2); } else { g.fillText(op.side < 0 ? 'ESQUIVA ▶' : '◀ ESQUIVA', ax, CH * .2); } g.restore(); }
      g.restore();
      /* mis guantes */
      var pj = me.punch, pk = pj ? (pj.t < pj.T ? pj.t / pj.T : Math.max(0, 1 - (pj.t - pj.T) / (pj.T * 1.2))) : 0, baseY = CH * .98, gs = Math.min(CW, CH) * .11, guardOn = !!(S.keys.s || S.keys.arrowdown || S.keys.guardB);
      [-1, 1].forEach(function (sd) { var x = CW / 2 + sd * CW * (guardOn ? .1 : .2) - cam * CW * .04, y = baseY - (guardOn ? CH * .14 : 0), r2 = gs; if (pj && ((pj.k === 'jab' && sd === 1) || (pj.k === 'hook' && sd === -1))) { var tx = CW / 2 + sx + (pj.k === 'hook' ? -CW * .02 : CW * .01), ty = CH * .64 - Math.min(CW * .9, CH) * .52 * 1.04; x = lerp(x, tx, pk) + (pj.k === 'hook' ? -Math.sin(pk * Math.PI) * CW * .12 : 0); y = lerp(y, ty, pk); r2 = gs * lerp(1, .55, pk); } glove(x, y, r2, c, pj && pk > .8 ? '#fff' : null); });
      /* marcadores */
      function bar(x, w, v, col, name, right) { g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x, 54, w, 10); g.fillStyle = col; var vw = w * clamp(v / 100, 0, 1); g.fillRect(right ? x + w - vw : x, 54, vw, 10); g.fillStyle = 'rgba(255,255,255,.8)'; g.font = '700 11px Inter,sans-serif'; g.textAlign = right ? 'right' : 'left'; g.fillText(name, right ? x + w : x, 48); }
      var bw = Math.min(CW * .38, 260); bar(14, bw, me.hp, c, (o.me.name || 'TÚ').toUpperCase().slice(0, 16)); bar(CW - 14 - bw, bw, op.hp, oc, (o.opp.n || 'RIVAL').toUpperCase().slice(0, 16), true);
      g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(14, 68, bw * .7, 4); g.fillStyle = me.st > 30 ? '#fbbf24' : '#fb7185'; g.fillRect(14, 68, bw * .7 * me.st / 100, 4);
      if (red > 0) { var vg = g.createRadialGradient(CW / 2, CH / 2, CH * .2, CW / 2, CH / 2, CW * .75); vg.addColorStop(0, 'rgba(244,63,94,0)'); vg.addColorStop(1, 'rgba(244,63,94,' + red * .55 + ')'); g.fillStyle = vg; g.fillRect(0, 0, CW, CH); }
      if (msgT > 0) { msgT -= dt; g.globalAlpha = clamp(msgT * 2, 0, 1); g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = c; g.shadowBlur = 24; g.font = '900 ' + Math.round(clamp(CW * .06, 22, 46)) + 'px Orbitron,sans-serif'; g.fillText(msg, CW / 2, CH * .3); g.shadowBlur = 0; g.globalAlpha = 1; }
      if (st === 'fight' && rd === 0 && rt < 6) { g.textAlign = 'center'; g.font = '600 ' + (CW < 700 ? 12 : 14) + 'px Inter,sans-serif'; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillText('Cuando brille su guante, esquiva al lado contrario. Tras esquivar, golpea: hace más daño.', CW / 2, CH * .27); }
      pops = pops.filter(function (q) { return q.a > 0; }); pops.forEach(function (q) { q.a -= dt * 1.5; q.y -= dt * .07; g.globalAlpha = clamp(q.a * 1.5, 0, 1); g.fillStyle = q.c; g.shadowColor = q.c; g.shadowBlur = 14; g.font = '900 ' + Math.round(clamp(CW * .045, 18, 34)) + 'px Orbitron,sans-serif'; g.textAlign = 'center'; g.fillText(q.tx, CW * q.x, CH * q.y + 40); g.shadowBlur = 0; g.globalAlpha = 1; });
    }
    hud(); raf = requestAnimationFrame(frame);
  }

  window.KGP = {
    stop: stop,
    state: function () { return G; },   /* solo lectura, para pruebas */
    play: function (o, done) { stop(); var sp = o.sport; if (sp === 'running') playRace(o, done); else if (sp === 'tenis') playTennis(o, done); else if (sp === 'boxeo') playBox(o, done); else playTeam(o, done); }
  };
})();
