/* KINET OS · Juego 8 · Modo carrera: temporada rápida (~12 min). Sin registro; nada se guarda salvo tu récord en este navegador. */
(function () {
  'use strict';
  var stage = KG.$('#kg-stage'), S = null, ROUNDS = 10, shotRaf = 0;   /* liga a doble vuelta contra 5 rivales + semifinal y final */
  function C() { return KGC.cfg[KG.sport]; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function avg(arr, idx) { var s = 0; idx.forEach(function (i) { s += arr[i].r; }); return s / idx.length; }
  function clean(s) { return String(s || '').replace(/<[^>]*>/g, '').replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20); }
  function poisson(l) { var L = Math.exp(-l), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
  function sim(rA, rB) { var m = KG.sport === 'baloncesto' ? 6 : KG.sport === 'futbol' ? 1.2 : 2.4; return [poisson(m * Math.exp((rA - rB) / 40)), poisson(m * Math.exp((rB - rA) / 40))]; }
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
      inv = KG.shuffle(KGC.invented).slice(0, 2).map(function (n) { return { n: n, r: 62 + Math.floor(Math.random() * 11), inv: true }; }), list = real.concat(inv);
    list.sort(function (a, b) { return a.r - b.r; }); /* de menos a más difícil */
    list.forEach(function (t) { t.star = starOf(t); t.att = t.r + (Math.random() * 6 - 3); t.def = t.r + (Math.random() * 6 - 3); t.gk = t.r + (Math.random() * 8 - 4); });
    return list;
  }

  /* ───── pantallas ───── */
  function root(html, cls) { stage.innerHTML = '<div class="cr ' + (cls || '') + '">' + html + '</div>'; }
  function intro() {
    cancelAnimationFrame(shotRaf); if (window.KGP) KGP.stop(); if (window.KGT) KGT.stop(); var c = C(), best = KG.get('carrera_' + KG.sport, 0); S = { name: '', picks: [], rerolls: 1, table: null, round: 0, rec: { w: 0, d: 0, l: 0, gf: 0, ga: 0 }, score: 0 };
    root('<div class="cr-intro"><small class="kg-mono">' + c.season + ' · ' + KG.sports[KG.sport].n + '</small><h2>Tu <em>temporada</em> completa</h2>' +
      '<p>Monta tu equipo con cartas al azar, juega una <b>liga a doble vuelta de 10 jornadas</b> contra clubes reales e inventados y, si acabas entre los cuatro primeros, la <b>semifinal y la final</b> (con prórroga y penaltis). Cada partido se <b>juega de verdad</b>: mueves a tu jugador, pasas, robas y defiendes, y cada disparo se ejecuta con <b>3 barras</b> (dirección, altura y potencia) que paras con un toque. Las jugadas perfectas suman puntos extra.</p>' +
      '<label class="cr-name"><span class="kg-mono">Nombre de tu equipo</span><input id="cr-nm" maxlength="20" placeholder="' + c.team + '" autocomplete="off"></label>' +
      '<div class="tr-meta"><span><b>10</b>jornadas</span><span><b>2</b>eliminatorias</span><span><b>' + (best || '—') + '</b>tu récord</span></div>' +
      '<button class="kg-btn pri" id="cr-go" type="button">Elegir mi equipo</button><p class="cr-fine">Los clubes y selecciones se nombran solo como referencia. Las plantillas, valoraciones y resultados son ficticios y no oficiales.</p></div>');
    KG.$('#cr-go').addEventListener('click', function () { S.name = clean(KG.$('#cr-nm').value) || c.team; draft(0); });
  }
  function cardsFor(slot, used) {
    var c = C(), pos = c.slots[slot][1], pool = (KG.DB[KG.sport][pos] || []).filter(function (p) { return used.indexOf(p.name) < 0; }), out = [], sh = KG.shuffle(pool);
    var lg = sh.filter(function (p) { return p.leg; }), nl = sh.filter(function (p) { return !p.leg; });
    out = nl.slice(0, 3); if (Math.random() < .35 && lg.length) out[Math.floor(Math.random() * 3)] = lg[0]; return out.slice(0, 3);
  }
  function draft(i, keep) {
    var c = C(), used = S.picks.map(function (p) { return p.name; });
    if (i >= c.slots.length) return squad();
    var cards = keep || cardsFor(i, used); S.cur = cards; S.lock = false;
    root('<div class="cr-draft"><div class="cr-dh"><small class="kg-mono">Fichaje ' + (i + 1) + ' de ' + c.slots.length + '</small><h2>' + c.slots[i][0] + '</h2><p>Elige una de estas tres cartas. Una nueva carta no se repite en tu plantilla.</p></div>' +
      '<div class="cr-cards">' + cards.map(function (p, k) { return '<button type="button" class="cr-card' + (p.leg ? ' leg' : '') + '" data-k="' + k + '" style="--d:' + k * 90 + 'ms">' + (p.leg ? '<em class="cr-lg">LEYENDA</em>' : '') + '<b class="cr-r">' + p.r + '</b><strong>' + KG.esc(p.name) + '</strong><span>' + KG.esc(p.country) + (p.club ? ' · ' + KG.esc(p.club) : '') + '</span></button>'; }).join('') + '</div>' +
      '<div class="cr-dl"><div class="cr-line">' + c.slots.map(function (s, k) { return '<i class="' + (k < i ? 'd' : k === i ? 'c' : '') + '">' + (S.picks[k] ? KG.esc(S.picks[k].name.split(' ').slice(-1)[0]) : s[0].split(' ')[0]) + '</i>'; }).join('') + '</div><button type="button" class="kg-btn" id="cr-rr"' + (S.rerolls ? '' : ' disabled') + '>Cambiar cartas (' + S.rerolls + ')</button></div></div>');
    KG.$$('.cr-card').forEach(function (b) { b.addEventListener('click', function () { if (S.lock) return; S.lock = true; var p = cards[+b.dataset.k]; S.picks.push(p); KG.sfx.ok(); b.classList.add('sel'); setTimeout(function () { draft(i + 1); }, 320); }); });
    KG.$('#cr-rr').addEventListener('click', function () { if (S.rerolls > 0) { S.rerolls--; KG.sfx.tick(); draft(i); } });
  }
  function squad() {
    var c = C(), ov = Math.round(S.picks.reduce(function (a, p) { return a + p.r; }, 0) / S.picks.length);
    S.my = { r: ov, att: avg(S.picks, c.att), def: avg(S.picks, c.def), gk: S.picks[c.gk].r }; S.opps = makeOpps();
    S.table = [{ n: S.name, me: true, r: ov, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 }].concat(S.opps.map(function (o) { return { n: o.n, r: o.r, o: o, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 }; }));
    root('<div class="cr-squad"><small class="kg-mono">Tu plantilla</small><h2>' + KG.esc(S.name) + ' · valoración <em>' + ov + '</em></h2><div class="cr-sq">' + S.picks.map(function (p, k) { return '<div class="cr-sp' + (p.leg ? ' leg' : '') + '"><b>' + p.r + '</b><span><strong>' + KG.esc(p.name) + '</strong><small>' + c.slots[k][0] + ' · ' + KG.esc(p.country) + '</small></span></div>'; }).join('') + '</div>' +
      '<div class="tr-meta"><span><b>' + Math.round(S.my.att) + '</b>ataque</span><span><b>' + Math.round(S.my.def) + '</b>defensa</span><span><b>' + Math.round(S.my.gk) + '</b>' + (KG.sport === 'futbol' ? 'portero' : 'clave') + '</span></div><button class="kg-btn pri" id="cr-st" type="button">Empezar la temporada</button></div>');
    KG.$('#cr-st').addEventListener('click', function () { if (KG.sport === 'futbol') skillsPick(hub); else hub(); });
  }
  function sorted() { return S.table.slice().sort(function (a, b) { return b.p - a.p || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf; }); }
  function hub() {
    var c = C(), opp = S.final ? S.final : S.opps[S.round % S.opps.length], rank = sorted(), ko = S.final ? (S.koStage === 'semi' ? 'Semifinal' : 'Gran final') : '', leg = !S.final && S.round >= S.opps.length ? ' · vuelta' : '';
    root('<div class="cr-hub"><div class="cr-ht"><div><small class="kg-mono">' + c.season + ' · ' + (S.final ? ko : 'Jornada ' + (S.round + 1) + ' de ' + ROUNDS + leg) + '</small><h2>' + (S.final ? (S.koStage === 'semi' ? 'La <em>semifinal</em>' : 'La <em>final</em>') : 'Siguiente <em>rival</em>') + '</h2></div></div>' +
      '<div class="cr-opp"><b>' + KG.esc(opp.n) + '</b><span>Valoración ' + Math.round(opp.r) + (opp.inv ? ' · club inventado' : '') + '</span><small>Estrella: ' + KG.esc(opp.star) + '</small></div>' +
      '<table class="cr-tb"><thead><tr><th>#</th><th>Equipo</th><th>PJ</th><th>DG</th><th>Pts</th></tr></thead><tbody>' + rank.map(function (t, k) { return '<tr class="' + (t.me ? 'me' : '') + (k < 4 ? ' top' : '') + '"><td>' + (k + 1) + '</td><td>' + KG.esc(t.n) + '</td><td>' + (t.w + t.d + t.l) + '</td><td>' + (t.gf - t.ga) + '</td><td><b>' + t.p + '</b></td></tr>'; }).join('') + '</tbody></table><p class="cr-fine">Los cuatro primeros tras diez jornadas juegan la fase final. Los rivales que van arriba en la tabla y los de la vuelta te lo ponen más difícil.</p>' +
      '<div class="cr-plan"><small class="kg-mono">Plan de partido</small><div>' + [['press', 'Ofensivo', '+5 ataque · −4 defensa'], ['bal', 'Equilibrado', 'sin cambios'], ['low', 'Defensivo', '+5 defensa · −4 ataque']].map(function (p) { return '<button type="button" class="cr-pb' + ((S.plan || 'bal') === p[0] ? ' on' : '') + '" data-p="' + p[0] + '"><b>' + p[1] + '</b><span>' + p[2] + '</span></button>'; }).join('') + '</div></div>' + '<button class="kg-btn pri" id="cr-pl" type="button">' + (S.final ? (S.koStage === 'semi' ? 'Jugar la semifinal' : 'Jugar la final') : 'Jugar la jornada ' + (S.round + 1)) + '</button>' + (S.final ? '' : '<button class="kg-btn" id="cr-sim" type="button">Simular esta jornada</button>') + '</div>');
    KG.$$('.cr-pb').forEach(function (b) { b.addEventListener('click', function () { S.plan = b.dataset.p; KG.$$('.cr-pb').forEach(function (x) { x.classList.toggle('on', x === b); }); KG.beep(520, .05, 'triangle', .04); }); });
    KG.$('#cr-pl').addEventListener('click', function () { startMatch(opp); });
    var simB = KG.$('#cr-sim'); if (simB) simB.addEventListener('click', function () { var e = effOpp(opp), sc = sim(S.my.r, e.r); M = { opp: opp, gf: sc[0], ga: sc[1], shots: 0, poss: 50, simulated: true }; endMatch(); });
  }

  /* Habilidades (fútbol, v1): eliges 3 de 5 antes de empezar la temporada */
  var SKILLS = [
    ['fire', 'Tiro en llamas', 'Delantero', '2 por partido: una barra extra muy rápida; si la clavas, el balón sale en llamas y entra aunque el portero adivine.'],
    ['curve', 'Tiro con efecto', 'Delantero', 'Tus disparos se cierran: el portero rival llega peor (−6 a su nivel).'],
    ['robo', 'Robo limpio', 'Defensa', '+30 % de acierto en las entradas y menos espera entre una y otra.'],
    ['control', 'Control bajo presión', 'Mediocentro', 'Te roban un 30 % menos cuando conduces el balón.'],
    ['save', 'Parada salvadora', 'Portero', 'Si te marcan 4 tiros seguidos, el siguiente lo paras seguro.']
  ];
  function skillsPick(next) {
    var pick = {};
    function paint() {
      var n = Object.keys(pick).length;
      KG.$$('.cr-sk button').forEach(function (b) { b.classList.toggle('on', !!pick[b.dataset.k]); b.disabled = !pick[b.dataset.k] && n >= 3; });
      var go = KG.$('#cr-skgo'); go.disabled = n !== 3; go.textContent = n === 3 ? 'Empezar con estas 3' : 'Elige ' + (3 - n) + ' más';
    }
    root('<div class="cr-skw"><small class="kg-mono">Habilidades</small><h2>Elige <em>3 de 5</em></h2><p>Cada habilidad cambia cómo juega tu equipo durante toda la temporada.</p><div class="cr-sk">' +
      SKILLS.map(function (k) { return '<button type="button" data-k="' + k[0] + '"><small>' + k[2] + '</small><b>' + k[1] + '</b><span>' + k[3] + '</span></button>'; }).join('') + '</div><button class="kg-btn pri" id="cr-skgo" type="button" disabled>Elige 3 más</button></div>');
    KG.$$('.cr-sk button').forEach(function (b) { b.addEventListener('click', function () { if (pick[b.dataset.k]) delete pick[b.dataset.k]; else if (Object.keys(pick).length < 3) pick[b.dataset.k] = 1; KG.beep(520, .05, 'triangle', .04); paint(); }); });
    KG.$('#cr-skgo').addEventListener('click', function () { S.skills = pick; next(); });
    paint();
  }

  /* ───── partido ───── */
  var M = null;
  /* Dificultad dinámica: el rival rinde más si va arriba en la tabla, en la vuelta, en la fase final y si vienes lanzado */
  function effOpp(opp) {
    var rank = sorted(), row = S.table.filter(function (x) { return x.n === opp.n; })[0], pos = row ? rank.indexOf(row) : 2, n = rank.length;
    var adj = (pos <= 1 ? 3 : pos >= n - 2 ? -2 : 0) + (S.final ? 3 : S.round >= S.opps.length ? 2 : 0) + ((S.streak || 0) >= 2 ? 2 : (S.streak || 0) <= -2 ? -2 : 0);
    return { n: opp.n, r: opp.r + adj, att: (opp.att || opp.r) + adj, def: (opp.def || opp.r) + adj, gk: (opp.gk || opp.r) + Math.round(adj / 2), star: opp.star, inv: opp.inv, adj: adj };
  }
  function startMatch(opp) {
    var pl = S.plan || 'bal', pa = pl === 'press' ? 5 : pl === 'low' ? -4 : 0, pd = pl === 'press' ? -4 : pl === 'low' ? 5 : 0;
    M = { opp: opp, gf: 0, ga: 0, shots: 0, poss: 50 }; root('', 'cr-match'); var host = stage.querySelector('.cr');
    var eo = effOpp(opp); S.fireLeft = 2;
    KGP.play({ sport: KG.sport, host: host, skills: S.skills || {}, half: KG.sport === 'futbol' || KG.sport === 'baloncesto', label: S.final ? (S.koStage === 'semi' ? 'Semifinal' : 'Gran final') : 'Jornada ' + (S.round + 1), me: { name: S.name, att: S.my.att + pa, def: S.my.def + pd, gk: S.my.gk, r: S.my.r }, opp: { n: opp.n, att: eo.att, def: eo.def, gk: eo.gk, r: eo.r }, val: function (col) { return C().val(col); }, shot: function (mode, info, cb) { shotView(mode, info, cb); } },
      function (r) { M.gf = r.gf; M.ga = r.ga; M.shots = r.shots; M.poss = r.poss; S.perf = (S.perf || 0) + (r.perf || 0); endMatch(); });
  }
  function endMatch() {
    var res = M.gf > M.ga ? 'w' : M.gf < M.ga ? 'l' : 'd', t = S.table, me = t[0], op = t.filter(function (x) { return x.n === M.opp.n; })[0], c = C();
    S.streak = res === 'w' ? Math.max(1, (S.streak || 0) + 1) : res === 'l' ? Math.min(-1, (S.streak || 0) - 1) : 0;
    if (S.final) { if (res === 'd') return extraTime(); return koResult(res === 'w'); }
    me.gf += M.gf; me.ga += M.ga; op.gf += M.ga; op.ga += M.gf; me.p += res === 'w' ? 3 : res === 'd' ? 1 : 0; op.p += res === 'l' ? 3 : res === 'd' ? 1 : 0; me[res]++; op[res === 'w' ? 'l' : res === 'l' ? 'w' : 'd']++;
    S.rec[res]++; S.rec.gf += M.gf; S.rec.ga += M.ga;
    /* el resto de la jornada: dos partidos simulados entre los demás equipos */
    var others = KG.shuffle(t.filter(function (x) { return !x.me && x !== op; })); for (var i = 0; i + 1 < others.length; i += 2) { var a = others[i], b = others[i + 1], sc = sim(a.r, b.r); a.gf += sc[0]; a.ga += sc[1]; b.gf += sc[1]; b.ga += sc[0]; if (sc[0] > sc[1]) { a.p += 3; a.w++; b.l++; } else if (sc[0] < sc[1]) { b.p += 3; b.w++; a.l++; } else { a.p++; b.p++; a.d++; b.d++; } }
    var word = res === 'w' ? 'Victoria' : res === 'd' ? 'Empate' : 'Derrota';
    root('<div class="cr-end"><small class="kg-mono">Final del partido · jornada ' + (S.round + 1) + '</small><div class="cr-fin ' + res + '"><span>' + KG.esc(S.name) + '</span><b>' + M.gf + ' – ' + M.ga + '</b><span>' + KG.esc(M.opp.n) + '</span></div><h2>' + word + '</h2><p>' + (KG.sport === 'running' ? 'Relevos 4×100' : KG.sport === 'tenis' ? M.shots + ' puntos jugados' : 'Posesión ' + M.poss + ' % · ' + M.shots + ' ' + (M.shots === 1 ? 'ocasión' : 'ocasiones') + ' propias') + '.</p><button class="kg-btn pri" id="cr-c" type="button">Continuar</button></div>');
    if (res === 'w') { KG.sfx.win(); } KG.$('#cr-c').addEventListener('click', function () { S.round++; if (S.round >= ROUNDS) leagueEnd(); else hub(); });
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
      root('<div class="cr-end"><small class="kg-mono">Fase final</small><h2>¡A la <em>final</em>!</h2><p>En la otra semifinal, ' + KG.esc(a.n) + ' ' + sc[0] + ' – ' + sc[1] + ' ' + KG.esc(b.n) + '. Tu rival será ' + KG.esc(w.n) + '.</p><button class="kg-btn pri" id="cr-c" type="button">Preparar la final</button></div>');
      KG.$('#cr-c').addEventListener('click', hub); return;
    }
    finish(true);
  }
  /* Empate en una eliminatoria: prórroga corta y, si sigue empatado, penaltis */
  function extraTime() {
    root('<div class="cr-end"><small class="kg-mono">' + (S.koStage === 'semi' ? 'Semifinal' : 'Gran final') + ' · ' + M.gf + ' – ' + M.ga + '</small><h2><em>Prórroga</em></h2><p>Empate al final del tiempo reglamentario. Se juega una prórroga y, si nadie marca la diferencia, penaltis.</p><button class="kg-btn pri" id="cr-c" type="button">Jugar la prórroga</button></div>');
    KG.$('#cr-c').addEventListener('click', function () {
      var opp = M.opp, eo = effOpp(opp), base = { gf: M.gf, ga: M.ga }; root('', 'cr-match'); var host = stage.querySelector('.cr');
      KGP.play({ sport: KG.sport, host: host, skills: S.skills || {}, T: 26, half: false, label: 'Prórroga', me: { name: S.name, att: S.my.att, def: S.my.def, gk: S.my.gk, r: S.my.r }, opp: { n: opp.n, att: eo.att, def: eo.def, gk: eo.gk, r: eo.r }, val: function (col) { return C().val(col); }, shot: function (mode, info, cb) { shotView(mode, info, cb); } },
        function (r) { M.gf = base.gf + r.gf; M.ga = base.ga + r.ga; S.perf = (S.perf || 0) + (r.perf || 0); if (M.gf === M.ga) return shootout(); koResult(M.gf > M.ga); });
    });
  }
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
    var rec = S.rec, c = C(), pts = S.table[0].p, gd = rec.gf - rec.ga, fin = S.koStage === 'final' && champ !== null, sc = pts * 80 + gd * 20 + (champ ? 1200 : fin ? 500 : S.koStage ? 250 : 0) + Math.round((S.my.r - 60) * 5) + (S.perf || 0) * 60;
    sc = Math.max(0, sc); var key = 'carrera_' + KG.sport, best = KG.get(key, 0), recd = sc > best; if (recd) KG.set(key, sc);
    var title = champ ? '¡Campeón!' : fin ? 'Subcampeón' : S.koStage === 'semi' ? 'Semifinalista' : 'Puesto ' + S.rank + ' en la liga';
    root('<div class="cr-champ' + (champ ? ' on' : '') + '">' + (champ ? '<svg class="cr-trophy" viewBox="0 0 120 140" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M34 16h52v34a26 26 0 01-52 0zM34 24H14v10a20 20 0 0020 20M86 24h20v10a20 20 0 01-20 20M60 76v26M38 124h44M46 102h28v22H46z"/></svg>' : '') + '<h2>' + title + '</h2></div>');
    if (champ) { KG.sfx.win(); var rr = KG.$('.cr-champ').getBoundingClientRect(); [.2, .4, .6, .8, .5].forEach(function (f, i) { setTimeout(function () { KG.burst(rr.left + rr.width * f, rr.top + rr.height * .4, KG.sports[KG.sport].c, 34); }, i * 220); }); }
    setTimeout(function () {
      KG.sheet({ game: 'modo-carrera', kicker: c.season + ' · ' + KG.sports[KG.sport].n, big: sc, title: title, lines: [KG.esc(S.name).replace(/&amp;/g, '&') + ': ' + rec.w + ' V · ' + rec.d + ' E · ' + rec.l + ' D', 'Diferencia ' + (gd >= 0 ? '+' : '') + gd + ' · ' + pts + ' puntos', champ ? 'Has ganado la final' : fin ? 'Perdiste la final' : S.koStage === 'semi' ? 'Caíste en la semifinal' : 'No te clasificaste para la fase final', (S.perf || 0) + ' jugadas perfectas (+' + (S.perf || 0) * 60 + ')', recd ? '🏆 ¡Nuevo récord!' : 'Tu récord: ' + best],
        tip: '<b>Consejo:</b> la mejor decisión suele ser la que aprovecha el espacio libre y el momento del rival. Prueba otro equipo y otro deporte.', shareText: title + ' en el Modo carrera de KINET OS (' + KG.sports[KG.sport].n + ') con ' + sc + ' puntos. ¿Lo mejoras?', shareUrl: location.origin + '/juegos/modo-carrera.html?d=' + KG.sport, again: intro, againLabel: 'Nueva temporada', ctaTitle: 'Lleva esto a tu equipo real', ctaText: 'Análisis táctico y cuerpo técnico con IA para tu deporte.', win: !!champ });
    }, champ ? 2400 : 400);
  }

  /* ═════════ vista de disparo: tres barras (dirección · altura · potencia) ═════════ */
  function shotView(mode, info, done) {
    var host = stage.querySelector('.pt') || stage.querySelector('.cr'), sk = (KG.sport === 'futbol' && S.skills) || {};
    function go(fire) {
      KGT.shot({ host: host, sport: KG.sport, mode: mode, fire: fire, autoSave: mode === 'save' && sk.save && (S.goalsRow || 0) >= 4, rating: info.rating - (mode === 'shoot' && sk.curve ? 6 : 0), label: info.label || '', done: function (r) {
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
