/* =========================================================================
   KINET OS · Isla flotante móvil + menú lateral (fila 20, 14 dic 2026)
   - ≤960 px: sustituye la barra inferior por una isla (Vestuario · Técnicos | K | Ficha · Vídeo Lab).
   - La K abre la barra lateral del ordenador (.os-sidebar) como menú de móvil:
     misma lista de secciones, mismo interruptor APP/GESTIÓN (lo pone kinet-gestion.js
     solo para cuentas del equipo; aquí no se toca), mismo uso de IA y directiva.
   - Cierra con ✕, tocando fuera, deslizando a la izquierda, Esc o al elegir una sección.
   - window.toggleMobileDrawer() abre/cierra este menú (antes abría «Menú completo»).
   No toca el escritorio.
   ========================================================================= */
(function () {
  'use strict';
  if (window.__kxIsla) return; window.__kxIsla = true;

  var mq = window.matchMedia ? window.matchMedia('(max-width: 960px)') : { matches: false, addEventListener: function () {} };
  var doc = document.documentElement;
  var SV = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; };
  var ITEMS = [
    ['app.html', 'Vestuario', '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'],
    ['cuerpo-tecnico.html', 'Técnicos', '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5M16 4.5a3 3 0 010 6M18 15c2 .6 3 2.2 3 5"/>'],
    null, // K
    ['ficha-pro.html', 'Ficha', '<rect x="5" y="3" width="14" height="18" rx="2.5"/><circle cx="12" cy="10" r="2.5"/><path d="M8.5 17c.6-1.8 1.9-2.7 3.5-2.7s2.9.9 3.5 2.7"/>'],
    ['ojeador-live.html', 'Vídeo Lab', '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>']
  ];
  var island, kBtn, velo, side, lastFocus = null, built = false;

  function page() { var p = (location.pathname.split('/').pop() || '').toLowerCase(); return p || 'app.html'; }
  function reduce() { try { return doc.classList.contains('kx-reduce') || window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function isOpen() { return doc.classList.contains('kx-isla-open'); }

  function build() {
    side = document.querySelector('.os-sidebar');
    if (!side || built) return !!side;
    built = true;

    island = document.createElement('nav');
    island.id = 'kx-isla'; island.setAttribute('aria-label', 'Navegación principal');
    var cur = page(), html = '<div class="kx-half">';
    ITEMS.forEach(function (it) {
      if (!it) { html += '</div><button type="button" id="kx-isla-k" aria-label="Abrir el menú de KINET" aria-expanded="false" aria-controls="kx-isla-menu">K</button><div class="kx-half">'; return; }
      var on = cur === it[0];
      html += '<a class="kx-i' + (on ? ' on' : '') + '" href="' + it[0] + '"' + (on ? ' aria-current="page"' : '') + ' aria-label="' + it[1] + '">' + SV(it[2]) + '<span>' + it[1] + '</span></a>';
    });
    island.innerHTML = '<i class="kx-isla-bg" aria-hidden="true"></i><i class="kx-isla-rim" aria-hidden="true"></i>' + html + '</div>';
    document.body.appendChild(island);
    kBtn = island.querySelector('#kx-isla-k');
    kBtn.addEventListener('click', function () { toggle(); });
    notch();
    if (window.ResizeObserver) new ResizeObserver(notch).observe(island);
    window.addEventListener('resize', notch);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(notch);

    velo = document.createElement('div'); velo.id = 'kx-isla-velo'; velo.setAttribute('aria-hidden', 'true');
    velo.addEventListener('click', function () { close(); });
    document.body.appendChild(velo);

    if (!side.id) side.id = 'kx-isla-menu'; else kBtn.setAttribute('aria-controls', side.id);

    var top = side.querySelector('.sidebar-top-section') || side;
    var x = document.createElement('button'); x.type = 'button'; x.className = 'kx-isla-x'; x.setAttribute('aria-label', 'Cerrar el menú');
    x.innerHTML = SV('<path d="M6 6l12 12M18 6L6 18"/>');
    x.addEventListener('click', function () { close(); });
    top.insertBefore(x, top.firstChild);

    var bottom = side.querySelector('.sidebar-bottom-section');
    if (bottom && !side.querySelector('.kx-isla-inst')) {
      var ins = document.createElement('a'); ins.href = '#'; ins.className = 'kx-isla-inst';
      ins.innerHTML = '<span>Instalar la app</span><span aria-hidden="true">→</span>';
      ins.addEventListener('click', function (e) { e.preventDefault(); close(); setTimeout(function () { try { window.KinetInstall && KinetInstall.prompt(); } catch (er) {} }, 200); });
      bottom.appendChild(ins);
    }

    // elegir una sección cierra el menú (la navegación sigue su curso normal)
    side.addEventListener('click', function (e) {
      if (!isOpen()) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (a && !a.classList.contains('kx-isla-inst')) close(true);
    });
    swipe();
    return true;
  }

  // la muesca sigue a la K aunque cambie el ancho de las mitades
  function notch() { if (island && kBtn) island.style.setProperty('--kxi-kx', (kBtn.offsetLeft + kBtn.offsetWidth / 2) + 'px'); }

  // teclado abierto (campo de texto con foco): la isla se aparta para no tapar lo que se escribe
  function isField(el) { return el && (el.tagName === 'TEXTAREA' || el.isContentEditable || (el.tagName === 'INPUT' && !/^(checkbox|radio|range|button|submit|reset|file|color|image)$/i.test(el.type || ''))); }
  document.addEventListener('focusin', function (e) { if (mq.matches && isField(e.target)) doc.classList.add('kx-kb'); });
  document.addEventListener('focusout', function () { setTimeout(function () { if (!isField(document.activeElement)) doc.classList.remove('kx-kb'); }, 60); });

  function stagger() {
    var els = [].slice.call(side.querySelectorAll('.brand-box, .kg-rolechip, .kg-switch, .sidebar-nav > *, .sidebar-bottom-section > *'));
    els.forEach(function (el, i) { el.classList.add('kxi-st'); el.style.setProperty('--i', Math.min(i, 16)); });
  }

  function open() {
    if (!mq.matches || !build() || isOpen()) return;
    lastFocus = document.activeElement;
    stagger();
    side.setAttribute('role', 'dialog'); side.setAttribute('aria-modal', 'true'); side.setAttribute('aria-label', 'Menú de KINET');
    side.scrollTop = 0;
    doc.classList.add('kx-isla-open');
    kBtn.setAttribute('aria-expanded', 'true');
    setTimeout(function () { var x = side.querySelector('.kx-isla-x'); if (x) try { x.focus({ preventScroll: true }); } catch (e) {} }, reduce() ? 0 : 120);
  }
  function close(silent) {
    if (!isOpen()) return;
    doc.classList.remove('kx-isla-open');
    if (kBtn) kBtn.setAttribute('aria-expanded', 'false');
    side.removeAttribute('role'); side.removeAttribute('aria-modal'); side.removeAttribute('aria-label');
    side.style.transform = '';
    if (!silent && lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
  }
  function toggle() { if (isOpen()) close(); else open(); }

  // deslizar a la izquierda cierra (el panel sigue al dedo)
  function swipe() {
    var x0 = 0, y0 = 0, dx = 0, drag = false, lock = false;
    side.addEventListener('touchstart', function (e) { if (!isOpen() || e.touches.length !== 1) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; drag = true; lock = false; }, { passive: true });
    side.addEventListener('touchmove', function (e) {
      if (!drag) return;
      var mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
      if (!lock) { if (Math.abs(mx) < 8 && Math.abs(my) < 8) return; lock = true; if (Math.abs(my) > Math.abs(mx) || mx > 0) { drag = false; return; } side.classList.add('kxi-drag'); }
      dx = Math.min(0, mx); side.style.transform = 'translate3d(' + dx + 'px,0,0)';
    }, { passive: true });
    function end() {
      if (!drag) return; drag = false; side.classList.remove('kxi-drag');
      if (dx < -70) close(); else side.style.transform = '';
    }
    side.addEventListener('touchend', end); side.addEventListener('touchcancel', end);
  }

  // foco dentro del menú y Esc
  document.addEventListener('keydown', function (e) {
    if (!isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    var f = [].slice.call(side.querySelectorAll('a[href], button:not([disabled])')).filter(function (el) { return el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  function sync() {
    if (mq.matches) { if (build()) doc.classList.add('kx-isla'); }
    else { close(true); doc.classList.remove('kx-isla'); }
  }

  // el botón «Menú» antiguo y cualquier otro script que abría el «Menú completo» abren ahora este menú
  var prevToggle = window.toggleMobileDrawer;
  window.toggleMobileDrawer = function () { if (mq.matches && document.querySelector('.os-sidebar')) toggle(); else if (typeof prevToggle === 'function') prevToggle.apply(this, arguments); };
  window.KinetIsla = { open: open, close: close, toggle: toggle };

  function init() { sync(); if (mq.addEventListener) mq.addEventListener('change', sync); else if (mq.addListener) mq.addListener(sync); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  // volver con «Atrás» desde la caché: menú cerrado
  window.addEventListener('pageshow', function (e) { if (e.persisted) close(true); });
})();
