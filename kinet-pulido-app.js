/* KINET OS · pulido visual de la app: sin emojis como iconos, sin «&» ni ™, títulos más claros.
   Un emoji que hace de icono se cambia por un icono de línea; los que acompañan a un texto se quitan.
   No toca lo que escriben las personas (publicaciones, mensajes, chats, campos de texto). */
(function () {
  'use strict';
  var EMO = /(?:[\u{1F300}-\u{1FAFF}☀-✔✖-➿⭐✅❌✨➕\u25B6\u25C0\u23E9-\u23FA\u2B05-\u2B07]️?(?:‍[\u{1F300}-\u{1FAFF}☀-➿]️?)*)\s?/gu;
  var ONE = /^\s*((?:[\u{1F300}-\u{1FAFF}☀-✔✖-➿⭐✅❌✨➕\u25B6\u25C0\u23E9-\u23FA\u2B05-\u2B07]️?(?:‍[\u{1F300}-\u{1FAFF}☀-➿]️?)*))\s*$/u;
  var MAP = [[/Vestuario\s*&(amp;)?\s*Control Diario/g, 'Vestuario'], [/Ficha & KINET Card 3D/g, 'KINET Card'], [/Descubrir tu KINET Card \(Auditoría IA ~1\.5 min\)/g, 'Descubrir mi KINET Card · 1,5 min'], [/AI PRECISION\s*\/\/\s*/g, ''], [/([A-ZÁÉÍÓÚÑ0-9]{2,})\s&\s([A-ZÁÉÍÓÚÑ]{2,})/g, '$1 Y $2'], [/\s&\s/g, ' y '], [/™/g, ''], [/️/g, '']];
  /* contenido escrito por personas: publicaciones, mensajes, comentarios, chats */
  var UGC = /(post-card|post-body|post-text|post-content|caption|chat-messages|chat-msg|message|mensaje|msg-|-msg|bubble|burbuja|comment|coment|dm-thread|dm-msg|ugc|reply-text)/i;
  /* Publicaciones y mensajes de los usuarios no se tocan; dentro de ellos, la interfaz sí (botones, etiquetas, insignias y rótulos cortos en mayúsculas). */
  var CHROME = /(^|[\s_-])(tag|badge|pill|chip|btn)([\s_-]|$)/i;
  function ugc(n) {
    var chrome = false;
    if (n.nodeType === 3) { var tx = n.nodeValue.replace(EMO, '').trim(); if (tx.length >= 3 && tx.length <= 40 && !/[a-zà-ÿ]/.test(tx) && /[A-ZÁÉÍÓÚÑ]{3}/.test(tx)) chrome = true; }
    for (var e = n.nodeType === 1 ? n : n.parentNode; e && e !== document.body; e = e.parentNode) {
      if (e.isContentEditable || (e.hasAttribute && e.hasAttribute('data-ugc'))) return true;
      var c = (typeof e.className === 'string' ? e.className : '') + ' ' + (e.id || '');
      if (!chrome && (e.tagName === 'BUTTON' || CHROME.test(typeof e.className === 'string' ? e.className : ''))) chrome = true;
      if (UGC.test(c)) return !chrome;
    }
    return false;
  }
  function enCaja(n) { for (var e = n.parentNode; e && e !== document.body; e = e.parentNode) { if (UGC.test((typeof e.className === 'string' ? e.className : '') + ' ' + (e.id || ''))) return true; } return false; }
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

  /* iconos que faltaban (menú, analizadores y botones de herramientas) */
  var IC2 = {
    '⚔': '<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 17.5L21 6V3h-3L6.5 14.5M11 19l-6-6M8 16l-4 4M5 21l-2-2"/>',
    '⚙': '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 010-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 014 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    '✓': '<path d="M5 12l5 5L20 7"/>', '✔': '<path d="M5 12l5 5L20 7"/>',
    '🎴': '<rect x="5" y="3" width="14" height="18" rx="2.5"/><circle cx="12" cy="10" r="2.5"/><path d="M8.5 17c.6-1.8 1.9-2.7 3.5-2.7s2.9.9 3.5 2.7"/>',
    '🏟': '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
    '✏': '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>', '📝': '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    '🛡': '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/>', '🗑': '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    '🌐': '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
    '📐': '<path d="M4 20V4l16 16z"/><path d="M8 16h3v-3"/>', '📏': '<rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M7 8v3M11 8v4M15 8v3M19 8v4"/>',
    '💾': '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>', '✋': '<path d="M8 13V5.5a1.5 1.5 0 013 0V11M11 10V4a1.5 1.5 0 013 0v6M14 10V5.5a1.5 1.5 0 013 0V14a7 7 0 01-7 7c-2.5 0-4-1-5.5-3L3 15a1.5 1.5 0 012.3-2L8 15.5"/>',
    '🏅': '<circle cx="12" cy="15" r="6"/><path d="M8 3l4 6 4-6M12 12.5l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z"/>',
    '🔄': '<path d="M20 11a8 8 0 00-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0014.3 4.9L20 16M20 20v-4h-4"/>', '🔁': '<path d="M20 11a8 8 0 00-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0014.3 4.9L20 16M20 20v-4h-4"/>',
    '★': '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    '🎵': '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>', '🎶': '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    '🧹': '<path d="M20 4L10 14M7 13l4 4-3 4H3l1-5z"/>', '🧰': '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3M3 13h18"/>',
    '📚': '<path d="M4 19V5a2 2 0 012-2h13v16H6a2 2 0 00-2 2 2 2 0 002 2h13"/>', '📖': '<path d="M4 19V5a2 2 0 012-2h13v16H6a2 2 0 00-2 2 2 2 0 002 2h13"/>',
    '🔗': '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
    '🔓': '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 017.7-1.5"/>', '📥': '<path d="M12 3v12M7 10l5 5 5-5M4 17v3h16v-3"/>',
    '➕': '<path d="M12 5v14M5 12h14"/>', '✖': '<path d="M6 6l12 12M18 6L6 18"/>', '❌': '<path d="M6 6l12 12M18 6L6 18"/>',
    '🔋': '<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 11v2M6 10v4M9 10v4"/>', '❓': '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 014.9.8c0 1.7-2.4 2.2-2.4 3.7M12 17h.01"/>',
    '☁': '<path d="M7 18h10a4 4 0 000-8 6 6 0 00-11.5 1.5A3.3 3.3 0 007 18z"/>', '⛔': '<circle cx="12" cy="12" r="9"/><path d="M7 12h10"/>', '🚫': '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    '🩹': '<rect x="2.5" y="8" width="19" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M10 12h.01M14 12h.01M12 10h.01M12 14h.01"/>',
    '🖼': '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>', '📌': '<path d="M9 3h6l-1 6 4 3H6l4-3zM12 12v9"/>',
    '🔬': '<path d="M6 21h12M9 17h6M12 17v-3M10 4l4 0M11 4v6a3 3 0 006 3"/>', '📜': '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
    '🔑': '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l2 2M15 8l2 2"/>', '⛶': '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    '🔕': '<path d="M6 16V11a6 6 0 019.7-4.7M18 11v5l2 2H4M10 21h4M3 3l18 18"/>', '🤝': '<path d="M3 12l4-4 4 2 3-3 4 1 3 4-6 6-3-2-3 2z"/>',
    '🚩': '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', '📢': '<path d="M3 10v4h3l6 4V6L6 10zM16 8a5 5 0 010 8M19 5a9 9 0 010 14"/>', '📣': '<path d="M3 10v4h3l6 4V6L6 10zM16 8a5 5 0 010 8M19 5a9 9 0 010 14"/>',
    '🔀': '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>', '📂': '<path d="M3 6a2 2 0 012-2h4l2 2h8a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>', '🗂': '<path d="M3 6a2 2 0 012-2h4l2 2h8a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
    '🏠': '<path d="M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>', '☰': '<path d="M4 7h16M4 12h16M4 17h16"/>', '🕒': '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', '⏱': '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
    '🎞': '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>', '🗣': '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 6a4 4 0 010 5M20 4a7 7 0 010 9"/>',
    '⚖': '<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 7a3 3 0 006 0zM19 7l-3 7a3 3 0 006 0z"/>', '🎚': '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    '🧮': '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
    '👔': '<path d="M8 3h8l-2 4 2 11-4 3-4-3 2-11z"/>', '🧑': '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.6 3-6 7-6s7 2.4 7 6"/>',
    '🪑': '<path d="M7 3v9h10V3M5 12h14M7 12v9M17 12v9"/>', '📲': '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>', '📱': '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
    '💥': '<path d="M12 2l2 6 6-2-3 5 5 3-6 1 1 6-5-4-5 4 1-6-6-1 5-3-3-5 6 2z"/>', '🌪': '<path d="M3 5h18M5 9h14M8 13h10M10 17h6M12 21h2"/>',
    '🧘': '<circle cx="12" cy="5" r="2"/><path d="M12 8v5M6 11l6 2 6-2M4 19l8-3 8 3"/>', '🤸': '<circle cx="12" cy="5" r="2"/><path d="M12 8v5M6 11l6 2 6-2M4 19l8-3 8 3"/>',
    '🦶': '<path d="M9 21c-3 0-4-3-3-7l1-6c.5-3 4-3 4.5 0l.5 6c.3 3 2 3.5 2 5s-2 2-5 2z"/>', '👟': '<path d="M2 17h20v2H2zM3 17l1-8 5 2 3 3 6 1c2 .4 4 1 4 2"/>',
    '🧤': '<path d="M8 21v-5l-3-4V6a1.5 1.5 0 013 0v4M8 6V4a1.5 1.5 0 013 0v6M11 5a1.5 1.5 0 013 0v5M14 6a1.5 1.5 0 013 0v7l-2 3v5"/>',
    '🤼': '<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10z"/>', '🥋': '<path d="M7 3l5 5 5-5M4 8l3-5h10l3 5v13H4zM4 13h16"/>',
    '🏊': '<path d="M2 18c2 0 2-1.5 4-1.5S8 18 10 18s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M8 13l4-6 4 3M15 6a2 2 0 100-.01"/>', '🚴': '<circle cx="6" cy="17" r="3.5"/><circle cx="18" cy="17" r="3.5"/><path d="M6 17l4-7h5l3 7M10 10l2-4h3"/>',
    '🏐': '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 00-2 9M12 12l7.5 4.5M12 12l-7.5 4.5"/>', '🏑': '<path d="M14 3l-5 15a2 2 0 01-3.8-1.2"/><circle cx="17" cy="18" r="2"/>', '🤾': '<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10z"/>',
    '🏔': '<path d="M3 20l6-11 4 6 3-4 5 9z"/>', '🍌': '<path d="M5 13c3 6 11 7 15-1-4 3-10 2-12-4z"/>', '🙈': '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><path d="M3 3l18 18"/>',
    '😮': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="15" r="2"/><path d="M9 9h.01M15 9h.01"/>', '🪫': '<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 11v2"/>'
  };
  for (var k2 in IC2) IC[k2] = IC2[k2];
  /* reproducción, tiempo y flechas (Pizarra, Estrategias, Comunidad) */
  var IC3 = { '▶': '<path d="M7 4l13 8-13 8z"/>', '◀': '<path d="M17 4L4 12l13 8z"/>', '⏩': '<path d="M3 5l9 7-9 7zM12 5l9 7-9 7z"/>', '⏪': '<path d="M21 5l-9 7 9 7zM12 5l-9 7 9 7z"/>',
    '⏹': '<rect x="6" y="6" width="12" height="12" rx="1.5"/>', '⏸': '<path d="M8 5v14M16 5v14"/>', '⏯': '<path d="M4 5l9 7-9 7zM16 5v14M20 5v14"/>',
    '⏱': '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M10 2h4M12 2v3"/>', '⏳': '<path d="M6 3h12M6 21h12M7 3c0 5 10 6 10 9s-10 4-10 9M17 3c0 5-10 6-10 9s10 4 10 9"/>',
    '⏲': '<circle cx="12" cy="13" r="8"/><path d="M12 13l3-3M12 5V3"/>', '⬆': '<path d="M12 20V5M5 12l7-7 7 7"/>', '⬇': '<path d="M12 4v15M5 12l7 7 7-7"/>', '⬅': '<path d="M20 12H5M12 5l-7 7 7 7"/>' };
  for (var k3 in IC3) if (!IC[k3]) IC[k3] = IC3[k3];
  /* puntos de color (estado): se quedan como un punto del mismo color */
  var DOT = { '🔴': '#F43F5E', '🟢': '#00FF88', '🟠': '#FB923C', '🔵': '#38BDF8', '🟡': '#FACC15', '🟣': '#A78BFA', '⚪': '#E5E7EB', '⚫': '#64748B' };
  function clean(t) { var o = t.replace(/▶️?/g, '▸').replace(/◀️?/g, '◂').replace(EMO, ''); MAP.forEach(function (m) { o = o.replace(m[0], m[1]); }); return o; }
  function fix(x) {
    var v = x.nodeValue;
    if (/[✓✔]/.test(v) && enCaja(x)) {   // dentro de una publicación, la marca de verificado y «✓ Siguiendo» se quedan
      var o = clean(v.replace(/✓/g, '\uE001').replace(/✔/g, '\uE002')).replace(/\uE001/g, '✓').replace(/\uE002/g, '✔');
      if (o !== v) x.nodeValue = o; return;
    }
    var m = v.match(ONE);
    if (m) {
      var k = m[1].replace(/️/g, ''), b = Array.from(k)[0], d = IC[m[1]] || IC[k] || IC[k + '️'] || IC[b] || IC[b + '️'];
      if (DOT[b] && x.parentNode) { var dt = document.createElement('span'); dt.className = 'kx-dot'; dt.style.background = DOT[b]; x.parentNode.replaceChild(dt, x); return; }
      if (d && x.parentNode) { var sp = document.createElement('span'); sp.className = 'kx-ic'; sp.innerHTML = SV(d); x.parentNode.replaceChild(sp, x); return; }
    }
    var c = clean(v); if (c !== v) x.nodeValue = c;
  }
  function walk(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { var p = n.parentNode; return p && (/^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION)$/.test(p.nodeName) || ugc(n)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } }), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(fix);
    /* opciones de los desplegables (solo el texto: sin iconos dentro) y textos de ayuda de los campos */
    if (root.querySelectorAll) {
      root.querySelectorAll('option[value]').forEach(function (o) { var t = o.textContent, c = clean(t).replace(/[▸◂]\s?/g, '').trim(); if (c && c !== t.trim()) o.textContent = c; });
      root.querySelectorAll('[placeholder]').forEach(function (el) { if (ugc(el)) return; var t = el.getAttribute('placeholder'), c = clean(t).trim(); if (c && c !== t) el.setAttribute('placeholder', c); });
    }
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
    document.documentElement.classList.add('kx-ok');
    /* lo que la app pinta después también se limpia (se acumula y se procesa una vez por fotograma) */
    var q = [], sched = false;
    function flush() { sched = false; var list = q; q = []; list.forEach(function (n) { if (!n.isConnected) return; if (n.nodeType === 1) { walk(n); return; } if (ugc(n)) return; else if (n.nodeType === 3) { var p = n.parentNode; if (p && !/^(SCRIPT|STYLE|TEXTAREA|INPUT|OPTION)$/.test(p.nodeName)) fix(n); } }); navIcons(); }
    new MutationObserver(function (ms) { ms.forEach(function (m) { if (m.type === 'characterData') q.push(m.target); else m.addedNodes.forEach(function (n) { q.push(n); }); }); if (!sched) { sched = true; requestAnimationFrame(flush); setTimeout(function () { if (sched) flush(); }, 120); } }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  function safe() { try { boot(); } catch (e) { document.documentElement.classList.add('kx-ok'); } }
  /* P15 · Selector de vídeos fiable en el iPhone:
     - los campos de archivo ocultos pasan a estar fuera de la pantalla (no display:none), que Safari de iOS trata peor;
     - al abrir el selector se vacía el valor, así elegir el mismo vídeo otra vez también dispara «change»;
     - los campos de vídeo aceptan también MOV y MP4 de forma explícita;
     - kinetIsVideoFile() reconoce los vídeos que el iPhone entrega sin tipo (solo por la extensión). */
  window.kinetIsVideoFile = function (f) { if (!f) return false; if (f.type && f.type.indexOf('video/') === 0) return true; return !f.type && /\.(mov|mp4|m4v|3gp|webm|avi|mkv|hevc)$/i.test(f.name || ''); };
  function fixFileInputs(root) {
    try {
      (root || document).querySelectorAll('input[type="file"]').forEach(function (inp) {
        if (inp.__kxFile) return; inp.__kxFile = 1;
        if (inp.style.display === 'none') { inp.style.display = ''; inp.style.cssText += ';position:fixed!important;left:-10000px!important;top:0!important;width:1px!important;height:1px!important;opacity:0!important;pointer-events:none!important;'; inp.setAttribute('tabindex', '-1'); inp.setAttribute('aria-hidden', 'true'); }
        var acc = inp.getAttribute('accept') || '';
        if (/video\/\*/.test(acc) && !/quicktime/.test(acc)) inp.setAttribute('accept', acc + ',video/mp4,video/quicktime,.mov,.mp4,.m4v');
      });
    } catch (e) {}
  }
  document.addEventListener('click', function (e) { var t = e.target; if (t && t.tagName === 'INPUT' && t.type === 'file') { try { t.value = ''; } catch (x) {} } }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { fixFileInputs(); }); else fixFileInputs();
  try { new MutationObserver(function () { fixFileInputs(); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
  /* Volver con «Atrás» (caché de ida y vuelta, sobre todo en iPhone): la página nunca debe quedar invisible */
  addEventListener('pageshow', function (e) { if (!e.persisted) return; try { document.documentElement.classList.add('kx-ok'); var bb = document.body, tr = bb.style.transition; bb.style.transition = 'none'; if (+getComputedStyle(bb).opacity < .1) bb.style.opacity = '1'; void bb.offsetWidth; bb.style.transition = tr; } catch (x) {} });
  if (document.readyState !== 'loading') safe(); else document.addEventListener('DOMContentLoaded', safe);
})();
/* KINET OS · luz recortada en pantallas táctiles.
   Las luces que siguen al ratón (gradiente en var(--mouse-x)) y los halos que aparecen al pasar por encima (:hover con drop-shadow)
   se quedan «pegados» en el móvil tras tocar: un brillo cortado por el borde de la caja. En táctil se apagan; con ratón no cambia nada. */
(function () {
  'use strict';
  if (!window.matchMedia || !matchMedia('(hover: none) and (pointer: coarse)').matches) return;
  var hechas = 0;
  function scan() {
    var luz = [], halo = [];
    function walk(rules) {
      for (var i = 0; i < rules.length; i++) {
        var r = rules[i];
        if (r.cssRules && !r.selectorText) { try { walk(r.cssRules); } catch (e) {} continue; }
        if (!r.selectorText || !r.style) continue;
        var bg = (r.style.backgroundImage || '') + (r.style.background || '');
        if (bg.indexOf('mouse-x') > -1) {   // solo las capas de luz (::before / ::after); nunca la caja entera
          r.selectorText.split(',').forEach(function (x) { if (/::?(before|after)/.test(x)) luz.push(x.trim()); });
        }
        else if (r.selectorText.indexOf(':hover') > -1 && /drop-shadow/.test(r.style.filter || '')) halo.push(r.selectorText);
      }
    }
    for (var s = 0; s < document.styleSheets.length; s++) {
      var sh = document.styleSheets[s];
      if (sh.ownerNode && sh.ownerNode.id === 'kx-luz-tactil') continue;
      try { walk(sh.cssRules); } catch (e) {}   // hojas de otros dominios: no se pueden leer
    }
    if (luz.length + halo.length === hechas) return;
    hechas = luz.length + halo.length;
    var css = (luz.length ? luz.join(',') + '{opacity:0!important;background-image:none!important}' : '') +
              (halo.length ? halo.join(',') + '{filter:none!important}' : '');
    var st = document.getElementById('kx-luz-tactil');
    if (!st) { st = document.createElement('style'); st.id = 'kx-luz-tactil'; document.head.appendChild(st); }
    st.textContent = css;
  }
  function go() { try { scan(); } catch (e) {} setTimeout(function () { try { scan(); } catch (e) {} }, 1500); }
  if (document.readyState !== 'loading') go(); else document.addEventListener('DOMContentLoaded', go);
  window.addEventListener('load', function () { try { scan(); } catch (e) {} });
})();
/* KINET OS · tiras que se desplazan en horizontal (pestañas, insignias, filtros).
   Un contenedor con scroll horizontal recorta también por arriba y por abajo: el halo del botón activo y su borde superior salían cortados.
   Se le da aire arriba y abajo por dentro y se compensa por fuera con margen negativo: nada cambia de sitio, solo deja de cortarse la luz. */
(function () {
  'use strict';
  var AIRE = 10;
  function scan() {
    if (window.innerWidth > 960) return;
    var all = document.querySelectorAll('body *');
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      if (el.__kxAire) continue;
      var cs = getComputedStyle(el);
      if (cs.overflowX !== 'auto' && cs.overflowX !== 'scroll') continue;
      if (el.clientHeight > 140 || el.clientHeight === 0 || cs.position === 'fixed') continue;   // solo tiras, no zonas de contenido
      el.__kxAire = 1;
      // si la tira tiene fondo propio, crecer se vería: se deja como está
      if (cs.backgroundImage !== 'none' || !/rgba\(.*,\s*0\)|transparent/.test(cs.backgroundColor)) continue;
      ['Top', 'Bottom'].forEach(function (lado) {
        if (parseFloat(cs['border' + lado + 'Width'])) return;   // con borde en ese lado, el borde se movería: ese lado no se toca
        el.style.setProperty('padding-' + lado.toLowerCase(), (parseFloat(cs['padding' + lado]) + AIRE) + 'px', 'important');
        el.style.setProperty('margin-' + lado.toLowerCase(), (parseFloat(cs['margin' + lado]) - AIRE) + 'px', 'important');
      });
      // también a la izquierda (el halo del primer botón se cortaba, p. ej. «Guardar cambios» y la pestaña activa del Despacho).
      // A la derecha no: la tira se vería más larga que antes en reposo.
      if (parseFloat(cs.borderLeftWidth)) continue;
      ['Left'].forEach(function (lado) {
        el.style.setProperty('padding-' + lado.toLowerCase(), (parseFloat(cs['padding' + lado]) + AIRE) + 'px', 'important');
        el.style.setProperty('margin-' + lado.toLowerCase(), (parseFloat(cs['margin' + lado]) - AIRE) + 'px', 'important');
      });
      // una línea de separación arriba o abajo crecería con la tira: se dibuja igual, pero solo en el ancho de antes
      var capas = [];
      ['Top', 'Bottom'].forEach(function (lado) {
        var bw = parseFloat(cs['border' + lado + 'Width']);
        if (!bw || cs['border' + lado + 'Style'] === 'none') return;
        var col = cs['border' + lado + 'Color'];
        el.style.setProperty('border-' + lado.toLowerCase() + '-color', 'transparent', 'important');
        capas.push({ img: 'linear-gradient(' + col + ',' + col + ')', pos: AIRE + 'px ' + (lado === 'Top' ? '0' : '100%'), size: 'calc(100% - ' + AIRE + 'px) ' + bw + 'px' });
      });
      if (capas.length) {
        el.style.setProperty('background-image', capas.map(function (c) { return c.img; }).join(','), 'important');
        el.style.setProperty('background-position', capas.map(function (c) { return c.pos; }).join(','), 'important');
        el.style.setProperty('background-size', capas.map(function (c) { return c.size; }).join(','), 'important');
        el.style.setProperty('background-repeat', 'no-repeat', 'important');
        el.style.setProperty('background-origin', 'border-box', 'important');
        el.style.setProperty('background-clip', 'border-box', 'important');
      }
    }
  }
  function go() { try { scan(); } catch (e) {} [1200, 3500].forEach(function (t) { setTimeout(function () { try { scan(); } catch (e) {} }, t); }); }
  if (document.readyState !== 'loading') go(); else document.addEventListener('DOMContentLoaded', go);
})();
/* KINET OS · nombre del deporte con sus tildes en la barra («FUTBOL» → «FÚTBOL», «PADEL» → «PÁDEL»):
   algunas cuentas guardan el deporte sin tilde y la barra lo pasa a mayúsculas tal cual. */
(function () {
  'use strict';
  var FIX = [[/\bFUTBOL\b/g, 'FÚTBOL'], [/\bPADEL\b/g, 'PÁDEL']];
  function fix(el) {
    var t = el.textContent, n = t;
    FIX.forEach(function (f) { n = n.replace(f[0], f[1]); });
    if (n !== t) el.textContent = n;
  }
  function go() {
    var el = document.getElementById('topbar-sport-tag');
    if (!el) return;
    fix(el);
    new MutationObserver(function () { fix(el); }).observe(el, { childList: true, characterData: true, subtree: true });
  }
  if (document.readyState !== 'loading') go(); else document.addEventListener('DOMContentLoaded', go);
})();
/* KINET OS · chats con IA: al llegar un mensaje (sobre todo una respuesta larga), la vista se queda abajo del todo.
   La página ya baja al final al pintar el mensaje, pero después el contenido sigue cambiando de alto (animación de entrada,
   anuncio, imágenes, teclado del móvil que se cierra) y en el iPhone la vista se quedaba a medias. Durante ~2 s tras cada
   mensaje nuevo se vuelve a bajar si hace falta. Si la persona toca o mueve la rueda dentro del chat, se respeta su posición;
   si estaba leyendo más arriba (lejos del final), no se la mueve. Un desplazamiento suave en marcha no se interrumpe. */
(function () {
  'use strict';
  var SEL = '#chat-messages-box, #studio-ai-chat-feed, #chat-messages-container, #coach-chat-messages-container, #scout-chat-messages-container, #ai-quick-chat-box, #kcb-body';
  var NEAR = 160, HOLD = 2200;
  function gap(b) { return b.scrollHeight - b.clientHeight - b.scrollTop; }
  function wire(b) {
    if (b.__kxStick) return;
    var st = b.__kxStick = { until: 0, raf: 0, last: -1, still: 0, near: true };
    function tick() {
      st.raf = 0;
      if (Date.now() > st.until) return;
      var t = b.scrollTop;
      if (t === st.last) st.still++; else st.still = 0;   // si algo la está moviendo (scroll suave), se espera a que pare
      if (st.still >= 3 && gap(b) > 1) { b.scrollTop = b.scrollHeight; st.still = 0; }
      st.last = b.scrollTop;
      st.raf = requestAnimationFrame(tick);
    }
    function pin(ms) { st.until = Math.max(st.until, Date.now() + ms); if (!st.raf) { st.last = -1; st.still = 0; st.raf = requestAnimationFrame(tick); } }
    function stop() { st.until = 0; }
    ['touchstart', 'wheel'].forEach(function (e) { b.addEventListener(e, stop, { passive: true }); });
    b.addEventListener('scroll', function () { st.near = gap(b) <= NEAR; }, { passive: true });
    new MutationObserver(function () { if (gap(b) <= NEAR) { st.near = true; pin(HOLD); } }).observe(b, { childList: true });
    b.addEventListener('load', function () { if (st.near) pin(600); }, true);           // imágenes que cargan después
    if (window.ResizeObserver) new ResizeObserver(function () { if (st.near) pin(600); }).observe(b);   // teclado que se abre o se cierra
  }
  function scan() { try { var l = document.querySelectorAll(SEL); for (var i = 0; i < l.length; i++) wire(l[i]); } catch (e) {} }
  window.kinetChatStick = function (b) { if (b) { wire(b); b.scrollTop = b.scrollHeight; } };
  function go() {
    scan(); [1200, 3500].forEach(function (t) { setTimeout(scan, t); });
    document.addEventListener('click', function () { setTimeout(scan, 300); }, true);   // chats que se crean al abrirlos (bot de Comunidad)
  }
  if (document.readyState !== 'loading') go(); else document.addEventListener('DOMContentLoaded', go);
})();
/* KINET OS · cuadros de opciones del mismo tipo con el mismo alto en el móvil.
   En una columna, cada cuadro medía lo que su texto: una lista de opciones con alturas distintas.
   Se igualan al más alto del grupo (hermanos con la misma clase, mismo ancho, que se pueden tocar y de menos de 220 px). Solo ≤640 px. */
(function () {
  'use strict';
  var ESTADO = /^(active|selected|sel|on|is-.*|ring.*|border-.*|bg-.*|text-.*|opacity.*|shadow.*|scale.*|kx-.*)$/;
  var marcados = [];
  function clave(el) { return el.tagName + '|' + [].filter.call(el.classList, function (c) { return !ESTADO.test(c); }).sort().join('.'); }
  function tocable(el) { return el.tagName === 'BUTTON' || el.tagName === 'LABEL' || el.tagName === 'A' || getComputedStyle(el).cursor === 'pointer'; }
  function scan() {
    if (window.innerWidth > 640) return;
    marcados.forEach(function (el) { el.style.minHeight = ''; });
    marcados = [];
    var padres = document.querySelectorAll('body *');
    for (var i = 0; i < padres.length; i++) {
      var p = padres[i], hijos = p.children;
      if (hijos.length < 2 || hijos.length > 16) continue;
      var grupos = {};
      for (var j = 0; j < hijos.length; j++) {
        var h = hijos[j]; if (!/^(BUTTON|A|DIV|LABEL|LI)$/.test(h.tagName)) continue;
        var k = clave(h); if (k.slice(-1) === '|') continue;
        (grupos[k] = grupos[k] || []).push(h);
      }
      for (var g in grupos) {
        var els = grupos[g]; if (els.length < 2) continue;
        var rs = els.map(function (e) { return e.getBoundingClientRect(); });
        if (rs.some(function (r) { return r.height < 24 || r.height > 220; })) continue;
        var w0 = rs[0].width; if (rs.some(function (r) { return Math.abs(r.width - w0) > 2; })) continue;
        if (!els.every(tocable)) continue;
        var hs = rs.map(function (r) { return r.height; }), max = Math.max.apply(null, hs), min = Math.min.apply(null, hs);
        if (max - min <= 4 || max > min * 1.6) continue;
        els.forEach(function (e) { e.style.minHeight = max + 'px'; marcados.push(e); });
      }
    }
  }
  var t; function luego(ms) { clearTimeout(t); t = setTimeout(function () { try { scan(); } catch (e) {} }, ms); }
  function go() { luego(400); setTimeout(function () { luego(0); }, 1800); document.addEventListener('click', function () { luego(350); }, true); }
  if (document.readyState !== 'loading') go(); else document.addEventListener('DOMContentLoaded', go);
})();

/* ===== Ventana de aviso KINET (D10/D12): sustituye a los avisos del navegador (alert).
   window.kinetAviso(titulo, texto, { tag: 'KINET CARD', tipo: 'error' | 'info' | 'ok', boton: 'Entendido' }) ===== */
(function () {
  'use strict';
  if (window.kinetAviso) return;
  var CSS = '' +
    '.kxa-ov{position:fixed;inset:0;z-index:100050;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(2,4,8,.66);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);opacity:0;pointer-events:none;transition:opacity .22s ease}' +
    '.kxa-ov.on{opacity:1;pointer-events:auto}' +
    '.kxa-box{--a:var(--role-color,#00FF88);--ar:var(--role-rgb,0,255,136);position:relative;width:100%;max-width:420px;box-sizing:border-box;padding:18px 18px 16px;border-radius:18px;background:linear-gradient(160deg,rgba(14,19,30,.97),rgba(6,9,15,.98));border:1px solid rgba(var(--ar),.42);box-shadow:0 24px 60px rgba(0,0,0,.75),0 0 0 1px rgba(255,255,255,.03) inset,0 0 34px rgba(var(--ar),.14);color:#E2E8F0;font-family:Inter,system-ui,sans-serif;transform:translateY(10px) scale(.98);transition:transform .28s cubic-bezier(.16,1,.3,1)}' +
    '.kxa-ov.on .kxa-box{transform:none}' +
    '.kxa-box.err{--a:#F87171;--ar:248,113,113}' +
    '.kxa-box::before{content:"";position:absolute;left:18px;right:18px;top:0;height:1px;background:linear-gradient(90deg,transparent,var(--a),transparent);opacity:.8}' +
    '.kxa-head{display:flex;align-items:flex-start;gap:12px;margin-bottom:14px}' +
    '.kxa-ico{flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;color:var(--a);background:rgba(var(--ar),.10);border:1px solid rgba(var(--ar),.38);box-shadow:0 0 16px rgba(var(--ar),.18)}' +
    '.kxa-ico svg{width:19px;height:19px}' +
    '.kxa-tag{display:block;font-family:"JetBrains Mono",ui-monospace,monospace;font-size:.6rem;letter-spacing:.12em;color:var(--a);text-transform:uppercase}' +
    '.kxa-t{margin:3px 0 0;font-family:Orbitron,Inter,sans-serif;font-size:.92rem;font-weight:900;letter-spacing:.02em;line-height:1.3;color:#fff}' +
    '.kxa-p{margin:0 0 16px;font-size:.84rem;line-height:1.55;color:#CBD5E1;white-space:pre-line}' +
    '.kxa-actions{display:flex;justify-content:flex-end;gap:8px}' +
    '.kxa-btn{appearance:none;-webkit-appearance:none;border:0;cursor:pointer;min-height:42px;padding:10px 18px;border-radius:12px;font-family:Inter,sans-serif;font-size:.8rem;font-weight:800;color:#04060A;background:var(--role-gradient,linear-gradient(135deg,#00FF88,#00cc6a));box-shadow:0 0 16px rgba(var(--role-rgb,0,255,136),.3)}' +
    '.kxa-btn:focus-visible{outline:2px solid #fff;outline-offset:2px}' +
    '@media (max-width:640px){.kxa-ov{align-items:flex-end;padding:0}.kxa-box{max-width:none;border-radius:20px 20px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom))}.kxa-btn{width:100%}}' +
    '@media (prefers-reduced-motion:reduce){.kxa-ov,.kxa-box{transition:none}}';
  var ICO = {
    error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>',
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/></svg>'
  };
  var ov, last;
  function build() {
    if (!document.getElementById('kxa-style')) { var st = document.createElement('style'); st.id = 'kxa-style'; st.textContent = CSS; document.head.appendChild(st); }
    ov = document.createElement('div');
    ov.className = 'kxa-ov'; ov.setAttribute('role', 'alertdialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="kxa-box"><div class="kxa-head"><span class="kxa-ico"></span><div><span class="kxa-tag"></span><h3 class="kxa-t"></h3></div></div><p class="kxa-p"></p><div class="kxa-actions"><button type="button" class="kxa-btn"></button></div></div>';
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    ov.querySelector('.kxa-btn').addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov.classList.contains('on')) close(); });
    document.body.appendChild(ov);
  }
  function close() { if (!ov) return; ov.classList.remove('on'); try { if (last && last.focus) last.focus(); } catch (e) {} }
  window.kinetAviso = function (titulo, texto, o) {
    o = o || {};
    if (!document.body) { try { window.alert((titulo ? titulo + '\n\n' : '') + (texto || '')); } catch (e) {} return; }
    if (!ov) build();
    var tipo = o.tipo || 'info';
    var box = ov.querySelector('.kxa-box');
    box.className = 'kxa-box' + (tipo === 'error' ? ' err' : '');
    ov.querySelector('.kxa-ico').innerHTML = ICO[tipo] || ICO.info;
    ov.querySelector('.kxa-tag').textContent = o.tag || 'KINET OS';
    ov.querySelector('.kxa-t').textContent = titulo || '';
    var pe = ov.querySelector('.kxa-p'); pe.textContent = texto || ''; pe.style.display = texto ? '' : 'none';
    ov.querySelector('.kxa-btn').textContent = o.boton || 'Entendido';
    last = document.activeElement;
    void ov.offsetWidth; ov.classList.add('on');
    if (window.matchMedia && matchMedia('(hover: hover)').matches) setTimeout(function () { var b = ov.querySelector('.kxa-btn'); if (b) b.focus(); }, 60);
  };
  /* Los avisos del navegador que quedan en la app (alert) salen con la ventana KINET.
     confirm() y prompt() no se tocan: necesitan respuesta inmediata. */
  var nativeAlert = window.alert;
  window.kinetAlertNativo = function (m) { try { nativeAlert.call(window, m); } catch (e) {} };
  window.alert = function (m) {
    var t = String(m == null ? '' : m).replace(/\r/g, '').trim();
    if (!document.body) { window.kinetAlertNativo(t); return; }
    var titulo = 'Aviso', texto = t, partes = t.split(/\n+/);
    if (partes.length > 1 && partes[0].length <= 80) { titulo = partes[0].replace(/[.:]\s*$/, ''); texto = partes.slice(1).join('\n'); }
    else if (t.length <= 80) { titulo = t.replace(/\.\s*$/, ''); texto = ''; }
    var err = /no se (ha )?pudo|error|fall[óo]|no est[áa] disponible|no se puede/i.test(t);
    window.kinetAviso(titulo, texto, { tipo: err ? 'error' : 'info' });
  };
})();
