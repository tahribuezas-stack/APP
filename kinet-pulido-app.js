/* KINET OS · pulido visual de la app (versión de prueba): sin emojis como iconos, sin «&» ni ™, títulos más claros */
(function () {
  'use strict';
  var EMO = /(?:[\u{1F300}-\u{1FAFF}☀-✔✖-➿⭐✅❌✨➕]️?(?:‍[\u{1F300}-\u{1FAFF}☀-➿]️?)*)\s?/gu;
  var MAP = [[/Vestuario\s*&(amp;)?\s*Control Diario/g, 'Vestuario'], [/Ficha & KINET Card 3D/g, 'KINET Card'], [/Descubrir tu KINET Card \(Auditoría IA ~1\.5 min\)/g, 'Descubrir mi KINET Card · 1,5 min'], [/\s&\s/g, ' y '], [/™/g, ''], [/️/g, '']];
  function clean(t) { var o = t.replace(EMO, ''); MAP.forEach(function (m) { o = o.replace(m[0], m[1]); }); return o; }
  function walk(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { var p = n.parentNode; return p && /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(p.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } }), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (x) { var c = clean(x.nodeValue); if (c !== x.nodeValue) x.nodeValue = c; });
  }
  /* barra inferior: iconos de línea propios en lugar de emojis */
  var SV = function (d) { return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var NAV = { 'mob-vestuario': SV('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'), 'mob-cuerpo-tecnico': SV('<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5M16 4.5a3 3 0 010 6M18 15c2 .6 3 2.2 3 5"/>'), 'mob-ficha-pro': SV('<rect x="5" y="3" width="14" height="18" rx="2.5"/><circle cx="12" cy="10" r="2.5"/><path d="M8.5 17c.6-1.8 1.9-2.7 3.5-2.7s2.9.9 3.5 2.7"/>'), 'mob-ojeador-live': SV('<circle cx="12" cy="12" r="2"/><path d="M8.5 15.5a5 5 0 010-7M15.5 8.5a5 5 0 010 7M5.6 18.4a9 9 0 010-12.8M18.4 5.6a9 9 0 010 12.8"/>') };
  function navIcons() {
    Object.keys(NAV).forEach(function (id) { var a = document.getElementById(id); if (a && a.firstElementChild && !a.firstElementChild.querySelector('svg')) a.firstElementChild.innerHTML = NAV[id]; });
    var m = document.querySelector('.mobile-bottom-nav button.m-nav-btn span'); if (m && !m.querySelector('svg')) m.innerHTML = SV('<path d="M4 7h16M4 12h16M4 17h16"/>');
  }
  function boot() {
    navIcons();
    document.title = clean(document.title);
    walk(document.body);
    /* lo que la app pinta después también se limpia (se acumula y se procesa una vez por fotograma) */
    var q = [], sched = false;
    function flush() { sched = false; var list = q; q = []; list.forEach(function (n) { if (!n.isConnected) return; if (n.nodeType === 1) walk(n); else if (n.nodeType === 3) { var c = clean(n.nodeValue); if (c !== n.nodeValue) n.nodeValue = c; } }); }
    new MutationObserver(function (ms) { ms.forEach(function (m) { if (m.type === 'characterData') q.push(m.target); else m.addedNodes.forEach(function (n) { q.push(n); }); }); if (!sched) { sched = true; requestAnimationFrame(flush); } }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState !== 'loading') boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
