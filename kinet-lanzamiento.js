/* KINET OS · Fecha del lanzamiento
   La fecha vive en un solo sitio: Supabase → public.launch_config.launch_at (ver supabase/22_fecha_lanzamiento.sql).
   Mientras esté vacía, la web dice «Muy pronto». Aquí no hay ninguna fecha escrita.
   Uso: KinetFecha.get().then(function (f) { f.at (ms o null), f.every (días), f.lead (horas) });
        KinetFecha.revealAt(n, f) → ms o null · KinetFecha.corta(ms) → «01.03.2027»
   Para probar: ?lanzamiento=2027-03-01T00:00:00%2B01:00  ·  ?lanzamiento=no */
(function () {
  'use strict';
  if (window.KinetFecha) return;
  var U = 'https://bhqgsbtkwdxdxlvlcaes.supabase.co', K = 'sb_publishable_GrgL4iukPUJJyh91BdgfIQ_P0NQd6Nj';
  var MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var p;
  function pack(at, every, lead) { return { at: at, every: every || 3, lead: lead == null ? 4 : lead }; }
  function get() {
    if (p) return p;
    var q = null; try { q = new URLSearchParams(location.search).get('lanzamiento'); } catch (e) {}
    if (q) { var t = Date.parse(q); return (p = Promise.resolve(pack(isNaN(t) ? null : t))); }
    p = fetch(U + '/rest/v1/launch_config?select=launch_at,reveal_every_days,reveal_lead_hours&id=eq.1', { headers: { apikey: K, Authorization: 'Bearer ' + K } })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) { var c = rows && rows[0]; if (!c || !c.launch_at) return pack(null); var t = Date.parse(c.launch_at); return pack(isNaN(t) ? null : t, c.reveal_every_days, c.reveal_lead_hours); })
      .catch(function () { return pack(null); });
    return p;
  }
  function revealAt(n, f) { if (!f || f.at == null) return null; return f.at - ((10 - n) * f.every * 864e5) - f.lead * 36e5; }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function corta(t) { var d = new Date(t); return p2(d.getDate()) + '.' + p2(d.getMonth() + 1) + '.' + d.getFullYear(); }
  function larga(t) { var d = new Date(t); return d.getDate() + ' de ' + MES[d.getMonth()]; }
  window.KinetFecha = { get: get, revealAt: revealAt, corta: corta, larga: larga };
})();
