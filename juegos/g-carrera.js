/* KINET OS · Juego 8 · Modo carrera: temporada rápida (~12 min). Sin registro; nada se guarda salvo tu récord en este navegador. */
(function () {
  'use strict';
  var stage = KG.$('#kg-stage'), S = null, ROUNDS = 10, shotRaf = 0;   /* liga a doble vuelta contra 5 rivales + semifinal y final */
  function C() { return KGC.cfg[KG.sport]; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function avg(arr, idx) { var s = 0; idx.forEach(function (i) { s += arr[i].r; }); return s / idx.length; }
  function clean(s) { return String(s || '').replace(/<[^>]*>/g, '').replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20); }
  function poisson(l) { var L = Math.exp(-l), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
  function sim(rA, rB) { if (KG.sport === 'baloncesto') return simBas(rA, rB); var m = KG.sport === 'futbol' ? 1.2 : 2.4; return [poisson(m * Math.exp((rA - rB) / 40)), poisson(m * Math.exp((rB - rA) / 40))]; }
  /* G2 · marcadores de baloncesto (cuentan de 2 y de 3) y sin empates: si acaban igual, gana uno en la prórroga */
  var BASE_PTS = 11;
  function simBas(rA, rB) { var f = function (d) { var v = 0, k = poisson(BASE_PTS / 2.3 * Math.exp(d / 90)); while (k-- > 0) v += Math.random() < .3 ? 3 : 2; return v; }, a = f(rA - rB), b = f(rB - rA); if (a === b) { if (Math.random() < .5 + (rA - rB) / 80) a += 2; else b += 2; } return [a, b]; }
  function fmt(n) { return KG.esc(String(n)); }

  /* ───── plantilla del rival: estrella real si la hay, si no, inventada ───── */
  function starOf(t) {
    var pool = [], db = KG.DB[KG.sport];
    Object.keys(db).forEach(function (pos) { db[pos].forEach(function (p) { if ((p.club && t.n.length > 3 && p.club.toLowerCase().indexOf(t.n.toLowerCase()) >= 0) || (!t.inv && (KG.sport === 'tenis' || KG.sport === 'running') && p.country === t.n)) pool.push(p); }); });
    if (pool.length) { pool.sort(function (a, b) { return b.r - a.r; }); return pool[0].name; }
    return KG.person(Math.random).full;
  }
  function makeOpps() {
    var c = C(), real = KG.shuffle(c.real).slice(0, 3).map(function (x) { return { n: x[0], r: x[1], inv: false }; }),
      inv = (TEAM() ? KG.shuffle(KGC.invented).slice(0, 2) : [KG.person(Math.random).full, KG.person(Math.random).full]).map(function (n) { return { n: n, r: 62 + Math.floor(Math.random() * 11), inv: true }; }), list = real.concat(inv);
    list.sort(function (a, b) { return a.r - b.r; }); /* de menos a más difícil */
    list.forEach(function (t) { t.star = starOf(t); t.att = t.r + (Math.random() * 6 - 3); t.def = t.r + (Math.random() * 6 - 3); t.gk = t.r + (Math.random() * 8 - 4); });
    return list;
  }

  /* ───── pantallas ───── */
  function root(html, cls) { stage.innerHTML = '<div class="cr ' + (cls || '') + '">' + html + '</div>'; }
  function intro() {
    cancelAnimationFrame(shotRaf); if (window.KGP) KGP.stop(); if (window.KGT) KGT.stop(); var c = C(), best = KG.get('carrera_' + KG.sport, 0); S = { name: '', picks: [], skills: {}, rerolls: 1, table: null, round: 0, rec: { w: 0, d: 0, l: 0, gf: 0, ga: 0 }, score: 0 };
    root('<div class="cr-intro"><small class="kg-mono">' + c.season + ' · ' + KG.sports[KG.sport].n + '</small><h2>Tu <em>temporada</em> completa</h2>' +
      '<p>' + ({ futbol: 'Ficha a 3 jugadores, cada uno con su habilidad, y juega una <b>liga a doble vuelta de 10 jornadas</b>. Si acabas entre los cuatro primeros, <b>semifinal y final</b> con prórroga y penaltis. Mueves, pasas, robas y cada disparo se ejecuta con barras.', baloncesto: 'Ficha a 3 jugadores, cada uno con su habilidad, y juega una <b>liga a doble vuelta de 10 jornadas</b>. Son partidos de 3 contra 3 a cuatro cuartos, con <b>14 segundos por posesión</b>, rebotes y sin empates. Los cuatro primeros juegan <b>semifinal y final</b>.', tenis: 'Elige a tu tenista entre tres estilos y juega la temporada <b>punto a punto</b>: saque con barras y peloteo hasta que alguien falla.', running: 'Elige a tu velocista entre tres estilos y corre la temporada: cada cita es una <b>final de 100 m al mejor de 3 series</b>.', boxeo: 'Elige a tu boxeador entre tres estilos y pelea la temporada: <b>3 asaltos</b> por velada, esquiva, contragolpea y busca el KO.' }[KG.sport] || '') + '</p>' +
      (TEAM() ? '<label class="cr-name"><span class="kg-mono">Nombre de tu equipo</span><input id="cr-nm" maxlength="20" placeholder="' + c.team + '" autocomplete="off"></label>' : '') +
      '<div class="tr-meta"><span><b>10</b>jornadas</span><span><b>2</b>eliminatorias</span><span><b>' + (best || '—') + '</b>tu récord</span></div>' +
      '<button class="kg-btn pri" id="cr-go" type="button">' + (TEAM() ? 'Elegir mis fichajes' : 'Elegir deportista') + '</button><p class="cr-fine">Los clubes y selecciones se nombran solo como referencia. Las plantillas, valoraciones y resultados son ficticios y no oficiales.</p></div>');
    KG.$('#cr-go').addEventListener('click', function () { var nm0 = KG.$('#cr-nm'); S.name = (nm0 && clean(nm0.value)) || c.team; draft(0); });
  }
  /* ───── fichajes: cada jugador trae UNA habilidad (no hay medias). En deportes individuales eliges a tu deportista ───── */
  var SK = {
    futbol: [['fire', 'Tiro en llamas', 'DEL', 'Delantero', '2 por partido: una barra extra muy rápida; si la clavas, el balón entra aunque el portero adivine.'], ['curve', 'Tiro con efecto', 'DEL', 'Delantero', 'Tus disparos se cierran y el portero rival llega peor.'], ['robo', 'Robo limpio', 'DEF', 'Defensa', '+30 % de acierto en las entradas y menos espera entre una y otra.'], ['control', 'Control bajo presión', 'MED', 'Centrocampista', 'Te roban un 30 % menos cuando conduces.'], ['save', 'Parada salvadora', 'POR', 'Portero', 'Si te marcan 4 tiros seguidos, el siguiente lo paras seguro.']],
    baloncesto: [['tirador', 'Francotirador', 'Escolta', 'Escolta', 'Las zonas verdes de tus triples son mucho más anchas.'], ['mate', 'Mate imparable', 'Pívot', 'Pívot', 'Cerca del aro, con 2 de 3 zonas en verde, entra seguro.'], ['tapon', 'Muro', 'Ala-pívot', 'Ala-pívot', 'Tienes casi el doble de margen para clavar el tapón.'], ['robo', 'Manos rápidas', 'Base', 'Base', 'Roba más y espera menos entre un intento y otro.'], ['control', 'Bote seguro', 'Alero', 'Alero', 'Le roban un 30 % menos cuando bota.']],
    tenis: [['saque', 'Cañonero', '', 'Saque', 'Tus buenos saques acaban en ace mucho más a menudo.'], ['fondo', 'Muro de fondo', '', 'Fondo de pista', 'Llegas a bolas más abiertas: alcance +35 %.'], ['toque', 'Manos de seda', '', 'Toque', 'Tienes más margen para golpear a tiempo.'], ['zurdo', 'Efecto endiablado', '', 'Efectos', 'Al rival le cuesta más devolver tus golpes.'], ['mental', 'Cabeza fría', '', 'Mental', 'Tu segundo saque nunca es falta.']],
    running: [['salida', 'Reacción explosiva', '', 'Salida', 'Si reaccionas rápido al disparo, sales lanzado.'], ['punta', 'Velocidad punta', '', 'Velocidad', 'Tu velocidad máxima es mayor.'], ['fondo', 'Resistencia', '', 'Fondo', 'Te cansas la mitad.'], ['cadencia', 'Cadencia perfecta', '', 'Ritmo', 'Más margen en el ritmo de los toques.'], ['remate', 'Remate final', '', 'Final', 'En los últimos 30 m aceleras un 12 % más.']],
    boxeo: [['pegador', 'Pegador', '', 'Potencia', 'Tus golpes hacen un 35 % más de daño.'], ['estilista', 'Estilista', '', 'Esquiva', 'Más margen para esquivar.'], ['fajador', 'Fajador', '', 'Aguante', 'Aguantas un 30 % más de castigo.'], ['rapido', 'Manos rápidas', '', 'Velocidad', 'Golpeas más rápido y gastas menos energía.'], ['contra', 'Contragolpeador', '', 'Contra', 'Tras una esquiva, tu contragolpe hace el doble.']]
  };
  /* G2 · planes de baloncesto: cambian cómo juega el equipo, no los números */
  var BAS = function () { return KG.sport === 'baloncesto'; };
  var PLANB = [['bal', 'Equilibrado', 'marca al hombre y ataque paciente'], ['run', 'Contraataque', 'todos corren; cansa más'], ['zone', 'Zona', 'cierras el aro, dejas el tiro lejano'], ['press', 'Presión', 'toda la pista; cansa y deja huecos']];
  var TACNB = { bal: 'equilibrado', run: 'contraataque', zone: 'zona', press: 'presión a toda pista' };
  var TEAM = function () { return KG.sport === 'futbol' || KG.sport === 'baloncesto'; };
  function poolOf(pos) { var db = KG.DB[KG.sport] || {}, out = []; if (pos && db[pos]) return db[pos].slice(); Object.keys(db).forEach(function (k) { out = out.concat(db[k]); }); return out; }
  function cardsFor(used) {
    var list = KG.shuffle(SK[KG.sport].filter(function (k) { return !S.skills[k[0]]; })).slice(0, 3);
    return list.map(function (k) { var pool = KG.shuffle(poolOf(k[2]).filter(function (p) { return used.indexOf(p.name) < 0; })); var p = pool[0] || { name: KG.person(Math.random).full, country: '' }; return { p: p, k: k }; });
  }
  function draft(i, keep) {
    var team = TEAM(), N = team ? 3 : 1, used = S.picks.map(function (x) { return x.p.name; });
    if (i >= N) return squad();
    var cards = keep || cardsFor(used); S.cur = cards; S.lock = false;
    root('<div class="cr-draft"><div class="cr-dh"><small class="kg-mono">' + (team ? 'Fichaje ' + (i + 1) + ' de ' + N : 'Tu deportista') + '</small><h2>' + (team ? 'Elige un fichaje' : 'Elige con quién compites') + '</h2><p>' + (team ? 'Cada jugador trae una habilidad que usarás en todos tus partidos.' : 'Cada uno juega distinto. Te quedas con uno para toda la temporada.') + '</p></div>' +
      '<div class="cr-cards">' + cards.map(function (c0, k) { var p = c0.p; return '<button type="button" class="cr-card cr-fc" data-k="' + k + '" style="--d:' + k * 90 + 'ms"><small class="kg-mono">' + KG.esc(c0.k[3]) + '</small><b class="cr-skn">' + KG.esc(c0.k[1]) + '</b><span class="cr-skd">' + KG.esc(c0.k[4]) + '</span><strong>' + KG.esc(p.name) + '</strong><span>' + KG.esc(p.country || '') + (p.club && team ? ' · ' + KG.esc(p.club) : '') + '</span></button>'; }).join('') + '</div>' +
      '<div class="cr-dl"><div class="cr-line">' + (team ? [0, 1, 2].map(function (k) { return '<i class="' + (k < i ? 'd' : k === i ? 'c' : '') + '">' + (S.picks[k] ? KG.esc(S.picks[k].k[1]) : 'Fichaje ' + (k + 1)) + '</i>'; }).join('') : '') + '</div><button type="button" class="kg-btn" id="cr-rr"' + (S.rerolls ? '' : ' disabled') + '>Otras opciones (' + S.rerolls + ')</button></div></div>');
    KG.$$('.cr-card').forEach(function (b) { b.addEventListener('click', function () { if (S.lock) return; S.lock = true; var c0 = cards[+b.dataset.k]; S.picks.push(c0); S.skills[c0.k[0]] = 1; KG.sfx.ok(); b.classList.add('sel'); setTimeout(function () { draft(i + 1); }, 320); }); });
    KG.$('#cr-rr').addEventListener('click', function () { if (S.rerolls > 0) { S.rerolls--; KG.sfx.tick(); draft(i); } });
  }
  function squad() {
    var team = TEAM(), base = 78; S.my = { r: base, att: base, def: base, gk: base }; S.opps = makeOpps();
    if (!team) S.name = S.picks[0].p.name;
    S.table = [{ n: S.name, me: true, r: base, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 }].concat(S.opps.map(function (o) { return { n: o.n, r: o.r, o: o, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 }; }));
    root('<div class="cr-squad"><small class="kg-mono">' + (team ? 'Tus fichajes' : 'Tu deportista') + '</small><h2>' + KG.esc(S.name) + '</h2><div class="cr-sq">' + S.picks.map(function (x) { return '<div class="cr-sp"><b class="cr-skn">' + KG.esc(x.k[1]) + '</b><span><strong>' + KG.esc(x.p.name) + '</strong><small>' + KG.esc(x.k[4]) + '</small></span></div>'; }).join('') + '</div>' +
      '<button class="kg-btn pri" id="cr-st" type="button">Empezar la temporada</button></div>');
    KG.$('#cr-st').addEventListener('click', function () { hub(); });
  }

  function sorted() { return S.table.slice().sort(function (a, b) { return b.p - a.p || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf; }); }
  function hub() {
    var c = C(), opp = S.final ? S.final : S.opps[S.round % S.opps.length], rank = sorted(), ko = S.final ? (S.koStage === 'semi' ? 'Semifinal' : 'Gran final') : '', leg = !S.final && S.round >= S.opps.length ? ' · vuelta' : '';
    root('<div class="cr-hub"><div class="cr-ht"><div><small class="kg-mono">' + c.season + ' · ' + (S.final ? ko : 'Jornada ' + (S.round + 1) + ' de ' + ROUNDS + leg) + '</small><h2>' + (S.final ? (S.koStage === 'semi' ? 'La <em>semifinal</em>' : 'La <em>final</em>') : 'Siguiente <em>rival</em>') + '</h2></div></div>' +
      '<div class="cr-opp"><b>' + KG.esc(opp.n) + '</b><span>Valoración ' + Math.round(opp.r) + (opp.inv ? ' · club inventado' : '') + (TEAM() ? ' · plan previsto: ' + (BAS() ? TACNB : TACN)[oppTac(effOpp(opp))] : '') + '</span><small>Estrella: ' + KG.esc(opp.star) + '</small></div>' +
      '<table class="cr-tb"><thead><tr><th>#</th><th>Equipo</th><th>PJ</th><th>DG</th><th>Pts</th></tr></thead><tbody>' + rank.map(function (t, k) { return '<tr class="' + (t.me ? 'me' : '') + (k < 4 ? ' top' : '') + '"><td>' + (k + 1) + '</td><td>' + KG.esc(t.n) + '</td><td>' + (t.w + t.d + t.l) + '</td><td>' + (t.gf - t.ga) + '</td><td><b>' + t.p + '</b></td></tr>'; }).join('') + '</tbody></table><p class="cr-fine">Los cuatro primeros tras diez jornadas juegan la fase final. Los rivales que van arriba en la tabla y los de la vuelta te lo ponen más difícil.</p>' +
      '<div class="cr-plan"><small class="kg-mono">Plan de partido</small><div>' + (BAS() ? PLANB : [['press', 'Ofensivo', '+5 ataque · −4 defensa'], ['bal', 'Equilibrado', 'sin cambios'], ['low', 'Defensivo', '+5 defensa · −4 ataque']]).map(function (p) { return '<button type="button" class="cr-pb' + ((S.plan || 'bal') === p[0] ? ' on' : '') + '" data-p="' + p[0] + '"><b>' + p[1] + '</b><span>' + p[2] + '</span></button>'; }).join('') + '</div></div>' + (retoOf() ? '<div class="cr-reto"><small class="kg-mono">Reto del partido · +' + RETO_PTS + ' puntos</small><b>' + KG.esc(retoOf()[1]) + '</b></div>' : '') + '<button class="kg-btn pri" id="cr-pl" type="button">' + (S.final ? (S.koStage === 'semi' ? 'Jugar la semifinal' : 'Jugar la final') : 'Jugar la jornada ' + (S.round + 1)) + '</button>' + (S.final ? '' : '<button class="kg-btn" id="cr-sim" type="button">Simular esta jornada</button>') + '</div>');
    KG.$$('.cr-pb').forEach(function (b) { b.addEventListener('click', function () { S.plan = b.dataset.p; KG.$$('.cr-pb').forEach(function (x) { x.classList.toggle('on', x === b); }); KG.beep(520, .05, 'triangle', .04); }); });
    KG.$('#cr-pl').addEventListener('click', function () { startMatch(opp); });
    var simB = KG.$('#cr-sim'); if (simB) simB.addEventListener('click', function () { var e = effOpp(opp), sc = sim(S.my.r, e.r); M = { opp: opp, gf: sc[0], ga: sc[1], shots: 0, poss: 50, simulated: true }; endMatch(); });
  }

  /* ───── G1b · idea 9: un reto por partido (fútbol) con premio de puntos para el récord ───── */
  var RETOS = [['cero', 'Deja tu portería a cero', function (m) { return m.ga === 0; }], ['tres', 'Marca 3 goles', function (m) { return m.gf >= 3; }], ['gana2', 'Gana por 2 goles o más', function (m) { return m.gf - m.ga >= 2; }],
    ['robos', 'Roba 4 balones', function (m) { return (m.r.stl || 0) >= 4; }], ['esc', 'Marca un gol por la escuadra', function (m) { return (m.r.esc || 0) >= 1; }], ['pos', 'Ten un 55 % de posesión o más', function (m) { return (m.poss || 0) >= 55; }],
    ['tiros', 'Tira 5 veces a puerta', function (m) { return (m.shots || 0) >= 5; }], ['contra', 'Marca un gol a la contra', function (m) { return (m.r.contra || 0) >= 1; }]];
  var RETO_PTS = 150;
  function retoOf() { if (KG.sport !== 'futbol') return null; if (!S.reto) { var pool = RETOS.filter(function (x) { return x[0] !== S.lastReto; }); S.reto = pool[Math.floor(Math.random() * pool.length)]; S.lastReto = S.reto[0]; } return S.reto; }
  function retoCheck() { var rt = S.reto; S.reto = null; if (!rt || !M || M.simulated || !M.r) return ''; var ok = false; try { ok = !!rt[2](M); } catch (e) { } if (ok) S.retoOk = (S.retoOk || 0) + 1; S.retoN = (S.retoN || 0) + 1; return '<div class="cr-reto ' + (ok ? 'ok' : 'ko') + '"><small class="kg-mono">Reto del partido</small><b>' + KG.esc(rt[1]) + '</b><span>' + (ok ? 'Cumplido · +' + RETO_PTS + ' puntos' : 'No cumplido') + '</span></div>'; }
  /* ───── G1b · idea 10: titular de periódico tras cada jornada (plantillas, sin IA) ───── */
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function headline(res, rank, ko) {
    var me = S.name, op = M.opp.n, gf = M.gf, ga = M.ga, d = gf - ga, star = M.mvp && M.mvp.t === 0 ? M.mvp.n.split(' ').slice(-1)[0] : '', st = S.streak || 0, h, sub;
    if (res === 'w') h = d >= 3 ? pick(['¡Exhibición de ' + me + '!', me + ' pasa por encima de ' + op, 'Recital: ' + gf + '-' + ga + ' a ' + op]) : star && M.mvp.g >= 2 ? pick([star + ' lo decide todo', 'Doblete de ' + star + ' y fiesta en ' + me]) : pick(['Tres puntos de oro para ' + me, me + ' sufre, pero gana', star ? star + ' tumba a ' + op : me + ' tumba a ' + op]);
    else if (res === 'd') h = gf === 0 ? pick(['Ni uno ni otro: 0-0', 'Las porterías, a cero', 'Partido cerrado sin goles']) : pick([me + ' y ' + op + ' se reparten los puntos', 'Tablas con emoción: ' + gf + '-' + ga, 'Empate con sabor a poco']);
    else h = -d >= 3 ? pick(['Noche para olvidar: ' + gf + '-' + ga, op + ' arrolla a ' + me]) : pick(['Tropiezo de ' + me + ' ante ' + op, op + ' castiga a ' + me, 'Golpe a ' + me + ': ' + gf + '-' + ga]);
    if (ko) h = res === 'w' ? pick(['¡' + me + ', a la final!', me + ' tumba a ' + op + ' y sueña con el título']) : h;
    sub = (star ? star + ', jugador del partido. ' : '') + (ko ? 'Semifinal resuelta.' : me + ' es ' + rank + '.º en la tabla' + (st >= 3 ? ' y suma ' + st + ' victorias seguidas.' : st <= -3 ? ' y lleva ' + (-st) + ' derrotas seguidas.' : '.'));
    return '<div class="cr-news ' + res + '"><div class="cr-news-m"><b>' + KG.esc('Diario ' + (KG.BRAND || 'KINET')) + '</b><span>' + KG.esc(ko ? 'Fase final' : 'Jornada ' + (S.round + 1)) + ' · ' + KG.esc(C().season) + '</span></div><h3>' + KG.esc(h) + '</h3><p>' + KG.esc(sub) + '</p></div>';
  }
  /* Habilidades (fútbol, v1): eliges 3 de 5 antes de empezar la temporada */
  /* ───── partido ───── */
  var M = null;
  /* Dificultad dinámica: el rival rinde más si va arriba en la tabla, en la vuelta, en la fase final y si vienes lanzado */
  function effOpp(opp) {
    var rank = sorted(), row = S.table.filter(function (x) { return x.n === opp.n; })[0], pos = row ? rank.indexOf(row) : 2, n = rank.length;
    var adj = (pos <= 1 ? 3 : pos >= n - 2 ? -2 : 0) + (S.final ? 3 : S.round >= S.opps.length ? 2 : 0) + ((S.streak || 0) >= 2 ? 2 : (S.streak || 0) <= -2 ? -2 : 0);
    /* G1 · nivel de juego de la IA (0-1): valoración del equipo + puesto en la tabla + ronda (vuelta, semifinal, final) */
    var iq = clamp((opp.r - 60) / 32, .1, .85) + (pos <= 1 ? .08 : pos >= n - 2 ? -.06 : 0) + (S.final ? (S.koStage === 'final' ? .14 : .09) : S.round >= S.opps.length ? .04 : 0);
    return { n: opp.n, r: opp.r + adj, att: (opp.att || opp.r) + adj, def: (opp.def || opp.r) + adj, gk: (opp.gk || opp.r) + Math.round(adj / 2), star: opp.star, inv: opp.inv, adj: adj, iq: clamp(iq, .1, .98) };
  }
  /* táctica con la que sale el rival: los fuertes atacan, los débiles se encierran; en la final, el favorito presiona */
  function oppTac(eo) { var d = eo.r - S.my.r; if (BAS()) return S.final && S.koStage === 'final' && d > 0 ? 'press' : d > 4 ? 'run' : d < -6 ? 'zone' : 'bal'; if (S.final && S.koStage === 'final' && d > 0) return 'press'; return d > 4 ? 'off' : d < -6 ? 'low' : 'bal'; }
  var TACN = { bal: 'equilibrado', low: 'defensivo', off: 'ofensivo', press: 'presión alta' };
  /* G1 · cada habilidad la lleva UN jugador concreto: delantero (9), mediapunta (10), centrocampista (8), defensa (4) o portero */
  function roster() {
    var out = [], del = [3, 2]; (S.picks || []).forEach(function (x) { var pos = x.k[2], i = pos === 'DEL' ? del.shift() : pos === 'MED' ? 1 : pos === 'DEF' ? 0 : -1; if (pos === 'POR') out.push({ gk: true, name: x.p.name, sk: x.k[0] }); else if (i != null && i >= 0) out.push({ i: i, name: x.p.name, sk: x.k[0] }); });
    return out;
  }
  /* G2 · tus tres fichajes son tu quinteto de 3: se reparten por puesto, del base al pívot */
  function rosterB() { var ord = { Base: 0, Escolta: 1, Alero: 2, 'Ala-pívot': 3, 'Pívot': 4 }; return (S.picks || []).slice().sort(function (a, b) { return (ord[a.k[2]] || 0) - (ord[b.k[2]] || 0); }).map(function (x, i) { return { i: i, name: x.p.name, sk: x.k[0] }; }); }
  function futOpts(eo, opp) { if (BAS()) return { tac: S.plan || 'bal', otac: oppTac(eo), coin: S.final ? 'ppt' : (S.round >= S.opps.length ? 'away' : 'home'), roster: rosterB(), oroster: [{ i: 1, name: opp.star }] }; if (KG.sport !== 'futbol') return {}; return { tac: { press: 'off', bal: 'bal', low: 'low' }[S.plan || 'bal'], otac: oppTac(eo), coin: S.final ? 'ppt' : (S.round >= S.opps.length ? 'away' : 'home'), roster: roster(), oroster: [{ i: 3, name: opp.star }] }; }
  function startMatch(opp) {
    var pl = S.plan || 'bal', pa = pl === 'press' ? 5 : pl === 'low' ? -4 : 0, pd = pl === 'press' ? -4 : pl === 'low' ? 5 : 0;
    if (BAS()) pa = pd = 0;
    M = { opp: opp, gf: 0, ga: 0, shots: 0, poss: 50 }; root('', 'cr-match'); var host = stage.querySelector('.cr');
    var eo = effOpp(opp), fo = futOpts(eo, opp); S.fireLeft = 2;
    KGP.play({ sport: KG.sport, host: host, skills: S.skills || {}, reto: S.reto ? S.reto[1] : '', half: KG.sport === 'futbol' || KG.sport === 'baloncesto', label: S.final ? (S.koStage === 'semi' ? 'Semifinal' : 'Gran final') : 'Jornada ' + (S.round + 1), tac: fo.tac, otac: fo.otac, coin: fo.coin, me: { name: S.name, att: S.my.att + pa, def: S.my.def + pd, gk: S.my.gk, r: S.my.r, roster: fo.roster }, opp: { n: opp.n, att: eo.att, def: eo.def, gk: eo.gk, r: eo.r, iq: eo.iq, roster: fo.oroster }, val: function (col) { return C().val(col); }, shot: function (mode, info, cb) { shotView(mode, info, cb); } },
      function (r) { M.gf = r.gf; M.ga = r.ga; M.shots = r.shots; M.poss = r.poss; M.players = r.players; M.mvp = r.mvp; M.contra = r.contra; M.r = r; S.perf = (S.perf || 0) + (r.perf || 0); endMatch(); });
  }
  function endMatch() {
    var res = M.gf > M.ga ? 'w' : M.gf < M.ga ? 'l' : 'd', t = S.table, me = t[0];
    if (BAS() && res === 'd') return extraTime();   /* en baloncesto no hay empates, tampoco en la liga */
    var op = t.filter(function (x) { return x.n === M.opp.n; })[0], c = C();
    S.streak = res === 'w' ? Math.max(1, (S.streak || 0) + 1) : res === 'l' ? Math.min(-1, (S.streak || 0) - 1) : 0;
    S.retoHtml = M.simulated ? (S.reto = null, '') : retoCheck();
    if (S.final) { if (res === 'd') return extraTime(); return koResult(res === 'w'); }
    me.gf += M.gf; me.ga += M.ga; op.gf += M.ga; op.ga += M.gf; me.p += res === 'w' ? 3 : res === 'd' ? 1 : 0; op.p += res === 'l' ? 3 : res === 'd' ? 1 : 0; me[res]++; op[res === 'w' ? 'l' : res === 'l' ? 'w' : 'd']++;
    S.rec[res]++; S.rec.gf += M.gf; S.rec.ga += M.ga;
    /* el resto de la jornada: dos partidos simulados entre los demás equipos */
    var others = KG.shuffle(t.filter(function (x) { return !x.me && x !== op; })); for (var i = 0; i + 1 < others.length; i += 2) { var a = others[i], b = others[i + 1], sc = sim(a.r, b.r); a.gf += sc[0]; a.ga += sc[1]; b.gf += sc[1]; b.ga += sc[0]; if (sc[0] > sc[1]) { a.p += 3; a.w++; b.l++; } else if (sc[0] < sc[1]) { b.p += 3; b.w++; a.l++; } else { a.p++; b.p++; a.d++; b.d++; } }
    var word = res === 'w' ? 'Victoria' : res === 'd' ? 'Empate' : 'Derrota';
    root('<div class="cr-end"><small class="kg-mono">Final del partido · jornada ' + (S.round + 1) + '</small><div class="cr-fin ' + res + '"><span>' + KG.esc(S.name) + '</span><b>' + M.gf + ' – ' + M.ga + '</b><span>' + KG.esc(M.opp.n) + '</span></div><h2>' + word + '</h2><p>' + (KG.sport === 'running' ? 'Relevos 4×100' : KG.sport === 'tenis' ? M.shots + ' puntos jugados' : BAS() ? (M.simulated ? 'Partido simulado' : (M.r && M.r.conv ? M.r.conv[0] + ' de ' : '') + M.shots + ' tiros dentro' + (M.r && M.r.reb ? ' · ' + M.r.reb[0] + ' rebotes · ' + M.r.stl + ' robos · ' + M.r.blk[0] + ' tapones' : '')) : 'Posesión ' + M.poss + ' % · ' + M.shots + ' ' + (M.shots === 1 ? 'ocasión' : 'ocasiones') + ' propias') + '.</p>' + (KG.sport === 'futbol' && !M.simulated ? headline(res, sorted().indexOf(me) + 1) : '') + notesHtml() + (S.retoHtml || '') + '<button class="kg-btn pri" id="cr-c" type="button">Continuar</button></div>');
    if (res === 'w') { KG.sfx.win(); } KG.$('#cr-c').addEventListener('click', function () { S.round++; if (S.round >= ROUNDS) leagueEnd(); else hub(); });
  }
  /* G1 · jugador del partido y notas de tus jugadores */
  function notesHtml() {
    if (!M || !M.mvp || !M.players) return '';
    var mine = M.players.filter(function (x) { return x.t === 0; }).sort(function (a, b) { return b.nota - a.nota; });
    return '<div class="cr-mvp"><small class="kg-mono">Jugador del partido</small><b>' + KG.esc(M.mvp.n) + '</b><span>' + (M.mvp.t ? KG.esc(M.opp.n) : KG.esc(S.name)) + ' · nota ' + M.mvp.nota.toFixed(1) + (M.mvp.g ? ' · ' + M.mvp.g + (BAS() ? ' puntos' : M.mvp.g === 1 ? ' gol' : ' goles') : '') + '</span>' + (M.contra ? '<em>' + M.contra + (M.contra === 1 ? ' gol de contra' : ' goles de contra') + ': bonus de récord</em>' : '') + '</div>' +
      '<ul class="cr-notes">' + mine.map(function (x) { return '<li><span>' + KG.esc(x.n) + (x.gk ? ' <i>POR</i>' : '') + (x.g ? ' <i>' + x.g + (BAS() ? ' PTS' : ' G') + '</i>' : '') + '</span><b class="' + (x.nota >= 7.5 ? 'hi' : x.nota < 5.5 ? 'lo' : '') + '">' + x.nota.toFixed(1) + '</b></li>'; }).join('') + '</ul>';
  }
  function asOpp(row) { var o = row.o || { n: row.n, r: row.r, att: row.r, def: row.r, gk: row.r, star: KG.person(Math.random).full, inv: true }; if (!o.star) o.star = starOf(o); o.att = o.att || o.r; o.def = o.def || o.r; o.gk = o.gk || o.r; return o; }
  /* Fase final: 1º contra 4º y 2º contra 3º; quien gane su semifinal juega la final */
  function leagueEnd() {
    var r = sorted(), pos = r.indexOf(S.table[0]); S.rank = pos + 1;
    if (pos < 4) { S.koStage = 'semi'; S.final = asOpp(r[3 - pos]); var o2 = [0, 1, 2, 3].filter(function (k) { return k !== pos && k !== 3 - pos; }); S.otherSemi = [r[o2[0]], r[o2[1]]]; hub(); }
    else finish(null);
  }
  function koResult(won) {
    if (!won) return finish(false);
    if (S.koStage === 'semi') {
      var a = S.otherSemi[0], b = S.otherSemi[1], sc = sim(a.r, b.r), w = sc[0] > sc[1] ? a : sc[0] < sc[1] ? b : (Math.random() < .5 ? a : b);
      S.koStage = 'final'; S.final = asOpp(w);
      root('<div class="cr-end"><small class="kg-mono">Fase final</small><h2>¡A la <em>final</em>!</h2>' + (KG.sport === 'futbol' && M && !M.simulated && M.opp ? headline('w', 0, true) : '') + '<p>En la otra semifinal, ' + KG.esc(a.n) + ' ' + sc[0] + ' – ' + sc[1] + ' ' + KG.esc(b.n) + '. Tu rival será ' + KG.esc(w.n) + '.</p>' + (S.retoHtml || '') + '<button class="kg-btn pri" id="cr-c" type="button">Preparar la final</button></div>');
      S.retoHtml = ''; if (window.KGA) KGA.celebrate({ kind: 'final', color: KG.sports[KG.sport].c, sub: S.name + ' jugará la final' });
      KG.$('#cr-c').addEventListener('click', hub); return;
    }
    finish(true);
  }
  /* Empate en una eliminatoria: prórroga corta y, si sigue empatado, penaltis */
  function extraTime() {
    root('<div class="cr-end"><small class="kg-mono">' + (!S.final ? 'Jornada ' + (S.round + 1) : S.koStage === 'semi' ? 'Semifinal' : 'Gran final') + ' · ' + M.gf + ' – ' + M.ga + '</small><h2><em>Prórroga</em></h2><p>' + (BAS() ? 'Empate al final del partido. Se juega una prórroga y, si sigue el empate, otra más: en baloncesto siempre gana alguien.' : 'Empate al final del tiempo reglamentario. Se juega una prórroga y, si nadie marca la diferencia, penaltis.') + '</p><button class="kg-btn pri" id="cr-c" type="button">Jugar la prórroga</button></div>');
    KG.$('#cr-c').addEventListener('click', function () {
      var opp = M.opp, eo = effOpp(opp), base = { gf: M.gf, ga: M.ga }; root('', 'cr-match'); var host = stage.querySelector('.cr');
      var fo = futOpts(eo, opp);
      KGP.play({ sport: KG.sport, host: host, skills: S.skills || {}, T: 26, half: false, label: 'Prórroga', tac: fo.tac, otac: fo.otac, coin: 'away', me: { name: S.name, att: S.my.att, def: S.my.def, gk: S.my.gk, r: S.my.r, roster: fo.roster }, opp: { n: opp.n, att: eo.att, def: eo.def, gk: eo.gk, r: eo.r, iq: eo.iq, roster: fo.oroster }, val: function (col) { return C().val(col); }, shot: function (mode, info, cb) { shotView(mode, info, cb); } },
        function (r) { M.gf = base.gf + r.gf; M.ga = base.ga + r.ga; S.perf = (S.perf || 0) + (r.perf || 0); if (BAS()) { if (r.quit) { M.gf = base.gf; M.ga = base.ga + 10; } addOT(r); return endMatch(); } if (M.gf === M.ga) return shootout(); koResult(M.gf > M.ga); });
    });
  }
  /* las estadísticas de la prórroga se suman a las del partido */
  function addOT(r) { if (!M.r || !r.conv || !M.r.conv) return; M.shots += r.shots; [0, 1].forEach(function (k) { M.r.conv[k] += r.conv[k]; M.r.reb[k] += r.reb[k]; M.r.blk[k] += r.blk[k]; }); M.r.stl += r.stl; (M.players || []).forEach(function (x) { (r.players || []).forEach(function (y) { if (y.n === x.n && y.t === x.t) { x.g += y.g; x.nota = Math.min(10, Math.round((x.nota + y.g * .25) * 10) / 10); } }); }); if (M.players) M.mvp = M.players.slice().sort(function (a, b) { return b.nota - a.nota; })[0]; }
  function shootout() {
    var c = C(), i = 0, me = 0, op = 0, round = 0;
    function next() {
      if (round >= 3 && me !== op && round % 1 === 0) return done();
      if (i % 2 === 0) { root('<div class="cr-end"><small class="kg-mono">Desempate</small><h2>Tanda de ' + (KG.sport === 'futbol' ? 'penaltis' : 'desempate') + '</h2><p>Tú ' + me + ' – ' + op + ' ' + KG.esc(M.opp.n) + ' · ronda ' + (round + 1) + '</p><button class="kg-btn pri" id="cr-x" type="button">' + c.shoot + ' ▸</button></div>'); KG.$('#cr-x').addEventListener('click', function () { shotView('shoot', { rating: M.opp.gk }, function (r) { if (r.out === 'gol') me++; i++; next(); }); }); }
      else { root('<div class="cr-end"><small class="kg-mono">Desempate</small><h2>Turno del rival</h2><p>Tú ' + me + ' – ' + op + ' ' + KG.esc(M.opp.n) + '</p><button class="kg-btn pri" id="cr-x" type="button">' + c.save + ' ▸</button></div>'); KG.$('#cr-x').addEventListener('click', function () { shotView('save', { rating: S.my.gk }, function (r) { if (r.out === 'gol') op++; i++; round++; next(); }); }); }
    }
    function done() { if (me === op) { round = 2; return next(); } koResult(me > op); }
    next();
  }
  function finish(champ) {
    var rec = S.rec, c = C(), pts = S.table[0].p, gd = rec.gf - rec.ga, fin = S.koStage === 'final' && champ !== null, sc = pts * 80 + gd * 20 + (champ ? 1200 : fin ? 500 : S.koStage ? 250 : 0) + Math.round((S.my.r - 60) * 5) + (S.perf || 0) * 60 + (S.retoOk || 0) * RETO_PTS;
    sc = Math.max(0, sc); var key = 'carrera_' + KG.sport, best = KG.get(key, 0), recd = sc > best; if (recd) KG.set(key, sc);
    var title = champ ? '¡Campeón!' : fin ? 'Subcampeón' : S.koStage === 'semi' ? 'Semifinalista' : 'Puesto ' + S.rank + ' en la liga';
    root('<div class="cr-champ' + (champ ? ' on' : '') + '">' + (champ ? '<svg class="cr-trophy" viewBox="0 0 120 140" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M34 16h52v34a26 26 0 01-52 0zM34 24H14v10a20 20 0 0020 20M86 24h20v10a20 20 0 01-20 20M60 76v26M38 124h44M46 102h28v22H46z"/></svg>' : '') + '<h2>' + title + '</h2></div>');
    if (champ && window.KGA) KGA.celebrate({ kind: 'campeon', color: KG.sports[KG.sport].c, sub: S.name + ', campeón de la temporada' });
    if (champ) { KG.sfx.win(); var rr = KG.$('.cr-champ').getBoundingClientRect(); [.2, .4, .6, .8, .5].forEach(function (f, i) { setTimeout(function () { KG.burst(rr.left + rr.width * f, rr.top + rr.height * .4, KG.sports[KG.sport].c, 34); }, i * 220); }); }
    setTimeout(function () {
      KG.sheet({ game: 'modo-carrera', kicker: c.season + ' · ' + KG.sports[KG.sport].n, big: sc, title: title, lines: [KG.esc(S.name).replace(/&amp;/g, '&') + ': ' + rec.w + ' V · ' + (BAS() ? '' : rec.d + ' E · ') + rec.l + ' D', 'Diferencia ' + (gd >= 0 ? '+' : '') + gd + ' · ' + pts + ' puntos', champ ? 'Has ganado la final' : fin ? 'Perdiste la final' : S.koStage === 'semi' ? 'Caíste en la semifinal' : 'No te clasificaste para la fase final', (S.perf || 0) + ' jugadas perfectas (+' + (S.perf || 0) * 60 + ')'].concat(S.retoN ? [(S.retoOk || 0) + ' de ' + S.retoN + ' retos cumplidos (+' + (S.retoOk || 0) * RETO_PTS + ')'] : []).concat([ recd ? '🏆 ¡Nuevo récord!' : 'Tu récord: ' + best]),
        tip: '<b>Consejo:</b> la mejor decisión suele ser la que aprovecha el espacio libre y el momento del rival. Prueba otro equipo y otro deporte.', shareText: title + ' en el Modo carrera de KINET OS (' + KG.sports[KG.sport].n + ') con ' + sc + ' puntos. ¿Lo mejoras?', shareUrl: location.origin + '/juegos/modo-carrera.html?d=' + KG.sport, again: intro, againLabel: 'Nueva temporada', ctaTitle: 'Lleva esto a tu equipo real', ctaText: 'Análisis táctico y cuerpo técnico con IA para tu deporte.', win: !!champ });
    }, champ ? 2400 : 400);
  }

  /* ═════════ vista de disparo: tres barras (dirección · altura · potencia) ═════════ */
  function shotView(mode, info, done) {
    var host = stage.querySelector('.pt') || stage.querySelector('.cr'), sk = (KG.sport === 'futbol' && S.skills) || {};
    /* G1 · las habilidades de tiro solo las tiene su jugador (info.sk = habilidad de quien dispara) */
    if (KG.sport === 'futbol' && mode === 'shoot' && info.sk !== undefined) sk = { fire: sk.fire && info.sk === 'fire', curve: sk.curve && info.sk === 'curve', save: sk.save };
    /* G2 · igual en baloncesto: solo cuenta la habilidad de quien tira o de quien salta */
    var bsk = null; if (BAS()) { bsk = {}; if (info.sk) bsk[info.sk] = 1; }
    function go(fire) {
      KGT.shot({ host: host, sport: KG.sport, mode: mode, fire: fire, autoSave: mode === 'save' && sk.save && (S.goalsRow || 0) >= 4, rating: info.rating - (mode === 'shoot' && sk.curve ? 6 : 0), label: info.label || '', btype: info.btype, side: info.side || 0, dist: info.dist, cel: info.cel, ang: KG.sport === 'futbol' ? info.ang : undefined, iq: info.iq, who: info.who, gk: info.gk, curve: KG.sport === 'futbol' && mode === 'shoot' && !!sk.curve, wait: KG.sport === 'futbol' && mode === 'save', bsk: bsk, pm: info.pm, gap: info.gap, done: function (r) {
        S.sh = (S.sh || 0) + 1; if (r && r.perfect) S.perf = (S.perf || 0) + 1;
        if (r && r.fireTried) S.fireLeft = Math.max(0, (S.fireLeft || 0) - 1);
        if (mode === 'save' && r) S.goalsRow = r.out === 'gol' ? (S.goalsRow || 0) + 1 : 0;
        done(r);
      } });
    }
    /* con «Tiro en llamas» disponible, eliges antes de disparar */
    if (mode === 'shoot' && sk.fire && (S.fireLeft || 0) > 0) {
      var d = document.createElement('div'); d.className = 'pt-ht';
      d.innerHTML = '<div class="pt-ht-in"><small class="kg-mono">Disparo</small><p>¿Qué tiro haces?</p><div class="pt-ht-o"><button type="button" data-f="0"><b>Tiro normal</b><span>Las tres barras de siempre.</span></button><button type="button" data-f="1"><b>Tiro en llamas</b><span>Quedan ' + S.fireLeft + '. Barra extra muy rápida: si la clavas, entra seguro.</span></button></div></div>';
      host.appendChild(d); d.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; d.remove(); go(b.dataset.f === '1'); });
      return;
    }
    go(false);
  }

  intro(); KG.onSport(function () { intro(); });
})();
