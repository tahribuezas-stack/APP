/* KINET OS · pulido visual de la app: sin emojis como iconos, sin «&» ni ™, títulos más claros.
   Un emoji que hace de icono se cambia por un icono de línea; los que acompañan a un texto se quitan.
   No toca lo que escriben las personas (publicaciones, mensajes, chats, campos de texto). */
(function () {
  'use strict';
  var EMO = /(?:[\u{1F300}-\u{1FAFF}☀-✔✖-➿⭐✅❌✨➕]️?(?:‍[\u{1F300}-\u{1FAFF}☀-➿]️?)*)\s?/gu;
  var ONE = /^\s*((?:[\u{1F300}-\u{1FAFF}☀-✔✖-➿⭐✅❌✨➕]️?(?:‍[\u{1F300}-\u{1FAFF}☀-➿]️?)*))\s*$/u;
  var MAP = [[/Vestuario\s*&(amp;)?\s*Control Diario/g, 'Vestuario'], [/Ficha & KINET Card 3D/g, 'KINET Card'], [/Descubrir tu KINET Card \(Auditoría IA ~1\.5 min\)/g, 'Descubrir mi KINET Card · 1,5 min'], [/\s&\s/g, ' y '], [/™/g, ''], [/️/g, '']];
  /* contenido escrito por personas: publicaciones, mensajes, comentarios, chats */
  var UGC = /(post-card|post-body|post-text|post-content|caption|chat-messages|chat-msg|message|mensaje|msg-|-msg|bubble|burbuja|comment|coment|dm-thread|dm-msg|ugc|reply-text)/i;
  function ugc(n) { for (var e = n.nodeType === 1 ? n : n.parentNode; e && e !== document.body; e = e.parentNode) { if (e.isContentEditable || (e.hasAttribute && e.hasAttribute('data-ugc'))) return true; var c = (typeof e.className === 'string' ? e.className : '') + ' ' + (e.id || ''); if (UGC.test(c)) return true; } return false; }
  var SV = function (d, s) { return '<svg viewBox="0 0 24 24" width="' + (s || '1em') + '" height="' + (s || '1em') + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var IC = {
    '⚡': '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', '🧠': '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
    '🎬': '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>', '📹': '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>', '🎥': '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
    '💼': '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 12h18"/>', '👥': '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-5 6-5s6 1.7 6 5M16 4.5a3 3 0 010 6M18 15c2 .6 3 2.2 3 5"/>',
    '💬': '<path d="M21 12a8 8 0 01-11.5 7.2L4 21l1.8-5.5A8 8 0 1121 12z"/>', '🔥': '<path d="M12 22c4 0 7-3 7-7 0-3-2-5.5-3.5-7 0 2.5-1.5 4-3 4 0-3-1-6-4-8 .5 3-4 6-4 11 0 4 3 7 7.5 7z"/>',
    '📷': '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="3.5"/>', '📸': '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="3.5"/>',
    '🏆': '<path d="M8 4h8v5a4 4 0 01-8 0zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8 21h8M9 17h6"/>', '📊': '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', '📈': '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    '🎯': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>', '📄': '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>', '📋': '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>', '📑': '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
    '🔒': '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>', '📡': '<circle cx="12" cy="12" r="2"/><path d="M8.5 15.5a5 5 0 010-7M15.5 8.5a5 5 0 010 7M5.6 18.4a9 9 0 010-12.8M18.4 5.6a9 9 0 010 12.8"/>',
    '❤️': '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z"/>', '❤': '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z"/>', '🩺': '<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z"/><path d="M5 12h3l2-3 2 5 2-2h5"/>',
    '🍎': '<path d="M12 7c-1-3 1-5 3-5M7 8c-3 1-4 5-2 9s5 5 7 4c2 1 5 0 7-4s1-8-2-9c-2-.7-3.5.5-5 .5S9 7.3 7 8z"/>', '🥗': '<path d="M12 7c-1-3 1-5 3-5M7 8c-3 1-4 5-2 9s5 5 7 4c2 1 5 0 7-4s1-8-2-9c-2-.7-3.5.5-5 .5S9 7.3 7 8z"/>',
    '🏋️': '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>', '🏋': '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>', '💪': '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
    '⚽': '<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10z"/>', '🏀': '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6c3.2 3 3.2 10.8 0 12.8M18.4 5.6c-3.2 3-3.2 10.8 0 12.8"/>',
    '🎾': '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6c3 3 3 9.8 0 12.8M18.4 5.6c-3 3-3 9.8 0 12.8"/>', '🏃': '<circle cx="15" cy="4.5" r="1.9"/><path d="M12.2 8.6l3 1.8-1.6 3.7 3.3 2.2.4 4.2M12.2 8.6L9 12.4l-3.2.6M13.6 14.1l-3.2 3.2-3.6.7"/>',
    '🥊': '<path d="M8 10.5V7.5A4.5 4.5 0 0112.5 3h1A4.5 4.5 0 0118 7.5v4.2a5.3 5.3 0 01-5.3 5.3H10a2 2 0 01-2-2z"/><path d="M8 13.5H6.4a1.9 1.9 0 010-3.8H8M9.5 17v3.5h7V16"/>',
    '👁️': '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>', '👁': '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
    '⭐': '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', '🌟': '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    '🔍': '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', '🔎': '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', '📅': '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', '🗓️': '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    '🎮': '<rect x="2" y="7" width="20" height="10" rx="5"/><path d="M7 10v4M5 12h4M15 11h.01M18 13h.01"/>', '💎': '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20"/>',
    '🛠️': '<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z"/>', '🔧': '<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z"/>',
    '✅': '<path d="M5 12l5 5L20 7"/>', '✔️': '<path d="M5 12l5 5L20 7"/>', '⚠️': '<path d="M12 3L2 21h20z"/><path d="M12 10v5M12 18h.01"/>', '🔔': '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4"/>',
    '📍': '<path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>', '🌍': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
    '🚀': '<path d="M5 15c-1.5 1.5-2 4-2 6 2 0 4.5-.5 6-2M14 4c3-1 6-1 6-1s0 3-1 6l-7 7-4-4z"/><circle cx="15" cy="9" r="1.5"/>', '💡': '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0012 3z"/>',
    '🎨': '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1.2"/><circle cx="12" cy="7.5" r="1.2"/><circle cx="16" cy="10" r="1.2"/><path d="M12 21c-1.5 0-2-1-2-2s1-2 2-2h2a3 3 0 003-3"/>',
    '🧪': '<path d="M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3"/>', '🎙️': '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>', '🧾': '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    '💳': '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/>', '👤': '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.6 3-6 7-6s7 2.4 7 6"/>', '🤖': '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9 16h6"/>'
  };
  function clean(t) { var o = t.replace(EMO, ''); MAP.forEach(function (m) { o = o.replace(m[0], m[1]); }); return o; }
  function fix(x) {
    var v = x.nodeValue, m = v.match(ONE);
    if (m) { var k = m[1].replace(/️/g, ''), d = IC[m[1]] || IC[k] || IC[k + '️']; if (d && x.parentNode) { var sp = document.createElement('span'); sp.className = 'kx-ic'; sp.innerHTML = SV(d); x.parentNode.replaceChild(sp, x); return; } }
    var c = clean(v); if (c !== v) x.nodeValue = c;
  }
  function walk(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { var p = n.parentNode; return p && (/^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION)$/.test(p.nodeName) || ugc(n)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } }), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(fix);
  }
  /* barra inferior: un icono de línea para cada apartado, según su nombre */
  var NAVI = { vestuario: IC['⚡'], 'técnicos': IC['👥'], tecnicos: IC['👥'], ficha: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><circle cx="12" cy="10" r="2.5"/><path d="M8.5 17c.6-1.8 1.9-2.7 3.5-2.7s2.9.9 3.5 2.7"/>', ojeador: IC['📡'], pizarra: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>', 'menú': '<path d="M4 7h16M4 12h16M4 17h16"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', comunidad: IC['👥'], perfil: IC['👤'], inicio: '<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>' };
  function navIcons() {
    document.querySelectorAll('.mobile-bottom-nav a, .mobile-bottom-nav button').forEach(function (b) {
      var ic = b.firstElementChild; if (!ic || ic.querySelector('svg')) return; var lab = (b.textContent || '').replace(EMO, '').trim().toLowerCase().split(/\s+/).pop(), d = NAVI[lab];
      if (d && b.children.length > 1) ic.innerHTML = SV(d, 20);
    });
  }
  function boot() {
    navIcons();
    document.title = clean(document.title);
    walk(document.body);
    /* lo que la app pinta después también se limpia (se acumula y se procesa una vez por fotograma) */
    var q = [], sched = false;
    function flush() { sched = false; var list = q; q = []; list.forEach(function (n) { if (!n.isConnected || ugc(n)) return; if (n.nodeType === 1) walk(n); else if (n.nodeType === 3) { var p = n.parentNode; if (p && !/^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION)$/.test(p.nodeName)) fix(n); } }); navIcons(); }
    new MutationObserver(function (ms) { ms.forEach(function (m) { if (m.type === 'characterData') q.push(m.target); else m.addedNodes.forEach(function (n) { q.push(n); }); }); if (!sched) { sched = true; requestAnimationFrame(flush); } }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState !== 'loading') boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
