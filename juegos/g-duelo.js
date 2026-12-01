/* KINET OS · Juego 9 · Duelo de penaltis online (cara a cara, en tiempo real).
   Sala con código para jugar con amigos. No hay registro ni base de datos: los mensajes viajan por un canal de tiempo real
   (Supabase Realtime · broadcast) y desaparecen al instante. En este navegador no se guarda nada. */
(function () {
  'use strict';
  var stage = KG.$('#kg-stage');
  var tabs = KG.$('#kg-sports'); if (tabs) tabs.style.display = 'none'; /* el duelo es solo de fútbol */
  var WS = 'wss://bhqgsbtkwdxdxlvlcaes.supabase.co/realtime/v1/websocket?apikey=sb_publishable_GrgL4iukPUJJyh91BdgfIQ_P0NQd6Nj&vsn=1.0.0';
  var KEY = 'sb_publishable_GrgL4iukPUJJyh91BdgfIQ_P0NQd6Nj';
  var ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', L2S = { F: 'futbol', B: 'baloncesto', T: 'tenis', R: 'running' }, S2L = { futbol: 'F', baloncesto: 'B', tenis: 'T', running: 'R' };
  var ANS = 30000, PICK = 10, MAXP = 6, HI = 3000, GONE = 10500, NEXT = 6500, BOT = 'bot0bot0', EMO = ['👏', '🔥', '😱', '😂', '💪', '🥅'];
  var PAL = ['#00FF88', '#22D3EE', '#FACC15', '#FB923C', '#F472B6', '#A78BFA'];
  var MSGS = { hi: 1, go: 1, an: 1, sh: 1, rs: 1, en: 1, lb: 1, em: 1 };

  var me = { id: rid(), n: '' }, R = null, net = null, tick = 0, hiT = 0, goneT = 0, nextT = 0, endT = 0, solo = false;

  function rid() { var s = '', i; for (i = 0; i < 8; i++) s += 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]; return s; }
  function clean(s) { return String(s == null ? '' : s).replace(/<[^>]*>/g, '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14); }
  function num(v, a, b) { v = +v; if (!isFinite(v)) return a; return v < a ? a : v > b ? b : Math.round(v); }
  function newCode(sp) { var s = S2L[sp] + '-', i; for (i = 0; i < 4; i++) s += ALPHA[Math.floor(Math.random() * ALPHA.length)]; return s; }
  function normCode(v) { v = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (v.length !== 5 || v[0] !== 'F') return null; for (var i = 1; i < 5; i++) if (ALPHA.indexOf(v[i]) < 0) return null; return v[0] + '-' + v.slice(1); }
  function rng(seed) { return KG.rng(seed); }
  function shuf(arr, r) { var a = arr.slice(), i, j, t; for (i = a.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function root(html) { stage.innerHTML = '<div class="cr du">' + html + '</div>'; }
  function clearTimers() { clearInterval(tick); clearTimeout(nextT); clearTimeout(endT); clearInterval(hiT); clearInterval(goneT); }

  /* ───────── red: Realtime de Supabase por WebSocket (solo broadcast, sin persistencia) ───────── */
  function Net(code, onmsg, onstate) {
    var ws, hb, joined = false, closed = false, ref = 1, topic = 'realtime:kgduelo-' + code.replace('-', ''), tmo;
    function raw(o) { try { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); } catch (e) {} }
    this.send = function (m) { if (joined) raw({ topic: topic, event: 'broadcast', payload: { type: 'broadcast', event: 'm', payload: m }, ref: String(++ref) }); };
    this.close = function () { closed = true; clearInterval(hb); clearTimeout(tmo); try { if (ws) ws.close(); } catch (e) {} };
    this.open = function () {
      try { ws = new WebSocket(WS); } catch (e) { onstate('error'); return; }
      tmo = setTimeout(function () { if (!joined && !closed) { closed = true; try { ws.close(); } catch (e) {} onstate('error'); } }, 9000);
      ws.onopen = function () { raw({ topic: topic, event: 'phx_join', payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false }, access_token: KEY }, ref: '1', join_ref: '1' }); };
      ws.onmessage = function (e) {
        if (typeof e.data !== 'string' || e.data.length > 6000) return; var m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (!m || typeof m !== 'object' || m.topic !== topic) return;
        if (m.event === 'phx_reply' && m.ref === '1' && !joined) { if (m.payload && m.payload.status === 'ok') { joined = true; clearTimeout(tmo); hb = setInterval(function () { raw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) }); }, 25000); onstate('ok'); } else { closed = true; clearTimeout(tmo); onstate('error'); } }
        else if (m.event === 'broadcast' && m.payload && m.payload.event === 'm') onmsg(m.payload.payload);
        else if ((m.event === 'phx_error' || m.event === 'phx_close') && joined && !closed) { closed = true; onstate('lost'); }
      };
      ws.onerror = function () { if (!closed && !joined) { closed = true; clearTimeout(tmo); onstate('error'); } };
      ws.onclose = function () { if (!closed) { closed = true; clearTimeout(tmo); onstate(joined ? 'lost' : 'error'); } };
    };
  }
  function say(m) { m.id = me.id; if (net && !solo) net.send(m); }

  /* ───────── escenas ───────── */
  function lobby(msg) {
    clearTimers(); if (window.KGT) KGT.stop(); if (net) { net.close(); net = null; } R = null; solo = false; if (KG.sport !== 'futbol') KG.setSport('futbol', true);
    var sp = KG.sport, url = (function () { try { return new URLSearchParams(location.search).get('sala'); } catch (e) { return null; } })(), pre = normCode(url) || '';
    root('<div class="cr-intro"><small class="kg-mono">Online · hasta ' + MAXP + ' jugadores · sin registro</small><h2>Duelo de <em>penaltis</em></h2>' +
      '<p>Crea una sala y pasa el código a tus amigos. En cada penalti uno <b>dispara con tres barras</b> (dirección, altura y potencia) y otro <b>elige hacia dónde lanzarse</b>, a la vez y sin verse. Lees al rival o te lee él: <b>3 puntos</b> por gol y por parada. Con reacciones en directo. <b>No se guarda nada</b>: la sala desaparece cuando salís.</p>' +
      (msg ? '<p class="du-msg">' + KG.esc(msg) + '</p>' : '') +
      '<label class="cr-name"><span class="kg-mono">Tu apodo</span><input id="du-nm" maxlength="14" placeholder="Míster" autocomplete="off"></label>' +
      '<div class="du-two"><div class="du-box"><b>Crear sala</b><small>Penaltis de fútbol · hasta ' + MAXP + ' jugadores</small><button class="kg-btn pri" id="du-new" type="button">Crear sala</button></div>' +
      '<div class="du-box"><b>Unirme con código</b><input id="du-cd" maxlength="7" placeholder="F-K7M2" autocomplete="off" value="' + KG.esc(pre) + '"><button class="kg-btn" id="du-jn" type="button">Unirme</button></div></div>' +
      '<p class="cr-fine">Los mensajes viajan por un canal de tiempo real y no se almacenan. Quien tenga el código y tu apodo en pantalla verá tu apodo durante la partida; nada más.</p></div>');
    KG.$('#du-new').addEventListener('click', function () { me.n = clean(KG.$('#du-nm').value) || 'Míster'; create(); });
    KG.$('#du-jn').addEventListener('click', function () { var c = normCode(KG.$('#du-cd').value); if (!c) { KG.toast('El código tiene la forma F-K7M2'); return; } me.n = clean(KG.$('#du-nm').value) || 'Míster'; join(c); });
  }
  function connecting(txt) { clearTimers(); root('<div class="cr-intro"><small class="kg-mono">Conectando</small><h2>' + KG.esc(txt) + '</h2><div class="du-spin"></div></div>'); }
  function fail(code, why, canSolo) {
    clearTimers(); if (net) { net.close(); net = null; }
    root('<div class="cr-intro"><small class="kg-mono">Sin conexión</small><h2>No he podido <em>conectar</em></h2><p>' + KG.esc(why) + '</p>' +
      '<div class="du-two"><button class="kg-btn pri" id="du-re" type="button">Reintentar</button>' + (canSolo ? '<button class="kg-btn" id="du-so" type="button">Probar en solitario</button>' : '') + '<button class="kg-btn" id="du-bk" type="button">Volver</button></div></div>');
    KG.$('#du-re').addEventListener('click', function () { if (R && R.host) create(code); else if (code) join(code); else lobby(); });
    if (canSolo) KG.$('#du-so').addEventListener('click', function () { solo = true; newRoom(code || newCode(KG.sport), true); wait(); });
    KG.$('#du-bk').addEventListener('click', function () { lobby(); });
  }
  function newRoom(code, host) {
    R = { code: code, sport: L2S[code[0]], host: host, hostId: host ? me.id : null, hostSeen: Date.now(), state: 'l', players: {}, phase: 'wait', round: -1, seed: 0, N: 6, ans: {}, tot: {}, joined: Date.now(), full: false };
    R.players[me.id] = { n: me.n, seen: Date.now(), score: 0 };
    KG.setSport(R.sport, true);
  }
  function create(code0) {
    var sp = KG.sport, code = code0 || newCode(sp); connecting('Creando sala…'); newRoom(code, true);
    net = new Net(code, onmsg, function (s) {
      if (s === 'ok') { hello(); endT = setTimeout(function () { /* si nadie más es anfitrión, la sala es nuestra */ if (R && R.host && !R.clash) wait(); }, 1500); }
      else if (s === 'error') fail(code, 'El servicio de salas no responde. Comprueba tu conexión o prueba en solitario.', true);
      else if (s === 'lost') fail(code, 'Se ha perdido la conexión con la sala.', false);
    }); net.open();
  }
  function join(code) {
    connecting('Buscando sala ' + code + '…'); newRoom(code, false);
    net = new Net(code, onmsg, function (s) {
      if (s === 'ok') { hello(); endT = setTimeout(function () { if (R && !R.hostId) { lobby('No encuentro la sala ' + code + '. Comprueba el código o pide a tu amigo que la cree primero.'); } }, 3500); }
      else if (s === 'error') fail(code, 'El servicio de salas no responde. Comprueba tu conexión.', false);
      else if (s === 'lost') fail(code, 'Se ha perdido la conexión con la sala.', false);
    }); net.open();
  }
  function hello() { clearInterval(hiT); beat(); hiT = setInterval(beat, HI); clearInterval(goneT); goneT = setInterval(sweep, 1000); }
  function beat() { if (!R) return; var m = { t: 'hi', n: me.n, h: R.host ? 1 : 0, s: R.state }; if (R.host) m.ids = Object.keys(R.players).slice(0, MAXP); say(m); }
  function sweep() {
    if (!R) return; var now = Date.now(), id, ch = false;
    for (id in R.players) if (id !== me.id && !R.players[id].bot && now - R.players[id].seen > GONE) { delete R.players[id]; ch = true; delete R.ans[id]; }
    if (!R.host && R.hostId && now - R.hostSeen > GONE) { return fail(R.code, 'El anfitrión ha salido y la sala se ha cerrado.', false); }
    if (ch) { if (R.phase === 'wait') paintList(); if (R.host && R.phase === 'play') maybeFinish(); }
  }

  /* ───────── mensajes entrantes (todo es dato no confiable) ───────── */
  function onmsg(m) {
    if (!R || !m || typeof m !== 'object' || !MSGS[m.t] || typeof m.id !== 'string' || !/^[a-z0-9]{8}$/.test(m.id) || m.id === me.id) return;
    var now = Date.now(), p = R.players[m.id];
    if (m.t === 'hi') {
      if (!p) { if (Object.keys(R.players).length >= MAXP) return; p = R.players[m.id] = { n: 'Míster', seen: now, score: 0 }; if (R.phase === 'wait') { /* nuevo en la sala */ } }
      p.seen = now; p.n = clean(m.n) || 'Míster';
      if (m.h === 1) {
        if (!R.host && Array.isArray(m.ids)) R.hostIds = m.ids.filter(function (x) { return typeof x === 'string' && /^[a-z0-9]{8}$/.test(x); }).slice(0, MAXP);
        if (R.host && !R.clash && m.id < me.id && R.phase === 'wait') { R.clash = true; return lobby('Ese código ya estaba en uso. Crea la sala otra vez.'); }
        if (!R.host) { if (!R.hostId) { R.hostId = m.id; } if (R.hostId === m.id) { R.hostSeen = now; var was = R.state; R.state = m.s === 'p' ? 'p' : 'l'; if (!R.shown) { R.shown = true; clearTimeout(endT); if (R.state === 'p' && R.phase === 'wait') return fail(R.code, 'La partida ya ha empezado. Espera a que acabe e inténtalo de nuevo.', false); R.joined = now; wait(); setTimeout(function () { if (R && !R.host && R.phase === 'wait' && R.hostIds && R.hostIds.length >= MAXP && R.hostIds.indexOf(me.id) < 0) lobby('La sala está llena (máximo ' + MAXP + ' jugadores).'); }, 4500); } else if (R.phase === 'wait') paintList(); } }
      } else if (R.phase === 'wait') paintList();
      if (R.host && R.phase === 'wait' && Object.keys(R.players).length > 1) paintList();
      return;
    }
    if (!p) return; p.seen = now;
    if (m.t === 'em') { float(num(m.e, 0, 5)); return; }
    if (m.t === 'an') { if (!R.host || R.phase !== 'play' || num(m.r, -1, 99) !== R.round || !R.cur || m.id !== R.cur.k || R.kz != null) return; R.kz = num(m.z, 0, 5); maybeFinish(); return; }
    if (m.t === 'sh') { if (!R.host || R.phase !== 'play' || num(m.r, -1, 99) !== R.round || !R.cur || m.id !== R.cur.s || R.shot) return; R.shot = { u: num(m.u, -300, 1300) / 1000, v: num(m.v, -300, 1300) / 1000, p: num(m.p, 0, 1000) / 1000 }; maybeFinish(); return; }
    if (m.id !== R.hostId) return; /* solo el anfitrión manda rondas, resultados y finales */
    R.hostSeen = now;
    var okId = function (x) { return typeof x === 'string' && /^[a-z0-9]{8}$/.test(x); };
    if (m.t === 'go') { if (okId(m.s) && okId(m.k) && m.s !== m.k && num(m.r, 0, 60) !== R.round) startRound(num(m.r, 0, 60), num(m.N, 2, 60), m.s, m.k); }
    else if (m.t === 'rs') { if ((R.phase === 'play' || R.phase === 'late') && num(m.r, -1, 99) === R.round && okId(m.s) && okId(m.k) && Array.isArray(m.sc)) { var sc = {}; m.sc.slice(0, MAXP + 1).forEach(function (q) { if (Array.isArray(q) && okId(q[0])) sc[q[0]] = num(q[1], 0, 999); }); showResult({ r: R.round, s: m.s, k: m.k, u: num(m.u, -300, 1300) / 1000, v: num(m.v, -300, 1300) / 1000, p: num(m.p, 0, 1000) / 1000, z: num(m.z, 0, 5), sc: sc }); } }
    else if (m.t === 'en') { if (R.phase === 'reveal' || R.phase === 'play' || R.phase === 'late' || R.phase === 'rank') podium(); }
    else if (m.t === 'lb') { R.phase = 'wait'; R.state = 'l'; R.round = -1; var id2; for (id2 in R.players) R.players[id2].score = 0; wait(); }
  }

  /* ───────── sala de espera ───────── */
  function colorOf(id) { var ids = Object.keys(R.players).sort(), i = ids.indexOf(id); return PAL[(i < 0 ? 0 : i) % PAL.length]; }
  function chip(id) { var p = R.players[id] || { n: '?' }; return '<span class="du-av" style="--c:' + colorOf(id) + '">' + KG.esc((p.n || '?')[0].toUpperCase()) + '</span>'; }
  function listHtml() {
    var ids = Object.keys(R.players).sort(function (a, b) { return a === R.hostId ? -1 : b === R.hostId ? 1 : a < b ? -1 : 1; });
    return ids.map(function (id) { var p = R.players[id]; return '<li>' + chip(id) + '<span>' + KG.esc(p.n) + (id === me.id ? ' · tú' : '') + '</span>' + (id === R.hostId ? '<em>anfitrión</em>' : '') + '</li>'; }).join('');
  }
  function paintList() { var el = KG.$('#du-pl'), n = Object.keys(R.players).length; if (el) el.innerHTML = listHtml(); var c = KG.$('#du-cnt'); if (c) c.textContent = n + ' de ' + MAXP; var b = KG.$('#du-st'); if (b) b.textContent = n < 2 ? 'Probar en solitario' : 'Empezar partida'; }
  function wait() {
    clearInterval(tick); clearTimeout(nextT); R.phase = 'wait'; R.state = 'l'; if (R.host && !R.hostId) R.hostId = me.id; if (R.host) beat();
    var url = location.origin + location.pathname + '?sala=' + R.code;
    root('<div class="cr-squad"><small class="kg-mono">Sala · ' + KG.sports[R.sport].n + '</small><h2 class="du-code">' + KG.esc(R.code) + '</h2>' +
      '<p>' + (solo ? 'Estás en modo solitario (sin conexión).' : 'Pasa este código a tus amigos o comparte el enlace. Todos juegan en <b>' + KG.sports[R.sport].n + '</b>.') + '</p>' +
      (solo ? '' : '<div class="du-two"><button class="kg-btn" id="du-cp" type="button">Copiar código</button><button class="kg-btn" id="du-sh" type="button">Compartir enlace</button></div>') +
      '<div class="du-pl"><small class="kg-mono">Jugadores · <b id="du-cnt"></b></small><ul id="du-pl"></ul></div>' +
      (R.host ? '<button class="kg-btn pri" id="du-st" type="button">Empezar partida</button><p class="cr-fine">' + (Object.keys(R.players).length <= 2 ? 6 : Object.keys(R.players).length * 2) + ' penaltis · todos disparan y todos defienden · 3 puntos por gol y por parada.</p>' : '<p class="du-msg">Esperando a que el anfitrión empiece…</p>') +
      '<button class="kg-btn" id="du-lv" type="button">Salir de la sala</button></div>');
    paintList();
    var cp = KG.$('#du-cp'); if (cp) cp.addEventListener('click', function () { try { navigator.clipboard.writeText(R.code).then(function () { KG.toast('Código copiado'); }, function () { KG.toast(R.code); }); } catch (e) { KG.toast(R.code); } });
    var sh = KG.$('#du-sh'); if (sh) sh.addEventListener('click', function () { var tx = 'Te reto al Duelo del míster de KINET OS (' + KG.sports[R.sport].n + '). Sala ' + R.code + ': ' + url; if (navigator.share) navigator.share({ text: tx }).catch(function () {}); else { try { navigator.clipboard.writeText(tx).then(function () { KG.toast('Enlace copiado'); }, function () { KG.toast(url); }); } catch (e) { KG.toast(url); } } });
    KG.$('#du-lv').addEventListener('click', function () { lobby(); });
    var st = KG.$('#du-st'); if (st) st.addEventListener('click', hostStart);
  }

  /* ───────── partida: penalti cara a cara ───────── */
  function nm(id) { return ((R && R.players[id]) || { n: '?' }).n; }
  function roles(r) { var o = R.order, n = o.length, si = r % n, ki = (si + 1 + Math.floor(r / n)) % n; if (ki === si) ki = (ki + 1) % n; return { s: o[si], k: o[ki] }; }
  function hostStart() {
    if (!R || !R.host) return; var id, ids = Object.keys(R.players).filter(function (x) { return !R.players[x].bot; });
    if (ids.length < 2) { R.players[BOT] = { n: 'Míster Bot', seen: Date.now(), score: 0, bot: true }; ids.push(BOT); }
    R.order = ids.sort(); R.N = R.order.length <= 2 ? 6 : R.order.length * 2; R.state = 'p'; for (id in R.players) R.players[id].score = 0; R.st = {};
    var ro = roles(0); say({ t: 'go', r: 0, N: R.N, s: ro.s, k: ro.k }); beat(); startRound(0, R.N, ro.s, ro.k);
  }
  function head() { var sc = R.players[me.id] ? R.players[me.id].score : 0; return '<div class="du-top"><span class="kg-mono">Penalti ' + (R.round + 1) + ' de ' + R.N + '</span><span class="du-tm">' + sc + ' pts</span></div>'; }
  function versus(extra) {
    var s = R.cur.s, k = R.cur.k; return '<div class="du-vs"><div class="du-side sh">' + chip(s) + '<b>' + KG.esc(nm(s)) + (s === me.id ? ' · tú' : '') + '</b><small class="kg-mono">DISPARA</small></div><div class="du-x">VS</div><div class="du-side gk">' + chip(k) + '<b>' + KG.esc(nm(k)) + (k === me.id ? ' · tú' : '') + '</b><small class="kg-mono">DEFIENDE</small></div></div>' + (extra || '');
  }
  function emBar() { return '<div class="du-em">' + EMO.map(function (e, i) { return '<button type="button" data-e="' + i + '" aria-label="Reacción ' + e + '">' + e + '</button>'; }).join('') + '</div>'; }
  function bindEm() { KG.$$('.du-em button').forEach(function (b) { b.addEventListener('click', function () { var e = +b.dataset.e; say({ t: 'em', e: e }); float(e); }); }); }
  function float(e) {
    var el = KG.el('span', 'du-fl', EMO[e] || '👏'); el.style.left = (10 + Math.random() * 80) + '%'; el.style.setProperty('--dx', (Math.random() * 60 - 30) + 'px'); document.body.appendChild(el); setTimeout(function () { el.remove(); }, 2200);
  }
  function startRound(r, N, s, k) {
    if (window.KGT) KGT.stop(); clearTimeout(nextT); clearTimeout(endT); R.phase = 'play'; R.state = 'p'; R.round = r; R.N = N; R.cur = { s: s, k: k }; R.shot = null; R.kz = null; if (r === 0) R.st = {};
    if (s === me.id) shooterUI(); else if (k === me.id) keeperUI(); else specUI();
    if (R.host) { endT = setTimeout(finishRound, ANS); botTurn(); }
  }
  function waitScreen(txt) { root(head() + versus('<p class="du-wait big">' + KG.esc(txt) + '</p>' + emBar())); bindEm(); }
  function shooterUI() {
    waitScreen('¡Te toca disparar! Prepara las tres barras…'); var rd = R.round;
    KGT.shot({ host: document.body, fs: true, sport: 'futbol', mode: 'shoot', defer: true, rating: 75, label: 'Penalti ' + (rd + 1) + ' · contra ' + nm(R.cur.k), done: function (res) {
      if (!R || R.round !== rd || R.phase !== 'play' || !res || !res.aim) return; var a = res.aim; R.sentShot = true;
      if (R.host) { R.shot = { u: a.u, v: a.v, p: a.p }; maybeFinish(); } else say({ t: 'sh', r: rd, u: Math.round(a.u * 1000), v: Math.round(a.v * 1000), p: Math.round(a.p * 1000) });
      waitScreen('Disparo enviado. ' + nm(R.cur.k) + ' está decidiendo hacia dónde lanzarse…');
    } });
  }
  function keeperUI() {
    waitScreen('Vas a defender. Elige bien tu lado…'); var rd = R.round;
    KGT.shot({ host: document.body, fs: true, sport: 'futbol', mode: 'pick', time: PICK, title: 'Defiendes a ' + nm(R.cur.s), label: 'Penalti ' + (rd + 1), done: function (z) {
      if (!R || R.round !== rd || R.phase !== 'play' || !z) return; var zi = z.c + 3 * z.r;
      if (R.host) { R.kz = zi; maybeFinish(); } else say({ t: 'an', r: rd, z: zi });
      waitScreen('Te lanzas a tu zona. Esperando el disparo de ' + nm(R.cur.s) + '…');
    } });
  }
  function specUI() { waitScreen(nm(R.cur.s) + ' va a lanzar el penalti y ' + nm(R.cur.k) + ' tiene que adivinar. ¡Anima con una reacción!'); }
  function botTurn() {
    if (!R.host || !R.cur) return; var rd = R.round, c = R.cur;
    if (c.s === BOT) setTimeout(function () { if (R && R.round === rd && R.phase === 'play' && !R.shot) { var cs = [.1, .5, .9], u = cs[Math.floor(Math.random() * 3)] + (Math.random() - .5) * .14, v = (Math.random() < .55 ? .25 : .72) + (Math.random() - .5) * .16; R.shot = { u: u, v: v, p: .6 + Math.random() * .3 }; maybeFinish(); } }, 1800 + Math.random() * 1800);
    if (c.k === BOT) setTimeout(function () { if (R && R.round === rd && R.phase === 'play' && R.kz == null) { R.kz = Math.floor(Math.random() * 6); maybeFinish(); } }, 1200 + Math.random() * 1600);
  }
  function maybeFinish() { if (!R || !R.host || R.phase !== 'play') return; if (R.shot && R.kz != null) { clearTimeout(endT); setTimeout(finishRound, 350); } }
  function finishRound() {
    if (!R || !R.host || R.phase !== 'play') return; clearTimeout(endT); var c = R.cur, sh = R.shot || { u: .5, v: .22, p: .25 }, z = R.kz != null ? R.kz : Math.floor(Math.random() * 6), res = KGT.penalty(sh.u, sh.v, sh.p, { c: z % 3, r: Math.floor(z / 3) });
    var ps = res.out === 'gol' ? 3 + (res.perfect ? 1 : 0) : 0, pk = res.out === 'parada' ? 3 + (res.exact ? 1 : 0) : 0; if (R.players[c.s]) R.players[c.s].score += ps; if (R.players[c.k]) R.players[c.k].score += pk;
    var sc = {}, arr = []; Object.keys(R.players).forEach(function (id) { sc[id] = R.players[id].score; arr.push([id, sc[id]]); });
    var d = { r: R.round, s: c.s, k: c.k, u: +sh.u.toFixed(3), v: +sh.v.toFixed(3), p: +sh.p.toFixed(3), z: z, sc: sc };
    say({ t: 'rs', r: d.r, s: d.s, k: d.k, u: Math.round(d.u * 1000), v: Math.round(d.v * 1000), p: Math.round(d.p * 1000), z: z, sc: arr }); showResult(d);
  }
  function showResult(d) {
    if (!R) return; clearTimeout(endT); if (window.KGT) KGT.stop(); R.phase = 'reveal'; var id; for (id in d.sc) { if (!R.players[id]) R.players[id] = { n: 'Míster', seen: Date.now(), score: 0 }; R.players[id].score = d.sc[id]; }
    var kz = { c: d.z % 3, r: Math.floor(d.z / 3) }, res = KGT.penalty(d.u, d.v, d.p, kz), st = R.st = R.st || {}; [d.s, d.k].forEach(function (x) { st[x] = st[x] || { g: 0, s: 0, e: 0 }; });
    if (res.out === 'gol') { st[d.s].g++; if (res.perfect) st[d.s].e++; } else if (res.out === 'parada') { st[d.k].s++; if (res.exact) st[d.k].e++; }
    KGT.shot({ host: document.body, fs: true, sport: 'futbol', mode: 'reveal', shot: { u: d.u, v: d.v, p: d.p }, kz: kz, title: 'Penalti ' + (d.r + 1), label: nm(d.s) + ' vs ' + nm(d.k), done: function () { if (R && R.phase === 'reveal' && R.round === d.r) rank(d, res); } });
  }
  function rank(d, res) {
    clearTimeout(nextT); R.phase = 'rank'; var last = d.r >= R.N - 1, ids = Object.keys(R.players).sort(function (a, b) { return R.players[b].score - R.players[a].score || (a < b ? -1 : 1); });
    var line = res.out === 'gol' ? '<b>¡GOL de ' + KG.esc(nm(d.s)) + '!</b> ' + (res.perfect ? 'Escuadra: +4' : '+3') : res.out === 'parada' ? '<b>¡PARADÓN de ' + KG.esc(nm(d.k)) + '!</b> ' + (res.exact ? 'Adivinó la zona exacta: +4' : '+3') : '<b>Fuera.</b> ' + KG.esc(nm(d.s)) + ' manda el balón a las nubes. Nadie puntúa.';
    root(head() + '<div class="cr-fb ' + (res.out === 'fuera' ? 'bad' : 'good') + ' du-ln">' + line + '</div><ol class="du-rk">' + ids.map(function (id, n) { var p = R.players[id], mine = id === me.id; return '<li' + (mine ? ' class="me"' : '') + '><b>' + (n + 1) + '</b>' + chip(id) + '<span>' + KG.esc(p.n) + '</span><em>' + (id === d.s ? (res.out === 'gol' ? 'gol' : 'tiró') : id === d.k ? (res.out === 'parada' ? 'parada' : 'defendió') : '') + '</em><strong>' + p.score + '</strong></li>'; }).join('') + '</ol>' + emBar() +
      '<p class="cr-fine">' + (last ? 'Último penalti. Resultado final en unos segundos…' : 'Siguiente penalti en unos segundos…') + '</p>'); bindEm();
    if (R.host) nextT = setTimeout(function () { if (!R || R.phase !== 'rank') return; if (last) { say({ t: 'en' }); podium(); } else { var ro = roles(R.round + 1); say({ t: 'go', r: R.round + 1, N: R.N, s: ro.s, k: ro.k }); startRound(R.round + 1, R.N, ro.s, ro.k); } }, NEXT);
  }
  function podium() {
    if (window.KGT) KGT.stop(); clearInterval(tick); clearTimeout(nextT); clearTimeout(endT); R.phase = 'end'; R.state = 'l'; var ids = Object.keys(R.players).sort(function (a, b) { return R.players[b].score - R.players[a].score || (a < b ? -1 : 1); }), win = R.players[ids[0]], st = R.st || {};
    var best = function (key) { var b = null, v = 0; ids.forEach(function (id) { var x = (st[id] || {})[key] || 0; if (x > v) { v = x; b = id; } }); return b ? { id: b, v: v } : null; }, gl = best('g'), sv = best('s');
    root('<div class="cr-champ on"><small class="kg-mono">Final · Duelo de penaltis</small><svg class="cr-trophy" viewBox="0 0 120 140" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M34 16h52v34a26 26 0 01-52 0zM34 24H14v10a20 20 0 0020 20M86 24h20v10a20 20 0 01-20 20M60 76v26M38 124h44M46 102h28v22H46z"/></svg>' +
      '<h2>' + KG.esc(win.n) + (ids.length > 1 ? ' gana el <em>duelo</em>' : ' · entrenamiento') + '</h2><ol class="du-rk">' + ids.map(function (id, n) { var p = R.players[id], x = st[id] || { g: 0, s: 0, e: 0 }; return '<li' + (id === me.id ? ' class="me"' : '') + '><b>' + (n + 1) + '</b>' + chip(id) + '<span>' + KG.esc(p.n) + '<small class="du-stt">⚽ ' + x.g + ' · 🧤 ' + x.s + ' · ⭐ ' + x.e + '</small></span><strong>' + p.score + '</strong></li>'; }).join('') + '</ol>' +
      '<p class="cr-fine">' + (gl ? '🥇 Pichichi: ' + KG.esc(nm(gl.id)) + ' (' + gl.v + ' goles) ' : '') + (sv ? ' · 🧤 Muro: ' + KG.esc(nm(sv.id)) + ' (' + sv.v + ' paradas)' : '') + '</p>' +
      '<div class="du-two">' + (R.host ? '<button class="kg-btn pri" id="du-ag" type="button">Otra tanda</button>' : '<p class="du-msg">El anfitrión puede empezar otra tanda.</p>') + '<button class="kg-btn" id="du-ex" type="button">Salir</button></div></div>');
    KG.sfx.win(); var rr = KG.$('.cr-champ').getBoundingClientRect(); [.25, .5, .75].forEach(function (f, i) { setTimeout(function () { KG.burst(rr.left + rr.width * f, rr.top + rr.height * .3, KG.sports[R.sport].c, 30); }, i * 220); });
    var ag = KG.$('#du-ag'); if (ag) ag.addEventListener('click', function () { say({ t: 'lb' }); R.phase = 'wait'; R.round = -1; var id; for (id in R.players) R.players[id].score = 0; delete R.players[BOT]; wait(); });
    KG.$('#du-ex').addEventListener('click', function () { lobby(); });
    if (R.host) beat();
  }

  window.addEventListener('pagehide', function () { clearInterval(hiT); if (net) net.close(); });
  KG.onSport(function () { if (KG.sport !== 'futbol') { KG.setSport('futbol', true); KG.toast('El duelo online es de penaltis: solo fútbol'); } if (!R) lobby(); });
  lobby();
})();
