/* KINET OS · Service Worker (v51)
   - Permite instalar la app (PWA) y que abra aunque no haya red (muestra la última versión guardada o una pantalla "sin conexión").
   - SOLO guarda archivos del propio sitio. Nunca toca Supabase, Stripe, Gemini ni nada de otros dominios, ni peticiones que no sean GET.
   - Secciones de la app (SECTIONS) y js/css con ?v=: "copia primero". Se enseñan al instante desde la copia local y se renuevan por detrás
     (P21: antes cada cambio de sección volvía a pedir unos 20 archivos y en el móvil tardaba 2-3 s en aparecer).
     Al publicar hay que subir VERSION: el navegador instala el SW nuevo, que baja lo último antes de borrar la copia anterior.
   - Todo lo demás (portada, login, blog, juegos…): "red primero"; la copia local es solo el plan B. */
const VERSION='kinet-v148';
const SHELL = ['offline.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
// Secciones con copia primero. El HTML no lleva datos de nadie: los datos los pide la página después.
const SECTIONS = /^\/(app|cuerpo-tecnico|ficha-pro|ojeador-live|analizador|analizador2|analizador3|comunidad|media-studio|perfil|despacho|gestion)\.html$/;
// Las 4 de la barra del móvil se bajan ya al instalar (unos 380 KB con sus js/css); las demás, la primera vez que se abren.
const WARM = ['app.html', 'cuerpo-tecnico.html', 'ficha-pro.html', 'ojeador-live.html'];
const fresh = (u) => fetch(u, { cache: 'no-cache', credentials: 'same-origin' });
const usable = (r) => r && r.ok && r.type === 'basic' && !r.redirected;

async function warm(c) {
  const assets = new Set();
  await Promise.all(WARM.map(async (p) => {
    const r = await fresh(p); if (!usable(r)) return;
    const html = await r.clone().text();
    await c.put(new URL(p, self.location).href, r);
    for (const m of html.matchAll(/(?:src|href)="([^":]+\.(?:js|css)\?v=[^"]+)"/g)) assets.add(new URL(m[1], self.location).href);
  }));
  await Promise.all([...assets].map(async (u) => { const r = await fresh(u); if (usable(r)) await c.put(u, r); }));
}

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL).then(() => {
    const n = self.navigator.connection; if (n && n.saveData) return;        // con «ahorro de datos» no se adelanta nada
    return Promise.race([warm(c).catch(() => {}), new Promise((ok) => setTimeout(ok, 20000))]);
  })).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

// La copia local es solo el plan B: se guardan como máximo 140 archivos (los más antiguos se descartan) para no ocupar espacio.
const MAX_ENTRIES = 140;
async function trim(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_ENTRIES) return;
  const keep = new Set(SHELL.concat(WARM).map((s) => new URL(s, self.location).pathname));
  let extra = keys.length - MAX_ENTRIES;
  for (const k of keys) { if (extra <= 0) break; if (keep.has(new URL(k.url).pathname)) continue; await cache.delete(k); extra--; }
}

// Copia primero: se devuelve lo guardado y se renueva por detrás (los js/css, como mucho cada 10 minutos).
const checked = new Map();
async function copyFirst(e, key, every) {
  const c = await caches.open(VERSION), hit = await c.match(key);
  const renew = async () => {
    const res = await fresh(key);
    if (usable(res)) { await c.put(key, res.clone()); checked.set(key, Date.now()); if (!hit) trim(c); }
    return res;
  };
  if (!hit) return renew();
  if (Date.now() - (checked.get(key) || 0) > every) { checked.set(key, Date.now()); e.waitUntil(renew().catch(() => {})); }
  return hit;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;                       // otros dominios: ni se tocan
  if (url.pathname.endsWith('/sw.js')) return;

  const section = req.mode === 'navigate' && SECTIONS.test(url.pathname);
  const asset = /\.(js|css)$/.test(url.pathname) && url.searchParams.has('v');
  if (section || asset) {
    // la copia de una sección no depende de los parámetros (?rol, ?sport…): los lee la propia página
    const key = section ? url.origin + url.pathname : url.href;
    e.respondWith(copyFirst(e, key, section ? 0 : 600000).catch(async () =>
      (await caches.match(key, { ignoreSearch: true })) || (section && await caches.match('offline.html')) || Response.error()));
    return;
  }

  e.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(VERSION).then(async (c) => { await c.put(req, copy); trim(c); }).catch(() => {});
      }
      return res;
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: false }) || await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') return (await caches.match('offline.html')) || Response.error();
      return Response.error();
    }
  })());
});

/* avisos (web push): solo llegan a quien los ha activado */
self.addEventListener('push', (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'KINET OS', { body: d.body || '', icon: '/icons/icon-192.png', badge: '/icons/favicon-48.png', tag: d.tag || 'kinet', data: { url: d.url || '/inauguracion.html' } }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => { for (const w of ws) { if ('focus' in w) { w.navigate && w.navigate(url); return w.focus(); } } return clients.openWindow(url); }));
});
