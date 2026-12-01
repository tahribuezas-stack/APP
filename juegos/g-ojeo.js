/* KINET OS · Juego 1 · Ojeador de fichas (escáner de fichas). Sin registro. */
(function () {
  'use strict';
  var T = 20, ROUNDS = 3, FLAWS = [3, 4, 5];
  /* Perfiles correctos (coherentes entre sí) y fallos variados por módulo, para que las fichas no se repitan. */
  var PROF = {
    futbol: [
      { pos: 'Extremo derecho · pie derecho', phys: '1,76 m · 66 kg · 30 m en 4,3 s · salto 38 cm', stat: '24/25 · Juvenil A · 27 PJ · 9 goles · 6 asistencias', bio: 'Extremo veloz, bueno en el 1 contra 1 y con llegada. Busco un club con proyecto de cantera.' },
      { pos: 'Pivote defensivo · pie derecho', phys: '1,81 m · 73 kg · Yo-Yo test nivel 19,2 · salto 41 cm', stat: '24/25 · Cadete A · 29 PJ · 2 goles · 87 % de pases completados', bio: 'Pivote posicional con buena lectura del juego y salida limpia. Busco un club que apueste por la formación.' },
      { pos: 'Central zurdo', phys: '1,84 m · 75 kg · 30 m en 4,4 s · salto 45 cm', stat: '24/25 · Juvenil B · 26 PJ · 3 goles · 71 % de duelos aéreos ganados', bio: 'Central zurdo, fuerte en el juego aéreo y con salida de balón. Busco un entorno competitivo y con seguimiento.' },
      { pos: 'Portero · guante diestro', phys: '1,87 m · 76 kg · envergadura 1,91 m · salto 44 cm', stat: '24/25 · Cadete A · 24 PJ · 9 porterías a cero · 68 % de paradas', bio: 'Portero con buen juego de pies y mando en el área. Busco un club con entrenador de porteros.' },
      { pos: 'Delantero centro · pie derecho', phys: '1,79 m · 70 kg · 30 m en 4,2 s · salto 40 cm', stat: '24/25 · Juvenil A · 25 PJ · 17 goles · 4 asistencias', bio: 'Delantero de área, rápido en el desmarque y fino en el remate. Busco un equipo que juegue arriba.' },
      { pos: 'Mediapunta · pie izquierdo', phys: '1,72 m · 62 kg · 30 m en 4,4 s · salto 36 cm', stat: '24/25 · Infantil · 22 PJ · 8 goles · 12 asistencias', bio: 'Mediapunta zurdo, último pase y llegada desde segunda línea. Busco un club con buen fútbol base.' },
      { pos: 'Lateral izquierdo · zurdo', phys: '1,74 m · 64 kg · 30 m en 4,2 s · Yo-Yo test nivel 20,1', stat: '24/25 · Cadete B · 28 PJ · 4 goles · 9 asistencias', bio: 'Lateral de ida y vuelta, buen centro y mucha resistencia. Busco un club con competición exigente.' },
      { pos: 'Mediocentro · ambos perfiles', phys: '1,77 m · 68 kg · Yo-Yo test nivel 19,8 · salto 39 cm', stat: '24/25 · Juvenil B · 30 PJ · 5 goles · 7 asistencias · 84 % de pases', bio: 'Mediocentro de ritmo y llegada, cómodo con las dos piernas. Busco un grupo que trabaje en equipo.' }
    ],
    baloncesto: [
      { pos: 'Escolta · diestro', phys: '1,88 m · 74 kg · salto vertical 62 cm', stat: '24/25 · Cadete · 18 PJ · 14,2 pts · 6,1 reb · 3,4 ast', bio: 'Escolta de buen tiro exterior y defensa activa. Busco un equipo que trabaje la formación.' },
      { pos: 'Base · zurdo', phys: '1,79 m · 66 kg · salto vertical 55 cm', stat: '24/25 · Junior · 22 PJ · 9,8 pts · 7,3 ast · 2,1 rob', bio: 'Base dirigente, buena visión de juego y control del ritmo. Busco un club con trabajo individual.' },
      { pos: 'Alero · diestro', phys: '1,94 m · 80 kg · salto vertical 66 cm', stat: '24/25 · Cadete · 20 PJ · 12,5 pts · 5,4 reb · 38 % en triples', bio: 'Alero versátil, buen tiro y defensa sobre perímetro. Busco un equipo con juego rápido.' },
      { pos: 'Ala-pívot · diestro', phys: '2,02 m · 88 kg · salto vertical 58 cm', stat: '24/25 · Junior · 21 PJ · 11,1 pts · 9,6 reb · 1,8 tapones', bio: 'Ala-pívot con trabajo en la pintura y buen rebote. Busco un club con preparador físico.' },
      { pos: 'Pívot · diestro', phys: '2,08 m · 95 kg · envergadura 2,15 m', stat: '24/25 · Junior · 19 PJ · 10,3 pts · 11,2 reb · 2,6 tapones', bio: 'Pívot de presencia en el aro, buen bloqueo y pocas faltas. Busco un grupo con dirección técnica.' },
      { pos: 'Escolta tirador · diestro', phys: '1,85 m · 72 kg · salto vertical 60 cm', stat: '24/25 · Cadete · 17 PJ · 15,6 pts · 41 % en triples', bio: 'Tirador de rango y buen movimiento sin balón. Busco un equipo con sistema ofensivo.' },
      { pos: 'Base · diestro', phys: '1,76 m · 63 kg · salto vertical 54 cm', stat: '24/25 · Infantil · 20 PJ · 8,9 pts · 6,8 ast · 3,0 rob', bio: 'Base rápido, defensa a toda pista y buen pase. Busco un club con formación de base.' },
      { pos: 'Alero · zurdo', phys: '1,91 m · 77 kg · salto vertical 64 cm', stat: '24/25 · Junior · 23 PJ · 13,0 pts · 6,2 reb · 2,2 rob', bio: 'Alero físico, bueno en transición y con defensa fuerte. Busco un equipo que corra la pista.' }
    ],
    tenis: [
      { pos: 'Jugador de fondo · diestro, revés a dos manos', phys: '1,82 m · 70 kg · test de saque 168 km/h', stat: 'Ranking regional sub-16: n.º 12 · 18 victorias y 6 derrotas en 24/25', bio: 'Jugador de fondo regular, buen resto y mentalidad competitiva. Busco academia con calendario.' },
      { pos: 'Jugador agresivo de fondo · diestro, revés a una mano', phys: '1,70 m · 58 kg · test de saque 142 km/h', stat: 'Ranking regional sub-18: n.º 9 · 21 victorias y 7 derrotas en 24/25', bio: 'Jugador de ritmo alto, derecha potente y buena actitud. Busco un club con entrenamiento individual.' },
      { pos: 'Jugador de saque-volea · zurdo', phys: '1,88 m · 77 kg · test de saque 181 km/h', stat: 'Ranking nacional sub-16: n.º 74 · 15 victorias y 8 derrotas en 24/25', bio: 'Zurdo de saque y volea, mano rápida en la red. Busco un entorno con trabajo de transición.' },
      { pos: 'Contraatacante · diestro, revés a dos manos', phys: '1,78 m · 66 kg · test de saque 152 km/h', stat: 'Ranking provincial sub-14: n.º 4 · 24 victorias y 5 derrotas en 24/25', bio: 'Jugador defensivo que contraataca, muy sólido de cabeza. Busco una academia con preparación física.' },
      { pos: 'Jugador de dobles y fondo · diestro', phys: '1,80 m · 69 kg · test de saque 160 km/h', stat: 'Ranking regional sub-16: n.º 21 · 14 victorias y 9 derrotas en 24/25 · 2 títulos de dobles', bio: 'Jugador de dobles con buena red y resto. Busco un grupo con calendario de equipos.' },
      { pos: 'Jugador de fondo · zurdo, revés a dos manos', phys: '1,66 m · 55 kg · test de saque 138 km/h', stat: 'Ranking regional sub-14: n.º 6 · 19 victorias y 4 derrotas en 24/25', bio: 'Zurdo de fondo, regular y con buen resto. Busco una academia con competición internacional.' },
      { pos: 'Jugador de fondo · diestro, revés a una mano', phys: '1,85 m · 73 kg · test de saque 172 km/h', stat: 'Ranking regional sub-18: n.º 15 · 17 victorias y 10 derrotas en 24/25', bio: 'Revés a una mano y mucha variedad. Busco un entrenador que trabaje el saque.' },
      { pos: 'Jugador completo de pista rápida · diestro', phys: '1,83 m · 71 kg · test de saque 175 km/h', stat: 'Ranking nacional sub-18: n.º 58 · 20 victorias y 8 derrotas en 24/25', bio: 'Saque y derecha como armas, juego agresivo. Busco un programa con torneos nacionales.' }
    ],
    running: [
      { pos: 'Mediofondista 400 / 800 m', phys: '1,74 m · 60 kg · FC reposo 48 · test Cooper 3.100 m', stat: '400 m: 53,8 s (pista, 03/2025) · 800 m: 2:04,1 (05/2025)', bio: 'Mediofondista con buen final. Busco un grupo de entrenamiento con seguimiento técnico.' },
      { pos: 'Velocista 100 / 200 m', phys: '1,78 m · 68 kg · 30 m lanzados en 3,3 s', stat: '100 m: 11,2 s (viento +0,8, 05/2025) · 200 m: 22,9 s (06/2025)', bio: 'Velocista explosivo, buena salida y técnica. Busco un club con pista y trabajo de fuerza.' },
      { pos: 'Fondista 5.000 m', phys: '1,72 m · 58 kg · FC reposo 44 · test Cooper 3.250 m', stat: '5.000 m: 15:48 (pista, 04/2025) · 3.000 m: 8:55 (02/2025)', bio: 'Fondista regular con buen ritmo sostenido. Busco un grupo con seguimiento de cargas.' },
      { pos: 'Corredor de 1.500 m', phys: '1,76 m · 62 kg · FC reposo 46 · test Cooper 3.150 m', stat: '1.500 m: 4:09,3 (pista, 05/2025) · 800 m: 2:03,5 (04/2025)', bio: 'Mediofondista de punta de velocidad final. Busco un entrenador que trabaje la táctica de carrera.' },
      { pos: 'Corredor de 3.000 m obstáculos', phys: '1,80 m · 66 kg · FC reposo 47 · salto de vallas técnico', stat: '3.000 m obstáculos: 9:42 (pista, 06/2025)', bio: 'Obstáculos con buena técnica de valla y río. Busco un club con calendario nacional.' },
      { pos: 'Corredor de 10 km en ruta', phys: '1,75 m · 61 kg · FC reposo 45 · VO2 máx. estimado 66', stat: '10 km: 33:40 (ruta, 03/2025) · 5 km: 16:20 (01/2025)', bio: 'Corredor de ruta con buen ritmo y constancia. Busco un equipo con competiciones populares.' },
      { pos: 'Vallista 400 m vallas', phys: '1,82 m · 70 kg · salto de longitud 6,05 m', stat: '400 m vallas: 58,9 s (pista, 05/2025) · 400 m: 52,6 s (04/2025)', bio: 'Vallista de zancada larga y buena técnica. Busco un grupo de entrenamiento con preparación física.' },
      { pos: 'Corredor de cross y campo a través', phys: '1,73 m · 59 kg · FC reposo 46 · test Cooper 3.200 m', stat: 'Cross: 4.º en el campeonato provincial sub-18 (01/2025) · 3.000 m: 9:02', bio: 'Corredor de cross, fuerte en subidas y barro. Busco un club con trabajo de fuerza y movilidad.' }
    ]
  };
  var BAD = {
    futbol: {
      pos: ['Portero, delantero, central y mediapunta (polivalente)', 'Juego en todas las posiciones, ¡donde me pongas!', 'Delantero y portero, según el día', 'Defensa, medio, extremo y lo que haga falta', 'Posición: crack', 'Centrocampista, lateral, extremo y delantero (me da igual)'],
      phys: ['Altura 2,31 m · Peso 41 kg · «muy rápido»', '1,95 m · 55 kg · 30 m en 2,1 s', 'Rápido, fuerte y alto (no me he medido)', 'Salto 2 m · 30 m en 3 s · pesa 38 kg', '1,40 m · 95 kg · «muy ágil»', 'Altura: normal · peso: normal · velocidad: máxima'],
      stat: ['Muchos goles y asistencias esta temporada', 'Marco todos los partidos', '+100 goles en mi vida (no recuerdo cuándo)', 'Más de 50 goles esta temporada (sin equipo ni competición)', 'Mejor jugador de la liga según mi madre y mi tío', 'Siempre soy el mejor del campo'],
      bio: ['Soy el mejor, lo doy todo, un crack total. Ficha por mí ya.', 'Nadie me para. Si me ves jugar, me quieres fichar. Escríbeme ya.', 'Ficho por cualquiera, solo quiero ser famoso. Pagadme bien.', 'El próximo Balón de Oro está aquí. No hay más que hablar.', 'Hola!!! soy muy bueno jajaja ficharme porfa porfa', 'Mi sueño es jugar en primera mañana. Si no, me enfado.']
    },
    baloncesto: {
      pos: ['Base, alero, ala-pívot y pívot (hago de todo)', 'Juego de 1 a 5, no me importa', 'Base y pívot a la vez, según me convenga', 'Anotador total (sin posición fija)', 'Posición: estrella', 'Escolta, alero y pívot según el rival'],
      phys: ['Altura 2,31 m · Peso 41 kg · «salto de locos»', '1,70 m · 120 kg · salto vertical 1,20 m', 'Alto, fuerte y con mucho salto (no medido)', '2,25 m · 60 kg · mata sin salto', 'Altura: «grande» · peso: «normal» · salto: «brutal»', 'Salto vertical 1,5 m · envergadura 3 m'],
      stat: ['Máximo anotador de mi liga, muy bueno', 'Meto 40 puntos por partido', 'Siempre el mejor del equipo', 'Mejor jugador del colegio (nadie me ha medido)', 'Más de 30 puntos de media (sin liga ni temporada)', 'Triples a todas horas, nunca fallo'],
      bio: ['Nadie me para, soy un crack del baloncesto. Contratadme.', 'Soy el próximo MVP. Ficha por mí antes de que sea tarde.', 'Hago mates sin esfuerzo, tiro triples sin mirar. Pagadme bien.', 'Mi equipo sin mí no gana. Os lo aseguro.', 'Hola!!! juego muy bien jajaja ficharme', 'El mejor de la historia de mi pabellón. Escribidme.']
    },
    tenis: {
      pos: ['Fondo, red, saque-volea y defensa: todo a la vez', 'Juego en todas las superficies y todos los estilos', 'Fondo y red, pero solo cuando me apetece', 'Todoterreno sin debilidades', 'Posición: campeón', 'Zurdo, diestro y ambidiestro según el punto'],
      phys: ['Altura 2,31 m · Peso 41 kg · «saque brutal»', '1,95 m · 60 kg · saque a 300 km/h', 'Saque de campeón (no medido)', '1,50 m · 100 kg · «muy rápido»', 'Altura: normal · saque: máximo', 'Resistencia infinita'],
      stat: ['Ganador de muchísimos torneos importantes', 'Siempre gano a todos', 'Imbatible en mi zona (sin torneos ni fechas)', 'Más de 200 victorias seguidas', 'Mejor jugador del club según mi padre', 'Ranking altísimo (no sé cuál)'],
      bio: ['El mejor jugador de mi zona, imbatible. Hablad conmigo.', 'Soy el futuro número uno. Ficha por mí ya.', 'Nadie me gana. Solo busco un patrocinador millonario.', 'Hola!!! juego muy bien al tenis jajaja', 'No necesito entrenador, ya lo sé todo. Pagadme.', 'El próximo campeón del Grand Slam soy yo. Escribidme.']
    },
    running: {
      pos: ['Corredor de 100 m, 5K, maratón y obstáculos', 'Corro todas las distancias, de 100 m a ultra', 'Velocista y maratoniano a la vez', 'Corredor total (sin especialidad)', 'Posición: rayo', 'Corro todo: pista, ruta, montaña y obstáculos'],
      phys: ['Altura 2,31 m · Peso 41 kg · «vuelo»', 'FC reposo 20 · 100 m en 8 s', '1,60 m · 110 kg · «muy ligero»', 'Fuerte y rápido (sin datos)', 'VO2 máx. 120 · zancada de 3 m', 'Altura: normal · peso: normal · velocidad: máxima'],
      stat: ['Muy rápido, la mejor marca de mi club', 'Gano todas las carreras en las que participo', '100 m en 9,5 s (sin cronometraje oficial)', 'Maratón en 2 h 05 min (sin carrera ni fecha)', 'Mejor corredor de mi barrio según mis amigos', 'Mis marcas son secretas'],
      bio: ['Soy una máquina, nadie corre como yo. Entrenadme.', 'Más rápido que cualquiera, ficha por mí ya.', 'Quiero ser el campeón olímpico mañana. Pagadme.', 'Nadie me alcanza, ni en coche. Escribidme.', 'Hola!!! corro muy rápido jajaja entrenadme porfa', 'El Usain Bolt de mi barrio. No hay más que hablar.']
    }
  };
  var COM = {
    foto: { lab: 'Foto', tip: 'La foto es lo primero que ve un ojeador: cuerpo entero, equipación y buena luz.',
      ok: ['Foto de cuerpo entero con la equipación del club y fondo limpio', 'Foto reciente de frente, con luz natural, equipación y sin filtros', 'Retrato nítido y foto de acción con el dorsal visible', 'Foto de cuerpo entero en la instalación deportiva, buena luz y cara descubierta', 'Foto de frente con ropa deportiva lisa y fondo neutro', 'Imagen cuidada: cara visible, equipación y fondo despejado'],
      bad: ['Selfie en el espejo, borrosa, con gafas de sol y un filtro', 'Foto de una discoteca donde solo se ve media cara', 'Foto con el móvil, de lejos, de espaldas y a contraluz', 'Foto de otro deportista famoso («la mía no me gusta»)', 'Foto de grupo de 22 personas, sin decir cuál soy', 'Captura de pantalla de una foto con marca de agua'] },
    vid: { lab: 'Vídeo', tip: 'Entre 60 y 120 s: empieza por tu mejor acción y señala quién eres.',
      ok: ['Vídeo de 90 s con tus mejores acciones y el minuto de cada una', 'Resumen de 80 s con 6 acciones, nombre y dorsal al inicio', 'Vídeo de 1:30 con jugadas de dos partidos distintos y cámara estable', 'Recopilación de 2 minutos con un rótulo que dice quién eres, club y dorsal', 'Vídeo de 100 s: 5 acciones de competición y 2 de entrenamiento, bien editado', 'Vídeo de 75 s con tus mejores acciones, bien iluminado y tu nombre en pantalla'],
      bad: ['Vídeo de 14 minutos sin cortar, sin saber quién eres en la imagen', 'Vídeo de 20 s que acaba antes de que ocurra la acción', 'Vídeo de un amistoso de hace 4 años con mala calidad', 'Vídeo con música a todo volumen y efectos de explosiones', 'Solo vídeos entrenando solo, sin ninguna competición', 'Un enlace que no abre: «mira mi Instagram»', 'Vídeo vertical grabado a 20 metros, sin zoom'] },
    con: { lab: 'Contacto', tip: 'Un contacto serio y, si eres menor, el de tu tutor legal.',
      ok: ['{n}@correo.es · Tutor: 600 123 456', 'Correo: {n}@mail.es · Teléfono del tutor legal: 611 222 333', 'Tutor legal: 622 345 678 · Correo: {n}@correo.es', 'Correo propio: {n}@correo.es · Tutor legal: 633 456 789 (tardes)', 'Tutor legal: 644 567 890 · Correo: {n}@correo.es', 'Correo: {n}@correo.es · Tutor legal y club: 655 678 901'],
      bad: ['pichichi_2009_xx@hotmail.com', 'crack_del_barrio_99@gmail.com', 'Sin contacto: escribidme por Instagram', 'Teléfono del jugador a todas horas (sin tutor)', '666 666 666 · «no cojo llamadas de números raros»', 'Mi nick de videojuegos: xX_Killer_Xx', 'Contacto privado, no hay forma de dar conmigo'] },
    tray: { lab: 'Trayectoria', tip: 'Concreta club, años y competición. Los adjetivos no se pueden comprobar.',
      ok: ['CD Albatros (2019–25) · Selección provincial sub-15 (2024)', 'UD Costa Norte (2020–25) · Campeón provincial infantil (2023)', 'Sporting Ámbar (2018–22) · Atlético Brisa (2022–25) · Convocado a la selección regional (2024)', 'FC Aurora (2021–25) · Subcampeón de liga cadete 24/25', 'Escuela municipal (2017–20) · Real Montaña (2020–25)', 'CD Cierzo (2019–25) · MVP del torneo de Navidad 2024'],
      bad: ['Campeón de todo con equipos muy importantes', 'He jugado en equipos grandes (no digo cuáles)', 'Campeón del mundo juvenil (2019, en mi barrio)', 'Pasé por muchísimos clubes y todos me querían', 'Entrenado por los mejores técnicos del país', 'Probado por equipos de primera (sin fechas ni nombres)'] }
  };
  var KEYS = ['foto', 'pos', 'phys', 'stat', 'tray', 'vid', 'con', 'bio'];
  var LABEL = { pos: 'Posición', phys: 'Físico', stat: 'Estadísticas', bio: 'Biografía' };
  var TIPS = { pos: 'Una posición principal y, como mucho, una secundaria. Quien juega en todo no destaca en nada.', phys: 'Datos creíbles y medibles. Si algo es imposible, el ojeador desconfía de toda la ficha.', stat: 'Estadísticas siempre con temporada, equipo y competición. Sin contexto, no valen.', bio: 'Dos líneas con hechos: quién eres como jugador y qué buscas. Sin autobombo.' };
  var stage = KG.$('#kg-stage'), R, raf = 0;

  function ficha(rnd, nFlaws) {
    var pr = PROF[KG.sport][Math.floor(rnd() * PROF[KG.sport].length)], bd = BAD[KG.sport], p = KG.person(rnd), age = 14 + Math.floor(rnd() * 5);
    var bad = KG.shuffle(KEYS, rnd).slice(0, nFlaws), m = {};
    var pk = function (a) { return a[Math.floor(rnd() * a.length)]; };
    KEYS.forEach(function (k) {
      var isBad = bad.indexOf(k) >= 0, t, tip, lab;
      if (COM[k]) { lab = COM[k].lab; t = pk(isBad ? COM[k].bad : COM[k].ok); tip = COM[k].tip; if (k === 'con') t = t.replace('{n}', (p.first + '.' + p.last).toLowerCase().replace(/[áéíóú]/g, function (c) { return 'aeiou'['áéíóú'.indexOf(c)]; })); }
      else { lab = LABEL[k]; t = isBad ? pk(bd[k]) : pr[k]; tip = TIPS[k]; }
      m[k] = { k: k, lab: lab, t: t, bad: isBad, tip: tip };
    });
    return { name: p.full, age: age, id: 'KN-' + (1000 + Math.floor(rnd() * 8999)), m: m, nBad: nFlaws };
  }

  function intro() {
    var best = KG.get('ojeo_' + KG.sport, 0);
    stage.innerHTML = '<div class="oj oj-intro"><div class="oj-ig"><small class="kg-mono">Modo ojeador · ' + KG.sports[KG.sport].n + '</small><h2>Tienes <em>20 segundos</em><br>por ficha.</h2><p>Un ojeador lee decenas de fichas al día. Detecta los datos que le harían descartar a un jugador antes de que termine la cuenta atrás.</p>' +
      '<div class="tr-meta"><span><b>3</b>fichas</span><span><b>20 s</b>cada una</span><span><b>' + (best || '—') + '</b>tu récord</span></div><button class="kg-btn pri" id="oj-go" type="button">Empezar a ojear</button></div>' +
      '<div class="oj-demo" aria-hidden="true"><div class="oj-scanbox"><i></i><b></b><span>ESCANEANDO FICHA…</span></div></div></div>';
    KG.$('#oj-go').addEventListener('click', function () { R = { i: 0, score: 0, hit: 0, tot: 0, fp: 0, missTips: {} }; round(); });
  }

  function round() {
    var seed = KG.hash(KG.sport + Date.now() + R.i), f = ficha(KG.rng(seed), FLAWS[R.i]); R.f = f; R.flag = {}; R.state = 'ready';
    var mods = KEYS.map(function (k) { var o = f.m[k]; return '<button class="oj-m" type="button" data-k="' + k + '" style="grid-area:' + k + '"><small>' + o.lab + '</small>' + (k === 'foto' ? '<span class="oj-ph"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="22" r="10"/><path d="M12 56c2-12 10-18 20-18s18 6 20 18"/></svg></span>' : '') + '<span class="oj-t">' + KG.esc(o.t) + '</span><em class="oj-fl">⚑</em><i class="oj-res"></i></button>'; }).join('');
    stage.innerHTML = '<div class="oj"><div class="oj-hud"><div><small class="kg-mono">Ficha ' + (R.i + 1) + '/' + ROUNDS + ' · ' + f.id + '</small><b class="oj-nm">' + KG.esc(f.name) + ' <span>· ' + f.age + ' años</span></b></div>' +
      '<div class="oj-fi"><span class="kg-mono">Marcados</span><b id="oj-cnt">0</b></div>' +
      '<div class="oj-ring"><svg viewBox="0 0 60 60"><circle class="bg" cx="30" cy="30" r="26"/><circle class="fg" id="oj-fg" cx="30" cy="30" r="26"/></svg><b id="oj-sec">' + T + '</b></div></div>' +
      '<div class="oj-dos" id="oj-dos">' + mods + '<div class="oj-laser"></div><div class="oj-cv c1"></div><div class="oj-cv c2"></div><div class="oj-cv c3"></div><div class="oj-cv c4"></div>' +
      '<div class="oj-cover" id="oj-cover"><div><small class="kg-mono">Ficha lista</small><h2>Ficha ' + (R.i + 1) + ' de ' + ROUNDS + '</h2><p>Hay ' + f.nBad + ' fallos. Toca lo que un ojeador descartaría. Ojo: cada falsa alarma resta puntos.</p><button class="kg-btn pri" id="oj-start" type="button">Mostrar ficha · ' + T + ' s</button></div></div></div>' +
      '<div class="oj-bt"><span class="oj-msg" id="oj-msg">Toca los datos sospechosos para marcarlos.</span><button class="kg-btn" id="oj-end" type="button" disabled>Enviar informe</button></div></div>';
    KG.$('#oj-start').addEventListener('click', go);
    KG.$$('.oj-m').forEach(function (b) { b.addEventListener('click', function () { if (R.state !== 'play') return; var k = b.dataset.k; R.flag[k] = !R.flag[k]; b.classList.toggle('flag', R.flag[k]); KG.beep(R.flag[k] ? 740 : 520, .05, 'triangle', .05); KG.$('#oj-cnt').textContent = Object.keys(R.flag).filter(function (x) { return R.flag[x]; }).length; }); });
    KG.$('#oj-end').addEventListener('click', function () { finishRound(true); });
  }

  function go() {
    R.state = 'play'; KG.$('#oj-cover').classList.add('off'); KG.$('#oj-dos').classList.add('scan'); KG.$('#oj-end').disabled = false; KG.sfx.tick();
    R.t0 = performance.now(); var fg = KG.$('#oj-fg'), sec = KG.$('#oj-sec'), C = 2 * Math.PI * 26; fg.style.strokeDasharray = C;
    (function tick() {
      var left = T - (performance.now() - R.t0) / 1000; if (R.state !== 'play') return;
      fg.style.strokeDashoffset = C * (1 - Math.max(0, left) / T); sec.textContent = Math.max(0, Math.ceil(left)); KG.$('.oj-ring').classList.toggle('lo', left < 4.2);
      if (left <= 0) return finishRound(false);
      raf = requestAnimationFrame(tick);
    })();
  }

  function finishRound(early) {
    if (R.state !== 'play') return; R.state = 'done'; cancelAnimationFrame(raf);
    var left = Math.max(0, T - (performance.now() - R.t0) / 1000), hit = 0, fp = 0, miss = [], f = R.f;
    KEYS.forEach(function (k) {
      var b = KG.$('.oj-m[data-k="' + k + '"]'), o = f.m[k], fl = !!R.flag[k], res = KG.$('.oj-res', b);
      if (o.bad && fl) { hit++; b.classList.add('hit'); res.textContent = '✔ Fallo detectado'; }
      else if (o.bad && !fl) { miss.push(o); b.classList.add('miss'); res.textContent = '✘ Se te escapó'; }
      else if (!o.bad && fl) { fp++; b.classList.add('fp'); res.textContent = '≈ Estaba bien'; }
      else b.classList.add('okm');
    });
    var pts = hit * 120 - fp * 100 + (early && hit === f.nBad && !fp ? Math.round(left * 10) : 0); pts = Math.max(0, pts);
    var nFl = hit + fp, spam = nFl >= f.nBad + 3;
    R.score += pts; R.hit += hit; R.tot += f.nBad; R.fp += fp; miss.forEach(function (o) { R.missTips[o.tip] = 1; });
    KG.$('#oj-dos').classList.remove('scan'); KG.$('#oj-dos').classList.add('done');
    if (hit === f.nBad && !fp) { KG.sfx.ok(); var r = KG.$('#oj-dos').getBoundingClientRect(); KG.burst(r.left + r.width / 2, r.top + r.height / 2, 'var(--kc)', 24); } else KG.sfx.bad();
    var msg = KG.$('#oj-msg'); msg.innerHTML = '<b>' + hit + '/' + f.nBad + '</b> fallos detectados' + (fp ? ' · ' + fp + ' falsa' + (fp > 1 ? 's' : '') + ' alarma' + (fp > 1 ? 's' : '') : '') + ' · <b>+' + pts + '</b>' + (spam ? '<br><i>Marcarlo casi todo no es ojear: cada falsa alarma resta 100 puntos.</i>' : miss.length ? '<br><i>' + KG.esc(miss[0].tip) + '</i>' : '');
    var end = KG.$('#oj-end'); end.disabled = false; end.textContent = R.i + 1 >= ROUNDS ? 'Ver informe final' : 'Siguiente ficha'; end.classList.add('pri');
    end.replaceWith(end.cloneNode(true)); KG.$('#oj-end').addEventListener('click', function () { R.i++; if (R.i >= ROUNDS) final(); else round(); });
  }

  function final() {
    var key = 'ojeo_' + KG.sport, best = KG.get(key, 0), rec = R.score > best; if (rec) KG.set(key, R.score);
    var pct = Math.round(Math.max(0, R.hit - R.fp * 0.85) / R.tot * 100), t = pct >= 92 ? 'Director deportivo' : pct >= 75 ? 'Ojeador senior' : pct >= 50 ? 'Ojeador' : pct >= 25 ? 'Ojeador junior' : 'Aún sin ojo clínico';
    var tips = Object.keys(R.missTips).slice(0, 2);
    KG.sheet({
      game: 'ojeador-de-fichas', kicker: 'Informe de ojeo · ' + KG.sports[KG.sport].n, big: R.score, title: t, bigSize: 190,
      lines: [R.hit + ' de ' + R.tot + ' fallos detectados · precisión neta ' + pct + ' %', R.fp ? R.fp + ' falsa' + (R.fp > 1 ? 's' : '') + ' alarma' + (R.fp > 1 ? 's' : '') + ' (restan puntos)' : 'Sin falsas alarmas', rec ? '🏆 ¡Nuevo récord!' : 'Tu récord: ' + best],
      tip: tips.length ? '<b>Para tu ficha real:</b> ' + KG.esc(tips[0]) : '<b>Para tu ficha real:</b> cuida foto, vídeo, contacto y datos con contexto. Así te lee un ojeador.',
      shareText: 'Soy «' + t + '» en el juego Ojeador de fichas de KINET: ' + pct + ' % de precisión. ¿Y tú?', shareUrl: location.origin + '/juegos/ojeador-de-fichas.html?d=' + KG.sport,
      again: function () { R = { i: 0, score: 0, hit: 0, tot: 0, fp: 0, missTips: {} }; round(); }, ctaTitle: 'Crea tu ficha deportiva real', ctaText: 'La ficha PRO de KINET te ayuda a presentar foto, vídeo y datos como le gusta a un ojeador.', win: pct >= 50
    });
  }
  KG.onSport(function () { cancelAnimationFrame(raf); intro(); });
  intro();
})();
