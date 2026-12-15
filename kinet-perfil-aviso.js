/* KINET OS · Aviso de datos que faltan en el perfil (15 dic 2026)
   - Perfil: tarjeta arriba del todo con un botón por cada dato que falta; al tocarlo lleva al campo. Desaparece sola al guardarlos.
   - Menú (todas las páginas): número junto a «Mi Perfil».
   - «Ahora no» lo oculta 7 días en este dispositivo.
   - Qué se pide: solo lo que usan los especialistas IA, la KINET Card y Radar. A un menor no se le pide ni el peso ni la ciudad.
   Los datos se leen de este navegador; aquí no se envía ni se guarda ningún dato personal. */
(function () {
  'use strict';
  if (window.KinetPerfil) return;
  var DIAS = 7, HIDE = 'kx_perfil_aviso_hasta';
  var CARGO = /entrenador|preparador|analista|fisio|m[eé]dico|ojeador|presidente|director|agencia|intermediario/i;

  function ls(k) { try { var v = localStorage.getItem(k); return v && v !== 'null' && v !== 'undefined' ? String(v).trim() : ''; } catch (e) { return ''; } }
  function role() { var r = ls('kinet_active_role') || ls('kinet_role'); return /^(athlete|staff|scout)$/.test(r) ? r : 'athlete'; }
  function db() { try { return (JSON.parse(ls('kinet_profiles_db') || '{}') || {})[role()] || {}; } catch (e) { return {}; } }
  function first() { for (var i = 0; i < arguments.length; i++) if (arguments[i]) return String(arguments[i]).trim(); return ''; }
  function num(v) { return parseFloat(String(v).replace(',', '.').replace(/[^\d.]/g, '')) || 0; }
  function minor() { try { return !!(window.KinetMinors && KinetMinors.isMinor()); } catch (e) { return false; } }
  function enPerfil() { return !!document.getElementById('prof-input-name'); }

  function faltan() {
    var d = db(), r = role(), atleta = r === 'athlete', out = [], m = minor();
    var body = ls('kinet_user_anthropometry').split('•');
    function need(id, label, campo, ok) { if (!ok) out.push({ id: id, label: label, campo: campo }); }
    var nombre = first(ls('kinet_user_name'), d.name), pos = first(ls('kinet_position'), d.position);
    need('nombre', 'Nombre', 'prof-input-name', nombre && !/^usuario( kinet)?$/i.test(nombre));
    need('deporte', 'Deporte', '', first(ls('kinet_sport'), ls('sport'), d.sport));
    var posOk = pos && pos !== 'PRO' && CARGO.test(pos) === !atleta, sel = document.getElementById('prof-input-pos');
    if (sel && sel.dataset.kxCargado && !sel.dataset.kxGuardado) posOk = false;   // el perfil no reconoce la posición guardada
    need('posicion', atleta ? 'Posición' : 'Puesto', 'wrap-select-pos', posOk);
    need('nacimiento', 'Fecha de nacimiento', 'prof-input-birthdate', first(ls('kinet_user_birthdate'), ls('kinet_birth_date'), d.birthdate));
    if (atleta) {
      need('lado', 'Lado dominante', 'wrap-select-lat', first(ls('kinet_user_laterality'), d.laterality));
      need('altura', 'Altura', 'prof-input-height', num(first(ls('kinet_height'), d.height, body[0])) > 0);
      if (!m) need('peso', 'Peso', 'prof-input-weight', num(first(ls('kinet_weight'), d.weight, body[1])) > 0);
    }
    if (!m) need('ciudad', 'Ciudad', 'prof-input-city', first(ls('kinet_user_city'), ls('kinet_user_city_current'), d.city));
    return out;
  }

  function css() {
    if (document.getElementById('kx-pa-css')) return;
    var s = document.createElement('style'); s.id = 'kx-pa-css';
    s.textContent = '#kx-pa{box-sizing:border-box;margin:0 0 14px;padding:14px;border-radius:16px;border:1px solid rgba(245,158,11,.45);background:linear-gradient(180deg,rgba(245,158,11,.10),rgba(245,158,11,.04));color:#E2E8F0;font-family:Inter,system-ui,sans-serif}' +
      '#kx-pa h2{margin:0;font:800 15px/1.3 Inter,system-ui,sans-serif;color:#fff}#kx-pa p{margin:4px 0 0;font-size:13px;line-height:1.45;color:#CBD5E1}' +
      '#kx-pa .kx-pa-l{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}#kx-pa button{min-height:44px;border-radius:12px;font:700 13px/1.2 Inter,system-ui,sans-serif;cursor:pointer;padding:0 14px}' +
      '#kx-pa .kx-pa-c{border:1px solid rgba(245,158,11,.55);background:rgba(6,8,14,.55);color:#FCD34D}#kx-pa .kx-pa-c.ok{border-color:rgba(var(--role-rgb,0,255,136),.6);color:var(--role-color,#00FF88)}#kx-pa .kx-pa-c.ok::before{content:"\\2713\\00a0"}' +
      '#kx-pa .kx-pa-f{display:flex;gap:8px;margin-top:10px;align-items:center}#kx-pa .kx-pa-s{flex:1;max-width:280px;border:0;background:var(--role-gradient,#00FF88);color:#04060A}#kx-pa .kx-pa-s[hidden]{display:none}' +
      '#kx-pa .kx-pa-n{border:0;background:transparent;color:#94A3B8;padding:0 8px;margin-left:-8px}#kx-pa .kx-pa-s:not([hidden])+.kx-pa-n{margin-left:0}' +
      '#kx-pa button:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
      '.kx-pa-falta{border-color:rgba(245,158,11,.75)!important}' +
      '.kx-pa-con>span:not(.side-link-left):not(.kx-pa-num):not(:first-child){display:none}' +
      '.kx-pa-num{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:10px;background:#F59E0B;color:#04060A;font:800 12px/1 Inter,system-ui,sans-serif}';
    document.head.appendChild(s);
  }
  // Campo que recibe el borde ámbar y valor que hay escrito ahora (aunque no esté guardado)
  function caja(f) { var el = document.getElementById(f.campo); return el && (el.querySelector('.kinet-custom-select-trigger') || el); }
  function escrito(f) {
    if (!f.campo) return false;
    var id = { 'wrap-select-pos': 'prof-input-pos', 'wrap-select-lat': 'prof-input-laterality' }[f.campo] || f.campo, v = (document.getElementById(id) || {}).value || '';
    return /altura|peso/.test(f.id) ? num(v) > 0 : !!v.trim() && !/^usuario( kinet)?$/i.test(v.trim());
  }
  function ir(f) {
    if (!f.campo) { location.href = 'despacho.html'; return; }
    var el = caja(f); if (!el) return;
    var quieto = document.documentElement.classList.contains('kx-reduce');
    el.scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' });
    setTimeout(function () {
      try { el.focus({ preventScroll: true }); } catch (e) {}
      var w = document.getElementById(f.campo); if (w && w.classList.contains('kinet-custom-select-wrap') && !w.classList.contains('open')) el.click();
    }, quieto ? 0 : 380);
  }

  var lista = [];
  function estado() {   // marca lo ya escrito y enseña «Guardar» cuando hay algo por guardar
    var box = document.getElementById('kx-pa'); if (!box) return;
    var algo = false;
    lista.forEach(function (f, i) {
      var ok = escrito(f), b = box.querySelector('[data-i="' + i + '"]'), c = caja(f); algo = algo || ok;
      if (b) { b.classList.toggle('ok', ok); b.setAttribute('aria-label', f.label + (ok ? ', escrito' : ', falta')); }
      if (c) c.classList.toggle('kx-pa-falta', !ok);
    });
    box.querySelector('.kx-pa-s').hidden = !algo;
  }
  function tarjeta(n) {
    var box = document.getElementById('kx-pa');
    [].forEach.call(document.querySelectorAll('.kx-pa-falta'), function (x) { x.classList.remove('kx-pa-falta'); });
    if (!n) {
      if (box) box.remove();
      return;
    }
    css();
    if (!box) {
      var ref = document.querySelector('main.os-workspace .bento-grid'); if (!ref) return;
      box = document.createElement('section'); box.id = 'kx-pa'; box.setAttribute('aria-labelledby', 'kx-pa-t');
      ref.parentNode.insertBefore(box, ref);
      box.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('button'); if (!b) return;
        if (b.hasAttribute('data-i')) { e.stopPropagation(); ir(lista[+b.getAttribute('data-i')]); }
        else if (b.classList.contains('kx-pa-s')) { if (typeof window.saveProfileChanges === 'function') window.saveProfileChanges(); }
        else { try { localStorage.setItem(HIDE, String(Date.now() + DIAS * 864e5)); } catch (x) {} pintar(); }
      });
    }
    box.innerHTML = '<h2 id="kx-pa-t">' + (n === 1 ? 'Falta 1 dato en tu perfil' : 'Faltan ' + n + ' datos en tu perfil') + '</h2>' +
      '<p>Sin ' + (n === 1 ? 'él' : 'ellos') + ', los consejos de tus especialistas son más generales. Toca para ' + (n === 1 ? 'completarlo' : 'completarlos') + '.</p><div class="kx-pa-l">' +
      lista.map(function (f, i) { return '<button type="button" class="kx-pa-c" data-i="' + i + '">' + f.label + '</button>'; }).join('') +
      '</div><div class="kx-pa-f"><button type="button" class="kx-pa-s" hidden>Guardar</button><button type="button" class="kx-pa-n">Ahora no</button></div>';
    estado();
  }
  function menu(n) {
    ['nav-perfil', 'drawer-perfil'].forEach(function (id) {
      var a = document.getElementById(id); if (!a) return;
      var x = a.querySelector('.kx-pa-num');
      if (!n) { if (x) x.remove(); a.classList.remove('kx-pa-con'); a.removeAttribute('aria-label'); return; }
      css();
      if (!x) { x = document.createElement('span'); x.className = 'kx-pa-num'; a.appendChild(x); }
      a.classList.add('kx-pa-con'); x.textContent = n; a.setAttribute('aria-label', 'Mi Perfil, ' + (n === 1 ? 'falta 1 dato' : 'faltan ' + n + ' datos'));
    });
  }
  function pintar() {
    // cuenta real en un dispositivo nuevo: se espera a que lleguen sus datos para no avisar en falso
    if (ls('kinet_logged_in') === 'true' && ls('kinet_is_guest') !== 'true' && !ls('kinet_sync_seen') && !ls('kinet_sync_base') && !pintar.ya) return;
    lista = faltan();
    var n = (+ls(HIDE) || 0) > Date.now() ? 0 : lista.length;
    menu(n); if (enPerfil()) tarjeta(n);
  }
  window.KinetPerfil = { faltan: faltan, refrescar: pintar };

  function boot() {
    pintar();
    setTimeout(function () { pintar.ya = true; if (!document.getElementById('kx-pa')) pintar(); }, 6000);   // sin red: se avisa con lo que hay
    if (enPerfil()) { document.addEventListener('input', estado); document.addEventListener('change', estado); document.addEventListener('click', function () { setTimeout(estado, 30); }, true); }
  }
  window.addEventListener('kinet:cloud-synced', function () { pintar.ya = true; setTimeout(pintar, 60); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
