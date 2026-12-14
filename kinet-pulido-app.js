/* KINET OS · pulido visual de la app: sin emojis como iconos, sin «&» ni ™, títulos más claros.
   Un emoji que hace de icono se cambia por un icono de línea; los que acompañan a un texto se quitan.
   No toca lo que escriben las personas (publicaciones, mensajes, chats, campos de texto). */
(function () {
  'use strict';
  var EMO = /(?:(?:[\u{1F100}-\u{1F2FF}\u{1F300}-\u{1FAFF}☀-✔✖-➿⭐✅❌✨➕\u25B6\u25C0\u23E9-\u23FA\u2B05-\u2B07]️?|[\u2139\u2194-\u2199\u21A9\u21AA\u3030\u00A9]\uFE0F)(?:‍[\u{1F300}-\u{1FAFF}☀-➿]️?)*)\s?/gu;
  var ONE = /^\s*((?:(?:[\u{1F100}-\u{1F2FF}\u{1F300}-\u{1FAFF}☀-✔✖-➿⭐✅❌✨➕\u25B6\u25C0\u23E9-\u23FA\u2B05-\u2B07]️?|[\u2139\u2194-\u2199\u21A9\u21AA\u3030\u00A9]\uFE0F)(?:‍[\u{1F300}-\u{1FAFF}☀-➿]️?)*))\s*$/u;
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
  /* D14 (11 dic): emojis que no tenían icono y dejaban el cuadro vacío (medallas y brote de los onboardings, ✨, 🆔…) */
  var IC4 = {
    '✨': '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/><path d="M4 17v2"/><path d="M5 18H3"/>',
    '🥇': '<path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15"/><path d="M11 12 5.12 2.2"/><path d="m13 12 5.88-9.8"/><path d="M8 7h8"/><circle cx="12" cy="17" r="5"/><path d="M12 18v-2h-.5"/>',
    '🥈': '<path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15"/><path d="M11 12 5.12 2.2"/><path d="m13 12 5.88-9.8"/><path d="M8 7h8"/><circle cx="12" cy="17" r="5"/><path d="M12 18v-2h-.5"/>',
    '🥉': '<path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15"/><path d="M11 12 5.12 2.2"/><path d="m13 12 5.88-9.8"/><path d="M8 7h8"/><circle cx="12" cy="17" r="5"/><path d="M12 18v-2h-.5"/>',
    '🌱': '<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
    '🧱': '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 9v6"/><path d="M16 15v6"/><path d="M16 3v6"/><path d="M3 15h18"/><path d="M3 9h18"/><path d="M8 15v6"/><path d="M8 3v6"/>',
    '🎉': '<path d="M5.8 11.3 2 22l10.7-3.79"/><path d="M4 3h.01"/><path d="M22 8h.01"/><path d="M15 2h.01"/><path d="M22 20h.01"/><path d="m22 2-2.24.75a2.9 2.9 0 0 0-1.96 3.12c.1.86-.57 1.63-1.45 1.63h-.38c-.86 0-1.6.6-1.76 1.44L14 10"/><path d="m22 13-.82-.33c-.86-.34-1.82.2-1.98 1.11c-.11.7-.72 1.22-1.43 1.22H17"/><path d="m11 2 .33.82c.34.86-.2 1.82-1.11 1.98C9.52 4.9 9 5.52 9 6.23V7"/><path d="M11 13c1.93 1.93 2.83 4.17 2 5-.83.83-3.07-.07-5-2-1.93-1.93-2.83-4.17-2-5 .83-.83 3.07.07 5 2Z"/>',
    '🎛': '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
    '🎧': '<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>',
    '🥅': '<path d="M12 13V2l8 4-8 4"/><path d="M20.561 10.222a9 9 0 1 1-12.55-5.29"/><path d="M8.002 9.997a5 5 0 1 0 8.9 2.02"/>',
    '⛰': '<path d="m8 3 4 8 5-5 5 15H2L8 3z"/>',
    '🧩': '<path d="M15.39 4.39a1 1 0 0 0 1.68-.474 2.5 2.5 0 1 1 3.014 3.015 1 1 0 0 0-.474 1.68l1.683 1.682a2.414 2.414 0 0 1 0 3.414L19.61 15.39a1 1 0 0 1-1.68-.474 2.5 2.5 0 1 0-3.014 3.015 1 1 0 0 1 .474 1.68l-1.683 1.682a2.414 2.414 0 0 1-3.414 0L8.61 19.61a1 1 0 0 0-1.68.474 2.5 2.5 0 1 1-3.014-3.015 1 1 0 0 0 .474-1.68l-1.683-1.682a2.414 2.414 0 0 1 0-3.414L4.39 8.61a1 1 0 0 1 1.68.474 2.5 2.5 0 1 0 3.014-3.015 1 1 0 0 1-.474-1.68l1.683-1.682a2.414 2.414 0 0 1 3.414 0z"/>',
    '🖐': '<path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
    '🧬': '<path d="m10 16 1.5 1.5"/><path d="m14 8-1.5-1.5"/><path d="M15 2c-1.798 1.998-2.518 3.995-2.807 5.993"/><path d="m16.5 10.5 1 1"/><path d="m17 6-2.891-2.891"/><path d="M2 15c6.667-6 13.333 0 20-6"/><path d="m20 9 .891.891"/><path d="M3.109 14.109 4 15"/><path d="m6.5 12.5 1 1"/><path d="m7 18 2.891 2.891"/><path d="M9 22c1.798-1.998 2.518-3.995 2.807-5.993"/>',
    '🪄': '<path d="m21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72"/><path d="m14 7 3 3"/><path d="M5 6v4"/><path d="M19 14v4"/><path d="M10 2v2"/><path d="M7 8H3"/><path d="M21 16h-4"/><path d="M11 3H9"/>',
    '🏓': '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="1"/>',
    '🫁': '<path d="M12.8 19.6A2 2 0 1 0 14 16H2"/><path d="M17.5 8a2.5 2.5 0 1 1 2 4H2"/><path d="M9.8 4.4A2 2 0 1 1 11 8H2"/>',
    '♻': '<path d="M7 19H4.815a1.83 1.83 0 0 1-1.57-.881 1.785 1.785 0 0 1-.004-1.784L7.196 9.5"/><path d="M11 19h8.203a1.83 1.83 0 0 0 1.556-.89 1.784 1.784 0 0 0 0-1.775l-1.226-2.12"/><path d="m14 16-3 3 3 3"/><path d="M8.293 13.596 7.196 9.5 3.1 10.598"/><path d="m9.344 5.811 1.093-1.892A1.83 1.83 0 0 1 11.985 3a1.784 1.784 0 0 1 1.546.888l3.943 6.843"/><path d="m13.378 9.633 4.096 1.098 1.097-4.096"/>',
    '⏰': '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/><path d="M6.38 18.7 4 21"/><path d="M17.64 18.67 20 21"/>',
    '😴': '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    '🪪': '<path d="M16 10h2"/><path d="M16 14h2"/><path d="M6.17 15a3 3 0 0 1 5.66 0"/><circle cx="9" cy="11" r="2"/><rect x="2" y="5" width="20" height="14" rx="2"/>',
    '💻': '<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>',
    '📶': '<path d="M2 20h.01"/><path d="M7 20v-4"/><path d="M12 20v-8"/><path d="M17 20V8"/><path d="M22 4v16"/>',
    '❐': '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    '🪟': '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M10 4v4"/><path d="M2 8h20"/><path d="M6 4v4"/>',
    '🍏': '<path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z"/><path d="M10 2c1 .5 2 2 2 5"/>',
    '🐧': '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
    '✎': '<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/>',
    '🎂': '<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 8v3"/><path d="M17 8v3"/><path d="M7 4h.01"/><path d="M12 4h.01"/><path d="M17 4h.01"/>',
    '💰': '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>',
    '🔐': '<circle cx="12" cy="16" r="1"/><rect x="3" y="10" width="18" height="12" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/>',
    '💨': '<path d="M12.8 19.6A2 2 0 1 0 14 16H2"/><path d="M17.5 8a2.5 2.5 0 1 1 2 4H2"/><path d="M9.8 4.4A2 2 0 1 1 11 8H2"/>',
    '🎓': '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
    '🤪': '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" x2="9.01" y1="9" y2="9"/><line x1="15" x2="15.01" y1="9" y2="9"/>',
    '💭': '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    '🏗': '<rect x="2" y="6" width="20" height="8" rx="1"/><path d="M17 14v7"/><path d="M7 14v7"/><path d="M17 3v3"/><path d="M7 3v3"/><path d="M10 14 2.3 6.3"/><path d="m14 6 7.7 7.7"/><path d="m8 6 8 8"/>',
    '🎲': '<rect width="12" height="12" x="2" y="10" rx="2" ry="2"/><path d="m17.92 14 3.5-3.5a2.24 2.24 0 0 0 0-3l-5-4.92a2.24 2.24 0 0 0-3 0L10 6"/><path d="M6 18h.01"/><path d="M10 14h.01"/><path d="M15 6h.01"/><path d="M18 9h.01"/>',
    '🐙': '<line x1="6" x2="6" y1="3" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>',
    '🥳': '<path d="M5.8 11.3 2 22l10.7-3.79"/><path d="M4 3h.01"/><path d="M22 8h.01"/><path d="M15 2h.01"/><path d="M22 20h.01"/><path d="m22 2-2.24.75a2.9 2.9 0 0 0-1.96 3.12c.1.86-.57 1.63-1.45 1.63h-.38c-.86 0-1.6.6-1.76 1.44L14 10"/><path d="m22 13-.82-.33c-.86-.34-1.82.2-1.98 1.11c-.11.7-.72 1.22-1.43 1.22H17"/><path d="m11 2 .33.82c.34.86-.2 1.82-1.11 1.98C9.52 4.9 9 5.52 9 6.23V7"/><path d="M11 13c1.93 1.93 2.83 4.17 2 5-.83.83-3.07-.07-5-2-1.93-1.93-2.83-4.17-2-5 .83-.83 3.07.07 5 2Z"/>',
    '🔤': '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>',
    '✉': '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    '🥤': '<path d="m6 8 1.75 12.28a2 2 0 0 0 2 1.72h4.54a2 2 0 0 0 2-1.72L18 8"/><path d="M5 8h14"/><path d="M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0"/><path d="m12 8 1-6h2"/>',
    '🏷': '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
    '➡': '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    '☑': '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="m9 12 2 2 4-4"/>',
    '🚶': '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/><path d="M16 17h4"/><path d="M4 13h4"/>',
    '☀': '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    '➤': '<path d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z"/><path d="m21.854 2.147-10.94 10.939"/>',
    '📎': '<path d="M13.234 20.252 21 12.3"/><path d="m16 6-8.414 8.586a2 2 0 0 0 0 2.828 2 2 0 0 0 2.828 0l8.414-8.586a4 4 0 0 0 0-5.656 4 4 0 0 0-5.656 0l-8.415 8.585a6 6 0 1 0 8.486 8.486"/>',
    '💶': '<path d="M4 10h12"/><path d="M4 14h9"/><path d="M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/>',
    '🧭': '<path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"/><circle cx="12" cy="12" r="10"/>',
    '♪': '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    '🆔': '<path d="M16 10h2"/><path d="M16 14h2"/><path d="M6.17 15a3 3 0 0 1 5.66 0"/><circle cx="9" cy="11" r="2"/><rect x="2" y="5" width="20" height="14" rx="2"/>',
    '✦': '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
    '♂': '<circle cx="10" cy="14" r="6"/><path d="M14.3 9.7L21 3M15 3h6v6"/>',
    'ℹ': '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
    '↔': '<path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
    '↕': '<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>',
    '↩': '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/>',
    '↪': '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 000 11H13"/>',
    '↗': '<path d="M7 17L17 7M8 7h9v9"/>',
    '↙': '<path d="M17 7L7 17M16 17H7V8"/>',
    '↖': '<path d="M17 17L7 7M7 16V7h9"/>',
    '↘': '<path d="M7 7l10 10M17 8v9H8"/>',
    '〰': '<path d="M2 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0"/>',
    '©': '<circle cx="12" cy="12" r="9"/><path d="M15 9.4a4 4 0 100 5.2"/>'
  };
  for (var k4 in IC4) if (!IC[k4]) IC[k4] = IC4[k4];
  /* medallas: mismo icono con el color de su puesto */
  var MEDAL = { '🥇': '#FACC15', '🥈': '#CBD5E1', '🥉': '#FB923C' };
  /* si un emoji suelto no tiene icono propio, va un destello KINET: nunca un cuadro vacío */
  var GEN = '<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z"/>';
  window.kxIconMiss = window.kxIconMiss || [];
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
      if (!d && x.parentNode) { d = GEN; if (window.kxIconMiss.indexOf(k) < 0) window.kxIconMiss.push(k); }
      if (d && x.parentNode) { var sp = document.createElement('span'); sp.className = 'kx-ic'; if (MEDAL[b]) sp.style.color = MEDAL[b]; sp.innerHTML = SV(d); x.parentNode.replaceChild(sp, x); return; }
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
  /* D17 (11 dic): preguntas con la ventana KINET en vez de confirm()/prompt() del navegador.
     window.kinetPregunta(titulo, texto, { tag, tipo: 'peligro' | 'info', icono: 'borrar' | 'bloquear' | 'denunciar', ok: 'Eliminar', cancelar: 'Cancelar', campo: { valor, placeholder, max } })
     → Promise: true/false; con «campo», el texto escrito o null si se cancela. */
  var PCSS = '.kxa-btn.sec{color:#CBD5E1;background:rgba(148,163,184,.08);border:1px solid rgba(148,163,184,.28);box-shadow:none}' +
    '.kxa-btn.sec:hover{background:rgba(148,163,184,.14)}' +
    '.kxa-box.err .kxa-btn.ok{color:#fff;background:linear-gradient(135deg,#EF4444,#B91C1C);box-shadow:0 0 16px rgba(248,113,113,.32)}' +
    '.kxa-in{display:block;width:100%;box-sizing:border-box;margin:0 0 16px;padding:11px 13px;border-radius:12px;border:1px solid rgba(var(--ar),.32);background:rgba(2,6,12,.7);color:#F1F5F9;font:500 16px/1.4 Inter,system-ui,sans-serif;outline:none;resize:none}' +
    '.kxa-in:focus{border-color:var(--a);box-shadow:0 0 0 3px rgba(var(--ar),.15)}' +
    '@media (max-width:640px){.kxa-actions.two{flex-direction:column-reverse}}';
  var ICO_P = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6M14 11v6"/></svg>';
  var ICO_B = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/></svg>';
  var ICO_F = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 8 2a6 6 0 0 0 3.6-1.2 1 1 0 0 1 1.4.9V14a1 1 0 0 1-.4.8A6 6 0 0 1 17 16c-3 0-5-2-8-2a6 6 0 0 0-5 1.8"/></svg>';
  window.kinetPregunta = function (titulo, texto, o) {
    o = o || {};
    return new Promise(function (resolve) {
      if (!document.body) { resolve(o.campo ? window.prompt(titulo, o.campo.valor || '') : window.confirm(titulo)); return; }
      if (!document.getElementById('kxa-style')) { var st = document.createElement('style'); st.id = 'kxa-style'; st.textContent = CSS; document.head.appendChild(st); }
      if (!document.getElementById('kxa-style-p')) { var sp = document.createElement('style'); sp.id = 'kxa-style-p'; sp.textContent = PCSS; document.head.appendChild(sp); }
      var peligro = o.tipo === 'peligro', prev = document.activeElement, done = false;
      var q = document.createElement('div');
      q.className = 'kxa-ov'; q.setAttribute('role', 'alertdialog'); q.setAttribute('aria-modal', 'true');
      q.innerHTML = '<div class="kxa-box' + (peligro ? ' err' : '') + '"><div class="kxa-head"><span class="kxa-ico"></span><div><span class="kxa-tag"></span><h3 class="kxa-t"></h3></div></div><p class="kxa-p"></p>' +
        (o.campo ? '<textarea class="kxa-in" rows="2"></textarea>' : '') +
        '<div class="kxa-actions two"><button type="button" class="kxa-btn sec"></button><button type="button" class="kxa-btn ok"></button></div></div>';
      q.querySelector('.kxa-ico').innerHTML = o.icono === 'borrar' ? ICO_P : o.icono === 'bloquear' ? ICO_B : o.icono === 'denunciar' ? ICO_F : peligro ? ICO.error : ICO.info;
      q.querySelector('.kxa-tag').textContent = o.tag || 'KINET OS';
      q.querySelector('.kxa-t').textContent = titulo || '';
      var pe = q.querySelector('.kxa-p'); pe.textContent = texto || ''; pe.style.display = texto ? '' : 'none';
      var bOk = q.querySelector('.kxa-btn.ok'), bNo = q.querySelector('.kxa-btn.sec'), inp = q.querySelector('.kxa-in');
      bOk.textContent = o.ok || 'Aceptar'; bNo.textContent = o.cancelar || 'Cancelar';
      if (inp) { inp.value = o.campo.valor || ''; if (o.campo.placeholder) inp.placeholder = o.campo.placeholder; inp.maxLength = o.campo.max || 300; }
      function fin(v) {
        if (done) return; done = true;
        document.removeEventListener('keydown', key, true);
        q.classList.remove('on'); setTimeout(function () { if (q.parentNode) q.parentNode.removeChild(q); }, 260);
        try { if (prev && prev.focus) prev.focus(); } catch (e) {}
        resolve(v);
      }
      function si() { if (inp) { var t = inp.value.trim(); if (!t) { inp.focus(); return; } fin(t); } else fin(true); }
      function no() { fin(inp ? null : false); }
      function key(e) { if (e.key === 'Escape') { e.preventDefault(); no(); } else if (e.key === 'Enter' && inp && !e.shiftKey) { e.preventDefault(); si(); } }
      bOk.addEventListener('click', si); bNo.addEventListener('click', no);
      q.addEventListener('click', function (e) { if (e.target === q) no(); });
      document.addEventListener('keydown', key, true);
      document.body.appendChild(q);
      void q.offsetWidth; q.classList.add('on');
      var pc = window.matchMedia && matchMedia('(hover: hover)').matches;
      setTimeout(function () { if (inp && pc) { inp.focus(); inp.select(); } else if (pc) (peligro ? bNo : bOk).focus(); }, 60);
    });
  };
  /* Los avisos del navegador que quedan en la app (alert) salen con la ventana KINET.
     confirm() y prompt() del navegador ya no se usan en la app: kinetPregunta. */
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

/* D20 · Icono de la pestaña: el mismo dibujo de la K que /icons/favicon.svg (degradado, esquinas de 26),
   con el color del rol, el acento del Despacho o el arcoíris. Una sola función para todas las páginas:
   window.kinetFavicon('#RRGGBB'). Solo cambia los rel="icon": el apple-touch-icon y el manifest no se tocan. */
(function () {
  var last = '';
  function hex6(c) {
    c = String(c || '').trim();
    if (/^#[0-9a-f]{3}$/i.test(c)) c = '#' + c.slice(1).split('').map(function (x) { return x + x; }).join('');
    return /^#[0-9a-f]{6}$/i.test(c) ? c.toUpperCase() : '';
  }
  function dark(c) { var n = parseInt(c.slice(1), 16); return '#' + [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (v) { return Math.round(v * .7).toString(16).padStart(2, '0'); }).join(''); }
  window.kinetFavicon = function (color) {
    try {
      var c = hex6(color) || '#00FF88'; if (c === last && document.getElementById('dynamic-favicon')) return; last = c;
      var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c + '"/><stop offset="1" stop-color="' + dark(c) + '"/></linearGradient></defs><rect width="100" height="100" rx="26" fill="url(#g)"/><path d="M30 28H40V47L57 28H71L50 50L72 72H58L40 53V72H30Z" fill="#04060A"/></svg>';
      document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]').forEach(function (l) { l.remove(); });
      var l = document.createElement('link'); l.rel = 'icon'; l.type = 'image/svg+xml'; l.id = 'dynamic-favicon';
      l.href = 'data:image/svg+xml,' + encodeURIComponent(svg); document.head.appendChild(l);
    } catch (e) {}
  };
  /* páginas sin código propio de icono: color del rol de la página al cargar */
  function auto() { if (last) return; try { var c = hex6(getComputedStyle(document.body).getPropertyValue('--role-color')); if (c) window.kinetFavicon(c); } catch (e) {} }
  if (document.readyState === 'complete') auto(); else window.addEventListener('load', auto);
})();
