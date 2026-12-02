/* KINET OS · Juego 9 · Duelo de penaltis online (cara a cara, en tiempo real).
   Sala con código para jugar con amigos. No hay registro ni base de datos: los mensajes viajan por un canal de tiempo real
   (Supabase Realtime · broadcast) y desaparecen al instante. En este navegador no se guarda nada. */
(function () {
  'use strict';
  var stage = KG.$('#kg-stage');
  var WS = 'wss://bhqgsbtkwdxdxlvlcaes.supabase.co/realtime/v1/websocket?apikey=sb_publishable_GrgL4iukPUJJyh91BdgfIQ_P0NQd6Nj&vsn=1.0.0';
  var KEY = 'sb_publishable_GrgL4iukPUJJyh91BdgfIQ_P0NQd6Nj';
  var ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', L2S = { F: 'futbol', B: 'baloncesto', T: 'tenis', R: 'running', X: 'boxeo' }, S2L = { futbol: 'F', baloncesto: 'B', tenis: 'T', running: 'R', boxeo: 'X' };
  /* running y boxeo: cada uno compite en su pantalla a la vez y se comparan los resultados */
  function LOC() { return !!R && (R.sport === 'running' || R.sport === 'boxeo' || R.sport === 'tenis'); }
  function BOX() { return !!R && (R.sport === 'boxeo' || R.sport === 'tenis'); }   /* puntuación: más es mejor */
  var ANS = 30000, PICK = 10, MAXP = 6, HI = 3000, GONE = 10500, NEXT = 6500, BOT = 'bot0bot0', EMO = ['👏', '🔥', '😱', '😂', '💪', '🥅'];
  var LOBBY = { futbol: 'Crea una sala y pasa el código a tus amigos. En cada jugada uno <b>dispara con tres barras</b> (penalti) o lanza una <b>falta con efecto</b> por encima o alrededor de la barrera, y otro <b>elige hacia dónde lanzarse</b>, a la vez y sin verse. <b>3 puntos</b> por gol y por parada, con extra por escuadra y por adivinar la zona exacta.', baloncesto: 'Crea una sala y pasa el código a tus amigos. Uno <b>tira</b> (bandeja, media o triple, con tres barras y física real) y el otro <b>se planta a una distancia</b> para defender: si adivina cuál, el tiro sale contestado. 2-3 puntos por canasta y 3 por defensa.', tenis: 'Crea una sala y pasa el código a tus amigos. <b>Tres juegos a la vez</b>, cada uno en su pista contra el mismo rival: saque con barras y <b>peloteo hasta que alguien falle</b>. Gana quien más puntos haga.', running: 'Crea una sala y pasa el código a tus amigos. <b>Tres carreras de 50 m a la vez</b>: espera el disparo (si te adelantas, pierdes 0,6 s) y alterna los dos botones lo más rápido que puedas. Puntos por puesto.', boxeo: 'Crea una sala y pasa el código a tus amigos. <b>Tres asaltos a la vez</b> contra el mismo sparring y con los mismos golpes para todos: esquiva al lado contrario del guante que brilla, contragolpea y busca el KO. Gana quien más puntos haga.' };
  var PAL = ['#00FF88', '#22D3EE', '#FACC15', '#FB923C', '#F472B6', '#A78BFA'];
  var MSGS = { hi: 1, go: 1, an: 1, sh: 1, rs: 1, en: 1, lb: 1, em: 1, rt: 1, rr: 1, rp: 1 };

  var me = { id: rid(), n: '' }, R = null, net = null, tick = 0, hiT = 0, goneT = 0, nextT = 0, endT = 0, solo = false;

  function rid() { var s = '', i; for (i = 0; i < 8; i++) s += 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]; return s; }
  function clean(s) { return String(s == null ? '' : s).replace(/<[^>]*>/g, '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14); }
  function num(v, a, b) { v = +v; if (!isFinite(v)) return a; return v < a ? a : v > b ? b : Math.round(v); }
  function newCode(sp) { var s = S2L[sp] + '-', i; for (i = 0; i < 4; i++) s += ALPHA[Math.floor(Math.random() * ALPHA.length)]; return s; }
  function normCode(v) { v = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (v.length !== 5 || !L2S[v[0]]) return null; for (var i = 1; i < 5; i++) if (ALPHA.indexOf(v[i]) < 0) return null; return v[0] + '-' + v.slice(1); }
  function rng(seed) { return KG.rng(seed); }
  function shuf(arr, r) { var a = arr.slice(), i, j, t; for (i = a.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function root(html) { stage.innerHTML = '<div class="cr du">' + html + '</div>'; }
  function clearTimers() { clearInterval(tick); clearTimeout(nextT); clearTimeout(endT); clearInterval(hiT); clearInterval(goneT); clearInterval(runT); }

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
    clearTimers(); if (window.KGT) KGT.stop(); if (net) { net.close(); net = null; } R = null; solo = false;
    var sp = KG.sport, url = (function () { try { return new URLSearchParams(location.search).get('sala'); } catch (e) { return null; } })(), pre = normCode(url) || '';
    root('<div class="cr-intro"><small class="kg-mono">Online · hasta ' + MAXP + ' jugadores · sin registro</small><h2>Duelo <em>online</em></h2>' +
      '<p>' + LOBBY[sp] + ' <b>No se guarda nada</b>: la sala desaparece cuando salís.</p>' +
      (msg ? '<p class="du-msg">' + KG.esc(msg) + '</p>' : '') +
      '<label class="cr-name"><span class="kg-mono">Tu apodo</span><input id="du-nm" maxlength="14" placeholder="Míster" autocomplete="off"></label>' +
      '<div class="du-two"><div class="du-box"><b>Crear sala</b><small>' + KG.sports[sp].n + ' · hasta ' + MAXP + ' jugadores</small><button class="kg-btn pri" id="du-new" type="button">Crear sala</button></div>' +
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
    if (m.t === 'an') { if (!R.host || R.phase !== 'play' || num(m.r, -1, 99) !== R.round || !R.cur || m.id !== R.cur.k || R.kz != null) return; R.kz = num(m.z, 0, R.sport === 'futbol' || R.sport === 'tenis' ? 5 : 2); maybeFinish(); return; }
    if (m.t === 'sh') { if (!R.host || R.phase !== 'play' || num(m.r, -1, 99) !== R.round || !R.cur || m.id !== R.cur.s || R.shot) return; R.shot = { u: num(m.u, -300, 1300) / 1000, v: num(m.v, -300, 1300) / 1000, p: num(m.p, 0, 1000) / 1000, e: num(m.e, -1000, 1000) / 1000, b: num(m.b, 0, 2) }; maybeFinish(); return; }
    if (m.t === 'rp') { if (R.phase === 'play' && R.sport === 'running' && num(m.r, -1, 99) === R.round && R.lane) R.lane(m.id, num(m.s, 0, 24) / 24); return; }
    if (m.t === 'rt') { if (!R.host || R.phase !== 'play' || !LOC() || num(m.r, -1, 99) !== R.round || R.runs[m.id] != null) return; R.runs[m.id] = BOX() ? num(m.ms, 0, 5000) : num(m.ms, 2500, 60000); runMaybe(); return; }
    if (m.id !== R.hostId) return; /* solo el anfitrión manda rondas, resultados y finales */
    R.hostSeen = now;
    var okId = function (x) { return typeof x === 'string' && /^[a-z0-9]{8}$/.test(x); };
    if (m.t === 'go') { if (okId(m.s) && okId(m.k) && m.s !== m.k && num(m.r, 0, 60) !== R.round) { R.np = num(m.np, 2, 8) || 2; startRound(num(m.r, 0, 60), num(m.N, 2, 60), m.s, m.k); } }
    else if (m.t === 'rs') { if ((R.phase === 'play' || R.phase === 'late') && num(m.r, -1, 99) === R.round && okId(m.s) && okId(m.k) && Array.isArray(m.sc)) { var sc = {}; m.sc.slice(0, MAXP + 1).forEach(function (q) { if (Array.isArray(q) && okId(q[0])) sc[q[0]] = num(q[1], 0, 999); }); showResult({ r: R.round, s: m.s, k: m.k, u: num(m.u, -300, 1300) / 1000, v: num(m.v, -300, 1300) / 1000, p: num(m.p, 0, 1000) / 1000, e: num(m.e, -1000, 1000) / 1000, b: num(m.b, 0, 2), z: num(m.z, 0, 5), sc: sc }); } }
    else if (m.t === 'rr') { if (R.phase === 'play' && LOC() && num(m.r, -1, 99) === R.round && Array.isArray(m.sc) && Array.isArray(m.tm)) { var sc3 = {}, tm3 = []; m.sc.slice(0, MAXP + 1).forEach(function (q) { if (Array.isArray(q) && okId(q[0])) sc3[q[0]] = num(q[1], 0, 999); }); m.tm.slice(0, MAXP + 1).forEach(function (q) { if (Array.isArray(q) && okId(q[0])) tm3.push([q[0], num(q[1], 2500, 60000 )]); }); if (tm3.length) showRun({ r: R.round, sc: sc3, tm: tm3 }); } }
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
      (R.host ? '<button class="kg-btn pri" id="du-st" type="button">Empezar partida</button><p class="cr-fine">' + roundsText() + '</p>' : '<p class="du-msg">Esperando a que el anfitrión empiece…</p>') +
      '<button class="kg-btn" id="du-lv" type="button">Salir de la sala</button></div>');
    paintList();
    var cp = KG.$('#du-cp'); if (cp) cp.addEventListener('click', function () { try { navigator.clipboard.writeText(R.code).then(function () { KG.toast('Código copiado'); }, function () { KG.toast(R.code); }); } catch (e) { KG.toast(R.code); } });
    var sh = KG.$('#du-sh'); if (sh) sh.addEventListener('click', function () { var tx = 'Te reto a un duelo online de KINET OS (' + KG.sports[R.sport].n + '). Sala ' + R.code + ': ' + url; if (navigator.share) navigator.share({ text: tx }).catch(function () {}); else { try { navigator.clipboard.writeText(tx).then(function () { KG.toast('Enlace copiado'); }, function () { KG.toast(url); }); } catch (e) { KG.toast(url); } } });
    KG.$('#du-lv').addEventListener('click', function () { lobby(); });
    var st = KG.$('#du-st'); if (st) st.addEventListener('click', hostStart);
  }

  /* ───────── partida: duelo cara a cara por deporte ───────── */
  var runT = 0;
  var SPI = { futbol: ['⚽', '🧤', '⭐'], baloncesto: ['🏀', '🛡️', '⭐'], tenis: ['🎾', '↩️', '⭐'], running: ['🥇', '🏅', '⚡'] };
  function nm(id) { return ((R && R.players[id]) || { n: '?' }).n; }
  /* Fútbol: cada jugador lanza 5 veces: 2 penaltis, falta frontal, falta desde la izquierda y falta desde la derecha */
  function serieOf(r) { return Math.floor(r / (R.np || 2)) % 5; }
  function kindOf(r) { return R && R.sport === 'futbol' && serieOf(r) >= 2 ? 'falta' : 'std'; }
  function sideOf(r) { if (!R || R.sport !== 'futbol') return 0; var k = serieOf(r); return k === 3 ? -1 : k === 4 ? 1 : 0; }
  function unitOf(r) { var s = R.sport, sd = sideOf(r); return s === 'futbol' ? (kindOf(r) === 'falta' ? (sd < 0 ? 'Falta desde la izquierda ·' : sd > 0 ? 'Falta desde la derecha ·' : 'Falta frontal ·') : 'Penalti') : s === 'baloncesto' ? 'Tiro' : s === 'tenis' ? 'Juego' : s === 'boxeo' ? 'Asalto' : 'Carrera'; }
  function roundsFor(n) { return LOC() ? 3 : R.sport === 'futbol' ? Math.max(2, n) * 5 : n <= 2 ? 6 : n * 2; }
  function roundsText() {
    var n = Object.keys(R.players).length, s = R.sport;
    return s === 'futbol' ? roundsFor(n) + ' jugadas · cada uno lanza 5: 2 penaltis, falta frontal, falta desde la izquierda y desde la derecha · todos tiran y todos defienden · 3 puntos por gol y por parada.' : s === 'baloncesto' ? roundsFor(n) + ' tiros · eliges bandeja, media o triple y el rival se planta a una distancia · 2-3 puntos por canasta, 3 por defensa.' : s === 'tenis' ? '3 juegos · todos a la vez contra el mismo rival · peloteo hasta que alguien falla · gana quien más puntos haga.' : s === 'boxeo' ? '3 asaltos de 25 s · todos contra el mismo sparring a la vez · gana quien más puntos haga.' : '3 carreras de 50 m · todos a la vez · puntos por puesto.';
  }
  function roles(r) { var o = R.order, n = o.length, si = r % n, ki = (si + 1 + Math.floor(r / n)) % n; if (ki === si) ki = (ki + 1) % n; return { s: o[si], k: o[ki] }; }
  function hostStart() {
    if (!R || !R.host) return; var id, ids = Object.keys(R.players).filter(function (x) { return !R.players[x].bot; });
    if (ids.length < 2) { R.players[BOT] = { n: 'Míster Bot', seen: Date.now(), score: 0, bot: true }; ids.push(BOT); }
    R.order = ids.sort(); R.np = ids.length; R.N = roundsFor(R.order.length); R.state = 'p'; for (id in R.players) R.players[id].score = 0; R.st = {};
    var ro = roles(0); say({ t: 'go', r: 0, N: R.N, np: R.np, s: ro.s, k: ro.k }); beat(); startRound(0, R.N, ro.s, ro.k);
  }
  function head() { var sc = R.players[me.id] ? R.players[me.id].score : 0; return '<div class="du-top"><span class="kg-mono">' + unitOf(R.round) + ' ' + (R.round + 1) + ' de ' + R.N + '</span><span class="du-tm">' + sc + ' pts</span></div>'; }
  function versus(extra) {
    var s = R.cur.s, k = R.cur.k, sp = R.sport, ls = sp === 'tenis' ? 'SACA' : sp === 'baloncesto' ? 'TIRA' : kindOf(R.round) === 'falta' ? 'LANZA LA FALTA' : 'DISPARA', lk = sp === 'tenis' ? 'RESTA' : 'DEFIENDE';
    return '<div class="du-vs"><div class="du-side sh">' + chip(s) + '<b>' + KG.esc(nm(s)) + (s === me.id ? ' · tú' : '') + '</b><small class="kg-mono">' + ls + '</small></div><div class="du-x">VS</div><div class="du-side gk">' + chip(k) + '<b>' + KG.esc(nm(k)) + (k === me.id ? ' · tú' : '') + '</b><small class="kg-mono">' + lk + '</small></div></div>' + (extra || '');
  }
  function emBar() { return '<div class="du-em">' + EMO.map(function (e, i) { return '<button type="button" data-e="' + i + '" aria-label="Reacción ' + e + '">' + e + '</button>'; }).join('') + '</div>'; }
  function bindEm() { KG.$$('.du-em button').forEach(function (b) { b.addEventListener('click', function () { var e = +b.dataset.e; say({ t: 'em', e: e }); float(e); }); }); }
  function float(e) {
    var el = KG.el('span', 'du-fl', typeof e === 'string' ? e : (EMO[e] || '👏')); el.style.left = (8 + Math.random() * 84) + '%'; el.style.setProperty('--dx', (Math.random() * 80 - 40) + 'px'); el.style.setProperty('--sz', (26 + Math.random() * 22) + 'px'); document.body.appendChild(el); setTimeout(function () { el.remove(); }, 2300);
  }
  function startRound(r, N, s, k) {
    if (r === 0) R.ext = 0;
    if (window.KGT) KGT.stop(); clearTimeout(nextT); clearTimeout(endT); clearInterval(runT); R.phase = 'play'; R.state = 'p'; R.round = r; R.N = N; R.cur = { s: s, k: k }; R.shot = null; R.kz = null; R.runs = {}; if (r === 0) R.st = {};
    if (R.sport === 'tenis') tenUI(); else if (BOX()) boxUI(); else if (R.sport === 'running') runUI(); else if (s === me.id) shooterUI(); else if (k === me.id) keeperUI(); else specUI();
    if (R.host) { endT = setTimeout(LOC() ? finishRun : finishRound, R.sport === 'tenis' ? 100000 : BOX() ? 46000 : R.sport === 'running' ? 24000 : ANS); botTurn(); }
  }
  function waitScreen(txt) { root(head() + versus('<p class="du-wait big">' + KG.esc(txt) + '</p>' + emBar())); bindEm(); }
  function sendShot(rd, a) {
    if (!R || R.round !== rd || R.phase !== 'play' || !a) return; R.sentShot = true;
    if (R.host) { R.shot = { u: a.u, v: a.v, p: a.p, e: a.e || 0, b: a.b || 0 }; maybeFinish(); } else say({ t: 'sh', r: rd, u: Math.round(a.u * 1000), v: Math.round(a.v * 1000), p: Math.round(a.p * 1000), e: Math.round((a.e || 0) * 1000), b: a.b || 0 });
    waitScreen('Disparo enviado. ' + nm(R.cur.k) + ' está decidiendo qué hacer…');
  }
  function shooterUI() {
    var rd = R.round, sp = R.sport, k = kindOf(rd), lab = unitOf(rd) + ' ' + (rd + 1) + ' · contra ' + nm(R.cur.k);
    var go = function (b) {
      KGT.shot({ host: document.body, fs: true, sport: sp, mode: 'shoot', defer: true, kind: k === 'falta' ? 'falta' : undefined, side: sideOf(rd), btype: b, box: rd % 2, rating: 75, label: lab, done: function (res) { if (res && res.aim) sendShot(rd, res.aim); } });
    };
    if (sp === 'tenis') {
      root(head() + versus('<p class="du-wait big">Elige tu golpe</p><p class="du-sub">' + KG.esc(nm(R.cur.k)) + ' no sabe cuál elegirás: tendrá que adivinar lado y profundidad.</p><div class="du-ty">' + [['POTENTE', 'Rápido, al fondo. Ace si pisas la línea.', 3, 3, '🚀'], ['LIFTADO', 'Seguro y alto. Difícil de fallar.', 2, 1, '🌀'], ['DEJADA', 'Cae junto a la red. Si espera atrás, no llega.', 3, 2, '🪶']].map(function (x, i) { return '<button type="button" data-b="' + i + '"><span class="du-ic">' + x[4] + '</span><b>' + x[0] + '</b><span class="du-pt">' + x[2] + ' PTS</span><small>' + x[1] + '</small><em class="du-rs" aria-label="Riesgo">' + [1, 2, 3].map(function (n) { return '<i' + (n <= x[3] ? ' class="on"' : '') + '></i>'; }).join('') + '</em></button>'; }).join('') + '</div>' + emBar())); bindEm();
      KG.$$('.du-ty button').forEach(function (b) { b.addEventListener('click', function () { go(+b.dataset.b); }); }); return;
    }
    if (sp === 'baloncesto') {
      root(head() + versus('<p class="du-wait big">Elige tu tiro</p><p class="du-sub">' + KG.esc(nm(R.cur.k)) + ' se colocará a esa distancia para taparte. Más lejos = más puntos, más difícil.</p><div class="du-ty">' + [['BANDEJA', 'Cerca del aro', 2, 1, 80], ['MEDIA', 'Distancia media', 2, 2, 56], ['TRIPLE', 'Desde el arco', 3, 3, 22]].map(function (t, i) { return '<button type="button" data-b="' + i + '"><svg viewBox="0 0 100 56" aria-hidden="true"><rect x="2" y="2" width="96" height="52" rx="6" fill="none" stroke="currentColor" stroke-opacity=".25"/><path d="M98 8 A46 46 0 0 0 98 48" fill="none" stroke="currentColor" stroke-opacity=".3"/><circle cx="93" cy="28" r="3.2" fill="none" stroke="#f97316" stroke-width="1.6"/><circle cx="' + t[4] + '" cy="28" r="4.5" fill="currentColor"/><path d="M' + (t[4] + 6) + ' 28 L88 28" stroke="currentColor" stroke-dasharray="2 3" stroke-opacity=".6"/></svg><b>' + t[0] + '</b><span class="du-pt">' + t[2] + ' PTS</span><small>' + t[1] + '</small><em class="du-rs" aria-label="Riesgo">' + [1, 2, 3].map(function (n) { return '<i' + (n <= t[3] ? ' class="on"' : '') + '></i>'; }).join('') + '</em></button>'; }).join('') + '</div>' + emBar())); bindEm();
      KG.$$('.du-ty button').forEach(function (b) { b.addEventListener('click', function () { go(+b.dataset.b); }); }); return;
    }
    waitScreen(sp === 'tenis' ? 'Te toca sacar. Prepara dirección y potencia…' : k === 'falta' ? '¡Falta a tu favor! Hay barrera: prepara dirección, altura, efecto y potencia…' : '¡Te toca disparar! Prepara las tres barras…'); go();
  }
  function keeperUI() {
    var sp = R.sport, rd = R.round, k = kindOf(rd);
    waitScreen(sp === 'tenis' ? 'Vas a restar. Elige bien tu lado…' : sp === 'baloncesto' ? 'Defiendes. Adivina desde dónde va a tirar…' : 'Vas a defender. Elige bien tu lado…');
    KGT.shot({ host: document.body, fs: true, sport: sp, mode: 'pick', kind: k === 'falta' ? 'falta' : undefined, side: sideOf(rd), box: rd % 2, time: PICK, title: (sp === 'tenis' ? 'Restas el saque de ' : 'Defiendes a ') + nm(R.cur.s), label: unitOf(rd) + ' ' + (rd + 1), done: function (z) {
      if (!R || R.round !== rd || R.phase !== 'play' || !z) return; var zi = sp === 'futbol' || sp === 'tenis' ? z.c + 3 * z.r : z.c;
      if (R.host) { R.kz = zi; maybeFinish(); } else say({ t: 'an', r: rd, z: zi });
      waitScreen('Listo. Esperando el ' + unitOf(rd).toLowerCase() + ' de ' + nm(R.cur.s) + '…');
    } });
  }
  function specUI() { waitScreen(nm(R.cur.s) + (R.sport === 'tenis' ? ' va a sacar y ' : ' va a tirar y ') + nm(R.cur.k) + ' tiene que adivinar. ¡Anima con una reacción!'); }
  function botTurn() {
    if (!R.host || !R.cur) return; var rd = R.round, c = R.cur, sp = R.sport, r3 = function (x) { return +x.toFixed(3); };
    if (sp === 'running') { R.botMs = Math.round(4300 + Math.random() * 1800); return; }
    if (sp === 'tenis') { setTimeout(function () { if (R && R.round === rd && R.phase === 'play' && R.runs[BOT] == null) { R.runs[BOT] = Math.round(150 + Math.random() * 300); runMaybe(); } }, 32000 + Math.random() * 15000); return; }
    if (sp === 'boxeo') { setTimeout(function () { if (R && R.round === rd && R.phase === 'play' && R.runs[BOT] == null) { R.runs[BOT] = Math.round(180 + Math.random() * 620); runMaybe(); } }, 30000 + Math.random() * 3000); return; }
    if (c.s === BOT) setTimeout(function () {
      if (!R || R.round !== rd || R.phase !== 'play' || R.shot) return; var sh;
      if (sp === 'baloncesto') sh = { u: r3(.5 + (Math.random() - .5) * .16), v: r3(.5 + (Math.random() - .5) * .22), p: r3(.5 + (Math.random() - .5) * .12), e: 0, b: Math.floor(Math.random() * 3) };
      else if (sp === 'tenis') { var tb = Math.floor(Math.random() * 3); sh = { u: r3(Math.random() * 1.0 - .02), v: 0, p: r3(tb === 2 ? .33 + Math.random() * .27 : .56 + Math.random() * .3), e: 0, b: tb }; }
      else { var cs = [.1, .5, .9], f = kindOf(rd) === 'falta'; sh = { u: r3(cs[Math.floor(Math.random() * 3)] + (Math.random() - .5) * .14), v: r3(f ? .55 + Math.random() * .25 : (Math.random() < .55 ? .25 : .72) + (Math.random() - .5) * .16), p: r3(.6 + Math.random() * .3), e: r3(f ? (Math.random() - .5) * 1.2 : 0), b: 0 }; }
      R.shot = sh; maybeFinish();
    }, 1800 + Math.random() * 1800);
    if (c.k === BOT) setTimeout(function () { if (R && R.round === rd && R.phase === 'play' && R.kz == null) { R.kz = Math.floor(Math.random() * (sp === 'futbol' ? 6 : 3)); maybeFinish(); } }, 1200 + Math.random() * 1600);
  }
  function maybeFinish() { if (!R || !R.host || R.phase !== 'play') return; if (LOC()) return runMaybe(); if (R.shot && R.kz != null) { clearTimeout(endT); setTimeout(finishRound, 350); } }
  function defShot() { var s = R.sport; return s === 'baloncesto' ? { u: .5, v: .5, p: .1, e: 0, b: 0 } : s === 'tenis' ? { u: .5, v: 0, p: .1, e: 0, b: 0 } : { u: .5, v: .22, p: .25, e: 0, b: 0 }; }
  function scoreOf(res) { return { ps: res.out === 'gol' ? (res.pts || 3) + (res.perfect ? 1 : 0) : 0, pk: res.out === 'parada' ? 3 + (res.exact ? 1 : 0) : 0 }; }
  function finishRound() {
    if (!R || !R.host || R.phase !== 'play') return; clearTimeout(endT); var c = R.cur, sh = R.shot || defShot(), z = R.kz != null ? R.kz : Math.floor(Math.random() * (R.sport === 'futbol' || R.sport === 'tenis' ? 6 : 3)), res = KGT.resolve(R.sport, kindOf(R.round), sh, z), sc2 = scoreOf(res);
    if (R.players[c.s]) R.players[c.s].score += sc2.ps; if (R.players[c.k]) R.players[c.k].score += sc2.pk;
    var sc = {}, arr = []; Object.keys(R.players).forEach(function (id) { sc[id] = R.players[id].score; arr.push([id, sc[id]]); });
    var d = { r: R.round, s: c.s, k: c.k, u: +sh.u.toFixed(3), v: +(sh.v || 0).toFixed(3), p: +sh.p.toFixed(3), e: +(sh.e || 0).toFixed(3), b: sh.b | 0, z: z, sc: sc };
    say({ t: 'rs', r: d.r, s: d.s, k: d.k, u: Math.round(d.u * 1000), v: Math.round(d.v * 1000), p: Math.round(d.p * 1000), e: Math.round(d.e * 1000), b: d.b, z: z, sc: arr }); showResult(d);
  }
  function showResult(d) {
    if (!R) return; clearTimeout(endT); if (window.KGT) KGT.stop(); R.phase = 'reveal'; var id; for (id in d.sc) { if (!R.players[id]) R.players[id] = { n: 'Míster', seen: Date.now(), score: 0 }; R.players[id].score = d.sc[id]; }
    var shot = { u: d.u, v: d.v, p: d.p, e: d.e || 0, b: d.b || 0 }, res = KGT.resolve(R.sport, kindOf(d.r), shot, d.z, sideOf(d.r)), st = R.st = R.st || {}; [d.s, d.k].forEach(function (x) { st[x] = st[x] || { g: 0, s: 0, e: 0 }; });
    if (res.out === 'gol') { st[d.s].g++; if (res.perfect) st[d.s].e++; } else if (res.out === 'parada') { st[d.k].s++; if (res.exact) st[d.k].e++; }
    KGT.shot({ host: document.body, fs: true, sport: R.sport, kind: kindOf(d.r) === 'falta' ? 'falta' : undefined, side: sideOf(d.r), mode: 'reveal', fav: res.out === 'gol' ? (d.s === me.id ? true : d.k === me.id ? false : undefined) : res.out === 'parada' ? (d.k === me.id ? true : d.s === me.id ? false : undefined) : undefined, shot: shot, zi: d.z, box: d.r % 2, title: unitOf(d.r) + ' ' + (d.r + 1), label: nm(d.s) + ' vs ' + nm(d.k), done: function () { if (R && R.phase === 'reveal' && R.round === d.r) rank(d, res); } });
  }
  function resLine(d, res) {
    var s = KG.esc(nm(d.s)), k = KG.esc(nm(d.k)), sp = R.sport, fk = kindOf(d.r) === 'falta', sc2 = scoreOf(res);
    if (res.out === 'gol') return '<b>' + (sp === 'futbol' ? (res.why === 'poste-dentro' ? '¡POSTE Y DENTRO de ' + s + '! El palo le da la razón: ' : fk ? '¡GOLAZO de falta de ' : '¡GOL de ') + s + '!' : sp === 'baloncesto' ? '¡' + (res.pts === 3 ? 'TRIPLE' : 'CANASTA') + ' de ' + s + '!' : (res.b === 2 ? '¡Dejada de ' : res.b === 0 ? '¡Golpe ganador de ' : '¡Punto de ') + s + '!') + '</b> ' + (res.perfect ? (sp === 'baloncesto' ? 'Limpia: +' : sp === 'tenis' ? 'Ace: +' : fk ? 'Con efecto: +' : 'Escuadra: +') : '+') + sc2.ps;
    if (res.out === 'parada') return '<b>' + (sp === 'futbol' ? '¡PARADÓN de ' + k + '!' : sp === 'baloncesto' ? '¡' + k + ' cierra el tiro!' : '¡' + k + (res.b === 2 ? ' llega a la dejada!' : ' devuelve el golpe!')) + '</b> ' + (res.exact ? 'Zona exacta: +' : '+') + sc2.pk;
    var W = res.why, pk = function (arr) { return arr[(d.r * 7 + (s.length || 1)) % arr.length]; }, tx;
    if (sp === 'futbol') tx = W === 'barrera' ? pk(['¡La barrera se lo come! La falta de ' + s + ' muere en la pared.', '¡Muro! La barrera le tapa la falta a ' + s + '.', 'La barrera hace su trabajo: ' + s + ' no pasa.']) : W === 'poste' ? pk(['¡Poste! ' + s + ' casi la mete: la madera dice que no.', '¡PLAF en el poste! ' + s + ' se lleva las manos a la cabeza.', 'El poste le niega el gol a ' + s + '. Qué mala suerte.', 'Se estrella en el palo: ' + s + ' lo tenía y el poste lo salvó.']) : W === 'larguero' ? pk(['¡Larguero! ' + s + ' la clava arriba y el travesaño la devuelve.', 'Al larguero con rabia: ' + s + ' pidió gol y no hubo.', 'El travesaño tiembla, pero no entra. ¡Casi, ' + s + '!']) : pk(['Fuera. ' + s + ' manda el balón a las nubes.', 'Ni a puerta: ' + s + ' la saca por encima del larguero… o del estadio.', 'Se va desviado. ' + s + ' no tuvo la mira fina.', 'Muy desviado: ' + s + ' tiene que ajustar el punto de mira.']);
    else if (sp === 'baloncesto') tx = W === 'aro' ? pk(['¡El aro escupe el balón de ' + s + '!', 'Rueda por el aro y se sale: ' + s + ' no tiene suerte.', 'Se queda en el filo y sale. ¡Casi, ' + s + '!']) : W === 'tablero' ? pk(['¡Tablero! ' + s + ' no encuentra el aro.', 'Golpe seco al tablero: el tiro de ' + s + ' no entra.']) : pk(['Ladrillo de ' + s + '. Ni toca aro.', 'Fallo de ' + s + ': el balón se queda corto.', 'Sin red: ' + s + ' no está fino hoy.']);
    else tx = W === 'red' ? pk(['¡A la red! ' + s + ' no pasa la cinta.', 'Se queda en la red el golpe de ' + s + '.']) : W === 'larga' ? pk(['Larga: ' + s + ' se pasa de fuerza y la manda fuera.', 'Se va de largo el golpe de ' + s + '.']) : pk(['Fuera por poco: ' + s + ' pisa la línea de fuera.', 'Error de ' + s + ': la bola cae fuera.']);
    return '<b>' + tx + '</b> Nadie puntúa.';
  }
  function rank(d, res) {
    clearTimeout(nextT); R.phase = 'rank'; var last = d.r >= R.N - 1, ids = Object.keys(R.players).sort(function (a, b) { return R.players[b].score - R.players[a].score || (a < b ? -1 : 1); }), ic = SPI[R.sport], tie = false;
    if (last && ids.length > 1 && R.players[ids[0]].score === R.players[ids[1]].score && (R.ext || 0) < 2) { tie = true; R.ext = (R.ext || 0) + 1; R.N += R.np || 2; last = false; KG.beep(300, .2, 'sawtooth', .06); }
    root(head() + '<div class="cr-fb ' + (res.out === 'fuera' ? 'bad' : 'good') + ' du-ln">' + resLine(d, res) + '</div>' + rkHtml(ids, function (id) { return id === d.s ? (res.out === 'gol' ? ic[0] : '') : id === d.k ? (res.out === 'parada' ? ic[1] : '') : ''; }) + emBar() +
      '<p class="cr-fine">' + (tie ? '⚡ ¡EMPATE! Muerte súbita: una jugada más para cada uno…' : last ? 'Última jugada. Resultado final en unos segundos…' : 'Siguiente en unos segundos…') + '</p>'); bindEm(); schedule(last);
  }
  function rkHtml(ids, tag) {
    return '<ol class="du-rk">' + ids.map(function (id, n) { var p = R.players[id]; return '<li style="--i:' + n + '"' + (id === me.id ? ' class="me"' : '') + '><b>' + (n + 1) + '</b>' + chip(id) + '<span>' + KG.esc(p.n) + '</span><em>' + (tag ? tag(id) : '') + '</em><strong>' + p.score + '</strong></li>'; }).join('') + '</ol>';
  }
  function schedule(last) {
    if (!R.host) return; nextT = setTimeout(function () { if (!R || R.phase !== 'rank') return; if (last) { say({ t: 'en' }); podium(); } else { var ro = roles(R.round + 1); say({ t: 'go', r: R.round + 1, N: R.N, np: R.np, s: ro.s, k: ro.k }); startRound(R.round + 1, R.N, ro.s, ro.k); } }, NEXT);
  }
  /* ───────── running: sprint de 50 m (todos a la vez) ───────── */
  function runUI() {
    var rd = R.round, GOAL = 24, S = { ph: 0, steps: 0, want: 'a', t0: 0, pen: 0, done: false }, out = {};
    var RUNNER = '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="19" cy="5.5" r="3" fill="currentColor" stroke="none"/><path d="M17.5 10l-3 8 5 3.5-2 7.5M14.5 18l-6 2.5M17.5 10l5.5 4 4-1.5M16 11.5l-5.5 1-3 4"/></svg>';
    var oth = Object.keys(R.players).filter(function (x) { return x !== me.id; }).slice(0, 5), lane = function (id, mine) { return '<div class="du-lane' + (mine ? ' me' : '') + (oth.length > 1 ? ' sm' : '') + '" data-id="' + id + '" style="--c:' + colorOf(id) + '"><span class="du-ln">' + KG.esc(nm(id)) + (mine ? ' · tú' : '') + '</span><i class="du-rn"' + (mine ? ' id="du-rn"' : '') + '>' + RUNNER + '</i><span class="du-fin">META</span></div>'; };
    root(head() + '<div class="du-run"><div class="du-lanes">' + lane(me.id, true) + oth.map(function (x) { return lane(x, false); }).join('') + '</div><div class="du-rtxt" id="du-rt">EN SUS MARCAS…</div><div class="du-clock" id="du-ck">0.00</div>' +
      '<div class="du-pads"><button type="button" id="du-pa" data-k="a">◀ IZQ</button><button type="button" id="du-pb" data-k="b">DER ▶</button></div><p class="cr-fine">Alterna IZQ y DER lo más rápido que puedas. Si te adelantas al disparo, pierdes 0,6 s. Teclado: A y D.</p></div>' + emBar()); bindEm();
    var rt = KG.$('#du-rt'), ck = KG.$('#du-ck'), rn = KG.$('#du-rn'), box = KG.$('.du-run');
    R.lane = function (id, f) { var e = KG.$('.du-lane[data-id="' + id + '"] .du-rn', box); if (e) e.style.left = 'calc(' + (Math.min(1, f) * 100) + '% - ' + (Math.min(1, f) * 34) + 'px)'; };
    var botAnim = function () { if (!R || R.round !== rd || !R.players[BOT] || R.phase !== 'play') return; if (R.botMs == null) { requestAnimationFrame(botAnim); return; } var f = (performance.now() - S.t0) / R.botMs; R.lane(BOT, f); if (f >= 1) { if (R.host && R.runs[BOT] == null) { R.runs[BOT] = R.botMs; runMaybe(); } return; } requestAnimationFrame(botAnim); };
    function set(t, c) { rt.textContent = t; rt.className = 'du-rtxt ' + (c || ''); }
    function paint() { var ms = S.ph === 2 ? performance.now() - S.t0 + S.pen : S.ph === 3 ? S.final : 0; ck.textContent = (ms / 1000).toFixed(2); var f0 = S.steps / GOAL; rn.style.left = 'calc(' + (f0 * 100) + '% - ' + (f0 * 34) + 'px)'; }
    function finish(ms) {
      if (S.done) return; S.done = true; S.ph = 3; S.final = ms; clearInterval(runT); paint(); KG.sfx.win(); set('¡META! ' + (ms / 1000).toFixed(2) + ' s', 'ok'); KG.$$('.du-pads button').forEach(function (b) { b.disabled = true; });
      var rr = box.getBoundingClientRect(); KG.burst(rr.left + rr.width / 2, rr.top + 60, KG.sports.running.c, 26);
      if (R.host) { R.runs[me.id] = ms; runMaybe(); } else say({ t: 'rt', r: rd, ms: ms });
    }
    function hit(k) {
      if (S.done || !R || R.round !== rd) return;
      if (S.ph < 2) { S.pen += 600; set('¡SALIDA NULA! +0,6 s', 'bad'); KG.sfx.bad(); box.classList.remove('shk'); void box.offsetWidth; box.classList.add('shk'); return; }
      if (k !== S.want) { S.pen += 120; KG.sfx.bad(); box.classList.remove('shk'); void box.offsetWidth; box.classList.add('shk'); return; }
      S.want = k === 'a' ? 'b' : 'a'; S.steps++; KG.beep(380 + S.steps * 18, .03, 'triangle', .04); if (S.steps % 3 === 0 || S.steps >= GOAL) say({ t: 'rp', r: rd, s: S.steps }); if (S.steps >= GOAL) finish(Math.round(performance.now() - S.t0 + S.pen)); else paint();
    }
    KG.$$('.du-pads button').forEach(function (b) { b.addEventListener('pointerdown', function (e) { e.preventDefault(); hit(b.dataset.k); b.classList.add('on'); setTimeout(function () { b.classList.remove('on'); }, 90); }); });
    var kd = function (e) { if (!R || R.round !== rd || R.phase !== 'play') { window.removeEventListener('keydown', kd); return; } var k = e.key.toLowerCase(); if (e.repeat) return; if (k === 'a' || k === 'arrowleft') hit('a'); else if (k === 'd' || k === 'arrowright' || k === 'l') hit('b'); };
    window.addEventListener('keydown', kd);
    setTimeout(function () { if (!S.done && R && R.round === rd) { S.ph = 1; set('LISTOS…', 'warn'); KG.beep(300, .12, 'square', .05); setTimeout(function () { if (!S.done && R && R.round === rd) { S.ph = 2; S.t0 = performance.now(); set('¡YA!', 'go'); requestAnimationFrame(botAnim); KG.beep(880, .2, 'square', .07); runT = setInterval(function () { if (performance.now() - S.t0 > 20000) finish(20000); else paint(); }, 40); } }, 1200 + Math.random() * 1800); } }, 1100); void out;
  }
  function tenUI() {
    var rd = R.round;
    root(head() + '<div class="du-box"><p class="cr-fine">Todos juegan a la vez un juego contra el mismo rival. Saque con barras y peloteo hasta que alguien falle.</p></div>');
    var h = document.createElement('div'); h.className = 'cr du-bx'; stage.appendChild(h);
    KGP.play({ sport: 'tenis', host: h, label: 'Juego ' + (rd + 1), skills: {}, me: { name: me.n || 'Tú', r: 78, gk: 78 }, opp: { n: 'Rival KINET', r: 76 + rd * 3, gk: 76 + rd * 3 } }, function (r) {
      h.remove(); if (!R || R.round !== rd) return; var sc = Math.max(0, Math.min(5000, Math.round((r.gf || 0) * 100 - (r.ga || 0) * 30 + (r.perf || 0) * 20)));
      waitScreen('Tu juego: ' + (r.gf || 0) + '–' + (r.ga || 0) + ' · ' + sc + ' puntos. Esperando a los demás…');
      if (R.host) { R.runs[me.id] = sc; runMaybe(); } else say({ t: 'rt', r: rd, ms: sc });
    });
  }
  function boxUI() {
    var rd = R.round, seed = 0, i, cs = (R.code || 'X-0000') + ':' + rd; for (i = 0; i < cs.length; i++) seed = (seed * 31 + cs.charCodeAt(i)) >>> 0;
    root(head() + '<div class="du-box"><p class="cr-fine">Mismo sparring y mismos golpes para todos. Gana el asalto quien más puntos haga.</p></div>');
    var h = document.createElement('div'); h.className = 'cr du-bx'; stage.appendChild(h);
    KGP.play({ sport: 'boxeo', host: h, duel: true, rng: KG.rng(seed), label: 'Asalto ' + (rd + 1), skills: {}, me: { name: me.n || 'Tú', r: 78 }, opp: { n: 'Sparring KINET', r: 78 + rd * 4 } }, function (r) {
      h.remove(); if (!R || R.round !== rd) return; var sc = Math.max(0, Math.min(5000, r.score | 0)); waitScreen('Tu asalto: ' + sc + ' puntos. Esperando a los demás…');
      if (R.host) { R.runs[me.id] = sc; runMaybe(); } else say({ t: 'rt', r: rd, ms: sc });
    });
  }
  function runMaybe() {
    if (!R || !R.host || R.phase !== 'play' || !LOC()) return; var hum = Object.keys(R.players).filter(function (x) { return !R.players[x].bot; }), all = Object.keys(R.players).every(function (x) { return R.runs[x] != null; });
    void hum; if (all) { clearTimeout(endT); setTimeout(finishRun, 500); }
  }
  function finishRun() {
    if (!R || !R.host || R.phase !== 'play' || !LOC()) return; clearTimeout(endT); var id, tm = [], arr = [], bx = BOX();
    for (id in R.players) tm.push([id, R.runs[id] != null ? R.runs[id] : (bx ? -1 : 30000)]); tm.sort(function (a, b) { return bx ? b[1] - a[1] : a[1] - b[1]; });
    var pts = tm.length === 2 ? [4, 1] : [5, 3, 2, 1, 1, 1]; tm.forEach(function (q, i) { R.players[q[0]].score += pts[i] || 1; }); for (id in R.players) arr.push([id, R.players[id].score]);
    say({ t: 'rr', r: R.round, sc: arr, tm: tm }); showRun({ r: R.round, sc: R.players && (function () { var o = {}; arr.forEach(function (q) { o[q[0]] = q[1]; }); return o; })(), tm: tm });
  }
  function showRun(d) {
    if (!R) return; if (window.KGP && KGP.state()) KGP.stop(); KG.$$('.du-bx').forEach(function (x) { x.remove(); }); clearTimeout(endT); clearInterval(runT); R.phase = 'rank'; var id, st = R.st = R.st || {}; for (id in d.sc) { if (!R.players[id]) R.players[id] = { n: 'Míster', seen: Date.now(), score: 0 }; R.players[id].score = d.sc[id]; }
    d.tm.forEach(function (q, i) { st[q[0]] = st[q[0]] || { g: 0, s: 0, e: 0 }; if (i === 0) st[q[0]].g++; if (BOX() ? q[1] >= 700 : q[1] < 5200) st[q[0]].e++; });
    var last = d.r >= R.N - 1, tmo = {}; d.tm.forEach(function (q) { tmo[q[0]] = q[1]; }); var ids = d.tm.map(function (q) { return q[0]; });
    var bx2 = BOX(); root(head() + '<div class="cr-fb good du-ln"><b>¡' + KG.esc(nm(ids[0])) + (bx2 ? (R.sport === 'tenis' ? ' gana el juego!</b> ' : ' gana el asalto!</b> ') + tmo[ids[0]] + ' pts' : ' gana la carrera!</b> ' + (tmo[ids[0]] / 1000).toFixed(2) + ' s') + '</div>' + rkHtml(ids, function (id) { return bx2 ? (tmo[id] < 0 ? 'no juega' : tmo[id] + ' pts') : tmo[id] >= 30000 ? 'no sale' : (tmo[id] / 1000).toFixed(2) + ' s'; }) + emBar() + '<p class="cr-fine">' + (last ? (bx2 ? (R.sport === 'tenis' ? 'Último juego' : 'Último asalto') : 'Última carrera') + '. Resultado final en unos segundos…' : (bx2 ? (R.sport === 'tenis' ? 'Siguiente juego' : 'Siguiente asalto') : 'Siguiente carrera') + ' en unos segundos…') + '</p>'); bindEm(); schedule(last);
  }
  function podium() {
    if (window.KGT) KGT.stop(); clearInterval(tick); clearInterval(runT); clearTimeout(nextT); clearTimeout(endT); R.phase = 'end'; R.state = 'l'; var ids = Object.keys(R.players).sort(function (a, b) { return R.players[b].score - R.players[a].score || (a < b ? -1 : 1); }), win = R.players[ids[0]], st = R.st || {}, ic = SPI[R.sport];
    var best = function (key) { var b = null, v = 0; ids.forEach(function (id) { var x = (st[id] || {})[key] || 0; if (x > v) { v = x; b = id; } }); return b ? { id: b, v: v } : null; }, gl = best('g'), sv = best('s');
    var awards = LOC() ? (gl ? '🥇 Más victorias: ' + KG.esc(nm(gl.id)) + ' (' + gl.v + ')' : '') : (gl ? ic[0] + ' Máximo anotador: ' + KG.esc(nm(gl.id)) + ' (' + gl.v + ')' : '') + (sv ? ' · ' + ic[1] + ' Mejor defensa: ' + KG.esc(nm(sv.id)) + ' (' + sv.v + ')' : '');
    root('<div class="cr-champ on"><small class="kg-mono">Final · Duelo de ' + KG.sports[R.sport].n.toLowerCase() + '</small><svg class="cr-trophy" viewBox="0 0 120 140" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M34 16h52v34a26 26 0 01-52 0zM34 24H14v10a20 20 0 0020 20M86 24h20v10a20 20 0 01-20 20M60 76v26M38 124h44M46 102h28v22H46z"/></svg>' +
      '<h2>' + KG.esc(win.n) + (ids.length > 1 ? ' gana el <em>duelo</em>' : ' · entrenamiento') + '</h2><ol class="du-rk">' + ids.map(function (id, n) { var p = R.players[id], x = st[id] || { g: 0, s: 0, e: 0 }; return '<li style="--i:' + n + '"' + (id === me.id ? ' class="me"' : '') + '><b>' + (n + 1) + '</b>' + chip(id) + '<span>' + KG.esc(p.n) + '<small class="du-stt">' + ic[0] + ' ' + x.g + (R.sport === 'running' ? '' : ' · ' + ic[1] + ' ' + x.s) + ' · ' + ic[2] + ' ' + x.e + '</small></span><strong>' + p.score + '</strong></li>'; }).join('') + '</ol>' +
      '<p class="cr-fine">' + awards + '</p>' +
      '<div class="du-two">' + (R.host ? '<button class="kg-btn pri" id="du-ag" type="button">Otra tanda</button>' : '<p class="du-msg">El anfitrión puede empezar otra tanda.</p>') + '<button class="kg-btn" id="du-ex" type="button">Salir</button></div></div>');
    var topSc = R.players[ids[0]].score, iWin = ids.length < 2 || (R.players[me.id] && R.players[me.id].score === topSc); if (iWin) { if (window.KGT && KGT.celebrate) KGT.celebrate(3, KG.sports[R.sport].c); KG.sfx.win(); } else { KG.sfx.bad(); var cc = KG.$('.cr-champ'); if (cc) { cc.classList.add('du-lose'); var h2 = KG.$('.cr-champ h2'); if (h2) h2.insertAdjacentHTML('afterend', '<p class="du-lose-t">Hoy no ha podido ser… ¡la revancha te espera!</p>'); } if (window.KGT && KGT.rain) KGT.rain(60, ['#64748b', '#475569', '#94a3b8', '#334155']); } var rr = KG.$('.cr-champ').getBoundingClientRect(); if (iWin) [.2, .5, .8, .35, .65].forEach(function (f, i) { setTimeout(function () { KG.burst(rr.left + rr.width * f, rr.top + rr.height * (.25 + (i % 2) * .15), KG.sports[R.sport].c, 34); }, i * 260); });
    for (var q = 0; q < 12; q++) (function (q) { setTimeout(function () { float((iWin ? ['🏆', '🎉', '⭐', '👏', '🔥'] : ['😔', '💧', '🥀', '☁️', '💪'])[q % 5]); }, 300 + q * 170); })(q);
    var ag = KG.$('#du-ag'); if (ag) ag.addEventListener('click', function () { say({ t: 'lb' }); R.phase = 'wait'; R.round = -1; var id; for (id in R.players) R.players[id].score = 0; delete R.players[BOT]; wait(); });
    KG.$('#du-ex').addEventListener('click', function () { lobby(); });
    if (R.host) beat();
  }

  window.addEventListener('pagehide', function () { clearInterval(hiT); if (net) net.close(); });
  KG.onSport(function () {
    if (!R) { lobby(); return; } var want = KG.sport; if (want === R.sport) return;
    if (R.host && R.phase === 'wait' && R.state === 'l') { var was = solo; clearTimers(); if (net) { net.close(); net = null; } if (was) { newRoom(newCode(want), true); wait(); } else create(); }
    else { KG.setSport(R.sport, true); KG.toast('Estás en una sala de ' + KG.sports[R.sport].n + '. Sal de la sala para cambiar de deporte.'); }
  });
  lobby();
})();
