/* =========================================================================
   KINET OS · Deportes de la cuenta (P7 + P8, 4 dic 2026)
   - Cambiar de deporte NO es un perfil nuevo: se guarda la configuración del deporte
     actual (nivel, posición, stats de la KINET Card y plan de los especialistas IA)
     y se pide solo lo del deporte nuevo (onboarding corto). El calendario no se toca.
   - Al volver a un deporte ya configurado se recupera su configuración tal cual.
   - Límite por plan (deportes activos a la vez): Gratis 1, Pro 2, Club y Scout todos.
     Por encima del límite: ventana KINET que explica el plan necesario.
   - Reconfigurar: nivel y posición del deporte actual (acceso rápido en Despacho).
   Datos: localStorage.kinet_sport_configs = { enabled: { rol: [claves] }, cfg: { 'rol|clave': {...} } }
   (empieza por kinet_, así que se sincroniza con la nube como el resto).
   ========================================================================= */
(function () {
  'use strict';
  var LS = window.localStorage;
  var STORE = 'kinet_sport_configs';

  var SPORTS = [
    { k: 'futbol', name: 'Fútbol' },
    { k: 'baloncesto', name: 'Baloncesto' },
    { k: 'padel', name: 'Pádel / Tenis' },
    { k: 'boxeo', name: 'Boxeo / MMA' },
    { k: 'running', name: 'Running' },
    { k: 'otros', name: 'Otros Deportes' }
  ];
  var LABEL = { futbol: 'Fútbol', baloncesto: 'Baloncesto', padel: 'Pádel / Tenis', boxeo: 'Boxeo / MMA', running: 'Running / Atletismo', otros: 'Otros deportes' };

  /* Mismas listas que los onboardings (onboarding_pro, cuerpo técnico y club/ojeador) */
  var CATS = {
    boxeo: [['Local / Gimnasio (Sparring)', 'Entrenamientos e interclubes.'], ['Regional / Veladas Autonómicas', 'Veladas de boxeo amateur oficial.'], ['Nacional (Campeonatos)', 'Torneos de federación nacional.'], ['Internacional / Profesional', 'Rankings mundiales (WBC, WBA, UFC).']],
    padel: [['Social / Aficionado', 'Partidos de club y torneos.'], ['Ligas Locales / Federado 3ª-2ª', 'Ligas locales y torneos autonómicos.'], ['Nacional / Federado 1ª', 'Absolutos y pruebas oficiales.'], ['Circuito Internacional', 'Premier Padel, ATP, WTA.']],
    baloncesto: [['Social / Ligas 3x3', 'Pachangas y ligas municipales.'], ['Cantera / Formación', 'Minibasket a Junior federado.'], ['Senior Autonómico', 'Ligas regionales de la federación.'], ['Profesional · Alto rendimiento', 'ACB, EuroLeague, NBA.']],
    running: [['Aficionado / Corredor Popular', 'Entrenamientos libres y carreras populares.'], ['Amateur Competitivo', 'Preparas tus marcas con un plan.'], ['Federado / Maratón', 'Licencia oficial y campeonatos de España.'], ['Élite / Profesional', 'Mítines internacionales y grandes maratones.']],
    otros: [['Local', 'Competiciones locales e interclubes.'], ['Regional', 'Campeonatos autonómicos y provinciales.'], ['Nacional', 'Liga o torneos oficiales de ámbito estatal.'], ['Internacional', 'Circuitos y representación internacional.']],
    futbol: [['Aficionado / Ligas de Barrio', 'Partidos informales y torneos de ocio.'], ['Amateur Competitivo', 'Entrenamiento constante.'], ['Cantera / Formación', 'Deporte base y categorías juveniles.'], ['Federado Senior', 'Licencia oficial en divisiones regionales.'], ['Semiprofesional', 'Estructura profesional con alta exigencia.'], ['Profesional · Alto rendimiento', 'Máxima categoría nacional o internacional.']]
  };
  /* Posiciones del deportista: mismos nombres (con código) que onboarding_pro.html y perfil.html */
  var POS = {
    futbol: [
      ['Portería', ['Portero (POR)']],
      ['Defensa', ['Defensa Central Derecho (DFC)', 'Defensa Central Izquierdo (DFC)', 'Lateral Izquierdo / Carrilero (LI)', 'Lateral Derecho / Carrilero (LD)']],
      ['Centro del campo', ['Mediocentro Defensivo / Pivote (MCD)', 'Mediocentro de Ida y Vuelta (MC)', 'Mediapunta / Interior Ofensivo (MCO)']],
      ['Bandas', ['Extremo Izquierdo (EI)', 'Extremo Izquierdo a Pierna Cambiada (EI)', 'Extremo Derecho (ED)', 'Extremo Derecho a Pierna Cambiada (ED)']],
      ['Ataque', ['Delantero Centro / Nueve (DC)', 'Falso 9 (DC)', 'Segundo Delantero / Media Punta (SD)']]
    ],
    baloncesto: [
      ['Exteriores', ['Base Organizador (PG)', 'Base Anotador (PG)', 'Escolta Tirador (SG)', 'Escolta Penetrador (SG)', 'Alero 3 y D (SF)', 'Especialista 3x3 Polivalente']],
      ['Interiores', ['Ala-Pívot Abierto (PF)', 'Pívot Interior / Protector de Aro (C)']]
    ],
    padel: [
      ['Pádel', ['Pádel: Jugador de Revés (Definición y Potencia)', 'Pádel: Jugador de Drive (Construcción y Defensa)', 'Pádel: Polivalente Ambos Lados (Drive / Revés)']],
      ['Tenis', ['Tenis: Jugador Agresivo de Fondo de Pista', 'Tenis: Jugador de Toda la Pista', 'Tenis: Especialista en Saque y Red']]
    ],
    boxeo: [
      ['Boxeo', ['Boxeo: Estilista de Distancia', 'Boxeo: Fajador', 'Boxeo: Pegador Técnico', 'Boxeo: Contragolpeador']],
      ['MMA', ['MMA: Golpeador (Kickboxing / Muay Thai)', 'MMA: Luchador de Presión', 'MMA: Peleador Completo']]
    ],
    running: [
      ['Pista', ['Velocista Pista (100m / 200m / 400m)', 'Medio Fondo en Pista (800m / 1500m)']],
      ['Ruta y montaña', ['Fondo en Ruta (5 y 10 km)', 'Especialista en Media Maratón (21 km)', 'Maratoniano Oficial (42,195 km)', 'Trail Running / Carreras por Montaña']]
    ]
  };

  function g(k, d) { try { var v = LS.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function s(k, v) { try { if (v == null || v === '') LS.removeItem(k); else LS.setItem(k, v); } catch (e) {} }
  function J(k, d) { try { var v = JSON.parse(LS.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function keyOf(raw) { return (window.KinetSport && KinetSport.key) ? KinetSport.key(raw) : (String(raw || '').toLowerCase().indexOf('box') > -1 ? 'boxeo' : 'futbol'); }
  function nameOf(k) { for (var i = 0; i < SPORTS.length; i++) if (SPORTS[i].k === k) return SPORTS[i].name; return 'Fútbol'; }
  function role() { var r = String(g('kinet_active_role', '') || g('kinet_role', 'athlete')).toLowerCase(); return r === 'staff' || r === 'scout' ? r : 'athlete'; }
  function tier() { var t = String(g('kinet_account_tier', 'free')).toLowerCase(); return t === 'club' || t === 'pro' ? t : 'free'; }
  function limit(t) { t = t || tier(); return t === 'club' ? Infinity : (t === 'pro' ? 2 : 1); }
  function planName(t) { return t === 'club' ? 'Club y Scout' : (t === 'pro' ? 'Pro Player' : 'Gratis'); }
  function curKey() { return keyOf(g('kinet_sport', 'Fútbol')); }

  function load() { var d = J(STORE, null); if (!d || typeof d !== 'object') d = {}; d.enabled = d.enabled || {}; d.cfg = d.cfg || {}; return d; }
  function save(d) { try { LS.setItem(STORE, JSON.stringify(d)); } catch (e) {} }
  /* Deportes activos del rol: el actual siempre está; nunca más de los que permite el plan */
  function enabled(d, r) {
    d = d || load(); r = r || role();
    var cur = curKey(), list = (d.enabled[r] || []).filter(function (k, i, a) { return k && a.indexOf(k) === i; });
    if (list.indexOf(cur) < 0) list.unshift(cur); else { list.splice(list.indexOf(cur), 1); list.unshift(cur); }
    var lim = limit();
    if (list.length > lim) list = list.slice(0, lim);
    return list;
  }

  /* ---------- guardar / recuperar la configuración de un deporte ---------- */
  function snapshot(d, r, k) {
    var plans = J('kinet_ai_plans', {}) || {};
    var db = J('kinet_profiles_db', {}) || {};
    var snap = {
      sport: g('kinet_sport', nameOf(k)),
      category: g('kinet_category', '') || g('kinet_user_category', '') || ((db[r] || {}).category || ''),
      plan: plans[r] || null,
      savedAt: new Date().toISOString()
    };
    if (r === 'athlete') {
      snap.position = g('kinet_position', '');
      snap.stats = g('kinet_custom_card_stats', '');
      if (snap.position || snap.stats) s('kinet_sport_profile_' + k, JSON.stringify({ pos: snap.position, stats: snap.stats })); // compatible con KinetSport.reconcile
    }
    d.cfg[r + '|' + k] = snap;
    return snap;
  }
  function apply(r, k, c) {
    var name = c.sport && keyOf(c.sport) === k ? c.sport : nameOf(k);
    s('kinet_sport', name);
    s('kinet_category', c.category || '');
    s('kinet_user_category', c.category || '');
    if (r === 'athlete') {
      s('kinet_position', c.position || '');
      s('kinet_custom_card_stats', c.stats || '');
      s('kinet_data_sport_key', k);
    }
    try {
      var db = J('kinet_profiles_db', {}) || {};
      if (db[r]) {
        db[r].sport = name;
        if (c.category) db[r].category = c.category;
        if (r === 'athlete') db[r].position = c.position || '';
        db[r].updatedAt = new Date().toISOString();
        LS.setItem('kinet_profiles_db', JSON.stringify(db));
      }
    } catch (e) {}
    if (c.plan) {
      try {
        var plans = J('kinet_ai_plans', {}) || {};
        plans[r] = c.plan; LS.setItem('kinet_ai_plans', JSON.stringify(plans));
        LS.setItem('kinet_ai_personalization_plan', JSON.stringify(c.plan));
      } catch (e) {}
    }
  }
  /* Plan de los especialistas IA para el deporte nuevo: se queda lo de la persona (lesiones, sueño,
     semana, puesto de cuerpo técnico…) y se quita lo que era del deporte anterior */
  function planFor(r, k, cat, pos, oldPlan) {
    var p = {};
    try { p = JSON.parse(JSON.stringify(oldPlan || {})); } catch (e) {}
    ['goal', 'strength', 'weakness', 'rawAnswers', 'club', 'focus', 'market', 'targetProfile', 'redFlags', 'agency'].forEach(function (f) { delete p[f]; });
    p.role = r; p.sport = nameOf(k); p.category = cat;
    if (r === 'athlete') { p.position = pos; p.coachDirective = 'Plan para ' + pos + ' (' + cat + ')' + (p.injuries ? '. Vigilancia: ' + String(p.injuries).slice(0, 70) : ''); }
    else if (r === 'staff') p.coachDirective = 'Plan para ' + (p.squadSize || 'tus') + ' deportistas (' + cat + ')' + (p.staffRole ? '. Puesto: ' + p.staffRole : '');
    else p.coachDirective = 'Búsqueda activa en ' + nameOf(k) + ' (' + cat + ')' + (p.priority ? ' · ' + p.priority : '');
    p.updatedAt = new Date().toISOString();
    return p;
  }

  function pushCloud() {
    try {
      if (window.KinetBackend && typeof KinetBackend.pushLocalStateToCloud === 'function') {
        return Promise.race([Promise.resolve(KinetBackend.pushLocalStateToCloud()).catch(function () {}), new Promise(function (res) { setTimeout(res, 2500); })]);
      }
    } catch (e) {}
    return Promise.resolve();
  }

  /* ---------------------------- ventana KINET ---------------------------- */
  function css() {
    if (document.getElementById('kxd-css')) return;
    var st = document.createElement('style'); st.id = 'kxd-css';
    st.textContent = [
      '#kxd-modal{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(4,6,10,.85);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);opacity:0;pointer-events:none;transition:opacity .3s ease}',
      '#kxd-modal.open{opacity:1;pointer-events:auto}',
      '#kxd-modal.open .kinet-modal-box{transform:none!important;transition:transform .38s cubic-bezier(.16,1,.3,1)}',
      '#kxd-modal .kinet-modal-box{background:rgba(13,17,26,.98);border:1px solid rgba(var(--role-rgb,0,255,136),.5);border-radius:22px;max-width:520px;width:100%;max-height:88vh;max-height:88dvh;overflow-y:auto;overscroll-behavior:contain;padding:24px;box-shadow:0 25px 60px rgba(0,0,0,.9),0 0 35px rgba(var(--role-rgb,0,255,136),.2);display:flex;flex-direction:column;gap:14px;text-align:left;color:#CBD5E1;box-sizing:border-box}',
      '#kxd-modal .kxd-kick{font-family:"JetBrains Mono",monospace;font-size:.64rem;letter-spacing:.14em;color:var(--role-color,#00FF88);text-transform:uppercase}',
      '#kxd-modal .kxd-title{font-family:"Orbitron",sans-serif;font-size:1rem;font-weight:800;color:#fff;letter-spacing:.04em;line-height:1.3;margin:2px 0 0}',
      '#kxd-modal .kxd-txt{font-size:.86rem;line-height:1.6;color:#CBD5E1;margin:0}',
      '#kxd-modal .kxd-txt strong{color:#fff}',
      '#kxd-modal .kxd-note{font-size:.74rem;line-height:1.5;color:#94A3B8;border-left:2px solid rgba(var(--role-rgb,0,255,136),.55);padding:2px 0 2px 10px;margin:0}',
      '#kxd-modal .kxd-grid{display:grid;grid-template-columns:1fr;gap:8px}',
      '@media (min-width:560px){#kxd-modal .kxd-grid.two{grid-template-columns:1fr 1fr}}',
      '#kxd-modal .kxd-opt{display:block;width:100%;text-align:left;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.1);border-radius:14px;padding:11px 13px;color:#fff;cursor:pointer;font:inherit;transition:border-color .2s,background .2s;box-sizing:border-box;min-width:0}',
      '#kxd-modal .kxd-opt b{display:block;font-family:"Orbitron",sans-serif;font-size:.72rem;letter-spacing:.03em;font-weight:700;overflow-wrap:anywhere}',
      '#kxd-modal .kxd-opt small{display:block;font-size:.72rem;color:#94A3B8;margin-top:3px}',
      '#kxd-modal .kxd-opt[aria-pressed="true"]{border-color:var(--role-color,#00FF88);background:rgba(var(--role-rgb,0,255,136),.1);box-shadow:0 0 14px rgba(var(--role-rgb,0,255,136),.18)}',
      '#kxd-modal .kxd-group{font-family:"JetBrains Mono",monospace;font-size:.62rem;letter-spacing:.12em;color:#64748B;text-transform:uppercase;margin:6px 0 0}',
      '#kxd-modal .kxd-chips{display:flex;flex-wrap:wrap;gap:7px}',
      '#kxd-modal .kxd-chips .kxd-opt{width:auto;padding:8px 11px;font-size:.78rem;font-family:inherit}',
      '#kxd-modal input.kxd-in{width:100%;box-sizing:border-box;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:12px;color:#fff;font-size:16px;font-family:inherit}',
      '#kxd-modal .kxd-foot{display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin-top:4px}',
      '#kxd-modal .kxd-btn{appearance:none;border:none;border-radius:12px;padding:11px 18px;font-family:"Orbitron",sans-serif;font-weight:800;font-size:.72rem;letter-spacing:.06em;cursor:pointer;background:var(--role-gradient,linear-gradient(135deg,#00FF88,#00C8FF));color:#04060A;box-shadow:0 0 18px var(--role-glow,rgba(0,255,136,.35))}',
      '#kxd-modal .kxd-btn[disabled]{opacity:.45;cursor:not-allowed}',
      '#kxd-modal .kxd-ghost{appearance:none;background:rgba(255,255,255,.05);color:#fff;border:1px solid rgba(255,255,255,.14);border-radius:12px;padding:10px 16px;font-family:"Orbitron",sans-serif;font-weight:700;font-size:.7rem;cursor:pointer}',
      '#kxd-modal .kxd-link{color:var(--role-color,#00FF88);font-size:.78rem;text-decoration:none}',
      '@media (max-width:560px){#kxd-modal{align-items:flex-end;padding:0}#kxd-modal .kinet-modal-box{border-radius:22px 22px 0 0;max-height:90vh;max-height:90dvh;padding:20px 16px calc(18px + env(safe-area-inset-bottom))}#kxd-modal .kxd-foot>*{flex:1 1 auto}}'
    ].join('\n');
    document.head.appendChild(st);
  }
  var _onClose = null;
  function open(html) {
    css();
    var ov = document.getElementById('kxd-modal');
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'kxd-modal'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
      ov.innerHTML = '<div class="kinet-modal-box"></div>';
      ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov.classList.contains('open')) close(); });
      document.body.appendChild(ov);
    }
    ov.firstChild.innerHTML = html;
    ov.firstChild.scrollTop = 0;
    void ov.offsetWidth; ov.classList.add('open');
    try { if (window.lucide) lucide.createIcons(); } catch (e) {}
    return ov.firstChild;
  }
  function close(silent) {
    var ov = document.getElementById('kxd-modal'); if (ov) ov.classList.remove('open');
    var cb = _onClose; _onClose = null;
    if (cb && !silent) try { cb(); } catch (e) {}
  }

  /* -------------------------- onboarding corto -------------------------- */
  function shortOnboarding(o) {
    var r = o.role, k = o.k, isAth = r === 'athlete', mode = o.mode; // mode: 'new' | 'reconfig'
    var cats = CATS[k] || CATS.futbol, groups = POS[k] || null;
    var st = { cat: o.cat || '', pos: o.pos || '', step: 1 };
    if (cats.every(function (c) { return c[0] !== st.cat; })) st.cat = '';
    var total = isAth ? 2 : 1;
    var kick = (mode === 'reconfig' ? 'Reconfigurar perfil · ' : 'Nuevo deporte · ') + LABEL[k];
    function paint() {
      var box, body = '', ok;
      if (st.step === 1) {
        var verbo = isAth ? 'compites' : 'trabajas';
        body = '<p class="kxd-txt">' + (mode === 'reconfig' ? '¿En qué nivel ' + verbo + ' ahora?' : '¿En qué nivel ' + verbo + ' en <strong>' + esc(LABEL[k]) + '</strong>?') + '</p><div class="kxd-grid two">' +
          cats.map(function (c, i) { return '<button type="button" class="kxd-opt" data-cat="' + i + '" aria-pressed="' + (c[0] === st.cat) + '"><b>' + esc(c[0]) + '</b><small>' + esc(c[1]) + '</small></button>'; }).join('') + '</div>';
        ok = !!st.cat;
      } else {
        if (groups) {
          body = '<p class="kxd-txt">¿Cuál es tu posición o especialidad?</p>' + groups.map(function (gr, gi) {
            return '<p class="kxd-group">' + esc(gr[0]) + '</p><div class="kxd-chips">' + gr[1].map(function (p, pi) { return '<button type="button" class="kxd-opt" data-pos="' + gi + ':' + pi + '" aria-pressed="' + (p === st.pos) + '">' + esc(p) + '</button>'; }).join('') + '</div>';
          }).join('');
        } else {
          body = '<p class="kxd-txt">¿Cuál es tu disciplina o especialidad?</p><input class="kxd-in" id="kxd-free" maxlength="60" placeholder="Ej.: Natación 200 m libres" value="' + esc(st.pos) + '">';
        }
        ok = !!String(st.pos).trim();
      }
      var last = st.step === total;
      var propio = isAth ? 'tus datos físicos' : 'tu puesto';
      var keep = mode === 'reconfig'
        ? 'Tu calendario y ' + propio + ' no cambian.'
        : 'Se conservan tu calendario, ' + propio + ' y tu configuración de ' + esc(LABEL[o.fromK] || 'tu deporte anterior') + ' (si vuelves, estará igual).';
      box = open(
        '<div><div class="kxd-kick">' + esc(kick) + (total > 1 ? ' · Paso ' + st.step + ' de ' + total : '') + '</div>' +
        '<h3 class="kxd-title">' + (st.step === 1 ? 'TU NIVEL' : 'TU POSICIÓN') + '</h3></div>' + body +
        '<p class="kxd-note">' + keep + (mode === 'reconfig' ? (isAth ? ' Peso, altura y club' : ' Puesto y club') + ': <a class="kxd-link" href="perfil.html">en Perfil</a>.' : '') + '</p>' +
        '<div class="kxd-foot"><button type="button" class="kxd-ghost" data-act="back">' + (st.step === 1 ? 'Cancelar' : 'Atrás') + '</button>' +
        '<button type="button" class="kxd-btn" data-act="next"' + (ok ? '' : ' disabled') + '>' + (last ? (mode === 'reconfig' ? 'Guardar' : 'Guardar y cambiar') : 'Continuar') + '</button></div>'
      );
      box.querySelectorAll('[data-cat]').forEach(function (b) { b.onclick = function () { st.cat = cats[+b.dataset.cat][0]; paint(); }; });
      box.querySelectorAll('[data-pos]').forEach(function (b) { b.onclick = function () { var p = b.dataset.pos.split(':'); st.pos = groups[+p[0]][1][+p[1]]; paint(); }; });
      var fr = box.querySelector('#kxd-free');
      if (fr) fr.oninput = function () { st.pos = fr.value; var n = box.querySelector('[data-act="next"]'); if (n) n.disabled = !fr.value.trim(); };
      box.querySelector('[data-act="back"]').onclick = function () { if (st.step === 1) close(); else { st.step--; paint(); } };
      box.querySelector('[data-act="next"]').onclick = function () {
        if (!last) { st.step++; paint(); return; }
        _onClose = null;
        o.done({ cat: st.cat, pos: isAth ? String(st.pos).trim().slice(0, 80) : '' });
      };
    }
    _onClose = o.cancel || null;
    paint();
  }

  function doneView(title, txt, after) {
    var box = open('<div><div class="kxd-kick">KINET OS</div><h3 class="kxd-title">' + esc(title) + '</h3></div><p class="kxd-txt">' + txt + '</p>' +
      '<div class="kxd-foot"><button type="button" class="kxd-btn" data-act="ok">Entendido</button></div>');
    _onClose = after || null;
    box.querySelector('[data-act="ok"]').onclick = function () { close(); };
  }

  function limitView(o) {
    var t = tier(), lim = limit(t), from = LABEL[o.fromK], to = LABEL[o.k];
    var act = o.list.map(function (k) { return LABEL[k]; });
    var actTxt = act.length > 1 ? act.slice(0, -1).join(', ') + ' y ' + act[act.length - 1] : act[0];
    var need = t === 'free'
      ? 'Para tener <strong>' + esc(to) + '</strong> además de <strong>' + esc(actTxt) + '</strong> necesitas <strong>Pro Player</strong> (2 deportes) o <strong>Club y Scout</strong> (todos los deportes).'
      : 'Para añadir <strong>' + esc(to) + '</strong> necesitas <strong>Club y Scout</strong>, que incluye todos los deportes.';
    var box = open(
      '<div><div class="kxd-kick">Plan ' + esc(planName(t)) + '</div><h3 class="kxd-title">TU PLAN INCLUYE ' + lim + ' DEPORTE' + (lim > 1 ? 'S' : '') + '</h3></div>' +
      '<p class="kxd-txt">Ahora tienes ' + esc(actTxt) + '. ' + need + '</p>' +
      '<p class="kxd-note">También puedes cambiar ' + esc(from) + ' por ' + esc(to) + ': la configuración de ' + esc(from) + ' queda guardada por si vuelves, y el calendario no cambia.</p>' +
      '<div class="kxd-foot"><button type="button" class="kxd-ghost" data-act="cancel">Cancelar</button>' +
      '<button type="button" class="kxd-ghost" data-act="swap">Cambiar ' + esc(from) + ' por ' + esc(to) + '</button>' +
      '<button type="button" class="kxd-btn" data-act="plans">Ver planes</button></div>'
    );
    _onClose = o.cancel || null;
    box.querySelector('[data-act="cancel"]').onclick = function () { close(); };
    box.querySelector('[data-act="plans"]').onclick = function () { _onClose = null; close(); o.plans(); };
    box.querySelector('[data-act="swap"]').onclick = function () { _onClose = null; o.swap(); };
  }

  /* ------------------------------ acciones ------------------------------ */
  /* Cambiar al deporte `target`. opts: { onDone(nombre), onCancel(), onPlans() } */
  function change(target, opts) {
    opts = opts || {};
    var r = role(), fromK = curKey(), k = keyOf(target);
    if (k === fromK) { if (opts.onCancel) opts.onCancel(); return; }
    var d = load(), list = enabled(d, r);
    var saved = d.cfg[r + '|' + k];

    function finish(cfgNew, isNew, replaced) {
      d = load(); list = enabled(d, r);
      snapshot(d, r, fromK);
      if (replaced) list = list.filter(function (x) { return x !== fromK; });
      apply(r, k, cfgNew);
      d.cfg[r + '|' + k] = Object.assign({}, cfgNew, { savedAt: new Date().toISOString() });
      if (list.indexOf(k) < 0) list.push(k);
      list.splice(list.indexOf(k), 1); list.unshift(k);
      d.enabled[r] = list.slice(0, limit());
      save(d);
      var name = nameOf(k);
      pushCloud().then(function () {
        doneView('YA ESTÁS EN ' + LABEL[k].toUpperCase(),
          (isNew ? 'Hemos preparado tu perfil de ' + esc(LABEL[k]) + '.' : 'Has vuelto a ' + esc(LABEL[k]) + ' con tu configuración de siempre.') +
          ' Tu configuración de ' + esc(LABEL[fromK]) + ' queda guardada' + (replaced ? '' : ' y puedes volver cuando quieras') + '. El calendario no ha cambiado.',
          function () { if (opts.onDone) opts.onDone(name); });
      });
    }
    function go(replaced) {
      if (saved && (saved.category || saved.position)) { finish(saved, false, replaced); return; }
      var cur = load().cfg[r + '|' + fromK] || {};
      shortOnboarding({
        role: r, k: k, fromK: fromK, mode: 'new', cat: '', pos: (r === 'athlete' && (J('kinet_sport_profile_' + k, {}) || {}).pos) || '',
        cancel: opts.onCancel,
        done: function (v) {
          var oldPlan = (J('kinet_ai_plans', {}) || {})[r] || cur.plan || null;
          finish({ sport: nameOf(k), category: v.cat, position: v.pos, stats: '', plan: planFor(r, k, v.cat, v.pos, oldPlan) }, true, replaced);
        }
      });
    }
    if (list.indexOf(k) < 0 && list.length >= limit()) {
      limitView({
        k: k, fromK: fromK, list: list,
        cancel: opts.onCancel,
        plans: function () { if (opts.onPlans) opts.onPlans(); else location.href = 'despacho.html?tab=subscription'; if (opts.onCancel) opts.onCancel(); },
        swap: function () { go(true); }
      });
      return;
    }
    go(false);
  }

  /* Reconfigurar el deporte actual (nivel y posición) */
  function reconfigure(opts) {
    opts = opts || {};
    var r = role(), k = curKey();
    shortOnboarding({
      role: r, k: k, fromK: k, mode: 'reconfig',
      cat: g('kinet_category', '') || g('kinet_user_category', ''),
      pos: r === 'athlete' ? g('kinet_position', '') : '',
      cancel: opts.onCancel,
      done: function (v) {
        var d = load();
        var oldPlan = (J('kinet_ai_plans', {}) || {})[r] || null;
        var plan = planFor(r, k, v.cat, r === 'athlete' ? v.pos : '', oldPlan);
        if (oldPlan) ['goal', 'strength', 'weakness', 'rawAnswers', 'club', 'focus', 'market', 'targetProfile', 'redFlags', 'agency'].forEach(function (f) { if (oldPlan[f] != null) plan[f] = oldPlan[f]; }); // mismo deporte: se queda todo
        var c = { sport: g('kinet_sport', nameOf(k)), category: v.cat, plan: plan };
        if (r === 'athlete') { c.position = v.pos; c.stats = g('kinet_custom_card_stats', ''); }
        apply(r, k, c);
        snapshot(d, r, k);
        d.enabled[r] = enabled(d, r);
        save(d);
        pushCloud().then(function () {
          doneView('PERFIL ACTUALIZADO', 'Nivel: <strong>' + esc(v.cat) + '</strong>' + (r === 'athlete' ? '<br>Posición: <strong>' + esc(v.pos) + '</strong>' : '') + '<br>Los especialistas IA ya lo tienen en cuenta.', function () { if (opts.onDone) opts.onDone(); });
        });
      }
    });
  }

  function summary() {
    var r = role(), d = load(), list = enabled(d, r), t = tier(), lim = limit(t);
    return {
      role: r, tier: t, planName: planName(t), limit: lim,
      current: curKey(), currentLabel: LABEL[curKey()],
      category: g('kinet_category', '') || g('kinet_user_category', ''),
      position: r === 'athlete' ? g('kinet_position', '') : '',
      enabled: list.map(function (k) { return { k: k, label: LABEL[k], name: nameOf(k) }; })
    };
  }

  /* Al cargar: el deporte actual cuenta como activo (cuentas anteriores a este cambio) */
  try { var d0 = load(), r0 = role(), l0 = enabled(d0, r0); if (JSON.stringify(d0.enabled[r0] || []) !== JSON.stringify(l0)) { d0.enabled[r0] = l0; save(d0); } } catch (e) {}

  window.KinetDeportes = { change: change, reconfigure: reconfigure, summary: summary, limit: limit, close: close, SPORTS: SPORTS, LABEL: LABEL };
})();
