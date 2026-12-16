/* KINET · Chat de los especialistas: partes visuales (D1, D2, D3 y selector de motor). Sin lógica de IA ni consultas.
   Lo usa cuerpo-tecnico.html a través de window.KinetChatIA. No cambia el texto que da la IA: solo cómo se dibuja. */
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var neg = function (s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong class="k-b">$1</strong>'); };
  var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
  function ico(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var I = {
    gimnasio: ico('<path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/>'),
    parque: ico('<path d="M4 21V5h16v16M4 5h16"/><path d="M9 5v5M15 5v5M9 12.5a3 3 0 0 0 6 0"/>'),
    casa: ico('<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>'),
    pista: ico('<path d="M8 3v18M16 3v18M12 4v3M12 10.5v3M12 17v3"/>'),
    balon: ico('<circle cx="12" cy="12" r="9"/><path d="M12 8l3.8 2.8-1.5 4.4H9.7l-1.5-4.4zM12 3v5M15.8 10.8l4.8-1.5M14.3 15.2l2.9 4M9.7 15.2l-2.9 4M8.2 10.8 3.4 9.3"/>'),
    equipo: ico('<circle cx="9" cy="8" r="3.3"/><path d="M3 20a6 6 0 0 1 12 0M16 5.2a3.3 3.3 0 0 1 0 5.8M18 14.5a6 6 0 0 1 3 5.5"/>'),
    partido: ico('<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5.5H4c0 3 1 4.5 3.3 4.8M17 5.5h3c0 3-1 4.5-3.3 4.8M12 14v4M8.5 20h7"/>'),
    descanso: ico('<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>'),
    abajo: ico('<path d="M6 9l6 6 6-6"/>'), si: ico('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    copiar: ico('<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M15 5.5A2.5 2.5 0 0 0 12.5 4h-6A2.5 2.5 0 0 0 4 6.5v6A2.5 2.5 0 0 0 5.5 15"/>'),
    bajar: ico('<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/>'),
    rehacer: ico('<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>'),
    bien: ico('<path d="M7 11v9H4v-9zM7 11l4-7.5a2 2 0 0 1 2.7 2.3L13 10h5.5a2 2 0 0 1 2 2.4l-1.2 6a2 2 0 0 1-2 1.6H7"/>'),
    mal: ico('<path d="M17 13V4h3v9zM17 13l-4 7.5a2 2 0 0 1-2.7-2.3L11 14H5.5a2 2 0 0 1-2-2.4l1.2-6a2 2 0 0 1 2-1.6H17"/>'),
    foto: ico('<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="8.5" cy="10" r="1.6"/><path d="M21 15l-5-4.5L6 19"/>'), letras: ico('<path d="M5 7h14M5 12h14M5 17h8"/>'),
    candado: ico('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')
  };

  /* ================= Menús del chat: abrir y cerrar con la misma animación (CSS: .kx-m) ================= */
  function saca(m) { void m.offsetWidth; m.classList.add('on'); }   // medir antes de .on: así la transición parte siempre del estado cerrado
  function quita(m) { m.classList.remove('on'); m.setAttribute('aria-hidden', 'true'); setTimeout(function () { m.remove(); }, 220); }

  /* ================= D3 · la IA está pensando ================= */
  var TRAZOS = ['M2 2v20', 'M15 2L3 12.5M6.5 9.5L16 22', 'M25 2v20', 'M34 22V2l14 20V2', 'M71 2H57v20h14M57 12h11.5', 'M78 2h17M86.5 2v20'], LETRA = [0, 0, 1, 2, 3, 4];
  function rotulo() {
    var g = function (c, run) { return '<g class="' + c + (run ? ' run' : '') + '">' + TRAZOS.map(function (d, i) { return '<path pathLength="1" style="--i:' + (LETRA[i] + (i === 1 ? .5 : 0)) + '" d="' + d + '"/>'; }).join('') + '</g>'; };
    return '<svg class="kn-neon" viewBox="0 0 97 24" aria-hidden="true">' + g('off') + g('glow', 1) + g('on', 1) + g('core', 1) + '</svg>';
  }
  function pensando() {
    var el = document.createElement('div'); el.id = 'kinet-ai-eta-indicator'; el.className = 'kn-think'; el.setAttribute('role', 'status');
    var fijo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.innerHTML = rotulo() + '<span class="kn-think-t">' + (fijo ? 'Pensando…' : '') + '</span>';
    el.setAttribute('aria-label', 'La IA está pensando');
    el.__t = setTimeout(function () { var t = el.querySelector('.kn-think-t'); if (t) t.textContent = 'Sigo con ello. Una rutina entera tarda un poco más.'; }, 9000);
    return el;
  }

  /* ================= D1 · rutina por días ================= */
  var DIAS = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'], CORTO = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  var RE_DIA = /\b(lun|mar|mie|jue|vie|sab|dom)(?:es|tes|rcoles|ves|rnes|ado|ingo)?\b/g;
  function diasDe(t) { var n = norm(t), r = [], m; RE_DIA.lastIndex = 0; while ((m = RE_DIA.exec(n))) { var i = DIAS.indexOf(m[1]); if (r.indexOf(i) < 0) r.push(i); } return r; }
  function minutos(t) { var m = norm(t).match(/(\d{1,3})(?:\s*(?:-|a)\s*(\d{1,3}))?\s*(h\b|hora|min|')/); if (!m) return 0; var v = +(m[2] || m[1]); return /^h/.test(m[3]) ? v * 60 : v; }
  function tipoDe(k, titulo) {
    var t = norm(k), n = norm(titulo);
    if (/descanso|libre/.test(t) || /^\s*(descanso|dia libre|libre)\b/.test(n)) return 'descanso';
    if (/partido|competi/.test(t) || /^\s*(partido|competicion|torneo|combate)\b/.test(n)) return 'partido';
    if (/equipo/.test(t) || /(con|de|del) (el |tu )?equipo/.test(n)) return 'equipo';
    return /parque/.test(t) ? 'parque' : /casa/.test(t) ? 'casa' : /pista|campo/.test(t) ? 'pista' : /balon/.test(t) ? 'balon' : 'gimnasio';
  }
  var SITIO = { gimnasio: 'Gimnasio', parque: 'Parque de barras', casa: 'En casa', pista: 'Pista', balon: 'Con balón', equipo: 'Con tu equipo', partido: 'Partido', descanso: 'Descanso' };
  var partes = function (l) { var m = l.match(/^\s*-\s+(.*)$/); return m ? m[1].split(/\s+[—–](?=\s|$)/).map(function (x) { return x.trim(); }) : null; };
  // Texto del plan → { antes, meta, dias[7], bloques, fin }. Devuelve null si no es una rutina por días (dieta, plan mental…): entonces se dibuja como siempre
  function leer(txt) {
    if (!/\*\*\s*PLAN\s*[·•|:\-–—]/i.test(txt)) return null;
    var R = { antes: [], meta: [], dias: [null, null, null, null, null, null, null], bloques: [], fin: [] }, sec = null, hay = 0, visto = false, hueco = false;
    String(txt).replace(/\r/g, '').split('\n').forEach(function (l) {
      if (!l.trim()) { hueco = true; return; }
      var h = l.match(/^\s*\*\*(.+?)\*\*\s*:?\s*$/), antesHueco = hueco; hueco = false;
      if (h) {
        visto = true;
        if (/^\s*PLAN\s*[·•|:\-–—]/i.test(h[1])) { R.antes.push(l); sec = null; return; }
        if (/calendario/i.test(h[1])) { sec = { cal: 1 }; return; }
        var p = h[1].split(/\s+[·•|]\s+/), ds = /^(lun|mar|mie|jue|vie|sab|dom)/.test(norm(p[0]).trim()) ? diasDe(p[0]) : [];
        if (ds.length) {
          var resto = p.slice(1), dur = resto.length > 1 && minutos(resto[resto.length - 1]) ? resto.pop() : '';
          sec = { dia: { titulo: resto.join(' · ') || p[0], dur: dur, ej: [], notas: [] } };
          ds.forEach(function (d) { if (!R.dias[d]) R.dias[d] = {}; R.dias[d].s = sec.dia; }); hay++; return;
        }
        sec = { bloque: { t: h[1], l: [l] } }; R.bloques.push(sec.bloque); return;
      }
      var m = !sec && l.match(/^\s*(Objetivo|Frecuencia|Nivel de carga|Supuestos|Duración|Material|Enfoque)\s*:\s*(.+)$/i);
      if (m) { R.meta.push([m[1], m[2]]); return; }
      var it = partes(l);
      if (sec && sec.cal && it && it.length > 1) {
        var d = diasDe(it[0])[0];
        if (d != null) { if (!R.dias[d]) R.dias[d] = {}; R.dias[d].c = { titulo: it[1].replace(/\*\*/g, ''), dur: it[2] || '', k: it[3] || '' }; return; }
      }
      if (sec && sec.dia && (it || !antesHueco)) { if (it && it.length > 1) sec.dia.ej.push(it); else sec.dia.notas.push(it ? it[0] : l.trim()); return; }
      if (sec && sec.bloque && (it || !antesHueco)) { sec.bloque.l.push(l); return; }
      (visto ? R.fin : R.antes).push(l);
    });
    return hay >= 1 && R.dias.filter(function (d) { return d && d.s && d.s.ej.length; }).length ? R : null;
  }
  var elegido = {};   // día abierto de cada rutina (se conserva al redibujar el chat)
  function fichaDia(d) {
    if (!d) return { tipo: 'descanso', titulo: 'Descanso', min: 0, ej: [], notas: [], vacio: true };
    var c = d.c || {}, s = d.s || {}, t = s.titulo || c.titulo || '';
    return { tipo: s.ej && s.ej.length && tipoDe(c.k, c.titulo) === 'descanso' ? 'gimnasio' : tipoDe(c.k, c.titulo || t), titulo: t, min: minutos(s.dur || c.dur), ej: s.ej || [], notas: s.notas || [], sinSitio: !c.k };
  }
  function panel(f, d) {
    var sub = [f.min ? f.min + ' min' : '', f.sinSitio || f.tipo === 'descanso' || f.tipo === 'partido' ? '' : SITIO[f.tipo], f.ej.length ? f.ej.length + (f.ej.length === 1 ? ' ejercicio' : ' ejercicios') : ''].filter(Boolean).join(' · ');
    var h = '<div class="kp-h"><strong>' + neg(f.titulo) + '</strong>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>';
    if (f.ej.length) h += '<ul class="kp-list">' + f.ej.map(function (e) {
      var why = e.length > 3 ? e.slice(3).join(' — ') : '', izq = '<span>' + neg(e[0]) + '</span><span class="d">' + neg(e[1] || '') + (e[2] ? '<small>' + (/\d/.test(e[2]) ? 'descanso ' : '') + neg(e[2]) + '</small>' : '') + '</span>';
      return why ? '<li><button type="button" class="kp-ex-b" aria-expanded="false" data-kp-ex>' + izq + I.abajo + '</button><div class="kp-why"><div><p>' + neg(why.charAt(0).toUpperCase() + why.slice(1)) + '</p></div></div></li>'
        : '<li><div class="kp-ex-b" style="cursor:default">' + izq + '<span></span></div></li>';
    }).join('') + '</ul>';
    else if (!f.notas.length) h += '<p class="kp-none">' + ({ descanso: 'Día libre. Recuperar también es parte del plan.', partido: 'Hoy se compite: sin trabajo añadido.', equipo: 'Hoy entrenas con tu equipo: sin trabajo añadido.' }[f.tipo] || 'Este día no lleva ejercicios detallados. Pídeselos a la IA si los quieres.') + '</p>';
    return h + f.notas.map(function (n) { return '<p class="kp-none">' + neg(n) + '</p>'; }).join('');
  }
  var DATOS = {};
  function plan(txt, clave, dibujar) {
    var R = leer(txt); if (!R) return null;
    var F = R.dias.map(fichaDia), hoy = (new Date().getDay() + 6) % 7, max = Math.max.apply(null, F.map(function (f) { return f.min; }).concat([1]));
    DATOS[clave] = F;
    var sel = elegido[clave]; if (sel == null) { sel = F[hoy].ej.length ? hoy : F.findIndex(function (f) { return f.ej.length; }); }
    var obj = R.meta.filter(function (m) { return /objetivo/i.test(m[0]); })[0], otros = R.meta.filter(function (m) { return m !== obj; });
    var id = 'kp-' + clave.replace(/\W/g, '');
    var aparte = function (t, html) { return '<details class="kp-more"><summary>' + esc(t) + '</summary>' + html + '</details>'; };
    var prog = R.bloques.filter(function (b) { return /progres/i.test(b.t); }), resto = R.bloques.filter(function (b) { return !/progres/i.test(b.t); });
    return dibujar(R.antes.join('\n')) +
      '<div class="kp" data-kp="' + esc(clave) + '">' + (obj ? '<p class="kp-goal"><b>Objetivo:</b> ' + neg(obj[1]) + '</p>' : '') +
      '<div class="kp-week" role="tablist" aria-label="Días de la semana">' + F.map(function (f, i) {
        var libre = f.tipo === 'descanso', otro = f.tipo === 'equipo' || f.tipo === 'partido';
        return '<button type="button" role="tab" id="' + id + '-t' + i + '" aria-controls="' + id + '" aria-selected="' + (i === sel) + '" tabindex="' + (i === sel ? 0 : -1) + '" class="kp-day' + (libre ? ' rest' : otro ? ' other' : '') + (i === hoy ? ' today' : '') + '" data-kp-d="' + i + '" aria-label="' + CORTO[i] + (i === hoy ? ' (hoy)' : '') + ': ' + esc(f.titulo.replace(/\*\*/g, '')) + '">' +
          '<span>' + CORTO[i] + '</span><span class="kp-bar"><i style="--h:' + (f.min && !libre ? Math.round(24 + 22 * f.min / max) : 24) + 'px">' + I[f.tipo] + '</i></span><small>' + (libre ? '–' : f.min ? f.min + '′' : '·') + '</small></button>';
      }).join('') + '</div><div class="kp-pane" id="' + id + '" role="tabpanel">' + panel(F[sel], sel) + '</div></div>' +
      (otros.length ? aparte('Cómo está pensada', '<div class="plan-meta">' + otros.map(function (m) { return '<div class="plan-meta-row"><span class="plan-meta-k">' + esc(m[0]) + '</span><span class="plan-meta-v">' + neg(m[1]) + '</span></div>'; }).join('') + '</div>') : '') +
      prog.map(function (b) { return aparte(b.t.replace(/\s*·\s*/, ', '), dibujar(b.l.join('\n'))); }).join('') +
      (resto.length ? '<div class="kp-post">' + resto.map(function (b) { return dibujar(b.l.join('\n')); }).join('') + '</div>' : '') +
      (R.fin.length ? dibujar(R.fin.join('\n')) : '');
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t) return;
    var d = t.closest('[data-kp-d]');
    if (d) {
      var kp = d.closest('.kp'), k = kp.getAttribute('data-kp'), i = +d.getAttribute('data-kp-d'); elegido[k] = i;
      kp.querySelectorAll('[data-kp-d]').forEach(function (b) { var on = b === d; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
      kp.querySelector('.kp-pane').innerHTML = panel(DATOS[k][i], i); return;
    }
    var x = t.closest('[data-kp-ex]');
    if (x) { var on = x.getAttribute('aria-expanded') !== 'true'; x.setAttribute('aria-expanded', on); x.nextElementSibling.classList.toggle('open', on); }
  });
  document.addEventListener('keydown', function (e) {
    var d = e.target.closest && e.target.closest('[data-kp-d]'); if (!d || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    e.preventDefault(); var b = d.parentNode.children, n = b[(+d.getAttribute('data-kp-d') + (e.key === 'ArrowRight' ? 1 : 6)) % 7]; n.click(); n.focus();
  });

  /* ================= D2 · acciones en cada mensaje ================= */
  function limpio(t) { return String(t || '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/\n{3,}/g, '\n\n').trim(); }
  function copiar(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).catch(function () { return viejo(t); });
    return Promise.resolve(viejo(t));
    function viejo(x) { var a = document.createElement('textarea'); a.value = x; a.style.cssText = 'position:fixed;left:0;top:0;opacity:0;font-size:16px'; document.body.appendChild(a); a.select(); var ok = document.execCommand('copy'); a.remove(); if (!ok) throw new Error('copiar'); }
  }
  function texto(t, nombre) {
    var u = URL.createObjectURL(new Blob(['﻿' + t], { type: 'text/plain;charset=utf-8' })), a = document.createElement('a');
    a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 1500);
  }
  var b = function (acc, i, rotulo, ic, extra) { return '<button type="button" class="ka-b" data-ka="' + acc + '" data-i="' + i + '" aria-label="' + rotulo + '" title="' + rotulo + '"' + (extra || '') + '>' + I[ic] + '</button>'; };
  // o = { largo: hay imagen/PDF, rehacer: se puede rehacer, votar: se puede valorar, voto: 1 | -1 | 0, hora }
  function acciones(i, o) {
    return '<div class="ka">' + b('copiar', i, 'Copiar', 'copiar') + b('bajar', i, 'Descargar', 'bajar', o.largo ? ' aria-expanded="false" aria-haspopup="true" data-largo="1"' : '') +
      (o.rehacer ? b('rehacer', i, 'Rehacer', 'rehacer') : '') +
      (o.votar ? b('bien', i, 'Me gusta', 'bien', ' aria-pressed="' + (o.voto === 1) + '"') + b('mal', i, 'No me gusta', 'mal', ' aria-pressed="' + (o.voto === -1) + '"') : '') +
      '<span class="msg-time">' + o.hora + '</span></div>';
  }
  var host = null;   // { texto(i), imagenPdf(i), aviso(t, x) }
  function cerrarMenu() { document.querySelectorAll('.ka-menu:not(.fuera)').forEach(function (m) { var p = m.parentNode.querySelector('[aria-haspopup]'); if (p) p.setAttribute('aria-expanded', 'false'); m.classList.add('fuera'); quita(m); }); }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-ka]'), menu = e.target.closest && e.target.closest('.ka-menu');
    if (!t) { if (!menu) cerrarMenu(); return; }
    if (!host) return;
    var a = t.getAttribute('data-ka'), i = +t.getAttribute('data-i'), abierto = t.getAttribute('aria-expanded') === 'true'; cerrarMenu();
    if (a === 'copiar') Promise.resolve().then(function () { return copiar(limpio(host.texto(i))); }).then(function () { t.innerHTML = I.si; t.classList.add('ok'); t.setAttribute('aria-label', 'Copiado'); setTimeout(function () { t.innerHTML = I.copiar; t.classList.remove('ok'); t.setAttribute('aria-label', 'Copiar'); }, 1600); }, function () { host.aviso('No se ha podido copiar', 'Mantén pulsado el texto para copiarlo a mano.'); });
    else if (a === 'bajar' && t.hasAttribute('data-largo')) {
      if (abierto) return;
      var m = document.createElement('div'); m.className = 'kx-m ka-menu'; m.innerHTML = '<button type="button" data-ka="pdf" data-i="' + i + '">' + I.foto + 'Imagen o PDF</button><button type="button" data-ka="txt" data-i="' + i + '">' + I.letras + 'Solo el texto</button>';
      t.parentNode.appendChild(m); t.setAttribute('aria-expanded', 'true');
      var zona = t.closest('.chat-messages-scroll'); if (zona && t.getBoundingClientRect().top - m.offsetHeight - 14 < zona.getBoundingClientRect().top) m.classList.add('abajo');   // sin sitio encima: se abre debajo
      saca(m);
    } else if (a === 'bajar' || a === 'txt') texto(limpio(host.texto(i)), 'KINET_mensaje.txt');
    else if (a === 'pdf') host.imagenPdf(i);
    else if (host.valorar) host.valorar(a, i, t);
  });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; var b = document.querySelector('.ka-b[aria-expanded="true"]'); if (b) { cerrarMenu(); b.focus(); } });

  /* ================= Selector de motor ================= */
  var MOT = { auto: ['Automático', 'Auto', 'Elige la app según lo que preguntes.'], rapido: ['Rápido', 'Rápido', 'Contesta al momento. Para dudas y charla.'], potente: ['Potente', 'Potente', 'Más a fondo: rutinas, lesiones y fotos.'] };
  // o = { get, set, gratis(), verPlanes() }
  function motor(barra, o) {
    var caja = barra.querySelector('.kx-composer'), env = caja.querySelector('.send-btn'); if (!env || caja.querySelector('.km-btn')) return null;
    var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'km-btn'; bt.setAttribute('aria-haspopup', 'true'); bt.setAttribute('aria-expanded', 'false'); caja.insertBefore(bt, env);
    var pop = null;
    function act() { var m = o.get(); return o.gratis() && m === 'potente' ? 'auto' : MOT[m] ? m : 'auto'; }
    function pinta() { var m = act(); bt.innerHTML = '<span>' + MOT[m][1] + '</span>' + I.abajo; bt.classList.toggle('fijo', m !== 'auto'); bt.setAttribute('aria-label', 'Motor de la IA: ' + MOT[m][0]); }
    function cierra(foco) { if (!pop) return; quita(pop); pop = null; bt.setAttribute('aria-expanded', 'false'); if (foco) bt.focus({ preventScroll: true }); }
    function abre() {
      var m = act(), g = o.gratis(); pop = document.createElement('div'); pop.className = 'kx-m km-pop'; pop.setAttribute('role', 'radiogroup'); pop.setAttribute('aria-label', 'Motor de la IA');
      pop.innerHTML = '<div class="km-ops">' + Object.keys(MOT).map(function (k) { var l = k === 'potente' && g; return '<button type="button" class="km-op' + (l ? ' lock' : '') + '" role="radio" aria-checked="' + (k === m) + '" data-m="' + k + '"><span>' + MOT[k][0] + '<small>' + MOT[k][2] + '</small></span>' + (l ? '<em>' + I.candado + 'Pro</em>' : I.si) + '</button>'; }).join('') + '</div>' +
        '<p class="km-foot">' + (g ? 'En el plan gratis contesta siempre el rápido.' : 'Si cuentas un dolor fuerte, contesta siempre el potente.') + '</p>';
      pop.addEventListener('click', function (e) { var x = e.target.closest('.km-op'); if (!x) return; var k = x.getAttribute('data-m'); if (k === 'potente' && o.gratis()) { cierra(); o.verPlanes(); return; } o.set(k); pinta();
        pop.querySelectorAll('.km-op').forEach(function (y) { y.setAttribute('aria-checked', String(y === x)); }); cierra(!/^(TEXTAREA|INPUT)$/.test((document.activeElement || {}).tagName)); });   // si se está escribiendo, el teclado no se cierra
      barra.appendChild(pop); bt.setAttribute('aria-expanded', 'true');
      var rb = barra.getBoundingClientRect(), r = bt.getBoundingClientRect(), cab = document.querySelector('.chat-header-bar');
      pop.style.setProperty('--ox', Math.round(r.left + r.width / 2 - rb.left - pop.offsetLeft) + 'px');   // nace del botón
      var libre = rb.top - (cab ? cab.getBoundingClientRect().bottom : 0) - 14; if (libre < pop.offsetHeight) { pop.style.maxHeight = Math.max(120, libre) + 'px'; pop.style.overflowY = 'auto'; }   // con el teclado abierto
      saca(pop);
    }
    bt.addEventListener('click', function () { if (pop) cierra(); else abre(); });   // sin cortar el toque: así se cierran los otros menús
    document.addEventListener('click', function (e) { if (pop && !pop.contains(e.target) && !bt.contains(e.target)) cierra(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop) cierra(true); });
    pinta(); return { pinta: pinta };
  }

  window.KinetChatIA = { pensando: pensando, plan: plan, leer: leer, acciones: acciones, motor: motor, conectar: function (h) { host = h; }, olvidarDias: function () { elegido = {}; } };
})();
