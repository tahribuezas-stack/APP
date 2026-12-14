/* KINET · Mis rutinas (P18). Diseño aprobado por Naim el 14 dic (vista previa de Diseño y web); aquí va conectado a las rutinas reales.
   De dónde salen las rutinas: el plan que entrega cada especialista en el chat (formato del PROTOCOLO de kinet-api-config.js:
   **PLAN · …**, «Objetivo: …», días **Lun · … · 60 min** con ejercicios «- nombre — series × reps — descanso — intención» y **Calendario semanal**).
   Se convierte en datos sin gastar IA y se guarda por especialista en localStorage.kinet_rutinas_v1 (se sincroniza con la nube como todo kinet_*):
   { fisico|tecnica|fisio|nutri|mente: { esp, semana: 'AAAA-Www', semanas, titulo, objetivo, creada: ISO, chat: agentId, sig,
       dias: [ { d: 0..6 (0 = lunes), tipo: 'gym'|'field'|'team'|'rest'|'match'|'recovery'|'food'|'mind', titulo, min, bloques: [ { n, dosis, extra, nota } ] } ] } }
   API: KinetRutinas.open(esp?) / close() / entryHTML() / entrySpot() / ingest(texto, agentId) / scanChats() / espOf(agentId, texto) / calType(esp)
   Ganchos de la página: KinetRutinas.isDone(fecha, dia) → bool · KinetRutinas.onCalendar(fecha) */
(function () {
  'use strict';
  var KEY = 'kinet_rutinas_v1';
  var P = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var I = {
    fisico: P('<path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/>'),
    fisio: P('<path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/>'),
    nutri: P('<path d="M12 7c-1.5-2.5-6-2.5-7 1.5S6 17 8.5 19.5c1.2 1.2 2.3.5 3.5.5s2.3.7 3.5-.5C18 17 20 12.5 19 8.5S13.5 4.5 12 7z"/><path d="M12 7c0-2 1-3.5 3-4"/>'),
    tecnica: P('<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10z"/><path d="M12 3v4M21 10.5l-5-.5M17.5 19l-3-4.5M6.5 19l3-4.5M3 10.5l5-.5"/>'),
    mente: P('<path d="M9 4a3 3 0 00-3 3 3 3 0 00-2 5 3 3 0 002 5 3 3 0 006 0V4.5A2.5 2.5 0 009 4zM15 4a3 3 0 013 3 3 3 0 012 5 3 3 0 01-2 5 3 3 0 01-6 0"/>'),
    rest: P('<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>'),
    team: P('<circle cx="9" cy="8" r="3"/><path d="M3 20c.7-3.2 3-5 6-5s5.3 1.8 6 5"/><path d="M16 5.5a3 3 0 010 5M18 15c1.5.6 2.6 2.3 3 5"/>'),
    match: P('<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8 21h8"/>'),
    food: P('<path d="M7 3v8M5 3v5a2 2 0 004 0V3M7 11v10M17 3c-2 1.5-3 4-3 7h3v11"/>'),
    check: P('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    clock: P('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    cal: P('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    chat: P('<path d="M4 5h16v11H9l-5 4z"/>'),
    x: P('<path d="M6 6l12 12M18 6L6 18"/>'),
    l: P('<path d="M15 6l-6 6 6 6"/>'), r: P('<path d="M9 6l6 6-6 6"/>'),
    list: P('<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>')
  };
  var ESP = [
    { id: 'fisico', n: 'Preparador físico', ic: 'fisico', agent: 'fisico_nutri', pedir: 'Quiero una rutina semanal de preparación física.' },
    { id: 'tecnica', n: 'Técnica', ic: 'tecnica', agent: 'tecnico_video', pedir: 'Quiero una rutina semanal de técnica con balón.' },
    { id: 'fisio', n: 'Fisio', ic: 'fisio', agent: 'fisico_nutri', pedir: 'Quiero una rutina semanal de fisio: movilidad y prevención de lesiones.' },
    { id: 'nutri', n: 'Nutrición', ic: 'nutri', agent: 'fisico_nutri', pedir: 'Quiero un plan de nutrición para la semana.' },
    { id: 'mente', n: 'Psicología', ic: 'mente', agent: 'psicologia', pedir: 'Quiero una rutina semanal de trabajo mental.' }
  ];
  // Tipo fijo de cada especialista (también es el icono que lleva en el calendario del Vestuario: P19)
  var TIPO = { fisico: 'gym', tecnica: 'field', fisio: 'recovery', nutri: 'food', mente: 'mind' };
  var CAL = { fisico: 'gym', tecnica: 'field', fisio: 'rest', nutri: 'food', mente: 'mind' };   // tipos del calendario de app.html (rest = 🩹 Recuperación / Fisio)
  var DN = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];
  var MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function espById(id) { for (var i = 0; i < ESP.length; i++) if (ESP[i].id === id) return ESP[i]; return ESP[0]; }

  /* ================= Datos ================= */
  function load() { try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch (e) { return false; } }
  function sig(t) { var h = 0, s = String(t || ''); for (var i = 0; i < s.length; i++) { h = ((h << 5) - h + s.charCodeAt(i)) | 0; } return s.length + ':' + (h >>> 0).toString(36); }
  function clean(t) { return String(t == null ? '' : t).replace(/\*\*/g, '').replace(/\s+/g, ' ').trim(); }
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function isoWeek(dt) {
    var d = new Date(Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate())), day = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - day); var y = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return d.getUTCFullYear() + '-W' + String(Math.ceil(((d - y) / 864e5 + 1) / 7)).padStart(2, '0');
  }
  function monday(off) { var t = new Date(); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() - ((t.getDay() + 6) % 7) + off * 7); return t; }
  function mondayOf(iso) { var t = new Date(iso); if (isNaN(t)) return monday(0); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return t; }
  function todayIdx() { return (new Date().getDay() + 6) % 7; }

  // ¿Qué especialista ha escrito este plan? El chat de físico, fisio y nutrición es uno solo: se decide por el título del plan
  function espOf(agentId, text) {
    if (agentId === 'tecnico_video') return 'tecnica';
    if (agentId === 'psicologia') return 'mente';
    if (agentId !== 'fisico_nutri') return null;
    var t = norm(text), head = (t.match(/\*\*\s*plan\s*[·•|:\-–—][^\n]*/) || [''])[0], obj = (t.match(/^\s*objetivo\s*:[^\n]*/m) || [''])[0];
    var key = head || obj || t.slice(0, 300);
    if (/dieta|nutrici|alimentaci|comidas?\b|menu\b|kcal|calori|macros|hidratos|desayuno/.test(key)) return 'nutri';
    if (/readapt|rehabilit|lesion|fisio|esguince|tendin|rotura|sobrecarga|dolor|movilidad|prevencion de lesiones|recuperacion/.test(key)) return 'fisio';
    return 'fisico';
  }
  function minOf(s) { var t = norm(s), m = t.match(/(\d+(?:[.,]\d+)?)\s*(min|h\b|hora)/); if (!m) return 0; var v = parseFloat(m[1].replace(',', '.')); return Math.round(/^h/.test(m[2]) ? v * 60 : v); }
  var DAYK = { lun: 0, mar: 1, mie: 2, jue: 3, vie: 4, sab: 5, dom: 6 };
  function dayIdx(s) { var t = norm(s).trim().replace(/\.$/, ''); if (!/^(lun(es)?|mar(tes)?|mie(rcoles)?|jue(ves)?|vie(rnes)?|sab(ado)?|dom(ingo)?)$/.test(t)) return -1; return DAYK[t.slice(0, 3)]; }
  function block(raw) {
    var p = raw.split(/\s+[—–]\s+/).map(clean); if (!p[0]) return null;
    var extra = p[2] || '';
    if (extra && /^\d+([.,:]\d+)?\s*(s|seg|min|'|")?$|^\d+\s*(s|seg|min)\b/i.test(extra)) extra = 'desc. ' + extra;
    return { n: p[0], dosis: p[1] || '', extra: extra, nota: p.slice(3).filter(Boolean).join(' · ') };
  }

  // Convierte el texto del plan en una rutina. Solo es rutina si dice qué días (sesión por día o calendario semanal); un ejercicio suelto no.
  function parse(text, esp) {
    var lines = String(text || '').replace(/\r/g, '').split('\n'), titulo = '', objetivo = '', semanas = 4;
    var days = {}, cal = {}, tpl = [], cur = null, sec = '', meal = '';
    lines.forEach(function (raw) {
      var l = raw.replace(/\s+$/, ''); if (!l.trim()) return;
      var mPlan = l.match(/^\s*\*\*\s*PLAN\s*[·•|:\-–—]\s*(.+?)\s*\*\*\s*$/i);
      if (mPlan) { var pp = mPlan[1].split(/\s+[·•|]\s+/).map(clean); titulo = pp[0] || ''; var ms = norm(mPlan[1]).match(/(\d+)\s*semanas?/); if (ms) semanas = Math.max(1, Math.min(12, +ms[1])); return; }
      var mObj = l.match(/^\s*Objetivo\s*:\s*(.+)$/i); if (mObj && !objetivo) { objetivo = clean(mObj[1]); return; }
      if (/^\s*(Frecuencia|Nivel de carga|Supuestos|Duraci[oó]n|Material|Enfoque)\s*:/i.test(l)) return;
      var mB = l.match(/^\s*\*\*(.+?)\*\*\s*:?\s*$/);
      if (mB) {
        var parts = mB[1].split(/\s*[·•|:]\s*|\s+[—–-]\s+/).map(clean).filter(Boolean), d = dayIdx(parts[0] || '');
        if (d >= 0) { meal = ''; cur = days[d] = { titulo: parts.slice(1).filter(function (x) { return !minOf(x) || /[a-z]{4,}/i.test(x.replace(/\d+\s*min/i, '')); })[0] || '', min: minOf(mB[1]), bloques: [] }; sec = 'dia'; return; }
        var nb = norm(mB[1]);
        if (/calendario/.test(nb)) { sec = 'cal'; cur = null; return; }
        if (/progresi|senales|para parar|supuestos|notas?\b/.test(nb)) { sec = 'fin'; cur = null; return; }
        if (sec !== 'dia') sec = 'tpl';
        meal = esp === 'nutri' ? clean(mB[1].split(/\s*[·•|]\s*/)[0]) : '';
        return;   // sub-bloque (Activación · 10 min…): sus ejercicios siguen al día o a la plantilla
      }
      var mL = l.match(/^\s*[-•]\s+(.*)$/); if (!mL) return;
      if (sec === 'cal') {
        var c = mL[1].split(/\s+[—–]\s+/).map(clean), di = dayIdx(c[0] || '');
        if (di >= 0 && c.length >= 2) cal[di] = { titulo: c[1], min: minOf(c[2] || ''), kind: norm(c[3] || c[2] || '') };
        return;
      }
      if (sec === 'fin') return;
      var b = block(mL[1]); if (!b) return;
      var dest = (sec === 'dia' && cur) ? cur.bloques : tpl;
      if (meal) {   // nutrición: cada toma (Desayuno, Comida…) es una fila con lo que se come
        var food = b.n + (b.dosis ? ' (' + b.dosis + ')' : ''), lastB = dest[dest.length - 1];
        if (lastB && lastB.n === meal) lastB.dosis += ', ' + food; else dest.push({ n: meal, dosis: food, extra: '', nota: '' });
        return;
      }
      dest.push(b);
    });
    var hasDays = Object.keys(days).length, hasCal = Object.keys(cal).length;
    if (!hasDays && !hasCal && !(esp === 'nutri' && tpl.length)) return null;
    var work = TIPO[esp] || 'gym', dias = [];
    for (var d = 0; d < 7; d++) {
      var c2 = cal[d], dd = days[d], tipo = work, k = c2 ? c2.kind + ' ' + norm(c2.titulo) : '';
      if (c2 && !dd) {
        if (/descanso|\blibre\b|\boff\b/.test(k)) tipo = 'rest';
        else if (/partido|competicion|torneo|combate/.test(k)) tipo = 'match';
        else if (/equipo/.test(c2.kind) || /con el equipo|entrenamiento (de|con el) equipo/.test(k)) tipo = 'team';
      }
      if (!dd && !c2 && (hasCal || hasDays)) { dias.push({ d: d, tipo: 'rest', titulo: 'Descanso' }); continue; }
      var bl = dd ? dd.bloques : (tipo === work ? tpl.slice() : []);
      dias.push({ d: d, tipo: tipo, titulo: clean((c2 && c2.titulo) || (dd && dd.titulo) || (tipo === 'rest' ? 'Descanso' : tipo === 'match' ? 'Partido' : titulo) || 'Sesión'),
        min: (dd && dd.min) || (c2 && c2.min) || 0, bloques: bl });
    }
    if (!dias.some(function (x) { return x.tipo === work; })) return null;
    return { esp: esp, titulo: titulo || 'Rutina de ' + espById(esp).n.toLowerCase(), objetivo: objetivo, semanas: semanas, dias: dias };
  }

  // Guarda la rutina de un mensaje del especialista (si lo es). Devuelve el especialista o null.
  function ingest(text, agentId) {
    try {
      if (!/\*\*\s*PLAN\b/i.test(String(text || ''))) return null;
      var esp = espOf(agentId, text); if (!esp) return null;
      var all = load(), s = sig(text);
      if (all[esp] && all[esp].sig === s) return esp;
      var r = parse(text, esp); if (!r) return null;
      var now = new Date();
      r.sig = s; r.chat = agentId; r.creada = now.toISOString(); r.semana = isoWeek(now);
      all[esp] = r; save(all);
      return esp;
    } catch (e) { return null; }
  }
  // Recorre los chats guardados (rol y deporte actuales) y se queda con el último plan de cada especialista
  function scanChats() {
    try {
      var role = localStorage.getItem('kinet_active_role') || localStorage.getItem('kinet_role') || 'athlete';
      var sport = localStorage.getItem('kinet_sport') || 'Fútbol';
      var st = JSON.parse(localStorage.getItem('kinet_staff_chats_v3_' + role + '_' + sport) || 'null'); if (!st) return;
      ['fisico_nutri', 'tecnico_video', 'psicologia'].forEach(function (a) {
        var msgs = (st[a] && st[a].messages) || [], last = {};
        msgs.forEach(function (m) { if (m && m.incoming && /\*\*\s*PLAN\b/i.test(String(m.text || ''))) { var e = espOf(a, m.text); if (e) last[e] = m.text; } });
        Object.keys(last).forEach(function (e) { ingest(last[e], a); });
      });
    } catch (e) {}
  }
  function data() { return load(); }
  function weekOf(rt, off) {   // la rutina vale desde su semana y durante las semanas del plan (4 por defecto)
    if (!rt) return 'none';
    var w = Math.round((monday(off) - mondayOf(rt.creada)) / (7 * 864e5));
    return w < 0 ? 'before' : w >= (rt.semanas || 4) ? 'after' : 'ok';
  }

  /* ================= Interfaz (diseño aprobado) ================= */
  var S = { esp: null, day: null, wk: 0 };
  function weekLabel() { var a = monday(S.wk), b = new Date(a); b.setDate(a.getDate() + 6);
    return a.getMonth() === b.getMonth() ? a.getDate() + '–' + b.getDate() + ' ' + MES[b.getMonth()] : a.getDate() + ' ' + MES[a.getMonth()] + ' – ' + b.getDate() + ' ' + MES[b.getMonth()]; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tagIcon(r, e) { return r.tipo === 'rest' ? I.rest : r.tipo === 'match' ? I.match : r.tipo === 'team' ? I.team : I[e.ic]; }
  function own(rt, x) { return x.tipo === (TIPO[rt.esp] || 'gym'); }   // sesiones del propio especialista (no cuentan partido, equipo ni descanso)
  function sessions(rt) { return rt ? rt.dias.filter(function (x) { return own(rt, x); }) : []; }
  function dateOf(i) { var m = monday(S.wk), dt = new Date(m); dt.setDate(m.getDate() + i); return dt; }
  function done(rt, i) { try { return !!(api.isDone && rt.dias[i].tipo !== 'rest' && api.isDone(dateOf(i), rt.dias[i])); } catch (e) { return false; } }
  function ago(iso) {
    var d = Math.floor((Date.now() - new Date(iso)) / 864e5);
    return isNaN(d) ? '' : d <= 0 ? 'hoy' : d === 1 ? 'ayer' : d < 7 ? 'hace ' + d + ' días' : d < 14 ? 'hace 1 semana' : 'hace ' + Math.floor(d / 7) + ' semanas';
  }

  /* ---------- Entrada en el Vestuario ---------- */
  function entry() {
    scanChats();
    var all = load(), act = ESP.filter(function (e) { return weekOf(all[e.id], 0) === 'ok'; }), ti = todayIdx(), hoy = null;
    act.some(function (e) { var r = all[e.id].dias[ti]; if (r && r.tipo !== 'rest' && r.tipo !== 'food') { hoy = r; return true; } });
    var ics = (act.length ? act : ESP).slice(0, 3);
    return '<div class="kr-entry" id="kr-entry">' +
      '<div class="kr-stack" aria-hidden="true">' + ics.map(function (e) { return '<i>' + I[e.ic] + '</i>'; }).join('') + '</div>' +
      '<div class="kr-entry-txt"><div class="kr-entry-k">Mis rutinas</div>' +
      '<div class="kr-entry-t">' + (act.length ? act.length + (act.length === 1 ? ' rutina' : ' rutinas') + ' esta semana' : 'Aún no tienes rutinas') + '</div>' +
      '<div class="kr-entry-s">' + (!act.length ? 'Pídesela a tu especialista del Cuerpo técnico' : hoy ? 'Hoy: ' + esc(hoy.titulo) + (hoy.min ? ' · ' + hoy.min + ' min' : '') : 'Hoy toca descanso') + '</div></div>' +
      '<button type="button" class="kr-btn" onclick="KinetRutinas.open()">' + I.list + 'Ver rutinas</button></div>';
  }

  /* ---------- Panel ---------- */
  var ov, lastFocus, ALL = {};
  function open(esp) {
    if (ov) return;
    applyPrefs(); scanChats(); ALL = load();
    lastFocus = document.activeElement;
    var first = ESP.filter(function (e) { return ALL[e.id]; })[0];
    S.esp = esp || S.esp || (first ? first.id : 'fisico'); S.day = null; S.wk = 0;
    ov = document.createElement('div'); ov.className = 'kr-ov';
    ov.innerHTML = '<section class="kr-panel" role="dialog" aria-modal="true" aria-labelledby="kr-h"><span class="kr-grab" aria-hidden="true"></span>' +
      '<header class="kr-head"><div class="kr-head-t"><div class="kr-k">MIS RUTINAS</div><h2 class="kr-h" id="kr-h">Tu semana de trabajo</h2>' +
      '<div class="kr-sub"><span class="kr-wk"><button type="button" data-wk="-1" aria-label="Semana anterior">' + I.l + '</button><span id="kr-wkl"></span><button type="button" data-wk="1" aria-label="Semana siguiente">' + I.r + '</button></span><span id="kr-cnt"></span></div></div>' +
      '<button type="button" class="kr-x" aria-label="Cerrar">' + I.x + '</button></header>' +
      '<nav class="kr-rail" role="tablist" aria-label="Especialistas"></nav><div class="kr-body"></div></section>';
    document.body.appendChild(ov);
    document.documentElement.style.overflow = 'hidden';
    var panel = ov.querySelector('.kr-panel');
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('.kr-x')) return close();
      var w = e.target.closest('[data-wk]'); if (w) { S.wk += +w.dataset.wk; S.day = null; render(); return; }
      var p = e.target.closest('.kr-pill'); if (p) { if (p.dataset.esp !== S.esp) { S.esp = p.dataset.esp; S.day = null; render(); } return; }
      var d = e.target.closest('.kr-day'); if (d) { S.day = +d.dataset.d; renderDays(); renderDetail(); return; }
      var a = e.target.closest('[data-act]'); if (a) act(a.dataset.act);
    });
    document.addEventListener('keydown', onEsc);
    ov.addEventListener('keydown', function (e) {
      if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target.classList.contains('kr-pill')) {
        var i = ESP.findIndex(function (x) { return x.id === S.esp; }) + (e.key === 'ArrowRight' ? 1 : -1);
        S.esp = ESP[(i + ESP.length) % ESP.length].id; S.day = null; render(); ov.querySelector('.kr-pill[aria-selected="true"]').focus(); }
      if (e.key === 'Tab') { var f = panel.querySelectorAll('button:not([disabled])'), a0 = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a0) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a0.focus(); } }
    });
    spotlight(panel);
    swipe(panel);
    render();
    requestAnimationFrame(function () { requestAnimationFrame(function () { if (!ov) return; ov.classList.add('on'); var r = panel.querySelector('.kr-ring .fg'); if (r) r.style.strokeDashoffset = r.dataset.off; }); });
    if (matchMedia('(hover: hover)').matches) setTimeout(function () { var s = ov && ov.querySelector('.kr-pill[aria-selected="true"]'); if (s) s.focus({ preventScroll: true }); }, 60);
  }
  function onEsc(e) { if (e.key === 'Escape' && ov) { e.preventDefault(); close(); } }
  function close(cb) {
    if (!ov) return; document.removeEventListener('keydown', onEsc); var o = ov; ov = null; o.classList.remove('on');
    var p = o.querySelector('.kr-panel'); if (matchMedia('(max-width: 760px)').matches) p.style.transform = 'translateY(100%)';
    setTimeout(function () { o.remove(); document.documentElement.style.overflow = ''; if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); if (typeof cb === 'function') cb(); }, 380);
  }
  function current() { var rt = ALL[S.esp]; return weekOf(rt, S.wk) === 'ok' ? rt : null; }
  function render() {
    ov.querySelector('#kr-wkl').textContent = weekLabel();
    var n = ESP.filter(function (e) { return weekOf(ALL[e.id], S.wk) === 'ok'; }).length;
    ov.querySelector('#kr-cnt').textContent = n + ' de ' + ESP.length + ' especialistas';
    ov.querySelector('.kr-rail').innerHTML = ESP.map(function (e, i) {
      var rt = weekOf(ALL[e.id], S.wk) === 'ok' ? ALL[e.id] : null, k = sessions(rt).length;
      return '<button type="button" role="tab" class="kr-pill' + (rt ? '' : ' empty') + '" data-esp="' + e.id + '" style="--i:' + i + '" aria-selected="' + (e.id === S.esp) + '" tabindex="' + (e.id === S.esp ? 0 : -1) + '">' +
        '<span class="kr-ic">' + I[e.ic] + '</span><span>' + e.n + '<small>' + (rt ? (e.id === 'nutri' ? 'plan de 7 días' : k + (k === 1 ? ' sesión' : ' sesiones')) : 'sin rutina') + '</small></span></button>';
    }).join('');
    var sel = ov.querySelector('.kr-pill[aria-selected="true"]'); if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    var body = ov.querySelector('.kr-body'), rt = current(), e = espById(S.esp), st = weekOf(ALL[S.esp], S.wk);
    if (!rt) {
      var h3 = st === 'after' ? 'Semana sin preparar' : st === 'before' ? 'Sin rutina esa semana' : 'Aún no tienes rutina de ' + e.n.toLowerCase();
      var p = st === 'after' ? 'Tu bloque de ' + (ALL[S.esp].semanas || 4) + ' semanas termina antes. Pide a tu especialista la siguiente fase, con lo que hayas hecho y cómo te hayas sentido.'
        : st === 'before' ? 'Tu rutina de ' + e.n.toLowerCase() + ' empezó más tarde. Pasa a las semanas siguientes para verla.'
        : 'Pídesela a tu especialista en el Cuerpo técnico: la verás aquí, día a día, y también en tu calendario.';
      body.innerHTML = '<div class="kr-empty"><div class="kr-empty-in"><i>' + I[e.ic] + '</i><h3>' + h3 + '</h3><p>' + p + '</p>' +
        '<button type="button" class="kr-btn" data-act="pedir">' + I.chat + 'Pedir rutina a ' + e.n.toLowerCase() + '</button></div></div>';
      return;
    }
    if (S.day == null) { S.day = S.wk === 0 ? todayIdx() : rt.dias.findIndex(function (x) { return x.tipo !== 'rest'; }); if (S.day < 0) S.day = 0; }
    var ses = sessions(rt), nd = 0; rt.dias.forEach(function (x, i) { if (own(rt, x) && done(rt, i)) nd++; });
    var pct = ses.length ? Math.round(nd / ses.length * 100) : 0;
    body.innerHTML = '<div class="kr-card kr-week" role="listbox" aria-label="Días de la semana"><div class="kr-week-h"><div><div class="kr-lbl">Semana</div>' +
      '<div style="font-size:.78rem;color:#CBD5E1;margin-top:4px">' + nd + ' de ' + ses.length + ' hechas</div></div>' +
      '<div class="kr-ring"><svg viewBox="0 0 40 40"><circle class="bg" cx="20" cy="20" r="16" pathLength="100"/><circle class="fg" cx="20" cy="20" r="16" pathLength="100" data-off="' + (100 - pct) + '"' + (ov.classList.contains('on') ? ' style="stroke-dashoffset:' + (100 - pct) + '"' : '') + '/></svg><b>' + pct + '%</b></div></div><div class="kr-days"></div></div>' +
      '<div class="kr-card kr-detail"></div>';
    renderDays(); renderDetail();
  }
  function renderDays() {
    var rt = current(), e = espById(S.esp), ti = S.wk === 0 ? todayIdx() : -1;
    ov.querySelector('.kr-days').innerHTML = rt.dias.map(function (r, i) {
      var dt = dateOf(i), h = done(rt, i);
      var cls = 'kr-day' + (i === ti ? ' today' : '') + (r.tipo === 'rest' ? ' rest' : '') + (h ? ' done' : '');
      var nb = (r.bloques || []).length;
      return '<button type="button" role="option" class="' + cls + '" data-d="' + i + '" style="--i:' + i + '" aria-selected="' + (i === S.day) + '" aria-label="' + DN[i] + ' ' + dt.getDate() + ': ' + esc(r.titulo) + (h ? ', hecha' : '') + '">' +
        '<span class="kr-dn"><b>' + DN[i] + '</b><span>' + dt.getDate() + '</span></span>' +
        '<span class="kr-dt"><strong>' + esc(r.titulo) + '</strong><small>' + (r.tipo === 'rest' ? '—' : r.min ? r.min + ' min' : (nb ? nb + (e.id === 'nutri' ? ' tomas' : ' ejercicios') : '')) + (i === ti ? ' · HOY' : '') + '</small></span>' +
        '<span class="kr-tag">' + (h ? I.check : tagIcon(r, e)) + '</span></button>';
    }).join('');
  }
  function renderDetail() {
    var rt = current(), e = espById(S.esp), r = rt.dias[S.day], dt = dateOf(S.day);
    var long = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][S.day] + ' ' + dt.getDate() + ' de ' + ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][dt.getMonth()];
    var inner, h = done(rt, S.day), firstWork = rt.dias.findIndex(function (x) { return x.tipo !== 'rest' && x.tipo !== 'match'; });
    if (r.tipo === 'rest' || r.tipo === 'match') {
      inner = '<div class="kr-lbl">' + long + '</div><div class="kr-rest"><div><i>' + (r.tipo === 'match' ? I.match : I.rest) + '</i><strong>' + (r.tipo === 'match' ? 'Día de partido' : 'Descanso') + '</strong>' +
        (r.tipo === 'match' ? 'Sin trabajo de ' + e.n.toLowerCase() + ' hoy. Llega fresco.' : 'Recuperar también es parte del plan.<br>Duerme bien e hidrátate.') + '</div></div>';
    } else {
      inner = '<div class="kr-dh"><div><div class="kr-lbl">' + long + (S.wk === 0 && S.day === todayIdx() ? ' · hoy' : '') + '</div><h3>' + esc(r.titulo) + '</h3></div></div>' +
        '<div class="kr-meta">' + (r.min ? '<span class="kr-chip">' + I.clock + r.min + ' min</span>' : '') +
        '<span class="kr-chip">' + tagIcon(r, e) + ({ gym: 'Gimnasio', field: 'Con balón', team: 'Con el equipo', recovery: 'Recuperación', food: 'Alimentación', mind: 'Mente' }[r.tipo] || '') + '</span>' +
        ((r.bloques || []).length ? '<span class="kr-chip">' + I.list + r.bloques.length + (e.id === 'nutri' ? ' tomas' : ' ejercicios') + '</span>' : '') +
        (h ? '<span class="kr-chip ok">' + I.check + 'Hecha</span>' : '') + '</div>' +
        (S.day === firstWork && rt.objetivo ? '<div class="kr-goal"><b style="color:#F1F5F9">Objetivo de la semana.</b> ' + esc(rt.objetivo) + '</div>' : '') +
        ((r.bloques || []).length ? '<ol class="kr-list">' + r.bloques.map(function (b, i) {
          return '<li class="kr-ex" style="--i:' + i + '"><div><b>' + esc(b.n) + '</b>' + (b.nota ? '<small>' + esc(b.nota) + '</small>' : '') + '</div>' +
            '<div class="kr-dose">' + esc(b.dosis) + (b.extra ? '<em>' + esc(b.extra) + '</em>' : '') + '</div></li>';
        }).join('') + '</ol>' : '<div class="kr-goal">Tu especialista no detalló los ejercicios de este día. Pídeselos con «Ajustar rutina».</div>');
    }
    ov.querySelector('.kr-detail').innerHTML = '<div class="kr-detail-in">' + inner + '</div>' +
      '<div class="kr-foot"><div class="kr-src"><b>' + esc(rt.titulo) + '</b> · ' + e.n + ' IA · ' + ago(rt.creada) + '</div>' +
      '<div class="kr-acts"><button type="button" class="kr-ghost" data-act="cal">' + I.cal + 'Calendario</button><button type="button" class="kr-ghost" data-act="chat">' + I.chat + 'Ajustar rutina</button></div></div>';
  }
  // Botones: calendario del Vestuario en ese día; chat del especialista con el mensaje escrito (no se envía solo: no gasta consultas)
  function act(a) {
    var e = espById(S.esp), rt = ALL[S.esp];
    if (a === 'cal') { var dt = dateOf(S.day || 0); close(function () { if (typeof api.onCalendar === 'function') api.onCalendar(dt); else location.href = 'app.html'; }); return; }
    var txt = a === 'pedir' ? e.pedir : 'Sobre mi rutina «' + ((rt && rt.titulo) || '') + '»: ';
    try { sessionStorage.setItem('kx_chat_prefill', txt); } catch (x) {}
    location.href = 'cuerpo-tecnico.html?agent=' + e.agent;
  }

  /* ---------- Sombra de luz que sigue al cursor (respeta «Efectos de brillo» del Despacho) ---------- */
  function spotlight(root) {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    var raf = 0, ev = null;
    root.addEventListener('pointermove', function (e) { ev = e; if (raf) return; raf = requestAnimationFrame(function () {
      raf = 0; var pr = root.getBoundingClientRect(); root.style.setProperty('--mx', (ev.clientX - pr.left) + 'px'); root.style.setProperty('--my', (ev.clientY - pr.top) + 'px');
      var c = ev.target.closest && ev.target.closest('.kr-card'); if (c) { var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (ev.clientX - r.left) + 'px'); c.style.setProperty('--my', (ev.clientY - r.top) + 'px'); }
    }); }, { passive: true });
  }
  function entrySpot() {
    var el = document.getElementById('kr-entry'); if (!el || !matchMedia('(hover: hover)').matches) return;
    el.addEventListener('pointermove', function (e) { var r = el.getBoundingClientRect(); el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px'); }, { passive: true });
  }
  /* Móvil: arrastrar la hoja hacia abajo para cerrarla */
  function swipe(panel) {
    var y0 = null, dy = 0;
    panel.addEventListener('touchstart', function (e) { if (!matchMedia('(max-width: 760px)').matches) return; if (!e.target.closest('.kr-head, .kr-grab')) return; y0 = e.touches[0].clientY; dy = 0; panel.style.transition = 'none'; }, { passive: true });
    panel.addEventListener('touchmove', function (e) { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); panel.style.transform = 'translateY(' + dy + 'px)'; }, { passive: true });
    panel.addEventListener('touchend', function () { if (y0 == null) return; y0 = null; panel.style.transition = ''; if (dy > 110) close(); else panel.style.transform = ''; });
  }
  function applyPrefs() {
    var h = document.documentElement;
    try {
      h.classList.toggle('kr-nospot', localStorage.getItem('kinet_spotlight') === 'false');
      var t = localStorage.getItem('kinet_transition_speed'); if (t) h.style.setProperty('--kr-t', t);
      var rr = localStorage.getItem('kinet_corner_radius'); if (rr) h.style.setProperty('--kr-r', rr);
    } catch (e) {}
  }

  var api = { open: open, close: close, entryHTML: entry, entrySpot: entrySpot, ingest: ingest, scanChats: scanChats, espOf: espOf, parse: parse, data: data,
    calType: function (esp) { return CAL[esp] || 'gym'; }, isDone: null, onCalendar: null };
  window.KinetRutinas = api;
})();
