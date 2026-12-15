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
    baloncesto: { W: 940, H: 520, spd: 174, range: 340, form: [[.3, .5], [.52, .22], [.52, .78]], T: 88, n: 3 }
  };
  /* ───── G1 · fútbol: tácticas, nombres, saques y cansancio ─────
     u = posición a lo largo del campo vista por cada equipo (0 = su portería, 1 = la rival). */
  var TAC = {
    bal: { def: [.12, .28, .28, .45], up: 1, back: 60, press: 0, n: 'EQUILIBRADO' },
    low: { def: [.08, .2, .2, .34], up: .8, back: 150, press: 0, n: 'DEFENSIVO' },
    off: { def: [.2, .38, .38, .56], up: 1.25, back: 40, press: 0, n: 'OFENSIVO' },
    press: { def: [.24, .44, .44, .62], up: 1.2, back: 50, press: 1, n: 'PRESIÓN' }
  };
  var SKN = { fire: 'LLAMAS', curve: 'EFECTO', robo: 'ROBO', control: 'CONTROL', save: 'PARADA' };
  function ux(S, t, u) { return (t ? 1 - u : u) * S.cf.W; }
  function uOf(S, t, x) { return t ? 1 - x / S.cf.W : x / S.cf.W; }
  function seedRnd(str) { var h = 2166136261; str = String(str || 'k'); for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
  function shortN(n) { n = String(n || ''); var p = n.trim().split(/\s+/); return p.length > 1 ? p.slice(1).join(' ') : n; }
  function live(S, t) { return S.ps.filter(function (q) { return q.t === t && !q.out; }); }
  function iqOf(S, t) { var o = S.o; return clamp(t ? (o.opp.iq != null ? o.opp.iq : .5) : (o.me.iq != null ? o.me.iq : .55), .05, .98); }
  function comment(S, txt, ms) { S.com = { txt: txt, t: (ms || 1700) / 1000 }; }

  /* ───────── estructura común: marcador + lienzo a pantalla completa + controles ───────── */
  function mount(o, kind) {
    var c = KG.sports[o.sport].c, host = o.host, ctl = '', sp0 = o.sport;
    if (kind === 'team') ctl = '<div class="pt-ctl">' + (sp0 === 'futbol' || sp0 === 'baloncesto' ? '<button type="button" class="pt-b s" id="pt-spr"><i class="pt-en"></i><b>SPRINT</b><small>MAYÚS</small></button>' : '') + '<button type="button" class="pt-b a" id="pt-pass"><b>PASE</b><small>ESPACIO</small></button><button type="button" class="pt-b b" id="pt-shoot"><b>' + (sp0 === 'futbol' ? 'TIRO' : 'LANZAR') + '</b><small>ENTER</small></button></div>';
    if (kind === 'race') ctl = '<div class="pt-ctl race"><button type="button" class="pt-b l" id="pt-l"><b>◀</b><small>IZQ · A</small></button><button type="button" class="pt-b r" id="pt-r"><b>▶</b><small>DER · L</small></button></div>';
    if (kind === 'box') ctl = '<div class="pt-ctl box"><button type="button" class="pt-b l" data-a="dl"><b>◀</b><small>ESQUIVA · A</small></button><button type="button" class="pt-b g" data-a="guard"><b>GUARDIA</b><small>S</small></button><button type="button" class="pt-b r" data-a="dr"><b>▶</b><small>ESQUIVA · D</small></button><button type="button" class="pt-b a" data-a="jab"><b>JAB</b><small>J</small></button><button type="button" class="pt-b b" data-a="hook"><b>GANCHO</b><small>K</small></button></div>';
    if (kind === 'tennis') ctl = '<div class="pt-ctl ten"><button type="button" class="pt-b l" id="pt-l"><b>◀</b></button><button type="button" class="pt-b w" id="pt-pass"><b>GOLPEAR</b><small>ESPACIO</small></button><button type="button" class="pt-b r" id="pt-r"><b>▶</b></button></div>';
    host.innerHTML = '<div class="pt pt-' + kind + '"><div class="pt-hd"><div class="cr-bd"><div class="cr-tm me"><span>' + KG.esc(o.me.name) + '</span><b id="pt-a">0</b></div><div class="cr-mid"><small class="kg-mono" id="pt-clk"></small>' + (kind === 'team' ? '<small class="kg-mono pt-tac" id="pt-tac"></small>' : '') + '</div><div class="cr-tm"><b id="pt-b">0</b><span>' + KG.esc(o.opp.n) + '</span></div></div><button type="button" class="pt-x" id="pt-x" aria-label="Salir del partido">✕</button></div><div class="pt-cv"><canvas></canvas>' + ctl + '<div class="pt-q" id="pt-q" hidden><div><b>¿Abandonar el partido?</b><p>Contará como derrota por ' + (sp0 === 'baloncesto' ? '0–10' : '0–3') + '.</p><div><button type="button" class="kg-btn" id="pt-qn">Seguir jugando</button><button type="button" class="kg-btn pri" id="pt-qy">Abandonar</button></div></div></div></div></div>';
    document.documentElement.classList.add('pt-lock');
    var cv = KG.$('canvas', host), g = cv.getContext('2d'), cf = Object.assign({}, CFG[o.sport] || { W: 1000, H: 520 }), area = KG.$('.pt-cv', host); if (window.__KT) cf.T = window.__KT; if (o.T) cf.T = o.T;
    var S = { o: o, cv: cv, g: g, cf: cf, c: c, rgb: KG.sports[o.sport].rgb, oc: OPPC[o.sport], gf: 0, ga: 0, shots: 0, own: 0, tt: 0, mode: 'intro', t: 0, pause: false, iv: { x: 0, y: 0 }, keys: {}, joy: null, W: cf.W, H: cf.H, DPR: 1, off: null, acts: {}, kind: kind, hold: false };
    function size() {
      var w = area.clientWidth || 800, h = area.clientHeight || 500, portrait = w < h * 1.1, z = 1, sc;
      if (kind === 'team') { if (portrait) { sc = w / S.W; z = Math.max(1.7, Math.min(2.6, .82 * h / (S.H * sc))); } else { sc = Math.min(w / S.W, h / S.H); } } else { sc = Math.min(w / S.W, h / S.H); }
      var cw = (kind === 'team' && portrait) || kind !== 'team' ? w : Math.round(S.W * sc), ch = (kind === 'team' && portrait) ? h : kind !== 'team' ? h : Math.round(S.H * sc);
      cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
      var ctlEl = kind === 'team' ? host.querySelector('.pt-ctl') : null; if (ctlEl) ctlEl.style.right = !portrait && w - cw > 40 ? Math.round((w - cw) / 2 + 14) + 'px' : ''; S.DPR = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(cw * S.DPR); cv.height = Math.round(ch * S.DPR); S.sc = sc; S.zoom = z; S.cw = cw; S.ch = ch; S.aw = w; S.ah = h; S.portrait = portrait; S.vh = ch / sc / z; S.vw = cw / sc / z; S.bg = null; S.cx = null;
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
    function up(e) { if (S.joy && e.pointerId === S.joy.id) S.joy = null; if (S.onUp) S.onUp(pt(e), e); } area.addEventListener('pointerup', up); area.addEventListener('pointercancel', up); area.addEventListener('lostpointercapture', function (e) { if (S.joy && e.pointerId === S.joy.id) S.joy = null; });
    [['#pt-pass', 'pass'], ['#pt-shoot', 'shoot'], ['#pt-l', 'tapL'], ['#pt-r', 'tapR']].forEach(function (a) {
      var b = KG.$(a[0], host); if (!b) return; var key = a[1];
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (kind === 'tennis' && (a[0] === '#pt-l' || a[0] === '#pt-r')) { S.keys[a[0] === '#pt-l' ? 'arrowleft' : 'arrowright'] = 1; return; } if (kind === 'tennis' && a[1] === 'pass') key = 'swing'; S.acts[key] = 1; b.classList.add('dn'); });
      var rel = function () { b.classList.remove('dn'); if (kind === 'tennis') { if (a[0] === '#pt-l') S.keys.arrowleft = 0; if (a[0] === '#pt-r') S.keys.arrowright = 0; } };
      b.addEventListener('pointerup', rel); b.addEventListener('pointerleave', rel); b.addEventListener('pointercancel', rel);
    });
    KG.$$('[data-a]', host).forEach(function (b) { var a = b.dataset.a; b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (a === 'guard') S.keys.guardB = 1; else S.acts[a] = 1; b.classList.add('dn'); }); var rl = function () { b.classList.remove('dn'); if (a === 'guard') S.keys.guardB = 0; }; b.addEventListener('pointerup', rl); b.addEventListener('pointerleave', rl); b.addEventListener('pointercancel', rl); });
    var spb = KG.$('#pt-spr', host); if (spb) { var spOn = function (e) { e.preventDefault(); e.stopPropagation(); S.keys.sprintB = 1; spb.classList.add('dn'); }, spOff = function () { S.keys.sprintB = 0; spb.classList.remove('dn'); }; spb.addEventListener('pointerdown', spOn); spb.addEventListener('pointerup', spOff); spb.addEventListener('pointerleave', spOff); spb.addEventListener('pointercancel', spOff); }
    var q = KG.$('#pt-q', host); KG.$('#pt-x', host).addEventListener('click', function () { S.hold = true; q.hidden = false; });
    KG.$('#pt-qn', host).addEventListener('click', function () { q.hidden = true; S.hold = false; });
    KG.$('#pt-qy', host).addEventListener('click', function () { var d = S.done; stop(); if (d) d({ gf: 0, ga: sp0 === 'baloncesto' ? 10 : 3, shots: S.shots || 0, poss: 40, quit: true }); });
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
      var sA = 'VALORACIÓN ' + Math.round(o.me.r) + (S.fut || S.bas ? ' · ' + tacN(S, 0) : ''), sB = 'VALORACIÓN ' + Math.round(o.opp.r) + (S.fut || S.bas ? ' · ' + tacN(S, 1) : '');
      if (pr) { panel(W * .06, W * .88, c, o.me.name, sA, -1, H * .34, H * .13, W * .075, W * .042); panel(W * .06, W * .88, S.oc, o.opp.n, sB, 1, H * .6, H * .13, W * .075, W * .042); } else { panel(W * .05, W * .38, c, o.me.name, sA, -1, py, ph, H * .052, H * .03); panel(W * .57, W * .38, S.oc, o.opp.n, sB, 1, py, ph, H * .052, H * .03); }
      var vs = Math.max(0, Math.min(1, (t - 1.35) / .25)); g.save(); g.translate(W / 2, pr ? H * .47 : py); g.scale(.3 + vs * 1.1 - Math.max(0, vs - 1) * .1, .3 + vs * 1.1); g.globalAlpha = vs; g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 20; g.font = '900 ' + Math.round(H * .09) + 'px Orbitron,Inter,sans-serif'; g.fillText('VS', 0, 0); g.restore();
    }
    if (t > 2.2) { var n = 3 - Math.floor((t - 2.2) / .5), f = ((t - 2.2) % .5) / .5; g.save(); g.globalAlpha = 1 - f * .6; g.fillStyle = '#fff'; g.shadowColor = c; g.shadowBlur = 40; g.font = '900 ' + Math.round(H * (.2 + .1 * (1 - f))) + 'px Orbitron,Inter,sans-serif'; g.fillText(n > 0 ? n : '¡YA!', W / 2, pr ? H * .84 : H * .76); g.restore(); if (n !== S.lastN) { S.lastN = n; KG.beep(n > 0 ? 440 : 880, .12, 'square', .06); } }
  }

  /* ───────── fútbol y baloncesto: partido jugable desde arriba ───────── */
  function team(S) {
    var cf = S.cf, ps = [], t, i; for (t = 0; t < 2; t++) for (i = 0; i < cf.form.length; i++) { var f = cf.form[i]; ps.push({ t: t, i: i, bx: (t ? 1 - f[0] : f[0]) * cf.W, by: f[1] * cf.H, x: 0, y: 0, vx: 0, vy: 0, fx: t ? -1 : 1, fy: 0, stun: 0, run: 0, en: 1, nm: '', sk: null, yc: 0, st: { g: 0, sh: 0, stl: 0, pas: 0, fo: 0, fg: 0, reb: 0, as: 0, blk: 0 } }); }
    S.shotCd = [10, 10]; S.tcd = [0, 0]; S.tcdMax = [1, 1]; S.ac = [S.acts, S.racts || {}]; S.inp = [{ x: 0, y: 0 }, { x: 0, y: 0 }]; S.actT = [null, null]; S.aiT = [.6, .6]; S.ps = ps; S.ball = { x: cf.W / 2, y: cf.H / 2, vx: 0, vy: 0, owner: null, target: null, noPick: null, noT: 0 };
    S.fut = S.o.sport === 'futbol'; S.wonT = [-99, -99]; S.gkSv = [0, 0]; S.contra = 0; S.hg = 0; S.shotsOpp = 0; S.dom = 0; S.domT = 12; S.esc = 0; S.hd = 0; S.corners = [0, 0]; S.aiSpr = [0, 0]; S.passTo = [null, null];
    S.tac = [S.o.tac || 'bal', S.o.otac || 'bal'];
    S.bas = S.o.sport === 'baloncesto'; if (S.bas) { S.q = 0; S.qEnd = null; S.pc = POSS; S.pcT = null; S.aiDrv = [0, 0]; S.aiLane = [1, -1]; S.aiPc = [0, 0]; S.rebs = [0, 0]; S.blks = [0, 0]; S.conv = [0, 0]; S.viol = [0, 0]; S.par = { t: -1, n: 0 }; S.rebT = null; }
    if (S.fut || S.bas) names(S);
  }
  /* nombres y roles: cada habilidad la tiene UN jugador concreto (se ve encima de él); el resto, nombres generados */
  function names(S) {
    var o = S.o, rs = [o.me.roster || [], o.opp.roster || []];
    S.gkN = ['', ''];
    [0, 1].forEach(function (t) {
      var mine = S.ps.filter(function (q) { return q.t === t; }), rnd = seedRnd((t ? o.opp.n : o.me.name) + '·' + t), used = {};
      rs[t].forEach(function (r) { if (r.gk) { S.gkN[t] = r.name; return; } var q = mine[r.i]; if (q && !q.nm) { q.nm = r.name; q.sk = r.sk || null; } });
      mine.forEach(function (q) { var k = 0; while (!q.nm || used[q.nm]) { q.nm = KG.person(rnd).full; if (++k > 9) break; } used[q.nm] = 1; });
      if (S.bas) return; var k2 = 0; while (!S.gkN[t] || used[S.gkN[t]]) { S.gkN[t] = KG.person(rnd).full; if (++k2 > 9) break; }
    });
    if (S.bas) { S.gkN = null; return; }
    S.gkSk = (o.me.roster || []).some(function (r) { return r.gk && r.sk === 'save'; });
    /* G1c · los porteros son jugadores de verdad: reciben pases, se mueven solo dentro de su área y se les puede quitar el balón */
    S.keep = [0, 1].map(function (t) { return { gk: true, t: t, i: 0, x: t ? S.cf.W - 34 : 34, y: S.cf.H / 2, vx: 0, vy: 0, fx: t ? -1 : 1, fy: 0, stun: 0, dash: 0, run: 0, en: 1, yc: 0, nm: S.gkN[t], sk: null, st: { g: 0, sh: 0, stl: 0, pas: 0, fo: 0, fg: 0, reb: 0, as: 0, blk: 0 } }; });
    S.ref = { ref: true, x: S.cf.W / 2, y: S.cf.H / 2 - 110, vx: 0, vy: 0, fx: 0, fy: 1, run: 0, sig: 0, sigT: 0 };
  }
  /* ───── SAQUES (fútbol): los jugadores se recolocan andando y luego se pita.
     'kick' = saque de centro (inicio, segunda parte, tras gol) · 'gk' = saque de puerta tras un tiro fallado (3 s) ───── */
  function restart(S, poss, kind, msg) {
    if (S.bas) { restartB(S, poss, kind === 'kick' ? 'base' : 'side', msg === false ? '' : msg); return; } if (!S.fut) { reset(S, poss); return; }
    var cf = S.cf, b = S.ball, tg = [], ps = S.ps;
    ps.forEach(function (q) { q.stun = 0; q.dash = 0; q.tackled = false; });
    ps.forEach(function (q, ix) {
      var t = q.t, dir = t ? -1 : 1, x, y = q.by, u;
      if (kind === 'kick') {
        if (t === poss) { u = [.14, .3, .44, .5][q.i]; x = ux(S, t, u); if (q.i === 3) { x = cf.W / 2 - dir * 14; y = cf.H / 2; } if (q.i === 2) { y = cf.H / 2 + 58; x = cf.W / 2 - dir * 46; } }
        else { u = [.12, .3, .3, .42][q.i]; x = ux(S, t, u); }
      } else {
        if (t === poss) { u = [.09, .3, .3, .45][q.i]; x = ux(S, t, u); if (q.i === 0) y = cf.H / 2 + (Math.random() < .5 ? -90 : 90); }
        else { u = [.3, .5, .5, .62][q.i]; x = ux(S, t, u); }
      }
      tg[ix] = q.out ? null : [x, y];
    });
    var kick = live(S, poss).filter(function (q) { return q.i === (kind === 'kick' ? 3 : 0); })[0] || live(S, poss)[0];
    if (kind === 'gk' && S.keep) { kick = S.keep[poss]; kick.stun = 0; kick.vx = kick.vy = 0; refSig(S, 'point', 1.4); }   /* G1c · saca el portero */
    b.z = b.vz = 0; b.owner = kick; b.vx = b.vy = 0; b.target = null; S.actT = [null, null]; S.act = null; S.hist = []; S.aiT = [.6, .6];
    S.setup = { t: 0, tg: tg, kind: kind, poss: poss, max: kind === 'kick' ? (S.aftGoal ? 3.4 : 2.2) : 3, sp: kind === 'kick' && S.aftGoal ? 1.75 : 1.15, min: kind === 'kick' ? 1 : 3 };
    S.restartPoss = poss; S.aftGoal = 0;
    if (msg !== false) comment(S, kind === 'kick' ? 'Saca ' + (poss ? S.o.opp.n : S.o.me.name) + ' de centro' : 'Saque de puerta de ' + shortN(S.gkN[poss]), 2400);
  }
  function snapSetup(S) { var U = S.setup; if (!U) return; S.ps.forEach(function (q, ix) { var g0 = U.tg[ix]; if (g0) { q.x = g0[0]; q.y = g0[1]; } }); U.t = U.max - .9; }
  function stepSetup(S, dt) {
    var U = S.setup, cf = S.cf, b = S.ball, all = true; U.t += dt;
    S.ps.forEach(function (q, ix) { var g0 = U.tg[ix]; if (!g0) return; moveTo(q, g0[0], g0[1], cf.spd * (U.sp || 1.15), dt); q.x += q.vx * dt; q.y += q.vy * dt; q.run = (q.run || 0) + Math.hypot(q.vx, q.vy) * dt * .09; if (Math.hypot(q.vx, q.vy) > 20) { var vv = Math.hypot(q.vx, q.vy); q.fx = q.vx / vv; q.fy = q.vy / vv; } if (Math.hypot(g0[0] - q.x, g0[1] - q.y) > 7) all = false; q.en = Math.min(1, (q.en || 0) + dt * .2); });
    if (b.owner && b.owner.gk) { var kO = b.owner; moveTo(kO, ux(S, kO.t, .075), cf.H / 2, 120, dt); kO.x += kO.vx * dt; kO.y += kO.vy * dt; kO.run += Math.hypot(kO.vx, kO.vy) * dt * .09; kO.fx = kO.t ? -1 : 1; kO.fy = 0; }
    if (b.owner) { b.x = b.owner.x + b.owner.fx * 13; b.y = b.owner.y + b.owner.fy * 13; }
    if ((all && U.t >= U.min) || U.t >= U.max) {
      S.ps.forEach(function (q, ix) { var g0 = U.tg[ix]; if (g0) { q.x = g0[0]; q.y = g0[1]; } q.vx = q.vy = 0; var d = q.t ? -1 : 1; q.fx = d; q.fy = 0; });
      if (b.owner) { b.owner.fx = U.poss ? -1 : 1; b.x = b.owner.x + b.owner.fx * 13; b.y = b.owner.y; }
      if (U.kind === 'kick') refSig(S, 'whistle', .8); S.actT[U.poss] = b.owner; S.setup = null; S.freeze = .35; if (U.kind === 'kick') KG.crowd.whistle(1); KG.beep(520, .05, 'triangle', .03);
    }
  }
  function reset(S, poss) {
    var cf = S.cf; S.ps.forEach(function (p) { p.x = p.bx; p.y = p.by; p.vx = p.vy = 0; p.stun = 0; }); var mine = S.ps.filter(function (p) { return p.t === poss; }), pick = mine[mine.length - 1], dir = poss ? -1 : 1;
    pick.x = cf.W / 2 - dir * 36; pick.y = cf.H / 2; S.ball.owner = pick; S.ball.vx = S.ball.vy = 0; S.ball.target = null; S.freeze = .9; S.aiT = [.6, .6]; S.hist = []; S.act = null; S.actT = [null, null]; S.ps.forEach(function (q) { q.dash = 0; q.tackled = false; });
  }
  /* textura del campo (líneas y franjas); se pinta en perspectiva por tiras en drawGround */
  function bgTeam(S, k) {
    var cf = S.cf, sp = S.o.sport, cv = document.createElement('canvas'), g, i; cv.width = Math.round(cf.W * k); cv.height = Math.round(cf.H * k); g = cv.getContext('2d'); g.scale(k, k);
    var m = 18;
    /* (el césped del fútbol se dibuja en pitch) */
    {
      g.fillStyle = '#a86726'; g.fillRect(0, 0, cf.W, cf.H);
      for (i = 0; i < 40; i++) { g.fillStyle = i % 2 ? 'rgba(255,220,170,.05)' : 'rgba(80,40,10,.07)'; g.fillRect(0, i * cf.H / 40, cf.W, cf.H / 40 + .5); }
      for (i = 0; i < 26; i++) { g.strokeStyle = 'rgba(60,30,8,.12)'; g.lineWidth = 1; g.beginPath(); var yy = (i + .5) * cf.H / 26, ox = (i % 3) * 130; for (var x0 = -ox; x0 < cf.W; x0 += 390) { g.moveTo(x0, yy - cf.H / 52); g.lineTo(x0, yy + cf.H / 52); } g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; g.strokeRect(m, m, cf.W - 2 * m, cf.H - 2 * m); g.beginPath(); g.moveTo(cf.W / 2, m); g.lineTo(cf.W / 2, cf.H - m); g.stroke(); g.beginPath(); g.arc(cf.W / 2, cf.H / 2, 62, 0, 6.3); g.stroke();
      g.save(); g.globalAlpha = .16; g.fillStyle = S.c; g.beginPath(); g.arc(cf.W / 2, cf.H / 2, 62, 0, 6.3); g.fill(); g.restore();
      [0, 1].forEach(function (s0) { var hx = s0 ? cf.W - HX : HX, d = s0 ? -1 : 1; g.fillStyle = s0 ? 'rgba(' + S.rgb + ',.22)' : 'rgba(255,90,30,.2)'; g.fillRect(s0 ? cf.W - m - 190 : m, cf.H / 2 - 80, 190, 160); g.strokeRect(s0 ? cf.W - m - 190 : m, cf.H / 2 - 80, 190, 160); g.beginPath(); g.arc(hx, cf.H / 2, 235, d > 0 ? -1.12 : Math.PI - 1.12, d > 0 ? 1.12 : Math.PI + 1.12); g.stroke(); g.beginPath(); g.arc(s0 ? cf.W - m - 190 : m + 190, cf.H / 2, 60, 0, 6.3); g.stroke(); });
    }
    return cv;
  }
  function inRange(S, p) { return inRangeT(S, p, 0); }
  function moveTo(p, tx, ty, sp, dt) { var dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), k = clamp(10 * dt, 0, 1); if (d < 4) { p.vx *= 1 - k; p.vy *= 1 - k; } else { var s = sp * clamp(d / 70, .3, 1); p.vx += (dx / d * s - p.vx) * k; p.vy += (dy / d * s - p.vy) * k; } }
  var BG = 620;   /* gravedad del balón en el partido (px/s²) */
  function pass(S, from, tgt, safe) { var b = S.ball, dx = tgt.x - from.x, dy = tgt.y - from.y, d = Math.hypot(dx, dy) || 1, sp = S.bas ? 500 : 560; b.owner = null; b.vx = dx / d * sp; b.vy = dy / d * sp; b.target = tgt; b.noPick = from; b.noT = .22; S.passT = .6; b.lastFrom = from; KG.beep(300, .05, 'triangle', .05);
    /* G1c · fútbol: el balón sale rápido; los pases largos van por el aire, caen con gravedad y botan */
    if (S.fut) { b.vx *= 1.1; b.vy *= 1.1; b.z = 1; var tf = -Math.log(Math.max(.2, 1 - d * 1.278 / (sp * 1.1))) / 1.278; b.vz = d > 230 ? Math.min(250, BG * tf * .42) : d > 130 ? 45 : 0; }
    /* la IA de poco nivel a veces la pasa mal */
    if ((S.fut || (S.bas && !safe)) && ctlOf(S, from.t) === 'ai' && Math.random() < (1 - iqOf(S, from.t)) * (S.bas ? .1 : .22)) { var an = Math.atan2(dy, dx) + (Math.random() < .5 ? -1 : 1) * (.28 + Math.random() * .25); b.vx = Math.cos(an) * sp; b.vy = Math.sin(an) * sp; b.target = null; } }
  /* ───── CONTROLADORES · un solo motor de partido. Cada equipo lo mueve un controlador: 'local' (tú, con el dedo o el teclado),
     'ai' (la máquina) o 'remote' (un amigo por red, bloque G6). Los tres pulsan LOS MISMOS botones: mover, PASE/CAMBIAR y
     TIRO/ENTRADA, con las mismas reglas (velocidad, entradas, robos, tiros). Así el Modo carrera y el partido online son el
     mismo juego: solo cambia quién está detrás de cada equipo. ───── */
  function ctlOf(S, t) { return ((S.o.ctl || ['local', 'ai'])[t]) || 'ai'; }
  function goalX(S, t) { return t ? (S.o.sport === 'baloncesto' ? HX : 18) : (S.o.sport === 'baloncesto' ? S.cf.W - HX : S.cf.W - 18); }
  function inRangeT(S, p, t) { return Math.hypot(goalX(S, t) - p.x, S.cf.H / 2 - p.y) <= S.cf.range; }
  function nearest(list, x, y) { var best = null, bd = 1e9; list.forEach(function (q) { var d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = q; } }); return { q: best, d: bd }; }
  /* tú: teclado o joystick táctil (movimiento 360° suavizado) */
  function localInput(S, t, dt) {
    var kx = (S.keys.arrowright || S.keys.d ? 1 : 0) - (S.keys.arrowleft || S.keys.a || S.keys.q ? 1 : 0), ky = (S.keys.arrowdown || S.keys.s ? 1 : 0) - (S.keys.arrowup || S.keys.w || S.keys.z ? 1 : 0), ix = kx, iy = ky;
    if (S.joy) { var jx = S.joy.x - S.joy.ox, jy = S.joy.y - S.joy.oy, jd = Math.hypot(jx, jy), mx = 52; if (jd > 5) { ix = jx / Math.max(jd, mx * .5); iy = jy / Math.max(jd, mx * .5); var l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; } if (jd > mx) { S.joy.ox += jx / jd * (jd - mx); S.joy.oy += jy / jd * (jd - mx); } } }
    var il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
    S.sd = S.sd || { x: 0, y: 0 }; var sk2 = clamp((S.joy ? 18 : 12) * dt, 0, 1); S.sd.x += (ix - S.sd.x) * sk2; S.sd.y += (iy - S.sd.y) * sk2;
    if (il < .05 && Math.hypot(S.sd.x, S.sd.y) < .08) { S.sd.x = S.sd.y = 0; }
    ix = S.sd.x; iy = S.sd.y; il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; } S.iv = { x: ix, y: iy }; S.inp[t] = { x: ix, y: iy };
    /* jugador activo: el que lleva el balón o el más cercano (con histéresis para que no salte sin parar) */
    var b = S.ball, mine = live(S, t);
    if (b.owner && b.owner.t === t) S.actT[t] = b.owner;
    else { var ref = b.target && b.target.t === t ? b.target : b.rb ? freeB(S) : b, nb = nearest(mine, ref.x, ref.y), A = S.actT[t]; if (A && (A.gk || A.out)) A = S.actT[t] = null; if (!A || !S.actHold || S.actHold <= 0) { if (!A || A !== nb.q && Math.hypot(A.x - ref.x, A.y - ref.y) > nb.d + 30) { S.actT[t] = nb.q; S.actHold = .3; } } else S.actHold -= dt; }
  }
  /* un amigo por red (G6): su móvil manda el mismo tipo de entrada; aquí solo se lee */
  function remoteInput(S, t) {
    var r = S.rin || { x: 0, y: 0 }; S.inp[t] = { x: clamp(r.x, -1, 1), y: clamp(r.y, -1, 1) };
    var b = S.ball, mine = S.ps.filter(function (q) { return q.t === t; }); if (S.actT[t] && (S.actT[t].gk || S.actT[t].out)) S.actT[t] = null; if (b.owner && b.owner.t === t) S.actT[t] = b.owner; else if (r.pick != null && mine[r.pick] && !mine[r.pick].out) S.actT[t] = mine[r.pick]; else if (!S.actT[t]) S.actT[t] = nearest(live(S, t), b.x, b.y).q;
  }
  /* la máquina: decide como un jugador más y pulsa los mismos botones */
  function isBehind(car, A) { var dx = A.x - car.x, dy = A.y - car.y, d = Math.hypot(dx, dy) || 1; return (dx * (car.fx || 0) + dy * (car.fy || 0)) / d < -.35; }
  function laneClear(a, m, foes, r) { var dx = m.x - a.x, dy = m.y - a.y, L2 = dx * dx + dy * dy || 1; return !foes.some(function (f) { var u = ((f.x - a.x) * dx + (f.y - a.y) * dy) / L2; if (u < .05 || u > .95) return false; return Math.hypot(a.x + dx * u - f.x, a.y + dy * u - f.y) < r; }); }
  /* IA de fútbol (G1): su nivel (iq) sale del equipo, la tabla y la ronda. Más nivel = decide antes, busca el pase al
     hueco, espera a tener ángulo para tirar, defiende entre el balón y su portería y no entra por detrás. */
  function aiFut(S, t, dt) {
    var o = S.o, cf = S.cf, b = S.ball, dir = t ? -1 : 1, gx = goalX(S, t), mine = live(S, t), foes = live(S, 1 - t), ac = S.ac[t], iq = iqOf(S, t), A, inp = { x: 0, y: 0 };
    var att = t ? o.opp.att : o.me.att, def = t ? o.opp.def : o.me.def, oAtt = t ? o.me.att : o.opp.att, oDef = t ? o.me.def : o.opp.def;
    S.aiT[t] -= dt; var tick = S.aiT[t] <= 0; if (tick) S.aiT[t] = .42 - .22 * iq + Math.random() * .08;
    S.aiSpr[t] = 0;
    if (b.owner && b.owner.t === t && b.owner.gk) {
      /* G1c · su portero con el balón: lo juega en corto al que esté solo; si le aprietan y no hay pase, despeja */
      A = b.owner; S.gkHold = (S.gkHold || 0) + dt; var prs = foes.some(function (f) { return Math.hypot(f.x - A.x, f.y - A.y) < 95; }), bg = null, bgs = -1e9;
      if (tick && (S.gkHold > .5 || prs)) { mine.forEach(function (m) { var fr = nearest(foes, m.x, m.y).d; if (fr < 50 || !laneClear(A, m, foes, 24)) return; var v = Math.min(fr, 160) + (m.x - A.x) * dir * .15; if (v > bgs) { bgs = v; bg = m; } }); if (bg) { S.passTo[t] = bg; ac.pass = 1; } else if (prs || S.gkHold > 2) ac.shoot = 1; }
      S.actT[t] = A; S.inp[t] = { x: 0, y: 0 }; return;
    }
    S.gkHold = 0;
    if (b.owner && b.owner.t === t) {
      A = b.owner; var q = A, tgy = cf.H / 2 + Math.sin(S.t * 1.1 + q.i) * cf.H * .16, rx = 0, ry = 0, rad = 90 + 50 * iq;
      foes.forEach(function (f) { var d = Math.hypot(f.x - q.x, f.y - q.y); if (d < rad && d > 0) { rx += (q.x - f.x) / d * (rad - d); ry += (q.y - f.y) / d * (rad - d); } });
      var vx = gx - dir * 30 - q.x, vy = tgy - q.y, vl = Math.hypot(vx, vy) || 1; vx = vx / vl * 100 + rx * (.8 + 1.2 * iq); vy = vy / vl * 100 + ry * (.8 + 1.2 * iq); var ll = Math.hypot(vx, vy) || 1; inp = { x: vx / ll, y: vy / ll };
      var blocked = foes.some(function (f) { var ax = (f.x - q.x) * dir; return ax > 0 && ax < 140 && Math.abs(f.y - q.y) < 70; });
      if (!blocked && q.en > .35 && Math.random() < .3 + iq) S.aiSpr[t] = 1;
      if (tick) {
        var d1 = Math.hypot(q.x - gx, q.y - cf.H / 2), cen = 1 - Math.abs(q.y - cf.H / 2) / (cf.H / 2), close = foes.some(function (f) { return Math.hypot(f.x - q.x, f.y - q.y) < 50; }), near = foes.some(function (f) { return Math.hypot(f.x - q.x, f.y - q.y) < 85; });
        var qual = (1 - d1 / cf.range) * .7 + cen * .3, thr = .3 - .14 * iq;   /* el listo aprovecha antes las ocasiones buenas; el torpe tira a veces desde cualquier sitio */
        if (d1 <= cf.range * .9 && S.shotCd[t] <= 0 && (qual > thr || (close && qual > thr * .6) || Math.random() < (1 - iq) * .12) && Math.random() < clamp((.4 + .45 * iq) * att / oDef, .25, .92)) { ac.shoot = 1; S.shotCd[t] = 6 - 1.5 * iq; }
        else {
          var best = null, bs = -1; mine.forEach(function (m) { if (m === q) return; var adv = (m.x - q.x) * dir, free = !foes.some(function (f) { return Math.hypot(f.x - m.x, f.y - m.y) < 55; }); if (!free || !laneClear(q, m, foes, 26)) return; var sc = Math.max(0, adv) * .01 + (inRangeT(S, m, t) ? .8 : 0) + (adv > 40 ? .5 : 0); if (sc > bs) { bs = sc; best = m; } });
          if (best && (near ? Math.random() < .45 + .45 * iq : (bs > .9 && Math.random() < .3 * iq))) { S.passTo[t] = best; ac.pass = 1; }
          else if (close && uOf(S, t, q.x) < .42 && S.keep && laneClear(q, S.keep[t], foes, 30) && Math.random() < .3 + .3 * iq) { S.passTo[t] = S.keep[t]; ac.pass = 1; }   /* sin salida: atrás, al portero */
          else if (close && Math.random() < .3) ac.pass = 1;
        }
      }
    } else if (b.owner) {
      var car = b.owner, nb = nearest(mine, car.x, car.y); A = nb.q;
      var lead = .2 + .25 * iq, tx = car.x + car.vx * lead - dir * (8 + 22 * iq), ty = car.y + car.vy * lead + (cf.H / 2 - car.y) * .12 * iq, dx = tx - A.x, dy = ty - A.y, dd = Math.hypot(dx, dy) || 1, mg = clamp(dd / 40, .3, 1); inp = { x: dx / dd * mg, y: dy / dd * mg };
      if (nb.d > 40 && nb.d < 230 && A.en > .25) S.aiSpr[t] = 1;
      if (tick && nb.d < 44 && S.tcd[t] <= 0 && !A.dash) { var pT = clamp((.28 + .32 * iq) * def / oAtt, .15, .7); if (isBehind(car, A) && Math.random() < iq * .85) pT = 0; if (Math.random() < pT) ac.shoot = 1; }
    } else {
      var rb = b.target && b.target.t === t ? b.target : null; A = rb || nearest(mine, b.x, b.y).q;
      var dx2 = b.x + b.vx * .25 - A.x, dy2 = b.y + b.vy * .25 - A.y, d2 = Math.hypot(dx2, dy2) || 1; inp = rb ? { x: 0, y: 0 } : { x: dx2 / d2, y: dy2 / d2 }; if (!rb && d2 > 60 && A.en > .3) S.aiSpr[t] = 1;
    }
    S.actT[t] = A; S.inp[t] = inp;
  }
  function aiInput(S, t, dt) {
    if (S.bas) aiBas(S, t, dt); else aiFut(S, t, dt);
  }
  /* ENTRADA: carrera corta hacia el balón; si llega a tiempo, roba según defensa contra ataque */
  function dashStep(S, q, spd, dt) {
    var t = q.t, b = S.ball, o = S.o, loc0 = ctlOf(S, 0) === 'local'; q.dash -= dt;
    var tg2 = b.owner && b.owner.t !== t ? b.owner : b, ddx = tg2.x - q.x, ddy = tg2.y - q.y, ddd = Math.hypot(ddx, ddy) || 1;
    q.vx += (ddx / ddd * spd * 2.4 - q.vx) * clamp(18 * dt, 0, 1); q.vy += (ddy / ddd * spd * 2.4 - q.vy) * clamp(18 * dt, 0, 1); q.fx = ddx / ddd; q.fy = ddy / ddd;
    if (!q.tackled && b.owner && b.owner.t !== t && ddd < 32) {
      q.tackled = true; var victim = b.owner, pr = t ? clamp(.5 * o.opp.def / o.me.att, .25, .7) : clamp(.62 * o.me.def / o.opp.att * 1.25, .3, .88);
      if (S.bas) pr = clamp((t ? .36 : .46) * (t ? o.opp.def / o.me.att : o.me.def / o.opp.att), .2, .62);
      if ((S.fut || S.bas) && q.sk === 'robo') pr = clamp(pr * 1.15, .3, .92);
      /* entrada por detrás: puede ser falta con tarjeta (la segunda amarilla es roja y el jugador se va) */
      if (S.fut && isBehind(victim, q) && Math.random() < .35) { foul(S, q, victim); return; }
      if (Math.random() < pr) { victim.stun = .8; b.owner = q; if (S.bas) { q.st.stl++; S.wonT[t] = S.t; S.asF = null; possB(S, t); comment(S, (t ? '' : '¡') + 'Robo de ' + shortN(q.nm) + (t ? '' : '!'), 1500); } if (S.fut) { q.st.stl++; S.wonT[t] = S.t; comment(S, (t ? '' : '¡') + 'Robo de ' + shortN(q.nm) + (t ? '' : '!')); } if (t === 0) { KG.sfx.ok(); S.tip = '¡Balón robado!'; } else if (loc0) { KG.sfx.bad(); S.tip = '¡Te la ha robado!'; } }
      else { q.stun = .9; if (t === 0) { S.tip = S.bas ? 'Robo fallido: te ha superado' : 'Entrada fallida'; KG.sfx.bad(); } else if (loc0) S.tip = S.bas ? '¡Has protegido el bote!' : '¡Te has librado de la entrada!'; }
      S.tipT = 1.1;
    }
    if (q.dash <= 0 && !q.tackled) q.stun = .35;
  }
  /* G1c · tarjetas (regla de Naim): segunda amarilla = 15 min de reloj de partido en el banquillo y vuelve con una amarilla.
     Roja directa = definitiva: por detrás, siendo el último defensor y con el rival cerca del área. Nunca quedan menos de 2 de campo. */
  function minSec(S) { var o = S.o; return (o.half ? S.cf.T / 2 : S.cf.T) / (o.half ? 45 : 30); }   /* segundos de juego por minuto de reloj */
  function benchX(S, t) { return S.cf.W / 2 + (t ? 1 : -1) * 105; }
  function refSig(S, k, t) { if (S.ref) { S.ref.sig = k; S.ref.sigT = t; } }
  function foul(S, q, victim) {
    var t = q.t, loc0 = ctlOf(S, 0) === 'local', mates = live(S, t), few = mates.length <= 2, gx = goalX(S, 1 - t), dv = Math.hypot(gx - victim.x, S.cf.H / 2 - victim.y);
    var last = !victim.gk && dv < 270 && !mates.some(function (m) { return m !== q && Math.abs(gx - m.x) < Math.abs(gx - victim.x) - 6; });
    var red = last && !few, yel2 = !red && (q.yc || 0) >= 1, exp = yel2 && !few;
    q.st.fo++; q.stun = 1.2; q.dash = 0; victim.stun = 0; S.ball.owner = victim; S.ball.z = S.ball.vz = 0; S.freeze = red || exp ? 2.3 : 1.7; KG.crowd.whistle(1); KG.crowd.boo();
    if (red) { q.st.red = 1; } else { q.st.yel = (q.st.yel || 0) + 1; q.yc = exp ? 2 : 1; }
    if (red || exp) { q.out = true; q.vx = q.vy = 0; q.walk = .9; q.sit = 0; q.outT = red ? Infinity : S.t + 15 * minSec(S); if (S.ball.target === q) S.ball.target = null; if (S.actT[t] === q) S.actT[t] = null; if (exp) q.st.exp = (q.st.exp || 0) + 1; }
    S.foulAt = q; refSig(S, red || exp ? 'red' : 'yel', S.freeze);
    comment(S, 'Falta de ' + shortN(q.nm) + (red ? ' · ROJA directa: era el último defensor' : exp ? ' · 2.ª amarilla: 15 min fuera' : yel2 ? ' · último aviso del árbitro' : ' · tarjeta amarilla'), 3000); S.card = { c: red ? '#ef4444' : '#facc15', c2: exp ? '#ef4444' : '', t: S.freeze, n: shortN(q.nm) };
    S.tip = t === 0 ? (red ? 'Roja directa: no vuelve' : exp ? 'Expulsado 15 min: juegas con uno menos' : 'Falta por detrás: amarilla') : (loc0 ? (red || exp ? '¡Rival con uno menos!' : 'Falta a tu favor') : ''); S.tipT = 1.6;
  }
  /* árbitro, banquillo y porteros: se mueven también con el juego parado */
  function stepExtras(S, dt) {
    if (!S.fut) return; var cf = S.cf, b = S.ball, R = S.ref, tx, ty, sp = 175;
    S.ps.forEach(function (q) {
      if (!q.out) return; if (q.walk > 0) { q.walk -= dt; return; }
      var gone = q.outT === Infinity, bx = benchX(S, q.t) + (gone ? (q.t ? 70 : -70) : (q.i - 1.5) * 15);
      if (!q.sit) { moveTo(q, bx, gone ? -12 : 2, 165, dt); q.x += q.vx * dt; q.y += q.vy * dt; q.run += Math.hypot(q.vx, q.vy) * dt * .09; var v = Math.hypot(q.vx, q.vy); if (v > 10) { q.fx = q.vx / v; q.fy = q.vy / v; } if (Math.hypot(q.x - bx, q.y - (gone ? -12 : 2)) < 9) { q.sit = gone ? 2 : 1; q.vx = q.vy = 0; q.fx = 0; q.fy = 1; } }
      if (S.t >= q.outT && S.mode === 'play' && !S.setup && !(S.freeze > 0)) { q.out = false; q.sit = 0; q.yc = 1; q.y = 28; q.x = clamp(q.x, 30, cf.W - 30); q.stun = 0; q.en = 1; q.outT = 0; comment(S, 'Vuelve al campo ' + shortN(q.nm) + ': sigue con una amarilla', 2400); KG.beep(660, .08, 'triangle', .05); }
    });
    /* el árbitro sigue la jugada sin meterse en medio; en las faltas corre hasta el jugador y enseña la tarjeta */
    if (R.sigT > 0) { R.sigT -= dt; if (R.sigT <= 0) { R.sig = 0; S.foulAt = null; } }
    if (S.foulAt && R.sig) { var f = S.foulAt; if (f.walk == null || f.walk > 0 || !f.out) { R.gx = clamp(f.x + (f.x > cf.W / 2 ? -34 : 34), 40, cf.W - 40); R.gy = clamp(f.y - 6, 34, cf.H - 34); } tx = R.gx; ty = R.gy; sp = 430; }
    else if (S.mode === 'corner' && S.ck) { tx = S.ck.gx - (S.ck.t ? -1 : 1) * 205; ty = cf.H / 2 + (S.ck.fy < cf.H / 2 ? 105 : -105); sp = 260; }
    else if (S.setup && S.setup.kind === 'kick') { tx = cf.W / 2 + (S.setup.poss ? -52 : 52); ty = cf.H / 2 - 62; sp = 240; }
    else { var sd = b.y > cf.H / 2 ? -1 : 1; if (R.sd == null) R.sd = sd; if ((b.y - cf.H / 2) * R.sd > 60) R.sd = sd; tx = clamp(b.x * .82 + cf.W * .09, 90, cf.W - 90); ty = clamp(b.y + R.sd * 135, 50, cf.H - 50); }
    moveTo(R, tx, ty, sp, dt); R.x += R.vx * dt; R.y += R.vy * dt; var rv = Math.hypot(R.vx, R.vy); R.run += rv * dt * .09; var lx = b.x - R.x, ly = b.y - R.y, ll = Math.hypot(lx, ly) || 1; if (rv > 60) { R.fx = R.vx / rv; R.fy = R.vy / rv; } else { R.fx = lx / ll; R.fy = ly / ll; }
    /* porteros sin balón: tapan el ángulo; si les llega un pase salen a por él, siempre dentro del área */
    S.keep.forEach(function (k, t) {
      if (k.stun > 0) k.stun -= dt; if (b.owner === k) return; var go = b.target === k || (!b.owner && !b.target && !S.setup && S.mode === 'play' && inArea(S, t, b.x, b.y) && nearest(S.ps.filter(function (q) { return !q.out; }), b.x, b.y).d > 46);
      var kx = go ? b.x + b.vx * .12 : t ? cf.W - 34 : 34, ky = go ? b.y + b.vy * .12 : clamp(cf.H / 2 + (b.y - cf.H / 2) * .42, cf.H / 2 - 50, cf.H / 2 + 50); if (go && b.target === k) { var dd = Math.hypot(b.x - k.x, b.y - k.y); if (dd > 150) { kx = k.x; ky = k.y; } }
      moveTo(k, kx, ky, go ? 175 : 260, dt); k.x += k.vx * dt; k.y += k.vy * dt; areaClamp(S, k); k.run += Math.hypot(k.vx, k.vy) * dt * .09; k.fx = t ? -1 : 1; k.fy = 0; k.en = 1;
    });
  }
  function inArea(S, t, x, y) { var u = t ? S.cf.W - x : x; return u > 14 && u < 168 && Math.abs(y - S.cf.H / 2) < 130; }
  function areaClamp(S, k) { var W = S.cf.W; k.x = k.t ? clamp(k.x, W - 158, W - 26) : clamp(k.x, 26, 158); k.y = clamp(k.y, S.cf.H / 2 - 120, S.cf.H / 2 + 120); }
  /* el jugador activo de cada equipo se mueve con la entrada de su controlador (mismo peso y giro para todos) */
  function moveActive(S, q, inp, spd, dt) {
    var b = S.ball, ix = inp.x, iy = inp.y, il = Math.hypot(ix, iy), ws = q.stun > 0 ? .35 : 1, wb = b.owner === q ? .94 : 1, tvx = ix * spd * ws * wb, tvy = iy * spd * ws * wb, cs = Math.hypot(q.vx, q.vy);
    var acc = Math.hypot(tvx, tvy) > cs ? (b.owner === q ? 7 : 8.5) : 12; q.vx += (tvx - q.vx) * clamp(acc * dt, 0, 1); q.vy += (tvy - q.vy) * clamp(acc * dt, 0, 1);
    var vv0 = Math.hypot(q.vx, q.vy);
    if (vv0 > 12) { var ta = Math.atan2(q.vy, q.vx), fa = Math.atan2(q.fy, q.fx), da = Math.atan2(Math.sin(ta - fa), Math.cos(ta - fa)), mt = (b.owner === q ? 7 : 11) * dt; fa += clamp(da, -mt, mt); q.fx = Math.cos(fa); q.fy = Math.sin(fa); }
    else if (il > .1) { q.fx = ix / il; q.fy = iy / il; }
  }
  /* botones (iguales para todos): PASE / CAMBIAR y TIRO / ENTRADA */
  function doActs(S, t) {
    var ac = S.ac[t], b = S.ball, A = S.actT[t], dir = t ? -1 : 1, local = ctlOf(S, t) === 'local', inp = S.inp[t], il = Math.hypot(inp.x, inp.y), mine = live(S, t);
    if (ac.pass) {
      ac.pass = 0;
      if (b.owner && b.owner.t === t && S.passTo && S.passTo[t] && S.passTo[t] !== b.owner && !S.passTo[t].out) { pass(S, b.owner, S.passTo[t]); S.passTo[t] = null; }
      else if (b.owner && b.owner.t === t) { var c0 = b.owner, bt = null, bs = -1e9; mine.forEach(function (m3) { if (m3.out) return; if (m3 === c0) return; var dx = m3.x - c0.x, dy = m3.y - c0.y, d = Math.hypot(dx, dy); if (d < 40) return; var al = il > .2 ? (dx * inp.x + dy * inp.y) / d : (dx * dir > 0 ? 1 : .2); var sc = al * 220 - d * .25 + dx * dir * .12; if (!local && !S.ps.some(function (f) { return f.t !== t && Math.hypot(f.x - m3.x, f.y - m3.y) < 55; })) sc += 80; if (sc > bs) { bs = sc; bt = m3; } });
        /* G1c · pase atrás al portero: solo si apuntas claramente hacia él */
        if (S.keep && !c0.gk && il > .2) { var kp = S.keep[t], kdx = kp.x - c0.x, kdy = kp.y - c0.y, kd = Math.hypot(kdx, kdy) || 1, kal = (kdx * inp.x + kdy * inp.y) / kd / il; if (kal > .82 && (!bt || kal * 220 - kd * .25 + 70 > bs)) bt = kp; }
        if (bt) pass(S, c0, bt); }
      else if (local || ctlOf(S, t) === 'remote') { var rf = b.target && b.target.t === t ? b.target : b, alt = null, ad = 1e9; mine.forEach(function (m5) { if (m5 === A) return; var d5 = Math.hypot(m5.x - rf.x, m5.y - rf.y); if (d5 < ad) { ad = d5; alt = m5; } }); if (alt) { S.actT[t] = alt; S.actHold = 2.4; if (local) KG.beep(520, .04, 'triangle', .04); } }
    }
    if (ac.shoot) {
      ac.shoot = 0;
      if (b.owner && b.owner.t === t && b.owner.gk) { var far = null, fb = -1e9; mine.forEach(function (m) { var v = (m.x - b.owner.x) * dir + Math.min(120, nearest(live(S, 1 - t), m.x, m.y).d); if (v > fb) { fb = v; far = m; } }); if (far) { comment(S, 'Despeja ' + shortN(b.owner.nm), 1200); pass(S, b.owner, far); b.vz = 250; KG.beep(180, .1, 'square', .05); } }
      else if (b.owner && b.owner.t === t) { if (inRangeT(S, b.owner, t)) { shootBy(S, t); return true; } if (local) { S.tip = 'Demasiado lejos: avanza o pasa'; S.tipT = 1.4; } }
      else if (A && A.stun <= 0 && !A.dash) { if (S.tcd[t] > 0) { if (local) { S.tip = S.bas ? 'Recuperando para otro robo…' : 'Recuperando para otra entrada…'; S.tipT = .6; } } else { A.dash = .3; A.tackled = false; S.tcd[t] = S.tcdMax[t] = (S.bas ? 2.2 : 3) * (A.sk === 'robo' ? .67 : 1); if (local || ctlOf(S, 0) === 'local') KG.beep(210, .09, 'sawtooth', .04); } }
    }
    return false;
  }
  /* quién dispara y quién para: con un humano en el equipo 0, su tiro abre la vista de disparo y el del rival la de parada */
  function shootBy(S, t) {
    var loc0 = ctlOf(S, 0) === 'local';
    if (S.o.onShot && S.o.onShot(S, t)) return;            /* el modo online (G6) decide quién apunta y quién para */
    if (S.bas) { if (!loc0) autoShotB(S, t); else if (t) shootOppB(S); else shootMineB(S); return; }
    if (t === 0) { if (loc0) shootMine(S); else autoShot(S, 0); } else { if (loc0) shootOpp(S); else autoShot(S, 1); }
  }
  /* sin nadie que apunte (IA contra IA): resultado según ataque y portero, sin vista de disparo */
  function autoShot(S, t) {
    var o = S.o, a = t ? o.opp.att : o.me.att, gk = t ? o.me.gk : o.opp.gk, own = S.ball.owner, far = S.fut && own ? clamp((Math.hypot(goalX(S, t) - own.x, S.cf.H / 2 - own.y) - 110) / 270, 0, 1) : 0, goal = Math.random() < clamp(.42 + (a - gk) / 200, .15, .75) * (1 - .72 * far), v = o.val ? o.val(1) : 1;
    if (t === 0) S.shots++; else S.shotsOpp = (S.shotsOpp || 0) + 1;
    if (goal) { if (t) S.ga += v; else S.gf += v; S.board(); }
    if (S.fut) { var sh = S.ball.owner; if (sh) { sh.st.sh++; if (goal) sh.st.g++; } if (goal) { S.hg++; if (t === 0 && S.t - S.wonT[0] < 8) S.contra++; } else S.gkSv[1 - t]++; restart(S, 1 - t, goal ? 'kick' : 'gk', false); }
    else reset(S, goal ? 1 - t : 1 - t); S.mode = 'play';
  }
  /* G1 · movimiento del fútbol: el activo con su controlador (sprint y cansancio); el resto mantiene la forma de su
     táctica: con balón acompaña, sin balón REPLIEGA por detrás del balón, presiona según la táctica y marca al más peligroso */
  function sprintOn(S, q) { if (q === S.actT[q.t]) { var k = ctlOf(S, q.t); if (k === 'local') return !!(S.keys.shift || S.keys.sprintB); if (k === 'ai') return !!S.aiSpr[q.t]; return !!(S.rin && S.rin.spr); } return !!q.wantSpr; }
  function enMul(S, q, dt) {
    var mv = Math.hypot(q.vx, q.vy) > 40, spr = sprintOn(S, q) && q.en > .04 && mv;
    if (spr) q.en = Math.max(0, q.en - dt * .3); else if (S.bas && S.tac[q.t] === 'press' && S.pcT === 1 - q.t) q.en = Math.max(0, q.en - dt * (mv ? .12 : .03)); else q.en = Math.min(1, q.en + dt * (mv ? .075 : .16));
    q.spr = spr; return (spr ? 1.3 : 1) * (S.bas ? .78 + .22 * clamp(q.en / .5, 0, 1) : .8 + .2 * clamp(q.en / .3, 0, 1)) * (S.ball.owner === q ? .92 : 1);
  }
  function stepFut(S, dt, SP, sMe, sOp, press, mine, opp) {
    var cf = S.cf, b = S.ball;
    if (b.owner && b.owner.gk) { var kO = b.owner; if (S.actT[kO.t] === kO) { moveActive(S, kO, S.inp[kO.t], SP[kO.t] * .78, dt); kO.x += kO.vx * dt; kO.y += kO.vy * dt; areaClamp(S, kO); kO.run += Math.hypot(kO.vx, kO.vy) * dt * .09; } }
    S.ps.forEach(function (q) {
      if (q.out) return;
      var A = S.actT[q.t], t = q.t, dir = t ? -1 : 1, tac = TAC[S.tac[t]] || TAC.bal, mate = t ? opp : mine, foes = t ? mine : opp, sp = (t ? sOp : sMe * .95), tx = q.bx, ty = q.by;
      q.wantSpr = false;
      if (q === A && q.dash > 0) { dashStep(S, q, SP[t], dt); enMul(S, q, dt); return; }
      if (q === A) { moveActive(S, q, S.inp[t], SP[t] * enMul(S, q, dt), dt); return; }
      var bu = uOf(S, t, b.x), qu = uOf(S, t, q.x);
      if (b.owner && b.owner.t === t) {
        var ow = b.owner; tx = clamp(ow.x + dir * (110 + q.i * 28) * tac.up, 70, cf.W - 70); ty = q.by + (ow.y - cf.H / 2) * .25;
        if (q.i === 0) tx = ow.x - dir * tac.back; if (q.i === 1 && S.tac[t] === 'low') tx = ow.x - dir * 90;
        if (q.i === 0) tx = ux(S, t, Math.min(uOf(S, t, tx), .62));
      } else if (b.owner || (b.target && b.target.t !== t)) {
        var ow2 = b.owner || b.target, rank = 0, dq = Math.hypot(q.x - ow2.x, q.y - ow2.y); mate.forEach(function (m2) { if (m2 !== q && !m2.out && Math.hypot(m2.x - ow2.x, m2.y - ow2.y) < dq) rank++; });
        var presser = (rank === 0 && ctlOf(S, t) === 'local') || (rank <= 1 && (tac.press || (t && press > 0))) || (rank === 1 && ctlOf(S, t) === 'ai' && iqOf(S, t) > .55 && uOf(S, ow2.t, ow2.x) > .62 && Math.random() < .9);
        if (presser) { var lead = t && press > 0 ? .35 : .15; tx = ow2.x + ow2.vx * lead - dir * 10; ty = ow2.y + ow2.vy * lead; sp *= 1.02 + (t ? press * .16 : 0); q.wantSpr = q.en > .5; }
        else {
          /* repliegue: a su sitio de la táctica, siempre por detrás del balón (salvo el delantero que espera la contra) */
          var u0 = tac.def[q.i], u1 = u0 + Math.max(0, bu - .5) * .35, lim = bu - .05; if (q.i < 3) u1 = Math.min(u1, lim); else if (S.tac[t] === 'low') u1 = .47; u1 = clamp(u1, .06, .7);
          tx = ux(S, t, u1); ty = q.by + (b.y - cf.H / 2) * .4;
          /* marca: el segundo más cercano vigila al rival más adelantado sin balón */
          if (rank === 1 && iqOf(S, t) > .4) { var dang = null, du = 1; foes.forEach(function (f) { if (f.out || f === ow2) return; var fu = uOf(S, t, f.x); if (fu < du) { du = fu; dang = f; } }); if (dang && du < .5) { tx = dang.x - dir * 34; ty = dang.y * .85 + cf.H / 2 * .15; } }
          if (qu > bu + .04) { sp *= 1.06; q.wantSpr = q.en > .4; }    /* pillado arriba: vuelve corriendo */
        }
      } else { var nn = true; mate.forEach(function (m2) { if (m2 !== q && !m2.out && Math.hypot(m2.x - b.x, m2.y - b.y) < Math.hypot(q.x - b.x, q.y - b.y)) nn = false; }); if (nn || (b.target === q)) { tx = b.x + b.vx * .25; ty = b.y + b.vy * .25; q.wantSpr = q.en > .4; } else { tx = ux(S, t, tac.def[q.i] + .1); ty = q.by; } }
      if (q.stun > 0) sp *= .4; moveTo(q, tx, ty, sp * enMul(S, q, dt), dt); if (Math.hypot(q.vx, q.vy) > 20) { var vv = Math.hypot(q.vx, q.vy); q.fx = q.vx / vv; q.fy = q.vy / vv; }
    });
  }
  /* ═════════ G2 · BALONCESTO (3 contra 3) ═════════
     Reglas propias: cuatro cuartos, posesión de 14 s, rebote tras fallo, saque de fondo tras canasta y tácticas de baloncesto.
     Nada de portero, córner, tarjetas, descuento ni saque de centro tras canasta: eso es del fútbol.
     Puestos: i 0 = base, 1 = alero/escolta, 2 = pívot. */
  var HX = 62, POSS = 14;
  var TACB = { bal: { n: 'EQUILIBRADO' }, run: { n: 'CONTRAATAQUE' }, zone: { n: 'ZONA' }, press: { n: 'PRESIÓN' } };
  var SKNB = { tirador: 'TRIPLE', mate: 'MATE', tapon: 'MURO', robo: 'ROBO', control: 'BOTE' };
  function tacN(S, t) { return S.bas ? (TACB[S.tac[t]] || TACB.bal).n : (TAC[S.tac[t]] || TAC.bal).n; }
  function hoopD(S, q, t) { return Math.hypot(goalX(S, t) - q.x, S.cf.H / 2 - q.y); }
  function btOf(d) { return d < 115 ? 0 : d < 235 ? 1 : 2; }
  function gapOf(S, q) { return nearest(live(S, 1 - q.t), q.x, q.y).d; }
  /* probabilidad de canasta de un tiro de la máquina: distancia, defensor encima y nivel de ataque contra defensa */
  function pMade(S, q, t) {
    var o = S.o, d = hoopD(S, q, t), bt = btOf(d), con = clamp((62 - gapOf(S, q)) / 38, 0, 1), att = t ? o.opp.att : o.me.att, def = t ? o.me.def : o.opp.def;
    var p = [.7, .52, .42][bt] - con * [.2, .18, .17][bt] + (att - def) / 240; if (bt === 2) p -= clamp((d - 250) / 90, 0, 1) * .12;
    if ((q.sk === 'tirador' && bt === 2) || (q.sk === 'mate' && bt === 0)) p += .1; return clamp(p, .12, .86);
  }
  function horn() { KG.beep(196, .55, 'sawtooth', .07); KG.beep(247, .55, 'square', .03); }
  function possB(S, t) { S.pcT = t; S.pc = POSS; S.ps.forEach(function (q) { q.cut = 0; q.cutT = 1 + Math.random() * 2; }); S.aiDrv[t] = 0; S.aiLane[t] = Math.random() < .5 ? -1 : 1; }
  /* saques: 'tip' salto inicial · 'base' saque de fondo tras canasta · 'side' saque de banda (posesión agotada y cuartos) */
  function restartB(S, poss, kind, msg) {
    var cf = S.cf, b = S.ball, dir = poss ? -1 : 1, cy = cf.H / 2, ps = S.ps, mine = live(S, poss), inb, rec, sp, rp, sd = b.y < cy ? -1 : 1, tg = [];
    ps.forEach(function (q) { q.stun = 0; q.dash = 0; q.tackled = false; q.z = 0; q.arms = 0; });
    if (kind === 'tip') {
      inb = mine[2]; rec = mine[0];
      ps.forEach(function (q, ix) { var d = q.t ? -1 : 1; tg[ix] = q.i === 2 ? [cf.W / 2 - d * 15, cy] : q.i === 0 ? [cf.W / 2 - d * 150, cy + d * 30] : [cf.W / 2 - d * 95, cy - d * 120]; });
    } else {
      if (kind === 'base') { sp = [ux(S, poss, 0) + dir * 28, cy + sd * 74]; rp = [ux(S, poss, 0) + dir * 150, cy + sd * 20]; }
      else { var sx = clamp(b.x, 130, cf.W - 130); sp = [sx, sd < 0 ? 28 : cf.H - 28]; rp = [sx - dir * 60, cy + sd * 70]; }
      inb = nearest(mine, sp[0], sp[1]).q; rec = nearest(mine.filter(function (q) { return q !== inb; }), rp[0], rp[1]).q;
      ps.forEach(function (q, ix) {
        if (q === inb) tg[ix] = sp; else if (q === rec) tg[ix] = rp;
        else if (q.t === poss) tg[ix] = [ux(S, poss, kind === 'base' ? .42 : .66), cy - sd * 130];
        else { var pr = S.tac[q.t] === 'press', u = pr ? [.8, .68, .5][q.i] : [.36, .28, .16][q.i]; tg[ix] = [ux(S, q.t, u), cy + (q.i - 1) * 90]; }
      });
    }
    b.owner = inb; b.rb = null; b.vx = b.vy = 0; b.target = null; b.lastFrom = null; S.ballZ = 14; S.rebT = null; S.actT = [null, null]; S.act = null; S.hist = []; S.aiT = [.5, .5]; S.passTo = [null, null]; S.acts.shoot = S.acts.pass = 0;
    possB(S, poss); S.setup = { t: 0, tg: tg, kind: kind, poss: poss, min: kind === 'tip' ? .9 : .5, max: kind === 'tip' ? 1.6 : 2.3, inb: inb, rec: rec };
    if (msg) comment(S, msg, 2200);
  }
  function stepSetupB(S, dt) {
    var U = S.setup, b = S.ball, ok = true; U.t += dt;
    S.ps.forEach(function (q, ix) {
      var g0 = U.tg[ix], k = q === U.inb || q === U.rec; moveTo(q, g0[0], g0[1], S.cf.spd * (k ? 1.7 : 1.25), dt); q.x += q.vx * dt; q.y += q.vy * dt; var vv = Math.hypot(q.vx, q.vy); q.run = (q.run || 0) + vv * dt * .09;
      if (vv > 20) { q.fx = q.vx / vv; q.fy = q.vy / vv; } else if (k) { var m = q === U.inb ? U.rec : U.inb, dx = m.x - q.x, dy = m.y - q.y, d = Math.hypot(dx, dy) || 1; q.fx = dx / d; q.fy = dy / d; }
      if ((k || U.kind === 'tip') && Math.hypot(g0[0] - q.x, g0[1] - q.y) > 12) ok = false; q.en = Math.min(1, q.en + dt * .12);
    });
    if (U.kind === 'tip') { var f = clamp((U.t - .5) / .4, 0, 1); S.ps.forEach(function (q) { if (q.i === 2) q.z = Math.sin(f * Math.PI) * (q.t === U.poss ? 18 : 13); }); b.x = S.cf.W / 2; b.y = S.cf.H / 2; S.ballZ = 20 + Math.sin(clamp(U.t / .9, 0, 1) * Math.PI) * 60; }
    else { b.x = U.inb.x + U.inb.fx * 12; b.y = U.inb.y + U.inb.fy * 12; S.ballZ = 24; }
    if ((ok && U.t >= U.min) || U.t >= U.max) { S.setup = null; S.ps.forEach(function (q) { q.z = 0; }); pass(S, U.inb, U.rec, true); S.actT[U.poss] = U.rec; if (U.kind === 'tip') KG.crowd.whistle(1); }
  }
  /* alguien se hace con el balón: rebote, robo de pase o pase completado */
  function tookB(S, q) {
    var b = S.ball, lf = b.lastFrom, ch = S.pcT !== q.t;
    if (S.rebT != null) { var off = q.t === S.rebT; q.st.reb++; S.rebs[q.t]++; S.rebT = null; possB(S, q.t); comment(S, (off ? 'Rebote en ataque de ' : 'Rebote de ') + shortN(q.nm), 1300); if (!q.t && ctlOf(S, 0) === 'local') KG.beep(520, .06, 'triangle', .05); S.asF = null; }
    else if (ch) { possB(S, q.t); if (lf && lf.t !== q.t) { q.st.stl++; S.wonT[q.t] = S.t; comment(S, (q.t ? '' : '¡') + 'Corta el pase ' + shortN(q.nm) + (q.t ? '' : '!'), 1500); } S.asF = null; }
    else if (lf && lf !== q) { lf.st.pas++; S.asF = { f: lf, q: q, t: S.t }; }
  }
  /* fallo: el balón sale del aro y cae en un punto marcado; gana quien esté mejor colocado (el pívot llega un poco más) */
  function missB(S, t, res, sh) {
    var cf = S.cf, b = S.ball, gx = goalX(S, t), dir = t ? -1 : 1, blk = res && res.out === 'parada', d = sh ? hoopD(S, sh, t) : 150, a = (Math.random() - .5) * 2.1, r = blk ? 0 : 52 + Math.random() * 46 + d * .16, x0, y0, x1, y1;
    if (blk) { x0 = sh.x; y0 = sh.y; x1 = sh.x - dir * (70 + Math.random() * 80); y1 = sh.y + (Math.random() - .5) * 150; } else { x0 = gx; y0 = cf.H / 2; x1 = gx - dir * Math.cos(a) * r; y1 = cf.H / 2 + Math.sin(a) * r; }
    b.owner = null; b.target = null; b.lastFrom = null; b.noPick = null; b.vx = b.vy = 0; b.rb = { t: 0, T: blk ? .65 : 1.05, x0: x0, y0: y0, x1: clamp(x1, 40, cf.W - 40), y1: clamp(y1, 40, cf.H - 40), z0: blk ? 40 : 56, up: blk ? 12 : 34 };
    S.rebT = t; S.actT = [null, null]; S.actHold = 0; if (S.act) S.act = null; S.mode = 'play';
  }
  function stepReb(S, dt) {
    var b = S.ball, R = b.rb, f, best = null, bd = 1e9; R.t += dt; f = clamp(R.t / R.T, 0, 1); b.x = R.x0 + (R.x1 - R.x0) * f; b.y = R.y0 + (R.y1 - R.y0) * f; S.ballZ = R.z0 * (1 - f) + Math.sin(f * Math.PI) * R.up;
    if (f > .74) S.ps.forEach(function (q) { if (q.stun > 0) return; var d = Math.hypot(q.x - b.x, q.y - b.y) - (q.i === 2 ? 9 : 0) - (q === S.actT[q.t] ? 4 : 0); if (d < 24 && d < bd) { bd = d; best = q; } });
    if (best) { b.rb = null; best.jmp = .3; tookB(S, best); b.owner = best; S.actT[best.t] = best; }
    else if (f >= 1) { var vx = (R.x1 - R.x0), vy = (R.y1 - R.y0), l = Math.hypot(vx, vy) || 1; b.vx = vx / l * 60; b.vy = vy / l * 60; b.rb = null; }
  }
  function freeB(S) { var b = S.ball; return b.rb ? { x: b.rb.x1, y: b.rb.y1 } : { x: b.x + b.vx * .25, y: b.y + b.vy * .25 }; }
  /* marcas: quién defiende al del balón y a quién sigue cada uno de los otros dos */
  function assignB(S, t, ow) {
    var D = live(S, t), O = live(S, 1 - t).filter(function (q) { return q !== ow; }), A = S.actT[t], on = A && (ctlOf(S, t) === 'ai' || Math.hypot(A.x - ow.x, A.y - ow.y) < 130) ? A : nearest(D.filter(function (q) { return q !== A; }), ow.x, ow.y).q, R = D.filter(function (q) { return q !== on && q !== A; }), m = {};
    function dd(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
    if (R.length === 2 && O.length === 2) { var st = dd(R[0], O[0]) + dd(R[1], O[1]) <= dd(R[0], O[1]) + dd(R[1], O[0]); m[R[0].i] = O[st ? 0 : 1]; m[R[1].i] = O[st ? 1 : 0]; }
    else if (R.length === 1 && O.length) m[R[0].i] = O.slice().sort(function (a, b) { return hoopD(S, a, 1 - t) - hoopD(S, b, 1 - t); })[0];
    var hx = goalX(S, 1 - t), cy = S.cf.H / 2, dO = Math.hypot(ow.x - hx, ow.y - cy), beat = on && Math.hypot(on.x - hx, on.y - cy) > dO + 8 && dO < 235, help = null;
    if (beat && (S.tac[t] !== 'press' || dO < 120) && (ctlOf(S, t) !== 'ai' || iqOf(S, t) > .4)) help = R.slice().sort(function (a, b) { return Math.hypot(a.x - hx, a.y - cy) - Math.hypot(b.x - hx, b.y - cy); })[0] || null;
    return { on: on, m: m, help: help };
  }
  function stepBas(S, dt, SP) {
    var cf = S.cf, b = S.ball, cy = cf.H / 2, ow = b.owner || b.target, as = ow ? assignB(S, 1 - ow.t, ow) : null, fr = freeB(S);
    if (ow) { var sd0 = S.sideB; S.sideB = ow.y < cy - 30 ? -1 : ow.y > cy + 30 ? 1 : sd0 || 1; }
    S.ps.forEach(function (q) {
      var t = q.t, A = S.actT[t], dir = t ? -1 : 1, sp = SP[t] * (q === A ? 1 : .96), tx, ty, iq = iqOf(S, t); q.wantSpr = false; if (q.jmp > 0) { q.jmp -= dt; q.z = Math.sin(clamp(q.jmp / .3, 0, 1) * Math.PI) * 10; if (q.jmp <= 0) q.z = 0; }
      if (q === A && q.dash > 0) { dashStep(S, q, SP[t], dt); enMul(S, q, dt); return; }
      if (q === A) { moveActive(S, q, S.inp[t], SP[t] * enMul(S, q, dt), dt); if (b.owner && b.owner !== q && b.owner.t !== t && Math.hypot(b.owner.x - q.x, b.owner.y - q.y) < 70) { var ddx = b.owner.x - q.x, ddy = b.owner.y - q.y, dl = Math.hypot(ddx, ddy) || 1; q.fx = ddx / dl; q.fy = ddy / dl; } return; }
      if (ow && ow.t === t) {
        /* ataque: abrir el campo, pívot en el poste y cortes hacia el aro */
        var gx = goalX(S, t), sd = S.sideB, oth = live(S, t).filter(function (m) { return m !== ow; }), run = S.tac[t] === 'run';
        if (ow.i === 2) { if (q === oth[0]) { tx = gx - dir * 250; ty = cy + sd * 160; } else { tx = gx - dir * 205; ty = cy - sd * 160; } }
        else if (q.i === 2) { tx = gx - dir * 74; ty = cy - sd * 66; } else { tx = gx - dir * 200; ty = cy - sd * 172; }
        if (q.cut > 0) { q.cut -= dt; tx = gx - dir * 46; ty = cy - sd * 14; q.wantSpr = q.en > .4; if (q.cut <= 0) q.cutT = 2.2 + Math.random() * 2.2; }
        else { q.cutT -= dt; if (q.cutT <= 0) { if (hoopD(S, ow, t) < 330 && Math.random() < .35 + .5 * iq) q.cut = 1; else q.cutT = .8; } }
        var lim = ow.x * dir + (run ? 560 : 290); tx = dir * Math.min(dir * tx, lim); tx = clamp(tx, 40, cf.W - 40); if (run && S.pc > POSS - 4 && Math.abs(tx - q.x) > 90) q.wantSpr = q.en > .25;
      } else if (ow) {
        var gx0 = goalX(S, 1 - t), tac = S.tac[t], du = uOf(S, t, ow.x);
        if (tac === 'zone' && q !== as.on) { var sl = [[150, -74], [150, 74], [54, 0]][q.i]; tx = gx0 + dir * sl[0]; ty = cy + sl[1] + (ow.y - cy) * .4; }
        else if (q === as.on) { var gl = Math.hypot(gx0 - ow.x, cy - ow.y) || 1, gp = tac === 'press' && du < .5 ? 42 : tac === 'press' ? 31 : 38; tx = ow.x + ow.vx * .18 + (gx0 - ow.x) / gl * gp; ty = ow.y + ow.vy * .18 + (cy - ow.y) / gl * gp; if (tac !== 'press' && du > .56) tx = ux(S, t, .5); if (tac === 'zone' && du > .4) tx = ux(S, t, .3); q.wantSpr = q.en > .5 && Math.hypot(tx - q.x, ty - q.y) > 60; }
        else { var m = as.m[q.i]; if (m) { var k = tac === 'press' && du > .5 ? .16 : .2 + clamp((Math.hypot(m.x - ow.x, m.y - ow.y) - 150) / 500, 0, .14); tx = m.x + (gx0 - m.x) * k + (ow.x - m.x) * .06; ty = m.y + (cy - m.y) * k + (ow.y - m.y) * .06; if (tac !== 'press') tx = ux(S, t, Math.min(uOf(S, t, tx), .48)); } else { tx = gx0 + dir * 80; ty = cy; } }
        if (q === as.help) { tx = ow.x + (gx0 - ow.x) * .5; ty = ow.y + (cy - ow.y) * .5; sp *= 1.04; q.wantSpr = q.en > .3; }
        if (uOf(S, t, q.x) > du + .05 && du < .6) q.wantSpr = q.en > .3;
      } else { var nn = !live(S, t).some(function (m2) { return m2 !== q && Math.hypot(m2.x - fr.x, m2.y - fr.y) < Math.hypot(q.x - fr.x, q.y - fr.y); }); if (nn) { tx = fr.x; ty = fr.y; } else if (b.rb && q.i === 2) { tx = fr.x + (q.x < fr.x ? -34 : 34); ty = fr.y + (q.y < fr.y ? -26 : 26); } else if (b.rb) { tx = q.x + (ux(S, t, .5) - q.x) * .15; ty = q.y; } else { tx = ux(S, t, [.5, .42, .34][q.i]); ty = q.by; } }
      if (q.stun > 0) sp *= .4; moveTo(q, tx, ty, sp * enMul(S, q, dt), dt); var vv = Math.hypot(q.vx, q.vy);
      if (ow && ow.t !== t && vv < 60) { var ex = ow.x - q.x, ey = ow.y - q.y, el = Math.hypot(ex, ey) || 1; q.fx = ex / el; q.fy = ey / el; } else if (vv > 20) { q.fx = q.vx / vv; q.fy = q.vy / vv; }
    });
  }
  /* los cuerpos ocupan sitio: no se puede atravesar a un defensor bien colocado */
  function bodiesB(S) {
    var ps = S.ps, i, j; for (i = 0; i < ps.length; i++) for (j = i + 1; j < ps.length; j++) { var a = ps[i], c = ps[j], dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy) || .01, mn = a.t === c.t ? 18 : 23; if (d >= mn) continue; var p = (mn - d) / 2, wa = a === S.ball.owner ? 1.5 : c === S.ball.owner ? .5 : 1; a.x -= dx / d * p * wa; a.y -= dy / d * p * wa; c.x += dx / d * p * (2 - wa); c.y += dy / d * p * (2 - wa); }
  }
  /* IA de baloncesto: valora cada tiro (puntos × probabilidad), busca al compañero solo, penetra si ve el camino y respeta la posesión */
  function aiBas(S, t, dt) {
    var o = S.o, cf = S.cf, b = S.ball, cy = cf.H / 2, dir = t ? -1 : 1, gx = goalX(S, t), mine = live(S, t), foes = live(S, 1 - t), ac = S.ac[t], iq = iqOf(S, t), A, inp = { x: 0, y: 0 }, att = t ? o.opp.att : o.me.att, def = t ? o.opp.def : o.me.def, oAtt = t ? o.me.att : o.opp.att;
    S.aiT[t] -= dt; S.aiPc[t] -= dt; var tick = S.aiT[t] <= 0; if (tick) S.aiT[t] = .46 - .24 * iq; S.aiSpr[t] = 0;
    function ev(q) { return pMade(S, q, t) * (btOf(hoopD(S, q, t)) === 2 ? 3 : 2); }
    if (b.owner && b.owner.t === t) {
      A = b.owner; var q = A, d = hoopD(S, q, t), nf = nearest(foes, q.x, q.y), pc = Math.min(S.pc, S.qEnd != null ? S.qEnd - S.t : 99), hoop = { x: gx - dir * 20, y: cy }, open = laneClear(q, hoop, foes, 22), tx, ty;
      if (tick) {
        if (Math.random() < .12) S.aiLane[t] *= -1;
        if (d < 330 && (open && Math.random() < .5 + .4 * iq || pc < 6 || Math.random() < .1 + .12 * iq)) S.aiDrv[t] = 1.1;
        var can = d <= cf.range, my = can ? ev(q) : 0, thr = .6 + (.22 + .16 * iq) * clamp((pc - 3) / 9, 0, 1), best = null, bs = -1;
        mine.forEach(function (m) { if (m === q) return; var dm = Math.hypot(m.x - q.x, m.y - q.y); if (dm < 55 || dm > 400 || !laneClear(q, m, foes, 30)) return; var e = (hoopD(S, m, t) <= cf.range ? ev(m) : .2) + (d > 340 ? (m.x - q.x) * dir * (S.tac[t] === 'run' ? .005 : .002) : 0); if (e > bs) { bs = e; best = m; } });
        if (can && (pc < 1.4 || (my > thr && Math.random() < .55 + .4 * iq) || Math.random() < (1 - iq) * .05)) ac.shoot = 1;
        else if (best && S.aiPc[t] <= 0 && ((can ? bs > my + .14 - .08 * iq : nf.d < 60 || S.tac[t] === 'run' && (best.x - q.x) * dir > 90) && Math.random() < .4 + .5 * iq)) { S.passTo[t] = best; ac.pass = 1; S.aiPc[t] = .7; }
      }
      if (S.aiDrv[t] > 0) { S.aiDrv[t] -= dt; tx = hoop.x; ty = cy; S.aiSpr[t] = q.en > .35 && d > 90 ? 1 : 0; }
      else { tx = gx - dir * 222; ty = cy + S.aiLane[t] * 105; if (d > 420 && (S.tac[t] === 'run' && S.pc > POSS - 4 || S.t - S.wonT[t] < 4) && q.en > .3) S.aiSpr[t] = 1; }
      var rx = 0, ry = 0; foes.forEach(function (f) { var df = Math.hypot(f.x - q.x, f.y - q.y); if (df < 72 && df > 0) { rx += (q.x - f.x) / df * (72 - df); ry += (q.y - f.y) / df * (72 - df); } });
      var vx = tx - q.x, vy = ty - q.y, vl = Math.hypot(vx, vy) || 1, mg = clamp(vl / 40, .2, 1); vx = vx / vl * 100 + rx * 1.1 - (S.aiDrv[t] > 0 ? ry * .6 * S.aiLane[t] : 0); vy = vy / vl * 100 + ry * 1.1 + (S.aiDrv[t] > 0 ? Math.abs(rx) * .9 * S.aiLane[t] : 0); var ll = Math.hypot(vx, vy) || 1; inp = { x: vx / ll * mg, y: vy / ll * mg };
    } else if (b.owner || (b.target && b.target.t !== t)) {
      var car = b.owner || b.target, gx0 = goalX(S, 1 - t), nb = nearest(mine, car.x + (gx0 - car.x) * .12, car.y + (cy - car.y) * .12); A = nb.q; var dB = Math.hypot(A.x - car.x, A.y - car.y), gl = Math.hypot(gx0 - car.x, cy - car.y) || 1, gp = S.tac[t] === 'press' ? (uOf(S, t, car.x) < .5 ? 42 : 31) : 40 - 8 * iq, lead = .1 + .2 * iq, du = uOf(S, t, car.x), txd = car.x + car.vx * lead + (gx0 - car.x) / gl * gp, tyd = car.y + car.vy * lead + (cy - car.y) / gl * gp;
      if (S.tac[t] === 'zone' && du > .4) { txd = ux(S, t, .3); tyd = cy + (car.y - cy) * .5; } else if (S.tac[t] !== 'press' && du > .58) { txd = ux(S, t, .52); }
      var dx = txd - A.x, dy = tyd - A.y, dd = Math.hypot(dx, dy) || 1, m2 = clamp(dd / 26, 0, 1); inp = { x: dx / dd * m2, y: dy / dd * m2 }; if (dd > 55 && A.en > .25) S.aiSpr[t] = 1;
      if (tick && b.owner && dB < 40 && S.tcd[t] <= 0 && !A.dash && Math.random() < clamp((.02 + .05 * iq) * (S.tac[t] === 'press' ? 1.25 : 1) * def / oAtt, .01, .16)) ac.shoot = 1;
    } else {
      var rb = b.target && b.target.t === t ? b.target : null, fr = freeB(S); A = rb || nearest(mine, fr.x, fr.y).q; var dx2 = fr.x - A.x, dy2 = fr.y - A.y, d2 = Math.hypot(dx2, dy2) || 1, m3 = clamp(d2 / 14, 0, 1); inp = rb ? { x: 0, y: 0 } : { x: dx2 / d2 * m3, y: dy2 / d2 * m3 }; if (!rb && d2 > 40 && A.en > .2) S.aiSpr[t] = 1;
    }
    S.actT[t] = A; S.inp[t] = inp; void att;
  }
  /* posesión (14 s) y cuartos */
  function clockBas(S, dt) {
    var o = S.o, b = S.ball, n = o.half ? 4 : 1, ql = S.cf.T / n; if (S.qEnd == null) S.qEnd = ql * (S.q + 1);
    var left = Math.max(0, S.qEnd - S.t), sL = Math.ceil(left); S.clock((o.half ? 'C' + (S.q + 1) : 'PRÓRROGA') + ' · 0:' + (sL < 10 ? '0' : '') + sL);
    if (S.t >= S.qEnd) {
      horn(); S.t = S.qEnd; b.rb = null; S.rebT = null;
      if (S.q >= n - 1) { endTeam(S); return true; }
      if (S.q === 1) { halfTime(S); return true; }
      S.q++; S.qEnd = null; S.mode = 'wait'; S.ps.forEach(function (q) { q.en = Math.min(1, q.en + .4); }); var nx = S.q === 3 ? S.ko0 : 1 - S.ko0;
      S.banner('FIN DEL CUARTO ' + S.q, S.gf + ' – ' + S.ga, S.gf >= S.ga ? 'mine' : 'theirs', 1100, function () { S.mode = 'play'; S.ball.x = S.cf.W / 2; restartB(S, nx, 'side', 'Cuarto ' + (S.q + 1) + ' · saca ' + (nx ? o.opp.n : o.me.name)); }); return true;
    }
    if (b.rb || S.rebT != null) return false;
    var p0 = Math.ceil(S.pc); S.pc -= dt; var p1 = Math.ceil(S.pc); if (p1 !== p0 && p1 <= 4 && p1 > 0 && S.pcT === 0 && ctlOf(S, 0) === 'local') KG.beep(700, .05, 'square', .035);
    if (S.pc <= 0) { horn(); S.viol[S.pcT]++; var lo = S.pcT; if (ctlOf(S, 0) === 'local') { S.tip = lo ? '¡Buena defensa! Posesión agotada' : 'Posesión agotada: hay que tirar antes de 14 s'; S.tipT = 1.8; } restartB(S, 1 - lo, 'side', 'Posesión agotada de ' + (lo ? o.opp.n : o.me.name)); return true; }
    return false;
  }
  /* canasta: suma, asistencia, rachas y saque de fondo del que la recibe */
  function scoreB(S, t, sh, v) {
    if (t) { S.ga += v; } else S.gf += v; S.board(); S.bump(t ? '#pt-b' : '#pt-a'); S.conv[t]++;
    if (sh) { sh.st.g += v; sh.st.fg++; sh.hot = (sh.hot || 0) + 1; if (S.asF && S.asF.q === sh && S.t - S.asF.t < 3.2) { S.asF.f.st.as++; S.asN = shortN(S.asF.f.nm); } else S.asN = ''; }
    if (S.par.t === t) S.par.n += v; else S.par = { t: t, n: v }; S.asF = null; S.rebT = null;
    if (S.par.n >= 7 && !S.par.said) { S.par.said = 1; S.pendCom = 'Parcial de ' + S.par.n + '-0 para ' + (t ? S.o.opp.n : S.o.me.name); }
  }
  function tryB(S, t, sh) { if (t) S.shotsOpp++; else S.shots++; if (sh) sh.st.sh++; }
  function autoShotB(S, t) {
    var sh = S.ball.owner, v = btOf(hoopD(S, sh, t)) === 2 ? 3 : 2, p = pMade(S, sh, t), nf = nearest(live(S, 1 - t), sh.x, sh.y), blk = nf.d < 40 && Math.random() < (nf.q.sk === 'tapon' ? .2 : .09); tryB(S, t, sh);
    if (!blk && Math.random() < p) { scoreB(S, t, sh, v); restartB(S, 1 - t, 'base'); } else { if (blk) { nf.q.st.blk++; S.blks[1 - t]++; } sh.hot = 0; missB(S, t, { out: blk ? 'parada' : 'fuera' }, sh); } S.mode = 'play';
  }
  function shootMineB(S) {
    var sh = S.ball.owner, d = hoopD(S, sh, 0), bt = btOf(d), late = S.qEnd != null && S.qEnd - S.t < 1.2; S.pause = true; S.mode = 'shot'; KG.beep(240, .08, 'square', .06);
    S.o.shot('shoot', { rating: S.o.opp.gk, label: S.o.label, cel: false, btype: bt, dist: d, side: 0, sk: sh.sk || '', who: sh.nm }, function (res) {
      S.pause = false; tryB(S, 0, sh);
      if (res.out !== 'gol') { sh.hot = 0; KG.crowd.uy(); S.tip = '¡Al rebote!'; S.tipT = 1.1; missB(S, 0, res, sh); return; }
      var v = S.o.val(res.col); scoreB(S, 0, sh, v); KG.crowd.roar(true); S.scorer = sh; S.netHit = { t: performance.now(), side: 1 };
      var big = res.perfect || late || sh.hot >= 3, nm = shortN(sh.nm); S.bTxt = late ? '¡SOBRE LA BOCINA!' : sh.hot >= 3 ? '¡' + nm.toUpperCase() + ' ESTÁ EN RACHA!' : v === 3 ? '¡TRIPLE!' : '¡CANASTA!';
      if (big) { replay(S, res, 0); return; }
      S.mode = 'wait'; var nxt = function () { if (G !== S) return; S.netHit = null; restartB(S, 1, 'base'); S.mode = 'play'; }, sub = nm + ' · +' + v + (S.asN ? ' · asiste ' + S.asN : '');
      if (window.KGA) KGA.celebrate({ color: S.c, sub: sub, ms: 1500, done: nxt }); else setTimeout(nxt, 900);
    });
  }
  function shootOppB(S) {
    var sh = S.ball.owner, d = hoopD(S, sh, 1), mine = live(S, 0), nb = nearest(mine, sh.x, sh.y), df = nb.q, wall = mine.filter(function (q) { return q.sk === 'tapon' && Math.hypot(q.x - sh.x, q.y - sh.y) < 120; })[0]; if (wall) df = wall;
    var pm = pMade(S, sh, 1); S.pause = true; S.mode = 'shot';
    S.o.shot('save', { rating: S.o.me.gk, label: S.o.label, btype: btOf(d), dist: d, who: sh.nm, gk: df.nm, sk: df.sk || '', pm: pm, gap: nb.d, iq: iqOf(S, 1) }, function (res) {
      S.pause = false; tryB(S, 1, sh);
      if (res.out !== 'gol') { sh.hot = 0; if (res.out === 'parada') { df.st.blk++; S.blks[0]++; KG.crowd.roar(false); comment(S, '¡Tapón de ' + shortN(df.nm) + '!', 1600); } S.tip = res.out === 'parada' ? '¡Tapón! Ve a por el balón' : '¡Al rebote!'; S.tipT = 1.1; KG.sfx.ok(); missB(S, 1, res, sh); return; }
      var v = S.o.val(res.col); scoreB(S, 1, sh, v); S.mode = 'wait'; S.netHit = { t: performance.now(), side: 0 }; KG.sfx.bad();
      var nxt = function () { if (G !== S) return; S.netHit = null; restartB(S, 0, 'base'); S.mode = 'play'; }; if (window.KGA) KGA.celebrate({ color: S.oc, sub: shortN(sh.nm) + ' · +' + v + ' · ' + S.gf + ' – ' + S.ga, ms: 1400, done: nxt }); else setTimeout(nxt, 900);
    });
  }
  /* notas: puntos, rebotes, asistencias, robos y tapones; resta los tiros fallados */
  function notesB(S) {
    var res = [S.gf - S.ga, S.ga - S.gf], list = S.ps.map(function (q) { var s = q.st, n = 5.4 + s.g * .28 + s.reb * .2 + s.as * .35 + s.stl * .35 + s.blk * .4 - (s.sh - s.fg) * .18 + (res[q.t] > 0 ? .5 : res[q.t] < 0 ? -.3 : 0); return { n: q.nm, t: q.t, sk: q.sk || '', g: s.g, reb: s.reb, as: s.as, nota: Math.round(clamp(n, 3, 10) * 10) / 10 }; });
    return { list: list, mvp: list.slice().sort(function (a, b) { return b.nota - a.nota || res[b.t] - res[a.t]; })[0] };
  }
  /* marcador de posesión y aviso de rebote */
  function hudB(S, CW) {
    var g = S.g, n = Math.max(0, Math.ceil(S.pc)), hot = n <= 4, me = S.pcT === 0, col = hot ? '#ef4444' : me ? S.c : S.oc, w = 46, x = CW - w - 10, y = 8; if (S.pcT == null) return;
    g.save(); g.fillStyle = 'rgba(5,10,16,.86)'; g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, 40, 8); else g.rect(x, y, w, 40); g.fill(); g.stroke();
    g.fillStyle = hot ? '#fca5a5' : '#fff'; g.font = '900 20px Orbitron,Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), x + w / 2, y + 16); g.font = '700 7.5px "JetBrains Mono",monospace'; g.fillStyle = 'rgba(255,255,255,.65)'; g.fillText('POSESIÓN', x + w / 2, y + 32); g.restore();
  }
  function rebMark(S) {
    var R = S.ball.rb; if (!R) return; var g = S.g, P = P3(S, R.x1, R.y1, 0), f = clamp(R.t / R.T, 0, 1), r = (14 + 34 * (1 - f)) * P.s; g.save(); g.strokeStyle = '#fde047'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(P.x, P.y, r, r * .55, 0, 0, 6.283); g.stroke(); g.fillStyle = 'rgba(253,224,71,.25)'; g.beginPath(); g.ellipse(P.x, P.y, 13 * P.s, 7 * P.s, 0, 0, 6.283); g.fill(); g.restore();
  }
  /* reloj del fútbol: dos partes; 30 s de descuento (de reloj de partido) por gol de esa parte; no se pita con un ataque en marcha */
  function attackLive(S) {
    var b = S.ball, cf = S.cf; if (S.setup) return false;
    if (b.owner) return uOf(S, b.owner.t, b.owner.x) > .64;
    return (b.x < cf.W * .3 || b.x > cf.W * .7) && Math.hypot(b.vx, b.vy) > 60;
  }
  function clockFut(S) {
    var cf = S.cf, o = S.o, hl = o.half ? cf.T / 2 : cf.T, mins = o.half ? 45 : 30, base = o.half ? (S.h2 ? 45 : 0) : 90;
    if (S.hEnd == null) S.hEnd = hl;
    /* G1c · descuento en tiempo del RELOJ del partido: 30 s por gol de esa parte (menos de 1 s real). Se ve como 45+1, 90+1… */
    var es = (S.hg || 0) * 30, ex = es / 60 * hl / mins, endAt = S.hEnd + ex, el = S.t - (S.h2 ? S.h2s : 0), m = Math.floor(el / hl * mins), add = Math.max(1, Math.ceil(es / 60));
    if (m >= mins) { S.clock((base + mins) + '+' + add + '′'); if (!S.addOn) { S.addOn = 1; S.clkEl = KG.$('#pt-clk', o.host); if (S.clkEl) S.clkEl.classList.add('add'); if (es) comment(S, 'Descuento: ' + Math.floor(es / 60) + ':' + (es % 60 ? '30' : '00') + ' de reloj', 2000); } }
    else { S.clock((base + m) + '′'); if (S.addOn) { S.addOn = 0; if (S.clkEl) S.clkEl.classList.remove('add'); } }
    if (S.t >= endAt) {
      if (attackLive(S) && S.t < endAt + 30) { if (!S.lastPlay) { S.lastPlay = 1; comment(S, 'El árbitro deja terminar la jugada'); } return; }
      S.lastPlay = 0; KG.crowd.whistle(o.half && !S.h2 ? 2 : 3); refSig(S, 'whistle', 2);
      if (o.half && !S.h2) halfTime(S); else endTeam(S);
    }
  }
  function stepTeam(S, dt) {
    var o = S.o, cf = S.cf, ps = S.ps, b = S.ball, sMe = cf.spd * (1 + clamp((o.me.r - o.opp.r) / 260, -.12, .12)), sOp = cf.spd * (S.fut || S.bas ? .91 + .07 * iqOf(S, 1) : .93) * (1 + clamp((o.opp.r - o.me.r) / 260, -.12, .12)), SP = [sMe, sOp];
    stepExtras(S, dt);
    if (S.setup) { if (S.bas) stepSetupB(S, dt); else stepSetup(S, dt); S.act = S.actT[0]; return; }
    if (S.freeze > 0) { S.freeze -= dt; return; }
    S.t += dt; if (b.owner) { if (b.owner.t === 0) S.own += dt; S.tt += dt; }
    if (b.noT > 0) b.noT -= dt; if (S.passT > 0) S.passT -= dt; S.shotCd[0] -= dt; S.shotCd[1] -= dt; S.tcd[0] -= dt; S.tcd[1] -= dt;
    ps.forEach(function (q) { if (q.stun > 0) q.stun -= dt; if (q.dash > 0 && q !== S.actT[q.t]) q.dash = 0; });
    /* 1 · cada controlador decide (mismas entradas para todos) */
    [0, 1].forEach(function (t) { var k = ctlOf(S, t); if (k === 'local') localInput(S, t, dt); else if (k === 'remote') remoteInput(S, t); else aiInput(S, t, dt); });
    S.act = S.actT[0];
    var mine = ps.filter(function (q) { return q.t === 0; }), opp = ps.filter(function (q) { return q.t === 1; });
    var meOwn = b.owner && b.owner.t === 0, opOwn = b.owner && b.owner.t === 1, loose = !b.owner;
    /* Anti pérdida de tiempo: si tu equipo tiene el balón y no progresa hacia la portería, la presión rival crece cada segundo */
    if (meOwn && !S.bas && ctlOf(S, 0) === 'local') { var px = b.owner.x; if (S.progX == null || px > S.progX + 28 || b.owner !== S.progOwner && px > S.progX - 10) { S.progX = px; S.stall = 0; } else S.stall = (S.stall || 0) + dt; S.progOwner = b.owner; if (S.stall > 2.6 && !S.pressTip) { S.pressTip = 1; S.tip = '¡El rival aprieta! Avanza o pásala'; S.tipT = 1.4; } }
    else { S.progX = null; S.stall = 0; S.pressTip = 0; }
    var press = meOwn && S.stall > 2.2 ? clamp((S.stall - 2.2) / 3, 0, 1) : 0;
    /* 2 · movimiento: el activo de cada equipo con su controlador; el resto se coloca solo (apoyo, repliegue, presión) */
    if (S.bas) stepBas(S, dt, SP); else stepFut(S, dt, SP, sMe, sOp, press, mine, opp);
    ps.forEach(function (q) { if (q.out) return; q.x = clamp(q.x + q.vx * dt, 26, cf.W - 26); q.y = clamp(q.y + q.vy * dt, 26, cf.H - 26); q.run = (q.run || 0) + Math.hypot(q.vx, q.vy) * dt * .09; });
    if (S.bas) bodiesB(S);
    /* balón */
    if (b.owner) { var ow3 = b.owner, tc = S.fut ? 12.5 + 3.5 * Math.abs(Math.sin((ow3.run || 0) * .5)) * Math.min(1, Math.hypot(ow3.vx, ow3.vy) / 120) : 17; b.x = ow3.x + ow3.fx * tc; b.y = ow3.y + ow3.fy * tc; b.vx = b.vy = 0; if (S.fut) { b.z = b.vz = 0; S.ballZ = 0; } if (S.bas) S.ballZ = Math.abs(Math.sin(S.t * 8.5)) * 13; }
    else if (b.rb) stepReb(S, dt);
    else { if (S.bas) S.ballZ = b.target ? 15 : 0; if (S.fut) { b.z = (b.z || 0) + (b.vz || 0) * dt; b.vz = (b.vz || 0) - BG * dt; if (b.z <= 0) { b.z = 0; b.vz = b.vz < -60 ? -b.vz * .5 : 0; } S.ballZ = b.z; } b.x += b.vx * dt; b.y += b.vy * dt; var fr = Math.pow(.45, dt * 1.6); b.vx *= fr; b.vy *= fr; if (b.target && S.passT > 0) { var tdx = b.target.x - b.x, tdy = b.target.y - b.y, td = Math.hypot(tdx, tdy) || 1, sp2 = Math.hypot(b.vx, b.vy); b.vx += (tdx / td * sp2 - b.vx) * clamp(3 * dt, 0, 1); b.vy += (tdy / td * sp2 - b.vy) * clamp(3 * dt, 0, 1); }
      if (b.x < 26 || b.x > cf.W - 26) { b.vx *= -.6; b.x = clamp(b.x, 26, cf.W - 26); } if (b.y < 26 || b.y > cf.H - 26) { b.vy *= -.6; b.y = clamp(b.y, 26, cf.H - 26); }
      var bestP = null, bdp = 1e9; (S.keep ? ps.concat(S.keep) : ps).forEach(function (q) { if (S.fut && b.z > 26) return; if (q.gk && !(b.target === q || inArea(S, q.t, b.x, b.y))) return; if (q.out || q.stun > 0 || (q === b.noPick && b.noT > 0)) return; var d = Math.hypot(q.x - b.x, q.y - b.y), reach = (b.target === q ? 26 : S.bas && b.target && b.target.t !== q.t ? 10 : 21); if (d < reach && d < bdp && Math.hypot(b.vx, b.vy) < 640) { bdp = d; bestP = q; } }); if (bestP) { if (S.bas) tookB(S, bestP); if (S.fut && b.lastFrom && b.lastFrom !== bestP) { if (b.lastFrom.t === bestP.t) b.lastFrom.st.pas++; else S.wonT[bestP.t] = S.t; } b.lastFrom = null; b.owner = bestP; b.target = null; S.actT[bestP.t] = bestP; if (S.fut) { b.z = b.vz = 0; if (bestP.gk) { S.gkHold = 0; bestP.vx = bestP.vy = 0; comment(S, (bestP.t ? 'Juega atrás con ' : 'Balón para tu portero, ') + shortN(bestP.nm), 1400); if (bestP.t === 0 && ctlOf(S, 0) === 'local') { S.tip = 'Portero: PASE o DESPEJE, te pueden presionar'; S.tipT = 1.6; } } } } }
    /* robos al contacto (los dos equipos con la misma regla; el jugador activo aprieta más) */
    if (b.owner) { var car = b.owner, foes = car.t ? mine : opp;
      foes.forEach(function (f) { if (S.bas) { if (b.owner === car && f.stun <= 0 && car.stun <= .01 && Math.hypot(f.x - car.x, f.y - car.y) < 29) { var pb = .05 * (car.t ? o.me.def / o.opp.att : o.opp.def / o.me.att) * (f === S.actT[f.t] ? 1.4 : 1) * (S.tac[f.t] === 'press' ? 1.2 : 1) * (f.sk === 'robo' ? 1.3 : 1) * (car.sk === 'control' ? .7 : 1) * (car.en < .2 ? 1.5 : 1); if (Math.random() < pb * dt) { b.owner = f; car.stun = .6; S.actT[f.t] = f; f.st.stl++; S.wonT[f.t] = S.t; S.asF = null; possB(S, f.t); KG.beep(180, .07, 'sawtooth', .04); comment(S, 'Robo de ' + shortN(f.nm), 1500); } } return; } if (b.owner !== car || f.out || f.stun > 0 || car.stun > .01) return; var d = Math.hypot(f.x - car.x, f.y - car.y); if (d < 28) { var pr = clamp(.85 * (car.t ? o.me.def / o.opp.att : o.opp.def / o.me.att), .35, 1.6) * (f === S.actT[f.t] ? 1.7 : 1) * (!car.t ? 1 + press * 1.6 : (S.pressMul || 1)) * (f.sk === 'robo' ? 1.3 : 1) * (car.sk === 'control' ? .7 : 1); if (Math.random() < pr * dt * 2.2) { b.owner = f; car.stun = .7; car.vx = -car.fx * 60; car.vy = -car.fy * 60; S.actT[f.t] = f; KG.beep(180, .07, 'sawtooth', .04); S.tipT = .01; if (S.fut) { f.st.stl++; S.wonT[f.t] = S.t; comment(S, 'Robo de ' + shortN(f.nm)); } } } }); }
    /* 3 · botones de los dos equipos */
    if (doActs(S, 0)) return; if (doActs(S, 1)) return;
    S.act = S.actT[0];
    if (S.tipT > 0) { S.tipT -= dt; if (S.tipT <= 0) S.tip = ''; }
    S.hist.push({ p: ps.map(function (q) { return [q.x, q.y, q.fx, q.fy]; }), b: [b.x, b.y] }); if (S.hist.length > 96) S.hist.shift();
    var heat = b.owner && b.owner.t === 0 ? clamp((b.x - cf.W * .45) / (cf.W * .5), 0, 1) : b.owner && b.owner.t === 1 ? clamp((cf.W * .4 - b.x) / (cf.W * .4), 0, .6) : .15; S.heat = heat;
    if (S.fut || S.bas) { KG.crowd.tension(heat); S.chantT = (S.chantT == null ? 9 : S.chantT) - dt; if (S.chantT <= 0) { S.chantT = 13 + Math.random() * 10; if (heat > .25 || Math.random() < .5) KG.crowd.chant(); } if (b.owner && b.owner.t === 1) { S.oppHold = (S.oppHold || 0) + dt; if (S.oppHold > 7) { S.oppHold = -6; KG.crowd.boo(true); } } else S.oppHold = 0; }
    if (S.fut) {
      /* G1b · idea 2: dominio (posesión y avance de los últimos segundos); un asedio largo lo comenta la tele */
      var dT = b.owner ? (b.owner.t ? -1 : 1) * (.25 + .75 * uOf(S, b.owner.t, b.owner.x)) : 0; S.dom += (dT - S.dom) * Math.min(1, dt * .18); S.domT -= dt;
      if (S.domT <= 0 && Math.abs(S.dom) > .6) { S.domT = 20; comment(S, S.dom > 0 ? 'Asedio de ' + o.me.name + ': el rival no sale de su área' : o.opp.n + ' aprieta: aguanta atrás', 2400); }
      clockFut(S); return;
    }
    clockBas(S, dt);
  }
  function shootMine(S) { S.pause = true; S.mode = 'shot'; KG.beep(240, .08, 'square', .06); var sh0 = S.ball.owner || S.act, cf0 = S.cf, dB = sh0 ? Math.hypot(cf0.W - 18 - sh0.x, cf0.H / 2 - sh0.y) : 200, side0 = sh0 ? clamp((sh0.y - cf0.H / 2) / (cf0.H * .42), -1, 1) : 0; if (S.fut && sh0) comment(S, 'Dispara ' + shortN(sh0.nm) + '…', 1200);
    S.o.shot('shoot', { rating: S.o.opp.gk + (S.o.sport === 'futbol' ? Math.round(clamp((dB - 140) / 16, 0, 15)) : 0), label: S.o.label, cel: false, side: Math.abs(side0) > .45 ? (side0 < 0 ? -1 : 1) : 0, dist: dB, ang: side0, sk: S.fut && sh0 ? (sh0.sk || '') : undefined, who: sh0 && sh0.nm, gk: S.gkN && S.gkN[1] }, function (res) { S.pause = false; S.shots++; if (S.fut) S.dom = clamp(S.dom + .3, -1, 1); if (S.fut && sh0) sh0.st.sh++; if (res.out === 'gol') { if (S.o.sport === 'futbol') KG.crowd.roar(true); S.gf += S.o.val(res.col); S.board(); S.bump('#pt-a'); if (S.fut) { S.hg++; if (sh0) sh0.st.g++; S.scorer = sh0; S.isContra = S.t - S.wonT[0] < 8; if (S.isContra) S.contra++; S.goalType = res.fire ? 'fire' : res.perfect ? 'escuadra' : S.isContra ? 'contra' : ''; if (res.perfect) S.esc++; } replay(S, res, 0); } else { S.tip = res.out === 'parada' ? '¡Paradón del rival!' : '¡Fuera!'; S.tipT = 1.4; if (S.fut) { if (res.out === 'parada') { S.gkSv[1]++; comment(S, '¡Paradón de ' + shortN(S.gkN[1]) + '!'); } KG.crowd.uy(); if (res.corner) { cornerKick(S, 0, res); return; } restart(S, 1, 'gk', false); } else reset(S, 1); S.mode = 'play'; } }); }
  function shootOpp(S) { S.pause = true; S.mode = 'shot'; var sh1 = S.ball.owner; if (S.fut && sh1) comment(S, 'Dispara ' + shortN(sh1.nm) + '…', 1200); var dB1 = sh1 ? Math.hypot(sh1.x - 18, S.cf.H / 2 - sh1.y) : 200, ang1 = sh1 ? -clamp((sh1.y - S.cf.H / 2) / (S.cf.H * .42), -1, 1) : 0; S.o.shot('save', { rating: S.o.me.gk, label: S.o.label, who: sh1 && sh1.nm, gk: S.gkN && S.gkN[0], sk: S.fut ? (S.gkSk ? 'save' : '') : undefined, dist: S.fut ? dB1 : undefined, ang: S.fut ? ang1 : undefined, iq: S.fut ? iqOf(S, 1) : undefined }, function (res) { S.pause = false; if (S.fut) S.dom = clamp(S.dom - .3, -1, 1); S.shotsOpp = (S.shotsOpp || 0) + 1; if (S.fut && sh1) sh1.st.sh++; if (res.out === 'gol') { S.ga += S.o.val(res.col); S.board(); S.bump('#pt-b'); if (S.fut) { S.hg++; if (sh1) sh1.st.g++; } S.mode = 'wait'; S.netHit = { t: performance.now(), side: 0 }; KG.sfx.bad(); var ban = function () { S.banner(S.o.sport === 'futbol' ? 'GOL RIVAL' : 'CANASTA RIVAL', (S.fut && sh1 ? shortN(sh1.nm) + ' · ' : S.o.opp.n + ' · ') + S.gf + ' – ' + S.ga, 'theirs', 1100, function () { if (S.fut) restart(S, 0, 'kick'); else reset(S, 0); S.mode = 'play'; }); }; var celR = { color: S.oc, sub: (S.o.sport === 'futbol' ? 'Gol de ' : 'Canasta de ') + (S.fut && sh1 ? sh1.nm : S.o.opp.n), ms: 2000 }; if (S.fut) { S.netHit.y = S.cf.H / 2 + (res.u != null ? (.5 - clamp(res.u, .05, .95)) * 120 : 0); kCel(S, ban, 1, celR); } else { celR.done = ban; if (window.KGA) KGA.celebrate(celR); else ban(); } } else { if (S.o.sport === 'futbol') KG.crowd.roar(false); S.tip = '¡Defendido!'; S.tipT = 1.4; KG.sfx.ok(); if (S.fut) { if (res.out === 'parada') { S.gkSv[0]++; comment(S, '¡Paradón de ' + shortN(S.gkN[0]) + '!'); } if (res.corner) { cornerKick(S, 1, res); return; } restart(S, 0, 'gk', false); } else reset(S, 0); S.mode = 'play'; } }); }
  function replay(S, res, who) {
    S.mode = 'replay'; S.ri = 0; S.rh = S.hist.slice(-84).map(function (h) { return { p: h.p, b: [h.b[0], h.b[1], 0] }; }); KG.sfx.win(); S.netHit = null;
    /* la repetición termina con el balón entrando en la red (con altura real), a cámara lenta */
    var lf = S.rh[S.rh.length - 1]; if (lf) { var cf1 = S.cf, fut = S.o.sport === 'futbol', gx = fut ? cf1.W - 8 : cf1.W - 62, gy = cf1.H / 2 + (fut ? (res.u != null ? (clamp(res.u, .03, .97) - .5) * 124 : ((res.col == null ? 1 : res.col) - 1) * 42) : 0), gz = fut ? (res.v != null ? 4 + clamp(res.v, 0, 1) * 38 : 14 + Math.random() * 22) : 52, ce = fut && res.e ? res.e : 0, arc = fut && res.v != null ? 8 + clamp(res.v, 0, 1) * 18 : 26, k1; S.rRes = res; for (k1 = 1; k1 <= 18; k1++) { var t1 = k1 / 18; S.rh.push({ p: lf.p, b: [lf.b[0] + (gx - lf.b[0]) * t1, lf.b[1] + (gy - lf.b[1]) * t1 + ce * 46 * Math.sin(t1 * Math.PI), fut ? gz * t1 + Math.sin(t1 * Math.PI) * arc : 30 + Math.sin(t1 * Math.PI) * 70 + (gz - 30) * t1], hit: k1 === 18 }); } for (k1 = 0; k1 < 14; k1++) S.rh.push({ p: lf.p, b: [gx - (fut ? 4 : 0), gy, fut ? Math.max(0, gz - k1 * 3) : Math.max(0, 52 - k1 * 5)] }); }
    S.afterReplay = function () { kCel(S, function () { S.afterReplay2(); }); };
    S.afterReplay2 = function () { S.banner(S.o.sport === 'futbol' ? (S.isContra ? '¡GOL DE CONTRA!' : '¡GOOOL!') : S.bTxt, (S.scorer ? shortN(S.scorer.nm) : S.o.me.name) + ' · ' + S.gf + ' – ' + S.ga, 'mine', 1300, function () { restart(S, 1, 'kick', S.bas ? false : undefined); S.mode = 'play'; }, true); S.mode = 'wait'; };
  }
  /* celebración: el equipo que marca corre al córner y salta; el otro vuelve andando a SU campo, a su sitio para sacar.
     t = equipo que marca (0 tú, 1 rival); c0 = opciones de KGA.celebrate para el gol rival */
  function kCel(S, cb, t, c0) {
    t = t || 0; var cf = S.cf, mine = S.ps.filter(function (q) { return q.t === t && !q.out; }), dir = t ? -1 : 1, cx = t ? 70 : cf.W - 70, cy = Math.random() < .5 ? 60 : cf.H - 60;
    S.kc = { t: 0, cb: cb, tm: t, from: mine.map(function (q) { return [q.x, q.y]; }), tg: mine.map(function (q, i) { return [cx - dir * ((i % 2) * 34 + Math.floor(i / 2) * 18), cy + (cy < cf.H / 2 ? 1 : -1) * (Math.floor(i / 2) * 30 + (i % 2) * 12)]; }), mine: mine, celDone: false };
    S.ps.forEach(function (q) { q.vx = q.vy = 0; q.z = 0; }); S.ball.owner = null; S.ball.target = null; S.ball.vx = S.ball.vy = 0; S.ball.z = S.ball.vz = 0; S.ballZ = 0; S.ball.x = t ? 10 : cf.W - 10; S.ball.y = S.fut && S.netHit && S.netHit.y ? S.netHit.y : cf.H / 2; S.tip = ''; S.act = null; S.actT = [null, null]; S.mode = 'kcel'; S.aftGoal = 1; if (!t) { S.cheer = 1; KG.crowd.roar(true); } refSig(S, 'point', 1.6);
    var opt = t ? c0 : { color: S.c, sub: (S.o.sport === 'futbol' ? '¡Gol de ' : '¡Canasta de ') + (S.scorer ? S.scorer.nm : S.o.me.name) + '!', style: S.o.celStyle, type: S.goalType || '', ms: 2600 };
    opt.done = function () { S.kc.celDone = true; }; if (window.KGA) KGA.celebrate(opt); else S.kc.celDone = true; if (!t) S.goalType = '';
  }
  function drawK(S, dt) {
    var K = S.kc, cf = S.cf, e; K.t += dt; e = clamp(K.t / 1.1, 0, 1); e = 1 - Math.pow(1 - e, 3); stepExtras(S, dt);
    K.mine.forEach(function (q, ix) { var f = K.from[ix], t2 = K.tg[ix] || K.tg[0]; q.x = f[0] + (t2[0] - f[0]) * e; q.y = f[1] + (t2[1] - f[1]) * e; var dx = t2[0] - f[0], dy = t2[1] - f[1], d = Math.hypot(dx, dy) || 1; q.run = (q.run || 0) + (e < 1 ? dt * 14 : 0); if (e < 1) { q.fx = dx / d; q.fy = dy / d; q.z = 0; } else { q.fx = K.tm ? 1 : -1; q.fy = 0; q.z = Math.abs(Math.sin(K.t * 8 + ix * 1.3)) * 10; q.arms = 1; } });
    S.ps.forEach(function (q) {
      if (q.t === K.tm || q.out) return;
      if (S.bas) { var ox = cf.W * .78, oy = cf.H * (.2 + .6 * q.i / Math.max(1, cf.form.length - 1)); q.x += (ox - q.x) * .02; q.y += (oy - q.y) * .02; q.fx = -1; q.fy = 0; q.run = (q.run || 0) + dt * 5; return; }
      /* fútbol: cada uno a su sitio del saque, en su propio campo, andando */
      var u = [.14, .3, .44, .48][q.i], gx = ux(S, q.t, u), gy = q.i === 3 ? cf.H / 2 : q.by; moveTo(q, gx, gy, 125, dt); q.x += q.vx * dt; q.y += q.vy * dt; var v = Math.hypot(q.vx, q.vy); q.run = (q.run || 0) + v * dt * .09; if (v > 12) { q.fx = q.vx / v; q.fy = q.vy / v; } else { q.fx = q.t ? -1 : 1; q.fy = 0; }
    });
    drawTeam(S, { ps: S.ps, ball: S.ball }, false);
    if ((K.celDone && K.t > 2.2) || K.t > 4.5) { S.mode = 'wait'; S.ps.forEach(function (q) { q.z = 0; q.arms = 0; q.vx = q.vy = 0; }); var cb = K.cb; K.cb = null; if (cb) cb(); }
  }

  /* G1b · repetición: estela del balón en los últimos fotogramas (en llamas si el tiro lo era) */
  function replayTrail(S, fi) {
    var g = S.g, fire = S.rRes && S.rRes.fire, k; g.save();
    for (k = 9; k >= 1; k--) { var h = S.rh[fi - k]; if (!h) continue; var P = P3(S, h.b[0], h.b[1], (h.b[2] || 0) + 6), a = (10 - k) / 10; g.globalAlpha = a * (fire ? .7 : .35); g.fillStyle = fire ? (k % 3 ? '#fb923c' : '#fde047') : '#ffffff'; g.beginPath(); g.arc(P.x, P.y, Math.max(1.5, 5 * P.s * a), 0, 6.283); g.fill(); }
    g.restore();
  }
  /* ───── G1b · idea 7: córner tras un despeje del portero. El balón cae al área y se remata de cabeza con un toque a tiempo
     (TIRO o tocar la pantalla cuando el aro se cierra). En el córner rival, el mismo toque despeja. ───── */
  function cornerKick(S, t, res) {
    var cf = S.cf, dir = t ? -1 : 1, gx = t ? 18 : cf.W - 18, lft = res && res.u != null ? res.u < .5 : Math.random() < .5, top = t ? !lft : lft;
    var fy = top ? 30 : cf.H - 30, tx = gx - dir * (70 + Math.random() * 45), ty = cf.H / 2 + (Math.random() - .5) * 100, att = live(S, t), def = live(S, 1 - t);
    S.corners[t]++; S.act = null; S.mode = 'corner'; S.pause = true; S.tip = ''; S.ball.owner = null; S.ball.target = null; S.ball.vx = S.ball.vy = 0; S.ball.x = t ? 26 : cf.W - 26; S.ball.y = fy; S.ballZ = 0; S.ball.z = S.ball.vz = 0; refSig(S, 'point', 1.2);
    var taker = att.filter(function (q) { return q.i === 1; })[0] || att[0], box = att.filter(function (q) { return q !== taker; });
    taker.x = S.ball.x - dir * 6; taker.y = fy + (top ? -4 : 4); taker.fx = -dir * .2; taker.fy = top ? 1 : -1;
    var spots = [[0, 0], [-40, -50], [-36, 54], [-96, 4]];
    box.forEach(function (q, i) { var sp0 = spots[i % spots.length]; q.x = clamp(tx + dir * sp0[0], 40, cf.W - 40); q.y = clamp(ty + sp0[1], 40, cf.H - 40); q.fx = dir; q.fy = 0; q.vx = q.vy = 0; q.z = 0; });
    def.forEach(function (q, i) { var m = box[i % Math.max(1, box.length)] || taker; q.x = clamp(m.x + dir * 22, 30, cf.W - 30); q.y = m.y + (i % 2 ? 12 : -12); q.fx = -dir; q.fy = 0; q.vx = q.vy = 0; q.z = 0; });
    var hdr = box.slice().sort(function (a, b) { return Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty); })[0] || taker;
    S.ck = { t: t, tm: 0, fx: S.ball.x, fy: fy, tx: hdr.x + dir * 6, ty: hdr.y, hdr: hdr, taker: taker, tap: -1, gx: gx, gy: cf.H / 2 + (Math.random() - .5) * 96, res: null, T: 2.4 };
    S.acts.shoot = 0; S.acts.pass = 0; S.onDown = function () { if (S.mode === 'corner' && S.ck && S.ck.tap < 0 && S.ck.tm > 1.05) S.ck.tap = S.ck.tm; };
    comment(S, 'Córner para ' + (t ? S.o.opp.n : S.o.me.name), 2000); KG.crowd.tension(.9); KG.beep(520, .1, 'triangle', .05);
  }
  function stepCorner(S, dt) {
    var K = S.ck, b = S.ball, g = S.g, cf = S.cf, loc = ctlOf(S, 0) === 'local'; K.tm += dt; stepExtras(S, dt);
    if (K.tap < 0 && K.tm > 1.05 && (S.acts.shoot || S.acts.pass)) K.tap = K.tm; S.acts.shoot = 0; S.acts.pass = 0;
    var T = K.T, f = clamp((K.tm - 1.1) / (T - 1.1), 0, 1), h = K.hdr;
    if (K.tm < 1.1) { K.taker.run = (K.taker.run || 0) + dt * 6; }
    else if (K.tm < T) { var e = f; b.x = K.fx + (K.tx - K.fx) * e; b.y = K.fy + (K.ty - K.fy) * e; S.ballZ = Math.sin(e * Math.PI) * 95 * (1 - e * .45) + 33 * e; h.z = Math.max(0, Math.sin(clamp((K.tm - (T - .45)) / .5, 0, 1) * Math.PI)) * 14; }
    else if (!K.res) {
      /* remate: calidad del toque (q) → gol, parada o fuera */
      var q = K.tap < 0 ? (ctlOf(S, K.t) === 'ai' && K.t === 0 ? .5 : 0) : clamp(1 - Math.abs(K.tap - T) / .32, 0, 1), pG;
      if (K.t === 0) pG = loc ? (q > .5 ? clamp(.22 + .6 * (q - .5) / .5 - (S.o.opp.gk - 75) / 220, .08, .82) : q > .2 ? .06 : .02) : clamp(.18 - (S.o.opp.gk - 75) / 300, .06, .3);
      else pG = clamp(.16 + .22 * iqOf(S, 1) - (S.o.me.gk - 75) / 250, .06, .42) * (loc ? 1 - .85 * q : 1);
      var goal = Math.random() < pG, wide = !goal && Math.random() < .5; K.res = { goal: goal, wide: wide, q: q, t0: K.tm }; if (K.t === 0) S.shots++; else S.shotsOpp = (S.shotsOpp || 0) + 1; h.st.sh++;
      KG.beep(goal ? 880 : 300, .08, 'square', .05); comment(S, K.t === 0 && loc ? (q > .85 ? '¡Remate perfecto de ' + shortN(h.nm) + '!' : q > .5 ? 'Cabezazo de ' + shortN(h.nm) : q > 0 ? 'Remate a destiempo' : 'Nadie llega al balón') : (K.t === 1 && loc && q > .5 ? '¡Despeje a tiempo!' : 'Remata ' + shortN(h.nm)), 1500);
    }
    if (K.res) {
      var u = clamp((K.tm - K.res.t0) / .45, 0, 1), endY = K.res.wide ? K.gy + (K.gy < cf.H / 2 ? -110 : 110) : K.gy, endX = K.res.wide ? K.gx + (K.t ? -14 : 14) : K.gx;
      b.x = K.tx + (endX - K.tx) * u; b.y = K.ty + (endY - K.ty) * u; S.ballZ = (1 - u) * 33 + (K.res.goal ? 18 : K.res.wide ? 30 : 22) * u; h.z = Math.max(0, (h.z || 0) - dt * 40);
      if (u >= 1 && !K.done) {
        K.done = true; S.ballZ = 0; S.onDown = null; var scorer = h; S.ps.forEach(function (q) { q.z = 0; });
        if (K.res.goal) {
          S.netHit = { t: performance.now(), side: K.t ? 0 : 1, y: K.gy, z: 18 }; scorer.st.g++; S.hg++;
          if (K.t === 0) { S.gf += S.o.val(1); S.board(); S.bump('#pt-a'); S.hd++; S.scorer = scorer; S.goalType = 'cabeza'; KG.crowd.roar(true); setTimeout(function () { if (!G) return; kCel(S, function () { S.banner('¡GOL DE CABEZA!', shortN(scorer.nm) + ' · ' + S.gf + ' – ' + S.ga, 'mine', 1300, function () { restart(S, 1, 'kick'); S.mode = 'play'; S.pause = false; }, true); S.mode = 'wait'; }); }, 500); S.mode = 'wait'; }
          else { S.ga += S.o.val(1); S.board(); S.bump('#pt-b'); KG.sfx.bad(); S.mode = 'wait'; var ban = function () { S.banner('GOL RIVAL', 'De cabeza · ' + shortN(scorer.nm) + ' · ' + S.gf + ' – ' + S.ga, 'theirs', 1100, function () { restart(S, 0, 'kick'); S.mode = 'play'; S.pause = false; }); }; kCel(S, ban, 1, { color: S.oc, sub: 'Gol de cabeza de ' + scorer.nm, type: 'cabeza', ms: 2000 }); }
        } else { if (!K.res.wide) S.gkSv[K.t ? 0 : 1]++; if (K.t === 0) KG.crowd.uy(); else KG.crowd.roar(false); comment(S, K.res.wide ? 'El remate se va fuera' : '¡Atrapa ' + shortN(S.gkN[K.t ? 0 : 1]) + '!', 1500); restart(S, 1 - K.t, 'gk', false); S.mode = 'play'; S.pause = false; }
      }
    }
    drawTeam(S, { ps: S.ps, ball: S.ball }, false);
    /* aro que se cierra sobre el rematador y aviso */
    if (K.tm > 1.05 && K.tm < T + .1 && !K.res) {
      var P = P3(S, h.x, h.y, 0), rr = (16 + 70 * (1 - f)) * P.s, near = f > .82; g.save(); g.strokeStyle = near ? '#4ade80' : 'rgba(255,255,255,.85)'; g.shadowColor = near ? '#4ade80' : S.c; g.shadowBlur = 12; g.lineWidth = 3; g.beginPath(); g.ellipse(P.x, P.y, rr, rr * .55, 0, 0, 6.283); g.stroke(); g.setLineDash([4, 5]); g.beginPath(); g.ellipse(P.x, P.y, 16 * P.s, 16 * P.s * .55, 0, 0, 6.283); g.stroke(); g.restore();
    }
    if (K.tm < T && loc) { var CW = S.cw, fs = Math.round(clamp(CW * .034, 12, 18)); g.save(); g.textAlign = 'center'; g.font = '900 ' + Math.round(fs * 1.5) + 'px Orbitron,Inter,sans-serif'; g.fillStyle = '#fff'; g.shadowColor = K.t ? S.oc : S.c; g.shadowBlur = 16; g.fillText('CÓRNER', CW / 2, S.ch * .3); g.shadowBlur = 0; g.font = '700 ' + fs + 'px Inter,sans-serif'; g.fillStyle = K.t ? '#fecaca' : S.c; g.fillText(K.t ? 'Toca o pulsa el botón cuando el aro se cierre: despejas' : 'Toca o pulsa el botón cuando el aro se cierre: remate', CW / 2, S.ch * .3 + fs * 1.6, CW - 24); g.restore(); }
  }
  function endTeam(S) { if (S.mode === 'end') return; S.mode = 'end'; S.pause = true; KG.sfx.tick(); var rep0 = S.bas ? notesB(S) : S.fut ? notes(S) : null; S.banner('FINAL', S.o.me.name + ' ' + S.gf + ' – ' + S.ga + ' ' + S.o.opp.n, S.gf > S.ga ? 'mine' : 'theirs', 1500, function () { var d = S.done; stop(); var r = { gf: S.gf, ga: S.ga, shots: S.shots, poss: Math.round(S.own / Math.max(1, S.tt) * 100) }; if (rep0) { r.players = rep0.list; r.mvp = rep0.mvp; r.perf = S.bas ? 0 : S.contra; if (S.bas) { r.reb = S.rebs; r.blk = S.blks; r.conv = S.conv; } r.contra = S.contra; r.shotsOpp = S.shotsOpp; r.stl = S.ps.reduce(function (a, q) { return a + (q.t === 0 ? q.st.stl : 0); }, 0); r.hd = S.hd; r.esc = S.esc; r.corners = S.corners[0]; } d(r); }, S.gf > S.ga); }
  /* notas de 0 a 10 de cada jugador (y de los porteros) y jugador del partido */
  function notes(S) {
    var list = [], res = [S.gf - S.ga, S.ga - S.gf];
    S.ps.forEach(function (q) { var st = q.st, n = 6 + st.g * 1.1 + st.sh * .1 + st.stl * .22 + Math.min(1, st.pas * .035) - st.fo * .4 - (st.exp || 0) * .8 - (st.red ? 1.5 : 0) + (res[q.t] > 0 ? .4 : res[q.t] < 0 ? -.3 : 0); list.push({ n: q.nm, t: q.t, sk: q.sk || '', g: st.g, nota: Math.round(clamp(n, 3, 10) * 10) / 10 }); });
    [0, 1].forEach(function (t) { var conc = t ? S.gf : S.ga, n = 6 + S.gkSv[t] * .4 - conc * .45 + (res[t] > 0 ? .4 : res[t] < 0 ? -.3 : 0) + (conc === 0 ? .6 : 0); list.push({ n: S.gkN[t], t: t, gk: true, g: 0, nota: Math.round(clamp(n, 3, 10) * 10) / 10 }); });
    var mvp = list.slice().sort(function (a, b) { return b.nota - a.nota || (res[b.t] - res[a.t]); })[0];
    return { list: list, mvp: mvp };
  }
  function ppt(S, cb) {
    S.hold = true; var host = S.o.host, d = document.createElement('div'), O = [['piedra', 'Piedra'], ['papel', 'Papel'], ['tijera', 'Tijera']], BEAT = { piedra: 'tijera', papel: 'piedra', tijera: 'papel' };
    function draw(msg) { d.innerHTML = '<div class="pt-ht-in"><small class="kg-mono">Sorteo del saque</small><b class="pt-ht-sc" style="font-size:22px">Piedra, papel o tijera</b><p>' + (msg || 'Quien gane, saca de centro.') + '</p><div class="pt-ht-o pt-ppt">' + O.map(function (x) { return '<button type="button" data-k="' + x[0] + '"><b>' + x[1] + '</b></button>'; }).join('') + '</div></div>'; }
    d.className = 'pt-ht'; draw(); (host.querySelector('.pt') || host).appendChild(d); KG.sfx.tick();
    d.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || d.dataset.busy) return; var me = b.dataset.k, ai = O[Math.floor(Math.random() * 3)][0], nm = function (k) { return O.filter(function (x) { return x[0] === k; })[0][1]; };
      if (me === ai) { KG.beep(330, .08, 'triangle', .05); draw('Los dos sacáis ' + nm(me) + '. ¡Otra vez!'); return; }
      var win = BEAT[me] === ai ? 0 : 1; d.dataset.busy = 1; d.querySelector('p').textContent = nm(me) + ' contra ' + nm(ai) + ': ' + (win ? 'saca ' + S.o.opp.n : '¡sacas tú!'); if (win) KG.sfx.bad(); else KG.sfx.ok();
      setTimeout(function () { d.remove(); S.hold = false; cb(win); }, 1300);
    });
  }

  /* ═════════ ESTÉTICA BASE · cámara inclinada (2.5D): campo en perspectiva con gradas, focos, porterías con red y
     jugadores con volumen. Todo es dibujo 2D proyectado; la física sigue en el plano (no cambia la jugabilidad). ═════════ */
  var TILT = .62, TC = Math.cos(TILT), TS = Math.sin(TILT), ZK = .78;
  function hsh(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function camera(S, fx, fy, owner) {
    var cf = S.cf, CW = S.cw, CH = S.ch, pj = S.pj || (S.pj = {});
    if (!S.portrait) {
      var D = cf.H * 1.6, nY = cf.H / 2 + 26, fY = cf.H / 2 + 22, kN = D / (D - nY * TS), kF = D / (D + fY * TS), P1 = CW / ((cf.W + 60) * kN), P2 = CH * .78 / (nY * TC * kN + fY * TC * kF), P = Math.min(P1, P2);
      pj.D = D; pj.P = P; pj.cx = cf.W / 2; pj.cy = cf.H / 2; pj.ox = CW / 2; pj.oy = CH - 4 - nY * TC * kN * P; pj.full = true;
    } else {
      var P0 = S.sc * (S.zoom || 1), vw = CW / P0, vh = CH / (P0 * TC), tcx = vw >= cf.W ? cf.W / 2 : clamp(fx + (owner ? 60 : 0), vw / 2 - 30, cf.W - vw / 2 + 30), tcy = clamp(fy, Math.min(cf.H / 2, vh * .42 - 60), Math.max(cf.H / 2, cf.H - vh * .5 + 40));
      if (S.cx == null) { S.cx = tcx; S.cy = tcy; } else { S.cx += (tcx - S.cx) * .16; S.cy += (tcy - S.cy) * .16; }
      pj.D = Math.max(vh, 300) * 1.5; pj.P = P0; pj.cx = S.cx; pj.cy = S.cy; pj.ox = CW / 2; pj.oy = CH * .5; pj.full = false;
    }
  }
  function P3(S, x, y, z) { var pj = S.pj, v = y - pj.cy, k = pj.D / Math.max(40, pj.D - v * TS); return { x: pj.ox + (x - pj.cx) * pj.P * k, y: pj.oy + (v * TC - (z || 0) * ZK) * pj.P * k, s: pj.P * k }; }
  function quad(g, a, b, c, d) { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.closePath(); }
  /* G1c · césped y líneas del campo como trazos en perspectiva (antes eran una imagen por tiras y salían dentadas) */
  var PL = null;
  function pitchLines(cf) {
    var L = [], m = 18, W = cf.W, H = cf.H, w = 1.6;
    function seg(x0, y0, x1, y1) { var n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 90)), dx = (x1 - x0) / n, dy = (y1 - y0) / n, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w, ex = dx / l * w, ey = dy / l * w, i; for (i = 0; i < n; i++) { var a = x0 + dx * i - ex, b = y0 + dy * i - ey, c = x0 + dx * (i + 1) + ex, d = y0 + dy * (i + 1) + ey; L.push([a + nx, b + ny, c + nx, d + ny, c - nx, d - ny, a - nx, b - ny]); } }
    function rect(x, y, a, b) { seg(x, y, x + a, y); seg(x + a, y, x + a, y + b); seg(x + a, y + b, x, y + b); seg(x, y + b, x, y); }
    function arc(x, y, r, a0, a1) { var n = Math.max(r < 5 ? 10 : 6, Math.ceil(Math.abs(a1 - a0) * r / 7)), i; for (i = 0; i < n; i++) { var p = a0 + (a1 - a0) * i / n, q = a0 + (a1 - a0) * (i + 1) / n; var sx = x + Math.cos(p) * r, sy = y + Math.sin(p) * r, tx = x + Math.cos(q) * r, ty = y + Math.sin(q) * r, dx = tx - sx, dy = ty - sy, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w, o = .5 / l; L.push([sx - dx * o + nx, sy - dy * o + ny, tx + dx * o + nx, ty + dy * o + ny, tx + dx * o - nx, ty + dy * o - ny, sx - dx * o - nx, sy - dy * o - ny]); } }
    rect(m, m, W - 2 * m, H - 2 * m); seg(W / 2, m, W / 2, H - m); arc(W / 2, H / 2, 70, 0, 6.2832); arc(W / 2, H / 2, 2.2, 0, 6.2832);
    [0, 1].forEach(function (s0) {
      var x = s0 ? W - m : m, d = s0 ? -1 : 1, a = Math.acos(50 / 70); rect(s0 ? x - 150 : x, H / 2 - 130, 150, 260); rect(s0 ? x - 55 : x, H / 2 - 65, 55, 130); arc(x + d * 100, H / 2, 2, 0, 6.2832);
      /* medialuna: centro en el punto de penalti y solo la parte de FUERA del área (antes entraba dentro) */
      if (d > 0) arc(x + 100, H / 2, 70, -a, a); else arc(x - 100, H / 2, 70, Math.PI - a, Math.PI + a);
      arc(x, m, 13, d > 0 ? 0 : Math.PI / 2, d > 0 ? Math.PI / 2 : Math.PI); arc(x, H - m, 13, d > 0 ? -Math.PI / 2 : Math.PI, d > 0 ? 0 : Math.PI * 1.5);
    });
    return L;
  }
  function pitch(S) {
    var g = S.g, cf = S.cf, W = cf.W, H = cf.H, m = 18, i, k, sw = (W - 2 * m) / 12;
    g.fillStyle = '#0f6236'; quad(g, P3(S, 0, 0), P3(S, W, 0), P3(S, W, H), P3(S, 0, H)); g.fill();
    g.fillStyle = '#13703f'; g.beginPath(); for (i = 1; i < 12; i += 2) { var a = P3(S, m + i * sw, 0), b = P3(S, m + (i + 1) * sw, 0), c = P3(S, m + (i + 1) * sw, H), d = P3(S, m + i * sw, H); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.closePath(); } g.fill();
    g.fillStyle = 'rgba(255,255,255,.022)'; g.beginPath(); for (i = 0; i < 8; i += 2) { var e = P3(S, 0, i * H / 8), f = P3(S, W, i * H / 8), h = P3(S, W, (i + 1) * H / 8), l = P3(S, 0, (i + 1) * H / 8); g.moveTo(e.x, e.y); g.lineTo(f.x, f.y); g.lineTo(h.x, h.y); g.lineTo(l.x, l.y); g.closePath(); } g.fill();
    if (!PL || PL.W !== W) { PL = pitchLines(cf); PL.W = W; }
    g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); for (i = 0; i < PL.length; i++) { var q = PL[i]; for (k = 0; k < 8; k += 2) { var p = P3(S, q[k], q[k + 1]); if (k) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); } g.closePath(); } g.fill();
  }
  function drawGround(S) {
    var g = S.g, cf = S.cf, fut = S.o.sport === 'futbol', CH = S.ch, y, step = S.portrait ? 6 : 8;
    var sky = g.createLinearGradient(0, 0, 0, CH); sky.addColorStop(0, '#03060b'); sky.addColorStop(1, '#0a1220'); g.fillStyle = sky; g.fillRect(0, 0, S.cw, CH);
    var gr = fut ? ['#0a3f24', '#0b4a29'] : ['#20150d', '#2a1b10']; var a = P3(S, -140, -36), b = P3(S, cf.W + 140, -36), c = P3(S, cf.W + 140, cf.H + 70), d = P3(S, -140, cf.H + 70); var lg = g.createLinearGradient(0, a.y, 0, c.y); lg.addColorStop(0, gr[0]); lg.addColorStop(1, gr[1]); g.fillStyle = lg; quad(g, a, b, c, d); g.fill();
    if (fut) pitch(S); else { var K = S.bgK; for (y = 0; y < cf.H; y += step) { var y1 = Math.min(cf.H, y + step), p0 = P3(S, 0, y), p1 = P3(S, 0, y1); if (p1.y < -2 || p0.y > CH + 2) continue; var l = P3(S, 0, (y + y1) / 2), r = P3(S, cf.W, (y + y1) / 2); g.drawImage(S.bg, 0, y * K, cf.W * K, (y1 - y) * K, l.x, p0.y, r.x - l.x, p1.y - p0.y + .8); } }
    /* luz de los focos sobre el césped y sombra de la grada en el fondo */
    var mid = P3(S, cf.W / 2, cf.H / 2), rg = g.createRadialGradient(mid.x, mid.y, 10, mid.x, mid.y, S.cw * .7); rg.addColorStop(0, 'rgba(255,255,255,.06)'); rg.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = rg; quad(g, a, b, c, d); g.fill();
    var t0 = P3(S, 0, 0), t1 = P3(S, 0, 60), sh = g.createLinearGradient(0, t0.y, 0, t1.y); sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; quad(g, P3(S, -40, 0), P3(S, cf.W + 40, 0), P3(S, cf.W + 40, 60), P3(S, -40, 60)); g.fill();
  }
  /* ═════════ ESTADIO (G1) · un cuenco cerrado: gradas continuas en tres lados que se unen en las esquinas, pasillos,
     sector visitante, pared trasera con tira de luz, cubierta, torres de focos, banderas y público con bufandas y ola.
     El público se dibuja por lotes de color (pocas llamadas al lienzo) para que vaya fluido en el móvil. ═════════ */
  var RD0 = 40, RDS = 15, RZS = 11;
  function rD(r) { return RD0 + r * RDS; }
  function rZ(r) { return 4 + r * RZS; }
  function crowdBuild(S, R, spc) {
    var cf = S.cf, out = [], W = cf.W, H = cf.H, r, v, k = 0;
    function add(x, y, z, side, along, per) {
      var h = hsh(k * 1.37 + side * 91 + r * 7), h2 = hsh(k * 2.71 + 13), h3 = hsh(k * .91 + 47); k++;
      var away = side === 2 && y < H * .32, sh;
      if (away) sh = h < .72 ? 1 : h < .86 ? 2 : 3; else sh = h < .5 ? 0 : h < .62 ? 2 : h < .75 ? 3 : h < .85 ? 4 : h < .93 ? 5 : 6;
      out.push({ x: x, y: y, z: z, sh: sh, sk: Math.floor(h2 * 3), ph: h3 * 6.283, arm: h3 < .22, away: away, per: per, s: side });
    }
    var LF = H + 2 * rD(R), LW = W + 2 * rD(R);
    for (r = 0; r < R; r++) {
      var d = rD(r) + RDS * .5, z = rZ(r) + 1.5;
      for (v = -d + 8; v <= W + d - 8; v += spc) { if (((v + 4000) % 210) < 18) continue; add(v, -d, z, 1, v, LF + (v + d)); }
      for (v = -d + 8; v <= H + d - 8; v += spc) { if (((v + 4000) % 190) < 18) continue; add(-d, v, z, 0, v, H + d - v); add(W + d, v, z, 2, v, LF + LW + (v + d)); }
    }
    return out;
  }
  function drawStands(S) {
    var g = S.g, cf = S.cf, W = cf.W, H = cf.H, low = document.documentElement.classList.contains('kx-low'), R = low ? 9 : 14, spc = low ? 17 : 12.5, tm = S.tm || 0, cheer = S.cheer || 0, heat = S.heat || 0, r, i;
    if (!S.crowd || S.crowdR !== R) { S.crowd = crowdBuild(S, R, spc); S.crowdR = R; }
    var dT = rD(R), zT = rZ(R), CW = S.cw, CH = S.ch;
    /* pared trasera, tira de luz y cubierta (por detrás de todo) */
    var WH = 34, RF = 90, sides = [[[-dT, -dT], [W + dT, -dT]], [[-dT, H + dT], [-dT, -dT]], [[W + dT, -dT], [W + dT, H + dT]]];
    sides.forEach(function (sd, k) {
      var a = sd[0], b = sd[1], A0 = P3(S, a[0], a[1], zT), B0 = P3(S, b[0], b[1], zT), A1 = P3(S, a[0], a[1], zT + WH), B1 = P3(S, b[0], b[1], zT + WH);
      var gw = g.createLinearGradient(0, A1.y, 0, A0.y); gw.addColorStop(0, '#0a1120'); gw.addColorStop(1, '#141e31'); g.fillStyle = gw; quad(g, A0, B0, B1, A1); g.fill();
      /* palcos: ventanas iluminadas en la pared */
      g.fillStyle = 'rgba(255,236,190,.55)'; var n = k ? 14 : 26; for (i = 1; i < n; i++) { if (i % 5 === 0) continue; var u = i / n, wx = a[0] + (b[0] - a[0]) * u, wy = a[1] + (b[1] - a[1]) * u, p0 = P3(S, wx, wy, zT + 9), p1 = P3(S, wx + (b[0] - a[0]) / n * .6, wy + (b[1] - a[1]) / n * .6, zT + 17); g.fillRect(Math.min(p0.x, p1.x), Math.min(p0.y, p1.y), Math.max(1.5, Math.abs(p1.x - p0.x)), Math.max(1.2, Math.abs(p1.y - p0.y))); }
      /* tira LED del color del equipo bajo la cubierta */
      var L0 = P3(S, a[0], a[1], zT + WH - 4), L1 = P3(S, b[0], b[1], zT + WH - 4); g.save(); g.strokeStyle = 'rgba(' + S.rgb + ',.95)'; g.shadowColor = S.c; g.shadowBlur = 12; g.lineWidth = Math.max(1.5, 2.6 * L0.s); g.beginPath(); g.moveTo(L0.x, L0.y); g.lineTo(L1.x, L1.y); g.stroke(); g.restore();
      /* cubierta: voladizo que sale hacia el campo y sube */
      var oA = k === 0 ? [a[0], a[1] + 1] : [a[0], a[1]], ex = k === 0 ? [0, -RF] : k === 1 ? [-RF, 0] : [RF, 0];
      var C0 = P3(S, a[0] + ex[0], a[1] + ex[1], zT + WH + 26), C1 = P3(S, b[0] + ex[0], b[1] + ex[1], zT + WH + 26), F0 = P3(S, a[0] + (k === 0 ? 0 : k === 1 ? 26 : -26), a[1] + (k === 0 ? 26 : 0), zT + WH + 4), F1 = P3(S, b[0] + (k === 0 ? 0 : k === 1 ? 26 : -26), b[1] + (k === 0 ? 26 : 0), zT + WH + 4);
      void oA; var ru = g.createLinearGradient(0, Math.min(C0.y, C1.y), 0, Math.max(F0.y, F1.y)); ru.addColorStop(0, '#070b14'); ru.addColorStop(1, '#1a2438'); g.fillStyle = ru; quad(g, F0, F1, C1, C0); g.fill(); g.fillStyle = '#1b2539'; quad(g, A1, B1, F1, F0); g.fill();
      /* cerchas de la cubierta */
      g.strokeStyle = 'rgba(120,140,170,.28)'; g.lineWidth = 1; var nt = k ? 9 : 16; for (i = 0; i <= nt; i++) { var u2 = i / nt, t0 = { x: F0.x + (F1.x - F0.x) * u2, y: F0.y + (F1.y - F0.y) * u2 }, t1 = { x: C0.x + (C1.x - C0.x) * u2, y: C0.y + (C1.y - C0.y) * u2 }; g.beginPath(); g.moveTo(t0.x, t0.y); g.lineTo(t1.x, t1.y); g.stroke(); }
      /* borde de la cubierta con focos colgados */
      g.strokeStyle = 'rgba(210,222,240,.55)'; g.lineWidth = Math.max(1, 2 * F0.s); g.beginPath(); g.moveTo(F0.x, F0.y); g.lineTo(F1.x, F1.y); g.stroke();
      g.save(); g.shadowColor = '#fffbe6'; g.shadowBlur = 8; g.fillStyle = '#fffbe6'; var nl = k ? 8 : 18; for (i = 1; i < nl; i++) { var u3 = i / nl, lx = F0.x + (F1.x - F0.x) * u3, ly = F0.y + (F1.y - F0.y) * u3, lr = Math.max(1.4, 2.6 * F0.s); g.fillRect(lx - lr, ly, lr * 2, lr * 1.3); } g.restore();
    });
    /* gradas: cada fila es un escalón (huella y tabica) y se une con las de los fondos en diagonal */
    for (r = R - 1; r >= 0; r--) {
      var d0 = rD(r), d1 = rD(r + 1), z0 = rZ(r), z1 = rZ(r + 1), seat = r % 2 ? '#101a2b' : '#0d1625';
      var f = [P3(S, -d0, -d0, z0), P3(S, W + d0, -d0, z0), P3(S, W + d1, -d1, z1), P3(S, -d1, -d1, z1)];
      if (f[2].y < CH + 20) { g.fillStyle = seat; quad(g, f[0], f[1], f[2], f[3]); g.fill(); g.fillStyle = 'rgba(' + S.rgb + ',.07)'; g.fill(); }
      var L = [P3(S, -d0, H + d0, z0), P3(S, -d0, -d0, z0), P3(S, -d1, -d1, z1), P3(S, -d1, H + d1, z1)]; g.fillStyle = seat; quad(g, L[0], L[1], L[2], L[3]); g.fill();
      var Rr = [P3(S, W + d0, -d0, z0), P3(S, W + d0, H + d0, z0), P3(S, W + d1, H + d1, z1), P3(S, W + d1, -d1, z1)]; quad(g, Rr[0], Rr[1], Rr[2], Rr[3]); g.fill();
      /* borde del escalón */
      g.strokeStyle = 'rgba(160,180,210,.12)'; g.lineWidth = 1; g.beginPath(); g.moveTo(L[0].x, L[0].y); g.lineTo(f[0].x, f[0].y); g.lineTo(f[1].x, f[1].y); g.lineTo(Rr[1].x, Rr[1].y); g.stroke();
    }
    /* pasillos con escaleras */
    g.fillStyle = 'rgba(40,55,80,.55)';
    for (i = -4000 + 210 * Math.ceil((4000 - dT) / 210); i < W + dT; i += 210) { var ax = i; if (ax < -dT || ax > W + dT) continue; quad(g, P3(S, ax, -rD(0), rZ(0)), P3(S, ax + 18, -rD(0), rZ(0)), P3(S, ax + 18, -dT, zT), P3(S, ax, -dT, zT)); g.fill(); }
    /* público por lotes de color */
    var col = [S.c, S.oc, '#e5e7eb', '#1e293b', '#64748b', window.KGA ? KGA.shade(KGA.hexRgb(S.c), -.35) : S.c, '#fbbf24'], skin = ['#e2b48c', '#c68b62', '#8d5a3b'], P = [], Hd = [[], [], []], Arm = [], wave = S.wave, i0;
    for (i0 = 0; i0 < col.length; i0++) P.push([]);
    var CC = S.crowd, n = CC.length, xa = -60, xb = CW + 60;
    for (i = 0; i < n; i++) {
      var c = CC[i], q = P3(S, c.x, c.y, c.z); if (q.x < xa || q.x > xb || q.y < -30 || q.y > CH + 20) continue;
      var ss = q.s, jump = 0;
      if (wave && Math.abs(c.per - wave.p) < 70) jump = (1 - Math.abs(c.per - wave.p) / 70) * 9;
      var bob = (Math.sin(tm * (3 + 9 * cheer) + c.ph) * (.5 + 3.5 * cheer + 1.6 * heat) - jump - (cheer > .3 && Math.sin(tm * 7 + c.ph) > .5 ? 4 : 0)) * ss, bw = 7 * ss, bh = 8 * ss;
      P[c.sh].push(q.x - bw / 2, q.y - bh + bob, bw, bh);
      Hd[c.sk].push(q.x - 2.3 * ss, q.y - bh - 4.4 * ss + bob, 4.6 * ss, 4.4 * ss);
      if ((c.arm && (cheer > .25 || heat > .55)) || jump > 4) Arm.push(q.x + (c.arm ? 2 : -4) * ss, q.y - bh - 9 * ss + bob, 2.2 * ss, 8 * ss, c.away);
    }
    function batch(list, color, stride) { if (!list.length) return; g.fillStyle = color; g.beginPath(); for (var j = 0; j < list.length; j += stride) g.rect(list[j], list[j + 1], list[j + 2], list[j + 3]); g.fill(); }
    g.globalAlpha = .9; for (i = 0; i < col.length; i++) batch(P[i], col[i], 4); g.globalAlpha = 1;
    for (i = 0; i < 3; i++) batch(Hd[i], skin[i], 4);
    if (Arm.length) { var ah = [], aa = []; for (i = 0; i < Arm.length; i += 5) (Arm[i + 4] ? aa : ah).push(Arm[i], Arm[i + 1], Arm[i + 2], Arm[i + 3]); batch(ah, S.c, 4); batch(aa, S.oc, 4); }
    /* banderas grandes en la grada local */
    if (!low) [.16, .5, .84].forEach(function (u, k) { var fx = -dT + (W + 2 * dT) * u, fy = -rD(9), fz = rZ(9) + 6, base = P3(S, fx, fy, fz), top = P3(S, fx, fy, fz + 46), w0 = 40 * top.s, wv = Math.sin(tm * 3 + k) * 4 * top.s; g.strokeStyle = '#cbd5e1'; g.lineWidth = Math.max(1, 1.4 * top.s); g.beginPath(); g.moveTo(base.x, base.y); g.lineTo(top.x, top.y); g.stroke(); g.fillStyle = k === 1 ? '#f1f5f9' : S.c; g.beginPath(); g.moveTo(top.x, top.y); g.quadraticCurveTo(top.x + w0 * .5, top.y - wv * 2, top.x + w0, top.y + wv); g.lineTo(top.x + w0, top.y + 22 * top.s + wv); g.quadraticCurveTo(top.x + w0 * .5, top.y + 22 * top.s - wv * 2, top.x, top.y + 22 * top.s); g.closePath(); g.fill(); });
    /* torres de focos en las esquinas del fondo, por encima de la cubierta */
    [[-dT - 40, -dT - 40], [W + dT + 40, -dT - 40]].forEach(function (t, k) {
      var b0 = P3(S, t[0], t[1], zT + 20), b1 = P3(S, t[0], t[1], zT + 120); if (b1.y > CH || b1.y < 20) return;
      g.strokeStyle = '#1c2535'; g.lineWidth = Math.max(2, 5 * b1.s); g.beginPath(); g.moveTo(b0.x, b0.y); g.lineTo(b1.x, b1.y); g.stroke();
      var pw = 64 * b1.s, ph = 34 * b1.s, px = b1.x - pw / 2, py = b1.y - ph;
      var glow = g.createRadialGradient(b1.x, b1.y - ph / 2, 4, b1.x, b1.y - ph / 2, 170 * b1.s); glow.addColorStop(0, 'rgba(255,252,235,.5)'); glow.addColorStop(1, 'rgba(255,252,235,0)'); g.fillStyle = glow; g.fillRect(b1.x - 180 * b1.s, b1.y - ph / 2 - 180 * b1.s, 360 * b1.s, 360 * b1.s);
      g.fillStyle = '#111827'; g.fillRect(px - 2, py - 2, pw + 4, ph + 4);
      for (var yy = 0; yy < 3; yy++) for (var xx = 0; xx < 5; xx++) { g.fillStyle = '#fffbea'; g.fillRect(px + (xx + .15) * pw / 5, py + (yy + .15) * ph / 3, pw / 5 * .7, ph / 3 * .7); }
    });
    /* haz de luz muy suave sobre el campo */
    g.save(); g.globalCompositeOperation = 'lighter'; var cpt = P3(S, W / 2, H / 2, 0), bm = g.createRadialGradient(cpt.x, cpt.y, 10, cpt.x, cpt.y, CW * .6); bm.addColorStop(0, 'rgba(255,255,240,.05)'); bm.addColorStop(1, 'rgba(255,255,240,0)'); g.fillStyle = bm; g.fillRect(0, 0, CW, CH); g.restore();
    /* vallas LED: fondo (con texto) y detrás de las porterías (franjas que corren) */
    var a = P3(S, -RD0 + 6, -26, 14), b = P3(S, W + RD0 - 6, -26, 14), c2 = P3(S, W + RD0 - 6, -26, 0), d = P3(S, -RD0 + 6, -26, 0); var bg = g.createLinearGradient(0, a.y, 0, d.y); bg.addColorStop(0, '#0b1220'); bg.addColorStop(1, '#05080e'); g.fillStyle = bg; quad(g, a, b, c2, d); g.fill(); g.fillStyle = 'rgba(' + S.rgb + ',.9)'; g.fillRect(d.x, d.y - 1.5, c2.x - d.x, 2);
    boardText(S, -26, 7, -70, W + 150, 190, 0, 7);
    if (S.fut) [0, 1].forEach(function (sd) { var bx = sd ? W + 30 : -30, off = (tm * 60) % 60; for (var y0 = -20; y0 < H + 20; y0 += 30) { var yy0 = y0 + (sd ? off : -off) % 30, p0 = P3(S, bx, yy0, 0), p1 = P3(S, bx, yy0 + 30, 0), p2 = P3(S, bx, yy0 + 30, 11), p3 = P3(S, bx, yy0, 11); g.fillStyle = ((y0 / 30) | 0) % 2 ? 'rgba(' + S.rgb + ',.75)' : '#0b1220'; quad(g, p0, p1, p2, p3); g.fill(); } });
    /* banderines de córner */
    if (S.fut) [[18, 18], [W - 18, 18], [18, H - 18], [W - 18, H - 18]].forEach(function (cp, k) { var b0 = P3(S, cp[0], cp[1], 0), b1 = P3(S, cp[0], cp[1], 22); if (b0.y > CH + 10) return; g.strokeStyle = '#e5e7eb'; g.lineWidth = Math.max(1, 1.2 * b0.s); g.beginPath(); g.moveTo(b0.x, b0.y); g.lineTo(b1.x, b1.y); g.stroke(); var fw = 9 * b1.s, wv = Math.sin(tm * 5 + k) * 2 * b1.s; g.fillStyle = k % 2 ? S.oc : S.c; g.beginPath(); g.moveTo(b1.x, b1.y); g.lineTo(b1.x + fw, b1.y + 3 * b1.s + wv); g.lineTo(b1.x, b1.y + 6 * b1.s); g.closePath(); g.fill(); });
  }
  /* la ola: recorre las gradas cuando el partido está tranquilo */
  function waveStep(S, dt) { if (S.wave) { S.wave.p += dt * 420; if (S.wave.p > S.wave.end) S.wave = null; return; } S.waveT = (S.waveT == null ? 25 : S.waveT) - dt; if (S.waveT <= 0 && (S.heat || 0) < .3) { S.waveT = 40 + Math.random() * 25; var LF = S.cf.H + 2 * rD(S.crowdR || 14), LW = S.cf.W + 2 * rD(S.crowdR || 14); S.wave = { p: -80, end: LF * 2 + LW + 80 }; } }
  /* textos de las vallas LED: uno por panel, medidos para que nunca se toquen ni salgan cortados */
  function boardText(S, y, z, x0, x1, stp, off, mn, lim) {
    var g = S.g, i = 0, x, P0 = P3(S, x0, y, z), fs = Math.max(mn, 9 * P0.s), gap = stp * P0.s, T = [KG.BRAND_OS, KG.BRAND_WEB]; g.save(); g.font = '900 ' + fs + 'px Orbitron,Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    var ws = T.map(function (t) { return g.measureText(t).width; }), k = Math.ceil((Math.max(ws[0], ws[1]) + fs * 1.5) / gap);   /* pantallas pequeñas: menos rótulos, no encimados */
    for (x = x0 - off; x < x1; x += stp * k, i++) { var m0 = P3(S, x, y, z), n = i % 2, w = ws[n]; if (m0.x + w / 2 < 0 || m0.x - w / 2 > S.cw) continue; var al = 1; if (lim != null) { al = clamp((lim - 6 - m0.x - w / 2) / 40, 0, 1); if (!al) continue; } g.globalAlpha = al; g.fillStyle = n ? 'rgba(255,255,255,.8)' : 'rgba(' + S.rgb + ',1)'; g.fillText(T[n], m0.x, m0.y); }
    g.restore();
  }
  /* borde izquierdo (px del lienzo) de los botones si coinciden en altura con la franja y0-y1; si no, el ancho entero */
  function ctlLeft(S, y0, y1) {
    S.ctlN = (S.ctlN || 0) - 1; if (S.ctlN <= 0 || S.ctlCw !== S.cw) { S.ctlN = 30; S.ctlCw = S.cw; var r = S.cv.getBoundingClientRect(); S.ctlR = KG.$$('.pt-ctl .pt-b', S.o.host).map(function (e) { var b = e.getBoundingClientRect(); return [b.left - r.left, b.top - r.top, b.bottom - r.top]; }); }
    var x = S.cw; S.ctlR.forEach(function (b) { if (b[1] < y1 + 6 && b[2] > y0 - 6) x = Math.min(x, b[0] - 8); }); return x;
  }
  /* valla cercana (delante de todo, abajo) */
  function drawNearBoards(S) {
    var g = S.g, cf = S.cf, yb = cf.H + 14, a = P3(S, -150, yb, 15), b = P3(S, cf.W + 150, yb, 15), c = P3(S, cf.W + 150, yb, 0), d = P3(S, -150, yb, 0); if (a.y > S.ch) return;
    var bg = g.createLinearGradient(0, a.y, 0, d.y); bg.addColorStop(0, 'rgba(10,16,28,.94)'); bg.addColorStop(1, 'rgba(3,6,11,.98)'); g.fillStyle = bg; quad(g, a, b, c, d); g.fill(); g.fillStyle = 'rgba(' + S.rgb + ',.85)'; g.fillRect(a.x, a.y, b.x - a.x, 2);
    /* G1c · el texto se corta antes de los botones (SPRINT, CAMBIAR, ENTRADA): no pasa por debajo de ellos */
    var x1 = ctlLeft(S, a.y, d.y); if (x1 < 60) return; g.save(); g.beginPath(); g.rect(0, a.y - 2, x1, d.y - a.y + 6); g.clip(); boardText(S, yb, 7.5, -150, cf.W + 200, 260, ((S.tm || 0) * 40) % 520, 8, x1); g.restore();
  }
  /* porterías con postes de volumen y red que se hunde con el gol */
  function drawGoal(S, side, col) {
    var g = S.g, cf = S.cf, x0 = side ? cf.W - 18 : 18, d = side ? 1 : -1, y0 = cf.H / 2 - 66, y1 = cf.H / 2 + 66, Z = 46, back = x0 + d * 26, i, j, nh = S.netHit && S.netHit.side === side ? (performance.now() - S.netHit.t) / 1000 : -1;
    function bulge(y, z) { if (nh < 0 || nh > 1.4) return 0; var dy = (y - (S.netHit.y || cf.H / 2)) / 50, dz = (z - (S.netHit.z || 20)) / 22; return Math.exp(-(dy * dy + dz * dz)) * Math.sin(Math.min(1, nh * 5) * Math.PI / 2) * Math.exp(-nh * 2.2) * 16 * d; }
    g.save(); g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.32)';
    var bp = function (y, z) { return P3(S, back + bulge(y, z), y, z * .9); };
    g.fillStyle = 'rgba(255,255,255,.04)'; quad(g, bp(y0, 0), bp(y0, Z), bp(y1, Z), bp(y1, 0)); g.fill();
    for (j = 0; j <= 6; j++) { var z = j * Z / 6; g.beginPath(); for (i = 0; i <= 14; i++) { var y = y0 + (y1 - y0) * i / 14, q = bp(y, z); if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); } g.stroke(); }
    for (i = 0; i <= 14; i++) { var yy = y0 + (y1 - y0) * i / 14; g.beginPath(); for (j = 0; j <= 6; j++) { var q2 = bp(yy, j * Z / 6); if (j) g.lineTo(q2.x, q2.y); else g.moveTo(q2.x, q2.y); } g.stroke(); }
    [y0, y1].forEach(function (yy2) { for (j = 0; j <= 4; j++) { var a = P3(S, x0, yy2, j * Z / 4), b = bp(yy2, j * Z / 4 * 1); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } });
    for (i = 0; i <= 14; i += 2) { var y3 = y0 + (y1 - y0) * i / 14, a3 = P3(S, x0, y3, Z), b3 = bp(y3, Z); g.beginPath(); g.moveTo(a3.x, a3.y); g.lineTo(b3.x, b3.y); g.stroke(); }
    /* postes y larguero con sombreado */
    var pl = P3(S, x0, y0, 0), plT = P3(S, x0, y0, Z), pr = P3(S, x0, y1, 0), prT = P3(S, x0, y1, Z), w = Math.max(2.5, 4.4 * pl.s);
    g.lineCap = 'round'; g.shadowColor = col; g.shadowBlur = 14; g.strokeStyle = '#eef2f7'; g.lineWidth = w; g.beginPath(); g.moveTo(pl.x, pl.y); g.lineTo(plT.x, plT.y); g.lineTo(prT.x, prT.y); g.lineTo(pr.x, pr.y); g.stroke(); g.shadowBlur = 0;
    g.strokeStyle = 'rgba(120,135,155,.8)'; g.lineWidth = w * .35; g.beginPath(); g.moveTo(pl.x + w * .25, pl.y); g.lineTo(plT.x + w * .25, plT.y + w * .3); g.lineTo(prT.x + w * .25, prT.y + w * .3); g.lineTo(pr.x + w * .25, pr.y); g.stroke();
    g.fillStyle = 'rgba(0,0,0,.25)'; quad(g, P3(S, x0, y0, 0), P3(S, back, y0, 0), P3(S, back, y1, 0), P3(S, x0, y1, 0)); g.fill();
    g.restore();
  }
  function drawHoop(S, side, col) {
    var g = S.g, cf = S.cf, d = side ? 1 : -1, bx = side ? cf.W - 44 : 44, hx = side ? cf.W - 62 : 62, cy = cf.H / 2, RZ = 54, nh = S.netHit && S.netHit.side === side ? (performance.now() - S.netHit.t) / 1000 : -1, i;
    var base = P3(S, bx + d * 30, cy, 0), top = P3(S, bx + d * 30, cy, 78), arm = P3(S, bx, cy, 74);
    g.save(); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(base.x, base.y, 16 * base.s, 6 * base.s, 0, 0, 6.283); g.fill();
    g.strokeStyle = '#334155'; g.lineWidth = Math.max(3, 6 * base.s); g.beginPath(); g.moveTo(base.x, base.y); g.lineTo(top.x, top.y); g.lineTo(arm.x, arm.y); g.stroke();
    var b1 = P3(S, bx, cy - 26, RZ - 6), b2 = P3(S, bx, cy + 26, RZ - 6), b3 = P3(S, bx, cy + 26, RZ + 26), b4 = P3(S, bx, cy - 26, RZ + 26);
    g.fillStyle = 'rgba(214,232,255,.2)'; g.strokeStyle = '#e2e8f0'; g.lineWidth = 2.5; quad(g, b1, b2, b3, b4); g.fill(); g.stroke();
    var s1 = P3(S, bx, cy - 9, RZ), s2 = P3(S, bx, cy + 9, RZ + 13); g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(Math.min(s1.x, s2.x), s2.y, Math.abs(s2.x - s1.x) + 1, s1.y - s2.y);
    var sw = nh >= 0 && nh < 1.2 ? Math.sin(nh * 18) * Math.exp(-nh * 3) * 4 : 0, drop = nh >= 0 && nh < 1.2 ? Math.exp(-nh * 2.5) * 6 : 0;
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1;
    for (i = 0; i < 12; i++) { var an = i / 12 * 6.283, rx = hx + Math.cos(an) * 14, ry = cy + Math.sin(an) * 14, a = P3(S, rx, ry, RZ), b = P3(S, hx + Math.cos(an) * 8 + sw, cy + Math.sin(an) * 8, RZ - 18 - drop); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
    g.strokeStyle = '#f97316'; g.shadowColor = '#f97316'; g.shadowBlur = 10; g.lineWidth = Math.max(2, 3.5 * base.s); g.beginPath(); for (i = 0; i <= 24; i++) { var an2 = i / 24 * 6.283, q = P3(S, hx + Math.cos(an2) * 14, cy + Math.sin(an2) * 14, RZ); if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y); } g.stroke();
    g.restore();
  }
  /* jugador con volumen: sombra, piernas que corren, pantalón, camiseta con luz y dorsal, brazos y cabeza */
  function drawPlayer(S, p, col, act, ix) {
    var g = S.g, z = p.z || 0, P = P3(S, p.x, p.y, 0), s = P.s, k = ZK * s, h = function (zz) { return P.y - (zz + z) * k; }, run = p.run || 0, sp = Math.min(1, Math.hypot(p.vx || 0, p.vy || 0) / 120), st = Math.sin(run) * sp, fxs = p.fx || 1, dk = (window.KGA ? KGA.shade(KGA.hexRgb(col), -.45) : '#111');
    g.fillStyle = 'rgba(0,0,0,' + (.38 - Math.min(.2, z * .01)) + ')'; g.beginPath(); g.ellipse(P.x, P.y, 10 * s, 10 * s * TC * .5, 0, 0, 6.283); g.fill();
    if (act) { g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.beginPath(); g.ellipse(P.x, P.y, 17 * s, 17 * s * TC * .55, 0, 0, 6.283); g.stroke(); var cd = S.tcd && S.tcd[p.t] > 0 && S.tcdMax[p.t] ? 1 - S.tcd[p.t] / S.tcdMax[p.t] : 0; if (cd > 0) { g.strokeStyle = 'rgba(250,204,21,.95)'; g.lineWidth = 3.5; g.beginPath(); g.ellipse(P.x, P.y, 21 * s, 21 * s * TC * .55, 0, -Math.PI / 2, -Math.PI / 2 + cd * 6.283); g.stroke(); } }
    /* flecha de orientación en el suelo (hacia dónde mira: útil para pasar) */
    if (!p.ref && !p.sit) { var fa = P3(S, p.x + (p.fx || 0) * 20, p.y + (p.fy || 0) * 20, 0), fb = P3(S, p.x + (p.fx || 0) * 13 - (p.fy || 0) * 5, p.y + (p.fy || 0) * 13 + (p.fx || 0) * 5, 0), fc = P3(S, p.x + (p.fx || 0) * 13 + (p.fy || 0) * 5, p.y + (p.fy || 0) * 13 - (p.fx || 0) * 5, 0); g.fillStyle = col; g.globalAlpha = .75; g.beginPath(); g.moveTo(fa.x, fa.y); g.lineTo(fb.x, fb.y); g.lineTo(fc.x, fc.y); g.closePath(); g.fill(); g.globalAlpha = 1; }
    g.lineCap = 'round'; g.lineJoin = 'round';
    /* piernas */
    for (var i = -1; i <= 1; i += 2) { var off = i * st * 6 * s * (fxs >= 0 ? 1 : -1), lift = Math.max(0, i * st) * 2.5; g.strokeStyle = '#e0b08c'; g.lineWidth = Math.max(1.5, 2.8 * s); g.beginPath(); g.moveTo(P.x + i * 2.4 * s, h(13)); g.lineTo(P.x + i * 2.6 * s + off, h(lift)); g.stroke(); g.fillStyle = '#0b1018'; g.beginPath(); g.ellipse(P.x + i * 2.6 * s + off + fxs * 1.2 * s, h(lift) - .6 * s, 2.6 * s, 1.5 * s, 0, 0, 6.283); g.fill(); }
    g.fillStyle = dk; g.fillRect(P.x - 5.2 * s, h(17), 10.4 * s, 5 * k);
    /* camiseta con luz desde arriba a la izquierda */
    var tg = g.createLinearGradient(P.x - 7 * s, h(31), P.x + 7 * s, h(16)); tg.addColorStop(0, window.KGA ? KGA.shade(KGA.hexRgb(col), .35) : col); tg.addColorStop(.55, col); tg.addColorStop(1, dk);
    g.fillStyle = tg; g.beginPath(); g.moveTo(P.x - 6.4 * s, h(30)); g.quadraticCurveTo(P.x, h(31.6), P.x + 6.4 * s, h(30)); g.lineTo(P.x + 5.2 * s, h(16.5)); g.lineTo(P.x - 5.2 * s, h(16.5)); g.closePath(); g.fill();
    if (p.ref) { g.fillStyle = '#facc15'; g.fillRect(P.x - 6 * s, h(30), 12 * s, 1.6 * s); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(P.x - 3.6 * s, h(26.5), 2.4 * s, 2.8 * s); } else if (s > .55) { g.fillStyle = 'rgba(255,255,255,.92)'; g.font = '800 ' + Math.round(6.2 * s) + 'px Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.gk ? '1' : String((S.o.sport === 'futbol' ? [4, 8, 10, 9] : [3, 23, 11])[p.i || 0] || (p.i || 0) + 1), P.x, h(23.5)); }
    var arm = p.arms ? 1 : 0, sgk = p.ref && !S.repl ? p.sig : 0; for (i = -1; i <= 1; i += 2) { var sw2 = -i * st * 4 * s; g.strokeStyle = col; g.lineWidth = Math.max(1.5, 2.6 * s); g.beginPath(); g.moveTo(P.x + i * 6 * s, h(29)); var hX = P.x + i * (7.5 + arm * 2) * s + sw2, hY = h(arm ? 38 : 21);
      /* árbitro: brazo derecho arriba con la tarjeta, señalando el saque o con el silbato en la boca */
      if (sgk && i > 0) { if (sgk === 'whistle') { hX = P.x + 2 * s; hY = h(33); } else if (sgk === 'point') { hX = P.x + (p.fx >= 0 ? 1 : 1) * 15 * s; hY = h(32); } else { hX = P.x + 8 * s; hY = h(46); } }
      g.lineTo(hX, hY); g.stroke(); g.fillStyle = '#e0b08c'; g.beginPath(); g.arc(hX, hY, 1.5 * s, 0, 6.283); g.fill();
      if (i > 0 && (sgk === 'yel' || sgk === 'red')) { g.save(); g.fillStyle = sgk === 'red' ? '#ef4444' : '#facc15'; g.shadowColor = g.fillStyle; g.shadowBlur = 10; g.fillRect(hX - 2.6 * s, hY - 8.5 * s, 5.2 * s, 7.5 * s); g.restore(); } }
    g.fillStyle = '#e0b08c'; g.beginPath(); g.arc(P.x, h(34.5), 4.3 * s, 0, 6.283); g.fill(); g.fillStyle = '#2a1c12'; g.beginPath(); g.arc(P.x, h(35.4), 4.4 * s, Math.PI * 1.05, Math.PI * 1.95); g.fill();
    if (act) { var ay = h(44 + Math.sin((S.tm || 0) * 6) * 1.5); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(P.x, ay + 6); g.lineTo(P.x - 5, ay - 2); g.lineTo(P.x + 5, ay - 2); g.closePath(); g.fill(); }
    if (!S.repl) tags(S, p, P, h, s, act);
  }
  /* G1 · nombre del jugador (activo, el que lleva el balón y el portero cuando le llega), su rol y su energía */
  function pill(g, x, y, txt, fs, bg, fg, bd) { g.font = '800 ' + fs + 'px Inter,sans-serif'; var w = g.measureText(txt).width + fs * .9, hh = fs * 1.5; g.fillStyle = bg; g.beginPath(); if (g.roundRect) g.roundRect(x - w / 2, y - hh, w, hh, hh / 2); else g.rect(x - w / 2, y - hh, w, hh); g.fill(); if (bd) { g.strokeStyle = bd; g.lineWidth = 1; g.stroke(); } g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y - hh / 2 + .5); return hh; }
  function tags(S, p, P, h, s, act) {
    var g = S.g, fs = Math.round(clamp(7.5 * s, 9, 13)), y = h(act ? 52 : 44), showN = act || S.ball.owner === p || (p.gk && p.near);
    if (showN && p.nm) y -= pill(g, P.x, y, (p.gk ? 'POR · ' : '') + shortN(p.nm), fs, 'rgba(5,10,16,.78)', '#fff', p.t ? 'rgba(244,63,94,.6)' : 'rgba(' + S.rgb + ',.7)') + 2;
    var skn = (S.bas ? SKNB : SKN)[p.sk]; if (p.sk && skn) pill(g, P.x, y, skn, Math.max(8, fs - 2), 'rgba(250,204,21,.92)', '#1a1405');
    if (act && p.t === 0 && ctlOf(S, 0) === 'local' && (p.en < .985 || p.spr)) { var bw = 28 * s, by = P.y + 9 * s; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(P.x - bw / 2, by, bw, 3.5); g.fillStyle = p.en > .3 ? (p.spr ? '#38bdf8' : '#a3e635') : '#fb7185'; g.fillRect(P.x - bw / 2, by, bw * p.en, 3.5); }
    if (p.out && p.sit && p.outT !== Infinity) pill(g, P.x, h(42), Math.max(1, Math.ceil((p.outT - S.t) / minSec(S))) + '′', Math.max(9, fs - 1), 'rgba(127,29,29,.92)', '#fff', '#ef4444');
    if (p.yc && !p.out) { g.fillStyle = '#facc15'; g.fillRect(P.x + 7 * s, h(36), 3.2 * s, 4.4 * s); }
  }
  function drawBallP(S, x, y, z) {
    var g = S.g, fut = S.o.sport === 'futbol', P = P3(S, x, y, 0), Q = P3(S, x, y, (z || 0) + (fut ? 4 : 6)), r = Math.max(3, (fut ? 4.1 : 5.6) * P.s);
    if (fut && KGA.futBall) {
      /* G1c · más pequeño, con sombra que se separa al subir y rueda según lo que avanza */
      var up = clamp((z || 0) / 60, 0, 1); g.fillStyle = 'rgba(0,0,0,' + (.45 - .25 * up) + ')'; g.beginPath(); g.ellipse(P.x, P.y, r * (1 + .5 * up), r * .5, 0, 0, 6.283); g.fill();
      var l = S.bl0 || [x, y], dx = x - l[0], dy = y - l[1], d = Math.hypot(dx, dy); S.bl0 = [x, y]; S.bM = S.bM || KGA.ballM(); if (d > .05 && d < 60) S.bM = KGA.ballSpin(S.bM, -dy, dx, 0, d / 7); r *= 1 + .12 * up; KGA.futBall(g, Q.x, Q.y, r, S.bM); return;
    }
    g.fillStyle = 'rgba(0,0,0,' + clamp(.4 - (z || 0) * .006, .12, .4) + ')'; g.beginPath(); g.ellipse(P.x, P.y, r * 1.1, r * .45, 0, 0, 6.283); g.fill();
    var rg = g.createRadialGradient(Q.x - r * .35, Q.y - r * .35, r * .1, Q.x, Q.y, r); rg.addColorStop(0, '#fff'); rg.addColorStop(1, fut ? '#b9c3d1' : '#c2510a'); g.save(); g.shadowColor = fut ? '#fff' : '#f97316'; g.shadowBlur = 10; g.fillStyle = rg; g.beginPath(); g.arc(Q.x, Q.y, r, 0, 6.283); g.fill(); g.restore();
    g.strokeStyle = fut ? 'rgba(11,16,24,.8)' : 'rgba(80,30,5,.8)'; g.lineWidth = Math.max(1, r * .18); g.beginPath(); if (fut) { g.arc(Q.x, Q.y, r * .38, 0, 6.283); } else { g.moveTo(Q.x - r, Q.y); g.lineTo(Q.x + r, Q.y); g.moveTo(Q.x, Q.y - r); g.lineTo(Q.x, Q.y + r); } g.stroke();
  }
  /* G1c · banquillos junto a la línea de banda del fondo: aquí se sientan los expulsados por 15 minutos */
  function drawBenches(S) {
    var g = S.g; [0, 1].forEach(function (t) {
      var x = benchX(S, t), a = P3(S, x - 40, -10, 0), b = P3(S, x + 40, -10, 0), c = P3(S, x + 40, -10, 26), d = P3(S, x - 40, -10, 26), e = P3(S, x + 40, 2, 29), f = P3(S, x - 40, 2, 29); if (a.y < -10 || b.x < -20 || a.x > S.cw + 20) return;
      g.fillStyle = 'rgba(15,23,42,.92)'; quad(g, a, b, c, d); g.fill(); g.fillStyle = t ? S.oc : S.c; g.globalAlpha = .85; quad(g, d, c, e, f); g.fill(); g.globalAlpha = 1; g.strokeStyle = 'rgba(226,232,240,.5)'; g.lineWidth = Math.max(1, a.s); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(d.x, d.y); g.lineTo(f.x, f.y); g.moveTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(e.x, e.y); g.stroke();
      var s0 = P3(S, x - 36, -8, 8), s1 = P3(S, x + 36, -8, 8); g.strokeStyle = '#64748b'; g.lineWidth = 3 * a.s; g.beginPath(); g.moveTo(s0.x, s0.y); g.lineTo(s1.x, s1.y); g.stroke();
    });
  }
  function drawTeam(S, st, repl) {
    var g = S.g, cf = S.cf, ps = st.ps, b = st.ball, fut = S.o.sport === 'futbol';
    var fx = repl ? st.sb[0] : b.x, fy = repl ? st.sb[1] : b.y; S.tm = (S.tm || 0) + 1 / 60; S.cheer = Math.max(0, (S.cheer || 0) * .985);
    if (repl && st.hit && !S.netHit) S.netHit = { t: performance.now(), side: 1, y: st.sb[1], z: st.sb[2] };
    camera(S, fx, fy, b.owner && b.owner.t === 0);
    var K = Math.min(3, S.pj.P * 1.3 * S.DPR); if (!fut && (!S.bg || Math.abs((S.bgK || 0) - K) > .2)) { S.bgK = K; S.bg = bgTeam(S, K); }
    g.setTransform(S.DPR, 0, 0, S.DPR, 0, 0);
    drawGround(S); drawStands(S); if (S.fut && !repl) waveStep(S, 1 / 60);
    if (fut) { drawGoal(S, 0, S.oc); drawGoal(S, 1, S.c); }
    S.repl = repl;
    var order = ps.map(function (p, ix) { return { p: p, ix: ix, y: repl ? st.sp[ix][1] : p.y }; }).filter(function (e) { return !e.p.out || (!repl && e.p.sit !== 2); });
    if (fut && S.keep) {
      drawBenches(S);
      S.keep.forEach(function (k) { var bd0 = Math.hypot((repl ? st.sb[0] : b.x) - k.x, (repl ? st.sb[1] : b.y) - k.y), has = b.owner === k; k.near = bd0 < 240; k.arms = !repl && S.mode !== 'kcel' && !has && !b.target && bd0 < 120 ? 1 : 0; order.push({ kp: k, y: k.y }); });
      if (!repl) order.push({ rf: S.ref, y: S.ref.y });
    }
    order.sort(function (a, c2) { return a.y - c2.y; }); var bY = repl ? st.sb[1] : b.y, ballDone = false;
    var bz = repl ? (st.sb[2] || 0) : (S.ballZ || 0);
    function ballNow() { if (ballDone) return; ballDone = true; drawBallP(S, repl ? st.sb[0] : b.x, bY, bz); }
    if (!fut) { drawHoop(S, 0, S.oc); if (!repl) rebMark(S); }
    order.forEach(function (e) {
      if (e.y > bY + 4) ballNow();
      if (e.kp) { drawPlayer(S, e.kp, e.kp.t ? '#a78bfa' : '#facc15', !repl && S.act === e.kp, -1); return; }
      if (e.rf) { drawPlayer(S, e.rf, '#1e293b', false, -1); return; }
      var p = repl ? { x: st.sp[e.ix][0], y: st.sp[e.ix][1], fx: st.sp[e.ix][2], fy: st.sp[e.ix][3], t: e.p.t, i: e.p.i, vx: 120, vy: 0, run: S.ri * .45 + e.ix } : e.p;
      drawPlayer(S, p, p.t ? S.oc : S.c, !repl && S.act === e.p, e.ix);
    });
    ballNow();
    if (!fut) drawHoop(S, 1, S.c);
    drawNearBoards(S);
    var CW = S.cw, CH = S.ch;
    if (!repl) {
      var hasB = b.owner && b.owner.t === 0, rng = hasB && inRange(S, b.owner), oOwn = b.owner && b.owner.t === 1, near = false;
      if (oOwn && S.act) near = Math.hypot(S.act.x - b.owner.x, S.act.y - b.owner.y) < 70;
      var sb = KG.$('#pt-shoot', S.o.host), pb = KG.$('#pt-pass', S.o.host), gkB = hasB && b.owner.gk, lb = gkB ? 'DESPEJE' : hasB ? (fut ? 'TIRO' : 'LANZAR') : fut ? 'ENTRADA' : 'ROBAR', lp = hasB ? 'PASE' : 'CAMBIAR';
      if (sb && S.lb !== lb) { S.lb = lb; sb.firstChild.textContent = lb; sb.classList.toggle('def', !hasB); } if (pb && S.lp !== lp) { S.lp = lp; pb.firstChild.textContent = lp; pb.classList.toggle('def', !hasB); }
      if (sb) sb.classList.toggle('hot', !!rng || (near && !hasB));
      if (S.joy && S.mode === 'play') { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.arc(S.joy.ox, S.joy.oy, 52, 0, 6.3); g.stroke(); g.fillStyle = 'rgba(' + S.rgb + ',.55)'; var jx = S.joy.x - S.joy.ox, jy = S.joy.y - S.joy.oy, jl = Math.hypot(jx, jy) || 1, m = Math.min(jl, 52); g.beginPath(); g.arc(S.joy.ox + jx / jl * m, S.joy.oy + jy / jl * m, 22, 0, 6.3); g.fill(); }
      hud(S, CW, CH); if (S.bas) hudB(S, CW);
      if ((S.freeze > 0 || S.setup) && S.t < 1) { if (S.bas) { var iw = Math.min(CW - 12, 620); g.fillStyle = 'rgba(5,10,16,.84)'; g.fillRect(CW / 2 - iw / 2, CH * .36 - 34, iw, 100); } g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '900 ' + Math.round(clamp(CW * .05, 18, 34)) + 'px Orbitron,Inter,sans-serif'; g.fillText('Arrastra para moverte', CW / 2, CH * .36); g.font = '600 ' + Math.round(clamp(CW * .032, 13, 19)) + 'px Inter,sans-serif'; g.fillStyle = S.c; g.fillText(fut ? 'Con balón: TIRO o PASE · hacia atrás, también a tu portero' : 'Con balón: tienes 14 s · PASE al que esté solo y LANZAR', CW / 2, CH * .36 + 28, CW - 28); g.fillText(fut ? 'Sin balón: ENTRADA para robar · CAMBIAR para elegir jugador' : 'Sin balón: ponte entre él y el aro · ROBAR · ve al rebote', CW / 2, CH * .36 + 52, CW - 28); }
      if (S.tip) { var tw = Math.min(CW - 24, 420); g.fillStyle = 'rgba(5,10,16,.82)'; g.fillRect(CW / 2 - tw / 2, CH * .2, tw, 38); g.fillStyle = '#fff'; g.font = '700 ' + Math.round(clamp(CW * .036, 14, 19)) + 'px Inter,sans-serif'; g.textAlign = 'center'; g.fillText(S.tip, CW / 2, CH * .2 + 24); }
    } else {
      /* repetición cinematográfica: franjas, viñeta y rótulo */
      var bar = Math.round(CH * .08), a = .5 + .5 * Math.sin(S.ri * .3); g.fillStyle = 'rgba(0,0,0,.82)'; g.fillRect(0, 0, CW, bar); g.fillRect(0, CH - bar, CW, bar); g.fillStyle = 'rgba(255,255,255,' + (.7 + .3 * a) + ')'; g.font = '900 ' + Math.round(clamp(CW * .03, 13, 22)) + 'px Orbitron,Inter,sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('● REPETICIÓN', 18, bar / 2); g.fillStyle = S.c; g.textAlign = 'right'; g.fillText(KG.BRAND + ' TV', CW - 18, bar / 2);
      var vg = g.createRadialGradient(CW / 2, CH / 2, CH * .3, CW / 2, CH / 2, CW * .7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = vg; g.fillRect(0, 0, CW, CH);
    }
  }
  /* rótulos de comentarista (tipo televisión), tarjeta y energía en el botón SPRINT */
  function hud(S, CW, CH) {
    var g = S.g, dt = 1 / 60;
    if (S.pendCom && (!S.com || S.com.t <= 0) && S.t > 2.5) { comment(S, S.pendCom, 3400); S.pendCom = null; }
    if (S.fut) {
    /* barra de dominio: tu color a la izquierda, el del rival a la derecha; la marca indica quién manda */
    var dw = Math.min(240, CW * .46), dx = CW / 2 - dw / 2, dy = 9, dm = clamp(S.dom || 0, -1, 1), mx = dx + dw / 2 + dm * dw / 2;
    g.save(); g.fillStyle = 'rgba(5,10,16,.7)'; g.fillRect(dx - 3, dy - 3, dw + 6, 10); g.fillStyle = S.c; g.globalAlpha = .85; g.fillRect(dx, dy, mx - dx, 4); g.fillStyle = S.oc; g.fillRect(mx, dy, dx + dw - mx, 4); g.globalAlpha = 1;
    g.fillStyle = '#fff'; g.shadowColor = dm >= 0 ? S.c : S.oc; g.shadowBlur = 10; g.fillRect(mx - 2, dy - 3, 4, 10); g.shadowBlur = 0; g.font = '800 8px "JetBrains Mono",monospace'; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText('DOMINIO', CW / 2, dy + 8); g.restore(); }
    var tt = S.tacEl || (S.tacEl = KG.$('#pt-tac', S.o.host)); if (tt) { var tn = tacN(S, 0); if (tt.textContent !== tn) tt.textContent = tn; }
    if (S.com && S.com.t > 0) { S.com.t -= dt; var a = clamp(S.com.t * 3, 0, 1), fs = Math.round(clamp(CW * .032, 12, 16)), y = S.bas ? 12 : 30; g.save(); g.globalAlpha = a; g.font = '700 ' + fs + 'px Inter,sans-serif'; var txw = g.measureText(S.com.txt).width; g.font = '900 ' + Math.round(fs * .74) + 'px Orbitron,Inter,sans-serif'; var bw = g.measureText(KG.BRAND + ' TV').width + fs * 1.2, tw = Math.min(CW - (S.bas ? 76 : 20), txw + bw + fs * 1.6); g.fillStyle = 'rgba(5,10,16,.86)'; g.fillRect(10, y, tw, fs * 2.1); g.fillStyle = S.c; g.fillRect(10, y, bw, fs * 2.1); g.fillStyle = '#04110a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(KG.BRAND + ' TV', 10 + bw / 2, y + fs * 1.05); g.fillStyle = '#fff'; g.font = '700 ' + fs + 'px Inter,sans-serif'; g.textAlign = 'left'; g.fillText(S.com.txt, 10 + bw + fs * .6, y + fs * 1.08, tw - bw - fs * 1); g.restore(); }
    if (S.card && S.card.t > 0) { S.card.t -= dt; var k = clamp(S.card.t * 2, 0, 1), cw = 34, ch = 48, cx = CW / 2, cy = CH * .34; g.save(); g.globalAlpha = k; g.translate(cx, cy); g.rotate(-.12); g.shadowColor = S.card.c; g.shadowBlur = 24; g.fillStyle = S.card.c; g.fillRect(-cw / 2, -ch / 2, cw, ch); if (S.card.c2) { g.rotate(.26); g.shadowColor = S.card.c2; g.fillStyle = S.card.c2; g.fillRect(cw * .1, -ch / 2 + 3, cw, ch); } g.restore(); }
    /* G1c · jugadores que cumplen los 15 minutos: quién y cuánto le queda */
    if (S.fut) { var oy = 64; S.ps.forEach(function (q) { if (!q.out) return; var left = q.outT === Infinity ? 'ROJA' : Math.max(1, Math.ceil((q.outT - S.t) / minSec(S))) + '′', tx = shortN(q.nm) + ' · ' + left; g.save(); g.font = '800 11px Inter,sans-serif'; var tw2 = g.measureText(tx).width + 22; g.fillStyle = 'rgba(5,10,16,.8)'; g.fillRect(10, oy, tw2, 19); g.fillStyle = '#ef4444'; g.fillRect(14, oy + 4, 7, 11); g.fillStyle = q.t ? S.oc : S.c; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(tx, 26, oy + 10); g.restore(); oy += 22; }); }
    var spb = S.spb || (S.spb = KG.$('#pt-spr', S.o.host)), A = S.actT && S.actT[0]; if (spb && A) { var e = Math.round(A.en * 20) / 20; if (S.spE !== e) { S.spE = e; spb.style.setProperty('--en', e); spb.classList.toggle('low', e < .25); } }
  }
  /* Descanso: marcador al medio tiempo y ajuste táctico para la segunda parte */
  function halfTime(S) {
    S.htDone = 1; S.hold = true; var o = S.o, host = o.host, d = document.createElement('div'); d.className = 'pt-ht';
    var opts = [['press', 'Presionar', 'Robas antes · +4 ataque, −2 defensa'], ['off', 'Ofensiva', '+6 ataque · −5 defensa'], ['low', 'Replegar', '+5 defensa · −3 ataque'], ['keep', 'Seguir igual', 'Sin cambios']];
    if (S.bas) opts = [['bal', 'Equilibrado', 'Marca al hombre y ataque paciente'], ['run', 'Contraataque', 'Todos corren tras robo y rebote; cansa más'], ['zone', 'Zona', 'Cierras el aro y dejas el tiro lejano'], ['press', 'Presión', 'Defiendes en toda la pista; cansa y deja huecos']].map(function (x) { return x[0] === S.tac[0] ? ['keep', 'Seguir con ' + x[1].toLowerCase(), x[2]] : x; });
    var stx = ''; if (S.bas) { var psB = Math.round(S.own / Math.max(1, S.tt) * 100), sB = function (k) { return [0, 1].map(function (t) { return S.ps.reduce(function (a, q) { return a + (q.t === t ? q.st[k] : 0); }, 0); }); }, sl = sB('stl'); stx = '<div class="pt-hst">' + [['Tiros', S.conv[0] + '/' + S.shots, S.conv[1] + '/' + S.shotsOpp], ['Rebotes', S.rebs[0], S.rebs[1]], ['Robos', sl[0], sl[1]], ['Tapones', S.blks[0], S.blks[1]], ['Posesión', psB + ' %', (100 - psB) + ' %']].map(function (r) { return '<div><b>' + r[1] + '</b><span>' + r[0] + '</span><b>' + r[2] + '</b></div>'; }).join('') + '</div>'; }
    if (S.fut) { var pos = Math.round(S.own / Math.max(1, S.tt) * 100), stl = [0, 1].map(function (t) { return S.ps.reduce(function (a, q) { return a + (q.t === t ? q.st.stl : 0); }, 0); }), yc = [0, 1].map(function (t) { return S.ps.reduce(function (a, q) { return a + (q.t === t ? (q.st.yel || 0) + (q.st.red || 0) : 0); }, 0); });
      stx = '<div class="pt-hst">' + [['Posesión', pos + ' %', (100 - pos) + ' %'], ['Tiros', S.shots || 0, S.shotsOpp || 0], ['Robos', stl[0], stl[1]], ['Tarjetas', yc[0], yc[1]]].map(function (r) { return '<div><b>' + r[1] + '</b><span>' + r[0] + '</span><b>' + r[2] + '</b></div>'; }).join('') + '</div>'; }
    d.innerHTML = '<div class="pt-ht-in"><small class="kg-mono">Descanso</small><b class="pt-ht-sc">' + (S.gf || 0) + ' – ' + (S.ga || 0) + '</b>' + stx + '<p>Elige cómo salís en la segunda parte.</p><div class="pt-ht-o">' + opts.map(function (x) { return '<button type="button" data-k="' + x[0] + '"><b>' + x[1] + '</b><span>' + x[2] + '</span></button>'; }).join('') + '</div></div>';
    (host.querySelector('.pt') || host).appendChild(d); KG.sfx.tick();
    d.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var k = b.dataset.k, me = o.me;
      if (S.bas) {
        d.remove(); S.hold = false; KG.sfx.ok(); if (k !== 'keep') S.tac[0] = k; var ld = S.ga - S.gf, t0 = S.tac[1]; if (iqOf(S, 1) > .3) S.tac[1] = ld <= -6 ? 'press' : ld < 0 ? 'run' : ld >= 6 ? 'zone' : t0;
        S.q = 2; S.qEnd = null; S.ps.forEach(function (q) { q.en = 1; }); S.mode = 'play'; S.ball.x = S.cf.W / 2; var nx = 1 - S.ko0; restartB(S, nx, 'side', 'Segunda parte · saca ' + (nx ? o.opp.n : o.me.name) + (S.tac[1] !== t0 ? ' · el rival pasa a ' + tacN(S, 1).toLowerCase() : '')); return;
      }
      if (k === 'press') { me.att += 4; me.def -= 2; S.pressMul = 1.35; } else if (k === 'off') { me.att += 6; me.def -= 5; } else if (k === 'low') { me.def += 5; me.att -= 3; }
      d.remove(); S.hold = false; S.freeze = .8; KG.sfx.ok();
      if (S.fut) {
        if (k !== 'keep') S.tac[0] = k; var lead = S.ga - S.gf; S.tac[1] = lead < 0 ? 'off' : lead >= 2 ? 'low' : S.tac[1];
        S.h2 = 1; S.h2s = S.t; S.hEnd = S.t + S.cf.T / 2; S.hg = 0; S.clock('45′'); S.freeze = 0; S.ps.forEach(function (q) { q.en = 1; }); restart(S, 1 - (S.ko0 || 0), 'kick', false);
        comment(S, 'Segunda parte · saca ' + (S.ko0 ? S.o.me.name : S.o.opp.n) + (S.tac[1] !== (o.otac || 'bal') ? ' · el rival sale ' + TAC[S.tac[1]].n.toLowerCase() : ''), 2600);
      }
    });
  }
  function playTeam(o, done) {
    KG.crowd.start();
    var S = mount(o, 'team'); G = S; S.done = done; team(S); if (o.reto && o.sport === 'futbol') S.pendCom = 'Reto del partido: ' + o.reto; reset(S, 0); S.freeze = 0; S.t = 0; S.hist = []; S.clock(o.sport === 'futbol' ? '0′' : 'C1'); S.board(); var last = 0, tm = 0;
    function frame(now) {
      raf = requestAnimationFrame(frame); if (!G) return; var dt = Math.min(.033, (now - (last || now)) / 1000); last = now; tm += dt;
      if (S.mode === 'intro') { S.t += dt; drawIntro(S, S.t); if (S.t > 3.2 || S.skip) { S.mode = 'play'; S.t = 0; S.hist = []; KG.sfx.ok(); if (S.fut) { S.ko0 = o.coin === 'away' ? 1 : 0; S.freeze = 0; reset(S, S.ko0); if (o.coin === 'ppt') ppt(S, function (w) { S.ko0 = w; restart(S, w, 'kick'); snapSetup(S); }); else { restart(S, S.ko0, 'kick'); snapSetup(S); } } else { S.ko0 = o.coin === 'away' ? 1 : o.coin === 'ppt' ? (Math.random() < .5 ? 1 : 0) : 0; S.freeze = 0; reset(S, S.ko0); S.freeze = 0; restartB(S, S.ko0, 'tip', 'Salto inicial: balón para ' + (S.ko0 ? o.opp.n : o.me.name)); S.ps.forEach(function (q, ix) { q.x = S.setup.tg[ix][0]; q.y = S.setup.tg[ix][1]; }); } } return; }
      if (S.mode === 'play') { if (!S.hold) stepTeam(S, dt); if (S.mode === 'play') { var live = { ps: S.ps, ball: S.ball }; drawTeam(S, live, false); if (S.freeze > 0) { /* saque */ } } else if (S.mode === 'end') drawTeam(S, { ps: S.ps, ball: S.ball }, false); }
      else if (S.mode === 'kcel') drawK(S, dt);
      else if (S.mode === 'corner') stepCorner(S, dt);
      else if (S.mode === 'replay') { S.ri += S.ri > S.rh.length - 34 ? .28 : .55; var fi = Math.min(S.rh.length - 1, Math.floor(S.ri)); drawTeam(S, { ps: S.ps, ball: S.ball, sp: S.rh[fi].p, sb: S.rh[fi].b, hit: S.rh[fi].hit }, true); replayTrail(S, fi); if (S.ri >= S.rh.length + 6) { S.netHit = null; S.afterReplay(); } }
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
