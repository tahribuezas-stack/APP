/* KINET OS · pulido visual (versión de prueba): hilo de galaxia con el scroll, la KINET Card que se forma y la barra de la app tras la portada */
(function () {
  'use strict';
  var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.kxGuest = function () { var go = function () { location.href = 'fase1.html?guest=true'; }; try { if (window.KinetBackend && KinetBackend.hasSavedGuestSession && KinetBackend.hasSavedGuestSession()) { location.href = KinetBackend.guestResumeUrl(); return; } } catch (e) {} try { if (window.KinetBackend && KinetBackend.resetAndStartCleanGuestSession) return KinetBackend.resetAndStartCleanGuestSession().then(go, go); } catch (e) {} go(); };
  function boot() {
    var root = document.documentElement, hero = document.getElementById('hero-section');
    /* hilo de galaxia */
    var th = null;
    if (!root.classList.contains('kx-low')) {
      th = document.createElement('div'); th.id = 'kx-thread'; th.setAttribute('aria-hidden', 'true'); th.innerHTML = '<i></i><i></i><i></i><b></b>'; document.body.insertBefore(th, document.body.firstChild);
    }
    var tk = false;
    function onScroll() {
      tk = false; var m = root.scrollHeight - innerHeight, p = m > 0 ? Math.min(1, Math.max(0, scrollY / m)) : 0;
      // con margen para que, al rozar el límite (o al cambiar la barra de Safari el alto de la pantalla), el aviso «KINET OS App» no aparezca y desaparezca sin parar
      var was = root.classList.contains('kx-past-hero'), b = hero ? hero.getBoundingClientRect().bottom : innerHeight * 1.35 - scrollY;
      // fluidez (P9): la variable --p solo la usa el hilo; ponerla en <html> obligaba a recalcular el estilo de toda la página en cada fotograma
      if (!rm && th) th.style.setProperty('--p', p.toFixed(4));
      var past = was ? b < innerHeight * .55 : b < innerHeight * .35; root.classList.toggle('kx-past-hero', past);
      // tras entrar la primera vez, su animación de entrada no se repite: luego solo aparece o se oculta con un fundido
      if (past && !was && !root.classList.contains('kx-banner-ok')) setTimeout(function () { root.classList.add('kx-banner-ok'); }, 700);
    }
    addEventListener('scroll', function () { if (!tk) { tk = true; requestAnimationFrame(onScroll); } }, { passive: true }); onScroll();
    /* la KINET Card se forma una vez, cuando su sección entra en pantalla */
    var card = document.getElementById('index-preview-card');
    if (card && !rm) {
      card.classList.add('kx-form'); var sh = document.createElement('i'); sh.className = 'kx-sheen'; card.appendChild(sh);
      card.querySelectorAll('.grid>div,#preview-playstyles span').forEach(function (e, i) { e.style.setProperty('--k', i); });
      var nums = [].slice.call(card.querySelectorAll('[id^="p-val-"]')), big = card.querySelector('.font-display.text-3xl');
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return; io.disconnect(); card.classList.add('kx-on');
          (big ? [big] : []).concat(nums).forEach(function (el, i) {
            var to = parseInt(el.textContent, 10); if (isNaN(to)) return; var t0 = performance.now() + 350 + i * 70;
            (function step(now) { var k = Math.min(1, Math.max(0, (now - t0) / 900)); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); })(performance.now());
          });
        });
      }, { threshold: .45 });
      io.observe(card);
    }
  }
  if (document.readyState !== 'loading') boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
/* Volver con «Atrás» (caché de ida y vuelta, sobre todo en iPhone): la página nunca debe quedar invisible */
addEventListener('pageshow', function (e) { if (!e.persisted) return; setTimeout(function () { try { var b = document.body, tr = b.style.transition; b.style.transition = 'none'; if (+getComputedStyle(b).opacity < .1 && b.style.opacity !== '1') b.style.opacity = '1'; void b.offsetWidth; b.style.transition = tr; var m = document.querySelector('.main-box.page-exit'); if (m) m.classList.remove('page-exit'); } catch (x) {} }, 0); });
