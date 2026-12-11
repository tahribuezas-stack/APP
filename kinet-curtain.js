/* KINET · Cortina de transición táctica 3D (solo dentro del cuadro de contenido).
   API: KinetCurtain.fill(opts) · .show(opts) · .hide() · opts = { icon, title, sub } */
(function () {
    'use strict';
    var T0 = (window.performance && performance.now) ? performance.now() : 0;
    var MIN_SHOW_MS = 500;      // la cortina de llegada se ve como mínimo este tiempo (la de salida ya ha durado NAV_MS)
    var NAV_MS = 2000;          // tiempo que se ve la cortina antes de cambiar de página (Plantilla ⇄ Estrategias)
    var FAILSAFE_MS = 5000;     // si algo falla, nunca se queda pegada
    var leaveTimer = null;

    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

    // Deporte activo: opts.sport → ?sport= → kinet_sport. Cada deporte tiene su escena (D7).
    function sportKey(o) {
        var v = (o && o.sport) || '';
        if (!v) { try { v = new URLSearchParams(location.search).get('sport') || ''; } catch (e) {} }
        if (!v) { try { v = localStorage.getItem('kinet_sport') || ''; } catch (e) {} }
        v = String(v).toLowerCase();
        if (/box|mma|combate/.test(v)) return 'box';
        if (/balonc|basket/.test(v)) return 'basket';
        if (/p[aá]del|tenis/.test(v)) return 'raqueta';
        if (/running|atletismo|carrera/.test(v)) return 'run';
        if (/otro/.test(v)) return 'otros';
        return 'futbol';
    }

    function dots(list) {
        return list.map(function (d) { return '<b class="kc-dot ' + d[0] + '" style="left:' + d[1] + 'px;top:' + d[2] + 'px"></b>'; }).join('');
    }
    var ROUTE = '<svg class="kc-route" viewBox="0 0 260 150" aria-hidden="true"><path d="M40 75 L100 32 L150 108 L214 62 L40 75"/></svg>';
    var BALL = '<div class="kc-ballw"><span class="kc-ballsh"></span><span class="kc-ball"></span></div>';
    var PASS_DOTS = [['d1', 40, 75], ['d2', 100, 32], ['d3', 150, 108], ['d4', 214, 62], ['rv', 78, 98], ['rv', 128, 52], ['rv', 186, 100]];

    function scene(k) {
        if (k === 'basket') return '' +
            '<i class="kc-ln mid"></i><i class="kc-ln circ"></i><i class="kc-ln keyl"></i><i class="kc-ln keyr"></i>' +
            '<svg class="kc-court" viewBox="0 0 260 150" aria-hidden="true"><path d="M0 18 H22 A58 58 0 0 1 22 132 H0"/><path d="M260 18 H238 A58 58 0 0 0 238 132 H260"/></svg>' +
            '<i class="kc-hoop l"></i><i class="kc-hoop r"></i>' + ROUTE + dots(PASS_DOTS) + BALL;
        if (k === 'box') return '' +
            '<i class="kc-rope r1"></i><i class="kc-rope r2"></i><i class="kc-rope r3"></i>' +
            '<i class="kc-post p1"></i><i class="kc-post p2"></i><i class="kc-post p3"></i><i class="kc-post p4"></i>' +
            '<i class="kc-ln ringc"></i>' +
            '<div class="kc-fighter me"><b class="kc-dot d1"></b></div>' +
            '<div class="kc-fighter rv"><b class="kc-dot rv"></b></div>' +
            '<i class="kc-hit"></i>';
        if (k === 'raqueta') return '' +
            '<i class="kc-ln mid net"></i><i class="kc-ln svcl"></i><i class="kc-ln svcr"></i><i class="kc-ln cen"></i>' +
            '<i class="kc-netw"></i>' +
            '<b class="kc-dot d1" style="left:44px;top:52px"></b><b class="kc-dot d2" style="left:44px;top:100px"></b>' +
            '<b class="kc-dot rv" style="left:214px;top:48px"></b><b class="kc-dot rv" style="left:214px;top:104px"></b>' +
            '<div class="kc-ballw kc-rally"><span class="kc-ballsh"></span><span class="kc-ball"></span></div>';
        if (k === 'run') return '' +
            '<svg class="kc-track" viewBox="0 0 260 150" aria-hidden="true">' +
              '<rect x="14" y="12" width="232" height="126" rx="63"/><rect x="26" y="24" width="208" height="102" rx="51"/><rect x="38" y="36" width="184" height="78" rx="39"/>' +
              '<path class="kc-lap" d="M77 18 H183 A57 57 0 0 1 183 132 H77 A57 57 0 0 1 77 18 Z"/>' +
              '<line class="kc-goal" x1="130" y1="10" x2="130" y2="38"/>' +
            '</svg>' +
            '<i class="kc-runner a"></i><i class="kc-runner b"></i>';
        if (k === 'otros') return '' +
            '<i class="kc-ln mid"></i>' +
            '<i class="kc-cone" style="left:62px;top:40px"></i><i class="kc-cone" style="left:62px;top:110px"></i><i class="kc-cone" style="left:196px;top:40px"></i><i class="kc-cone" style="left:196px;top:110px"></i>' +
            ROUTE + dots(PASS_DOTS.slice(0, 4)) + BALL;
        return '<i class="kc-ln mid"></i><i class="kc-ln circ"></i><i class="kc-ln boxl"></i><i class="kc-ln boxr"></i>' + ROUTE + dots(PASS_DOTS) + BALL;
    }

    function markup(o) {
        o = o || {};
        var k = sportKey(o);
        return '' +
            '<div class="kc-grid"></div><div class="kc-scan"></div>' +
            '<i class="kc-corner tl"></i><i class="kc-corner tr"></i><i class="kc-corner bl"></i><i class="kc-corner br"></i>' +
            '<div class="kc-stage kc-s-' + k + '">' +
              '<div class="kc-scene">' +
                '<div class="kc-pitch">' + scene(k) + '</div>' +
                '<div class="kc-glow"></div><div class="kc-float-sh"></div>' +
                '<div class="kc-float"><div class="kc-coin" id="curtain-icon">' + esc(o.icon || '📋') + '</div></div>' +
              '</div>' +
              '<div class="kc-title" id="curtain-title">' + esc(o.title || '') + '</div>' +
              '<div class="kc-sub" id="curtain-sub">' + esc(o.sub || '') + '</div>' +
              '<div class="kc-bar"><i></i></div>' +
            '</div>';
    }

    function host() { return document.querySelector('.os-main') || document.body; }

    function bindTilt(el) {
        if (el.__kcTilt) return; el.__kcTilt = true;
        var raf = 0;
        el.addEventListener('pointermove', function (e) {
            if (raf) return;
            raf = requestAnimationFrame(function () {
                raf = 0;
                var r = el.getBoundingClientRect();
                var nx = ((e.clientX - r.left) / r.width - .5) * 2;
                var ny = ((e.clientY - r.top) / r.height - .5) * 2;
                el.style.setProperty('--kcry', (nx * 9).toFixed(2) + 'deg');
                el.style.setProperty('--kcrx', (-ny * 7).toFixed(2) + 'deg');
            });
        });
    }

    function ensure() {
        var el = document.getElementById('kinet-funny-curtain');
        if (!el) {
            el = document.createElement('div');
            el.id = 'kinet-funny-curtain';
            el.className = 'kc';
            el.innerHTML = markup();
            host().appendChild(el);
        } else if (!el.classList.contains('kc')) {
            el.className = 'kc';
        }
        if (!el.querySelector('.kc-stage')) el.innerHTML = markup();
        // dentro del cuadro de contenido, no a pantalla completa
        var h = document.querySelector('.os-main');
        if (h && el.parentNode !== h) h.appendChild(el);
        el.onclick = function () { KC.hide(true); };
        bindTilt(el);
        return el;
    }

    function setText(el, o) {
        o = o || {};
        var t = el.querySelector('#curtain-title'), s = el.querySelector('#curtain-sub'), i = el.querySelector('#curtain-icon');
        if (t && o.title != null) t.textContent = o.title;
        if (s && o.sub != null) s.textContent = o.sub;
        if (i && o.icon) i.textContent = o.icon;
    }

    // Continuidad entre páginas: la cortina de salida anota la hora; la de llegada
    // adelanta todas sus animaciones ese tiempo, así NO se reinicia ni se corta.
    var STAMP = 'kinet_curtain_t';
    function stamp(o) {
        var c = '', rgb = '';
        try { var cs = getComputedStyle(document.body); c = cs.getPropertyValue('--role-color').trim(); rgb = cs.getPropertyValue('--role-rgb').trim(); } catch (e) {}
        try { sessionStorage.setItem(STAMP, JSON.stringify({ t: Date.now(), o: o || {}, c: c, rgb: rgb })); } catch (e) {}
    }
    function peek() {
        try {
            var r = JSON.parse(sessionStorage.getItem(STAMP) || 'null');
            if (r && r.t && Date.now() - r.t >= 0 && Date.now() - r.t <= 7000) return r;
        } catch (e) {}
        return null;
    }
    function resume(el) {
        var r = peek(), t = r ? r.t : 0;
        try { sessionStorage.removeItem(STAMP); } catch (e) {}
        var dt = Date.now() - t;
        if (!t) return;
        try {
            void el.offsetWidth;
            el.getAnimations({ subtree: true }).forEach(function (a) {
                try { a.currentTime = dt; } catch (e) {}
            });
        } catch (e) {}
    }

    var KC = {
        NAV_MS: NAV_MS,
        markup: markup,
        // Cortina ya visible al cargar la página (llamar justo después del <div id="kinet-funny-curtain">)
        fill: function (o) {
            var el = document.getElementById('kinet-funny-curtain');
            if (!el) return;
            el.className = 'kc kc-on';
            var prev = peek();
            // mismo mensaje que mostró la página anterior: la cortina continúa, no se "repite" con otro texto
            if (prev && prev.o && (prev.o.title || prev.o.sub)) o = prev.o;
            el.innerHTML = markup(o);
            // mismo color de rol que la página anterior (si no, parpadea verde→ámbar al cargar)
            if (prev && prev.c) { el.style.setProperty('--role-color', prev.c); if (prev.rgb) el.style.setProperty('--role-rgb', prev.rgb); }
            resume(el);
            el.onclick = function () { KC.hide(true); };
            bindTilt(el);
            document.addEventListener('DOMContentLoaded', function () {
                ensure();
                setTimeout(function () { KC.hide(true); }, FAILSAFE_MS);
            });
        },
        show: function (o) {
            var el = ensure();
            clearTimeout(leaveTimer);
            el.innerHTML = markup(o);
            setText(el, o);
            el.classList.remove('curtain-hidden', 'kc-leaving', 'curtain-exit-active');
            el.classList.remove('kc-on'); void el.offsetWidth; el.classList.add('kc-on');
            stamp(o);
            return el;
        },
        hide: function (force) {
            var el = document.getElementById('kinet-funny-curtain');
            if (!el || el.classList.contains('curtain-hidden')) return;
            var wait = 0;
            if (!force && window.performance && performance.now) wait = Math.max(0, MIN_SHOW_MS - (performance.now() - T0));
            clearTimeout(leaveTimer);
            leaveTimer = setTimeout(function () {
                el.classList.remove('curtain-exit-active');
                el.classList.add('kc-leaving');
                leaveTimer = setTimeout(function () {
                    el.classList.add('curtain-hidden');
                    el.classList.remove('kc-on', 'kc-leaving');
                    el.style.removeProperty('--role-color'); el.style.removeProperty('--role-rgb');
                }, 430);
            }, wait);
        }
    };
    window.KinetCurtain = KC;
})();
