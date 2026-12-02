/* KINET OS · estadísticas de visitas sin cookies: página, web de origen, campaña y tipo de dispositivo.
   Sin IP, sin identificadores y sin guardar nada en el navegador. Respeta «No rastrear». */
(function () {
  'use strict';
  try {
    if (navigator.doNotTrack === '1' || window.doNotTrack === '1' || !/kinetos\.es$/.test(location.hostname)) return;
    var r = ''; try { if (document.referrer) { var h = new URL(document.referrer).hostname; if (h && h !== location.hostname) r = h.replace(/^www\./, ''); } } catch (e) {}
    var q = new URLSearchParams(location.search), u = [q.get('utm_source'), q.get('utm_campaign')].filter(Boolean).join('/');
    var st = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
    var K = 'sb_publishable_GrgL4iukPUJJyh91BdgfIQ_P0NQd6Nj';
    fetch('https://bhqgsbtkwdxdxlvlcaes.supabase.co/rest/v1/rpc/kinet_hit', { method: 'POST', keepalive: true, headers: { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_path: location.pathname, p_ref: r, p_utm: u, p_dev: st ? 'app' : (innerWidth < 760 ? 'movil' : 'pc') }) }).catch(function () {});
  } catch (e) {}
})();
