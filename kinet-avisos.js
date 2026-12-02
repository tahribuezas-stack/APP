/* KINET OS · avisos en el dispositivo (solo con KINET instalado como app y si la persona los acepta).
   Un recuadro con la estética de KINET explica para qué son; el permiso del sistema solo se pide al pulsar «Activar». */
(function () {
  'use strict';
  var VAPID = 'BHQe-JpYsXD1NzkYW3ypp3ECkVB6h-ezfQasyaP95EyXdDNOhXUBQuKbNTxhWMHuj_rOJJZOclqQ1qln998Fn64', K = 'sb_publishable_GrgL4iukPUJJyh91BdgfIQ_P0NQd6Nj', U = 'https://bhqgsbtkwdxdxlvlcaes.supabase.co';
  var app = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  var ok = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function b64(s) { var p = '='.repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; }
  function save(sub, on) { var j = sub.toJSON ? sub.toJSON() : sub; return fetch(U + '/rest/v1/rpc/kinet_push_save', { method: 'POST', headers: { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_endpoint: j.endpoint, p_p256dh: (j.keys || {}).p256dh, p_auth: (j.keys || {}).auth, p_on: on !== false }) }); }
  function activar() {
    return Notification.requestPermission().then(function (p) {
      if (p !== 'granted') throw new Error('denegado');
      return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription().then(function (s) { return s || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID) }); }); });
    }).then(function (sub) { set('kx_avisos', 'on'); return save(sub, true); });
  }
  window.KinetAvisos = { activar: activar, disponible: ok, app: app };
  /* si ya estaban activados, renueva la suscripción en silencio */
  if (ok && Notification.permission === 'granted') navigator.serviceWorker.ready.then(function (reg) { reg.pushManager.getSubscription().then(function (s) { if (s) save(s, true); }); }).catch(function () {});
  if (!ok || !app || Notification.permission !== 'default') return;
  var later = +get('kx_avisos_luego') || 0; if (get('kx_avisos') === 'on' || Date.now() - later < 4 * 864e5) return;
  function box() {
    if (document.getElementById('kx-avisos')) return;
    var st = document.createElement('style');
    st.textContent = '#kx-avisos{position:fixed;left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));bottom:max(88px,calc(env(safe-area-inset-bottom) + 80px));z-index:9990;max-width:440px;margin:0 auto;padding:18px 18px 16px;border-radius:20px;background:#070b11;border:1px solid rgba(0,255,136,.35);box-shadow:0 24px 60px -18px rgba(0,0,0,.9),0 0 0 1px rgba(255,255,255,.04) inset;color:#eef3f8;font:400 14px/1.5 Inter,system-ui,sans-serif;transform:translateY(20px);opacity:0;transition:transform .5s cubic-bezier(.16,1,.3,1),opacity .4s}' +
      '#kx-avisos.in{transform:none;opacity:1}#kx-avisos::before{content:"";position:absolute;left:18px;right:18px;top:0;height:2px;border-radius:2px;background:#00ff88}' +
      '#kx-avisos small{display:block;font:700 10.5px/1 "JetBrains Mono",monospace;letter-spacing:.16em;text-transform:uppercase;color:#00ff88;margin-bottom:8px}#kx-avisos b{display:block;font:800 17px/1.25 Orbitron,Inter,sans-serif;margin-bottom:6px}#kx-avisos p{margin:0 0 14px;color:#a9b6c6}' +
      '#kx-avisos .r{display:flex;gap:8px}#kx-avisos button{flex:1;height:44px;border-radius:12px;font:700 14px Inter,sans-serif;cursor:pointer;border:1px solid rgba(255,255,255,.14);background:transparent;color:#eef3f8}#kx-avisos button.p{background:#00ff88;border-color:#00ff88;color:#04110a}';
    document.head.appendChild(st);
    var d = document.createElement('div'); d.id = 'kx-avisos'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Avisos de KINET');
    d.innerHTML = '<small>Avisos de KINET</small><b>Que no se te escape nada</b><p>Te avisamos cuando se abra cada revelación y el 1 de enero, cuando KINET OS se abra para todos. Pocos avisos y puedes quitarlos cuando quieras.</p><div class="r"><button type="button" class="n">Ahora no</button><button type="button" class="p">Activar avisos</button></div>';
    document.body.appendChild(d); requestAnimationFrame(function () { d.classList.add('in'); });
    function close() { d.classList.remove('in'); setTimeout(function () { d.remove(); }, 400); }
    d.querySelector('.n').addEventListener('click', function () { set('kx_avisos_luego', String(Date.now())); close(); });
    d.querySelector('.p').addEventListener('click', function () { var b = this; b.textContent = 'Activando…'; activar().then(function () { d.querySelector('p').textContent = 'Listo. Te avisaremos en este dispositivo.'; d.querySelector('.r').remove(); setTimeout(close, 1800); }).catch(function () { d.querySelector('p').textContent = 'No se han podido activar. Puedes permitirlos en los ajustes del dispositivo.'; d.querySelector('.r').remove(); set('kx_avisos_luego', String(Date.now())); setTimeout(close, 2600); }); });
  }
  setTimeout(function () { if (document.readyState === 'complete') box(); else addEventListener('load', box); }, 4000);
})();
