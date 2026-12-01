/* KINET OS · barra común: desplegable «Producto», menú móvil y marcador deslizante. Sin dependencias. */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function boot() {
    var nav = $('header.top nav.top-nav'); if (!nav) return;
    /* marcador deslizante */
    var ind = document.createElement('i'); ind.className = 'ind'; nav.appendChild(ind);
    var links = $$('nav.top-nav>a,nav.top-nav .kn-b', document.querySelector('header.top')), on = $('nav.top-nav>a.on', document.querySelector('header.top'));
    function go(a) { if (!a) { ind.style.opacity = 0; return; } ind.style.opacity = 1; var d = a.closest('.kn-dd') || a; ind.style.width = d.offsetWidth + 'px'; ind.style.transform = 'translateX(' + d.offsetLeft + 'px)'; }
    go(on);
    links.forEach(function (a) { a.addEventListener('mouseenter', function () { go(a); }); });
    nav.addEventListener('mouseleave', function () { go(on); });
    addEventListener('resize', function () { go(on); });
    /* desplegable */
    var dd = $('.kn-dd', nav), btn = dd && $('.kn-b', dd), t = 0;
    function set(v) { if (!dd) return; dd.classList.toggle('open', v); btn.setAttribute('aria-expanded', v ? 'true' : 'false'); }
    if (dd) {
      dd.addEventListener('mouseenter', function () { clearTimeout(t); set(true); });
      dd.addEventListener('mouseleave', function () { clearTimeout(t); t = setTimeout(function () { set(false); }, 180); });
      btn.addEventListener('click', function (e) { e.preventDefault(); set(!dd.classList.contains('open')); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
      document.addEventListener('click', function (e) { if (!dd.contains(e.target)) set(false); });
      $$('a', dd).forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    }
    /* móvil */
    var bg = $('header.top .kn-burger'), m = $('header.top .kn-m');
    if (bg && m) {
      bg.addEventListener('click', function () { var o = !m.classList.contains('open'); m.classList.toggle('open', o); bg.setAttribute('aria-expanded', o ? 'true' : 'false'); });
      $$('a', m).forEach(function (a) { a.addEventListener('click', function () { m.classList.remove('open'); bg.setAttribute('aria-expanded', 'false'); }); });
    }
  }
  if (document.readyState !== 'loading') boot(); else document.addEventListener('DOMContentLoaded', boot);
  /* desplazamiento fluido hacia las secciones (menú, botones y enlaces #ancla de la misma página) */
  (function () {
    var raf = 0;
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } document.documentElement.classList.remove('kb-scrolling'); }
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { addEventListener(ev, stop, { passive: true }); });
    function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function go(y, dur) {
      stop(); var y0 = scrollY, d = y - y0;
      if (Math.abs(d) < 2) { scrollTo({ top: y, behavior: 'instant' }); return; } /* se anima aunque el sistema tenga «reducir animaciones»: es una acción pedida por la persona y el usuario quiere verla fluida */
      var t0 = null; document.documentElement.classList.add('kb-scrolling'); if (window.KHReveal) KHReveal(y + innerHeight);
      (function f(t) {
        if (t0 === null) t0 = t; var k = Math.min(1, (t - t0) / dur);
        scrollTo({ top: y0 + d * ease(k), left: 0, behavior: 'instant' });
        if (k < 1) raf = requestAnimationFrame(f); else { raf = 0; setTimeout(function () { if (!raf) document.documentElement.classList.remove('kb-scrolling'); }, 300); }
      })(performance.now());
    }
    function target(a) {
      var h = a.getAttribute('href') || ''; if (h.charAt(0) === '#' && h.length > 1) return h.slice(1);
      try { var u = new URL(a.href, location.href); if (u.origin === location.origin && u.hash.length > 1 && (u.pathname === location.pathname || (u.pathname === '/index.html' && location.pathname === '/') || (u.pathname === '/' && location.pathname === '/index.html'))) return decodeURIComponent(u.hash.slice(1)); } catch (e) {}
      return null;
    }
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]'); if (!a || a.target === '_blank') return;
      var id = target(a), el = id && document.getElementById(id);
      if (!el) {
        /* enlace a la propia página sin ancla (p. ej. el logo en la portada): sube arriba con la misma animación, sin recargar */
        var u2; try { u2 = new URL(a.href, location.href); } catch (x) { return; }
        var norm = function (p) { return p.replace(/index\.html$/, '').replace(/\/+$/, '') || '/'; };
        if (u2.origin === location.origin && !u2.hash && norm(u2.pathname) === norm(location.pathname) && u2.search === location.search) {
          e.preventDefault(); go(0, Math.max(800, Math.min(2800, 550 + scrollY * .42)));
          try { history.replaceState(null, '', location.pathname + location.search); } catch (er) {}
        }
        return;
      }
      e.preventDefault();
      var hd = document.querySelector('header.top'), off = (hd ? hd.offsetHeight : 0) + 8;
      var y = el.getBoundingClientRect().top + scrollY - off;
      y = Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight));
      go(y, Math.max(800, Math.min(2800, 550 + Math.abs(y - scrollY) * .42)));
      try { history.replaceState(null, '', '#' + id); } catch (er) {}
    });
  })();
})();

/* KINET OS · gama baja automática: en equipos con poca memoria o pocos núcleos, o con «ahorro de datos», se paran las
   animaciones decorativas infinitas (brillos, pulsos, órbitas de fondo) y se pone la clase kx-low en <html>.
   Si el hardware no lo dice (iPhone, por ejemplo), se mide la fluidez real 2 s después de cargar: si va a tirones, también
   se activa (solo durante esta visita). Las transiciones y animaciones cortas de la interfaz se mantienen. */
(function () {
  'use strict';
  if (window.KXLow) return;
  var H = document.documentElement, active = false;
  function calm(a) { try { var t = a.effect && a.effect.getTiming && a.effect.getTiming(); if (t && t.iterations === Infinity) a.cancel(); } catch (e) {} }
  function sweep() { try { if (document.getAnimations) document.getAnimations().forEach(calm); } catch (e) {} }
  function on() {
    if (active) return; active = true; H.classList.add('kx-low');
    sweep(); setTimeout(sweep, 1500);
    document.addEventListener('animationstart', function (e) { try { if (e.target && e.target.getAnimations) e.target.getAnimations().forEach(calm); } catch (x) {} }, true);
    try { document.dispatchEvent(new CustomEvent('kx-low')); } catch (e) {}
  }
  var hw = false;
  try {
    var n = navigator, c = n.connection || {};
    hw = (n.deviceMemory && n.deviceMemory <= 2) || (n.hardwareConcurrency && n.hardwareConcurrency <= 2) || c.saveData === true;
  } catch (e) {}
  var remembered = false; try { remembered = sessionStorage.getItem('kx_low') === '1'; } catch (e) {}
  window.KXLow = { hw: !!hw, isOn: function () { return active; }, on: on };
  if (hw || remembered) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', on); else on(); H.classList.add('kx-low'); return; }
  function measure() {
    if (document.hidden || active) return;
    var t0 = 0, last = 0, cnt = 0, slow = 0;
    function f(ts) {
      if (!t0) { t0 = last = ts; } else { var dt = ts - last; last = ts; if (dt < 250) { cnt++; if (dt > 42) slow++; } }
      if (ts - t0 < 2000) requestAnimationFrame(f);
      else if (cnt > 15 && slow / cnt > 0.5) { on(); try { sessionStorage.setItem('kx_low', '1'); } catch (e) {} }
    }
    requestAnimationFrame(f);
  }
  if (document.readyState === 'complete') setTimeout(measure, 800); else addEventListener('load', function () { setTimeout(measure, 800); });
})();
