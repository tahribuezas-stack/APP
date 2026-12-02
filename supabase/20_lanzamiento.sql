-- ============================================================================================
-- 20 · LANZAMIENTO (dic. 2026)
-- · launch_reveals: las revelaciones del calendario. Cada una solo se puede leer a partir de su fecha
--   (el servidor decide, así nadie puede ver antes las que faltan mirando el código de la página).
-- · launch_waitlist: la lista «Avísame el 1 de enero» (solo el correo y de dónde vino).
-- · push_subs: avisos en el móvil o el ordenador de quien tiene KINET instalado y los acepta.
-- · page_hits: analítica propia y sin cookies (página, web de origen, campaña y tipo de dispositivo; sin IP ni datos personales).
-- Nadie puede leer ni escribir directamente las tres últimas tablas: todo pasa por funciones con límites.
-- Se puede ejecutar más de una vez sin problema.
-- ============================================================================================

-- 1 · Revelaciones
create table if not exists public.launch_reveals (
  n int primary key,
  unlock_at timestamptz not null,
  branch text not null,
  title text not null,
  body text not null,
  cta text,
  href text
);
alter table public.launch_reveals enable row level security;
revoke all on public.launch_reveals from public, anon, authenticated;
grant select on public.launch_reveals to anon, authenticated;
drop policy if exists reveals_open on public.launch_reveals;
create policy reveals_open on public.launch_reveals for select using (unlock_at <= now());

insert into public.launch_reveals (n, unlock_at, branch, title, body, cta, href) values
  (1, '2026-12-04 20:00+01', 'deportista', 'El Vestuario', 'Cada mañana, un check-in de veinte segundos: cómo has dormido, cómo llegas y qué te duele. Con eso tu cuerpo técnico decide qué te toca hoy.', 'Ver cómo funciona', '/#ecosistema'),
  (2, '2026-12-07 20:00+01', 'deportista', 'Tu cuerpo técnico', 'Preparador, fisio, nutricionista y analista. Conocen tu deporte, tu posición y tus datos, y se ponen de acuerdo antes de responderte.', 'Conocer a los cuatro', '/#ecosistema'),
  (3, '2026-12-10 20:00+01', 'juegos', 'Ranking global', 'Los juegos de KINET ya tienen clasificación. El 1 de enero empieza la oficial: el número 1 de cada juego se lleva un mes de KINET Pro.', 'Jugar ahora', '/juegos/'),
  (4, '2026-12-13 20:00+01', 'deportista', 'KINET Card', 'Tu carta de deportista con tus datos reales. Cuatro rarezas: Bronce, Plata, Oro 24K y Holo Élite. Se gana, no se compra.', 'Ver la carta', '/#card-section'),
  (5, '2026-12-16 20:00+01', 'entrenador', 'Pizarra táctica 3D', 'Dibuja la jugada, muévela paso a paso y compártela con tu equipo. En fútbol, baloncesto, tenis y running.', 'Ver la pizarra', '/#analizador-section'),
  (6, '2026-12-19 20:00+01', 'ojeador', 'KINET Vision', 'Sube un clip y recibe un informe de la técnica: zancada, golpeo, aceleración. Para mejorar tú y para que te vean.', 'Ver KINET Vision', '/#vision-section'),
  (7, '2026-12-22 20:00+01', 'entrenador', 'Tu plantilla, planificada', 'Microciclos, tareas y control de cargas de todo tu equipo, con informes en PDF listos para el vestuario.', 'Ver para entrenadores', '/#ecosistema'),
  (8, '2026-12-25 20:00+01', 'juegos', 'Duelos online y boxeo', 'Reta a tus amigos con un código de sala. Y un deporte nuevo en los juegos: veladas de boxeo a tres asaltos.', 'Probar un duelo', '/juegos/duelo-online.html'),
  (9, '2026-12-28 20:00+01', 'ojeador', 'Radar de ojeadores', 'Busca talento por deporte y posición, sigue su evolución y contacta desde la app. Los menores, siempre protegidos.', 'Ver para ojeadores', '/#ecosistema'),
  (10, '2026-12-31 20:00+01', 'centro', 'Mañana se abre', 'KINET OS se puede usar gratis desde el primer día. Los planes Pro amplían minutos de vídeo y funciones de equipo.', 'Ver los planes', '/#precios')
on conflict (n) do update set unlock_at = excluded.unlock_at, branch = excluded.branch, title = excluded.title, body = excluded.body, cta = excluded.cta, href = excluded.href;

-- 2 · Lista «Avísame el 1 de enero»
create table if not exists public.launch_waitlist (
  id bigserial primary key,
  email text not null,
  source text,
  created_at timestamptz not null default now(),
  notified_at timestamptz,
  unsubscribed boolean not null default false
);
create unique index if not exists launch_waitlist_email on public.launch_waitlist ((lower(email)));
alter table public.launch_waitlist enable row level security;
revoke all on public.launch_waitlist from public, anon, authenticated;

create or replace function public.kinet_waitlist_join(p_email text, p_source text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare e text := lower(trim(coalesce(p_email, ''))); n int;
begin
  if length(e) > 254 or e !~ '^[^@[:space:]]+@[^@[:space:]]+\.[a-z]{2,}$' then return jsonb_build_object('ok', false, 'reason', 'email'); end if;
  select count(*) into n from public.launch_waitlist where created_at > now() - interval '1 minute';
  if n > 120 then return jsonb_build_object('ok', false, 'reason', 'busy'); end if;
  insert into public.launch_waitlist (email, source) values (e, left(coalesce(p_source, ''), 40)) on conflict ((lower(email))) do nothing;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.kinet_waitlist_join(text, text) from public;
grant execute on function public.kinet_waitlist_join(text, text) to anon, authenticated;

-- 3 · Avisos (web push) de quien tiene la app instalada y los acepta
create table if not exists public.push_subs (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  user_id uuid,
  topics text not null default 'lanzamiento',
  created_at timestamptz not null default now(),
  last_ok timestamptz
);
alter table public.push_subs enable row level security;
revoke all on public.push_subs from public, anon, authenticated;

create or replace function public.kinet_push_save(p_endpoint text, p_p256dh text, p_auth text, p_on boolean default true)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_endpoint is null or p_endpoint !~ '^https://' or length(p_endpoint) > 1000 then return false; end if;
  if not p_on then delete from public.push_subs where endpoint = p_endpoint; return true; end if;
  if p_p256dh is null or p_auth is null or length(p_p256dh) > 200 or length(p_auth) > 100 then return false; end if;
  insert into public.push_subs (endpoint, p256dh, auth, user_id) values (p_endpoint, p_p256dh, p_auth, auth.uid())
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, user_id = coalesce(excluded.user_id, push_subs.user_id);
  return true;
end $$;
revoke all on function public.kinet_push_save(text, text, text, boolean) from public;
grant execute on function public.kinet_push_save(text, text, text, boolean) to anon, authenticated;

-- 4 · Analítica sin cookies
create table if not exists public.page_hits (
  id bigserial primary key,
  day date not null default ((now() at time zone 'Europe/Madrid')::date),
  path text not null,
  ref text,
  utm text,
  dev text,
  created_at timestamptz not null default now()
);
create index if not exists page_hits_day on public.page_hits (day, path);
alter table public.page_hits enable row level security;
revoke all on public.page_hits from public, anon, authenticated;

create or replace function public.kinet_hit(p_path text, p_ref text, p_utm text, p_dev text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare n int;
begin
  select count(*) into n from public.page_hits where created_at > now() - interval '1 minute';
  if n > 900 then return; end if;
  insert into public.page_hits (path, ref, utm, dev)
  values (left(coalesce(nullif(p_path, ''), '/'), 120), nullif(left(coalesce(p_ref, ''), 80), ''), nullif(left(coalesce(p_utm, ''), 60), ''), nullif(left(coalesce(p_dev, ''), 10), ''));
end $$;
revoke all on function public.kinet_hit(text, text, text, text) from public;
grant execute on function public.kinet_hit(text, text, text, text) to anon, authenticated;
