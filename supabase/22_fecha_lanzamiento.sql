-- ============================================================================================
-- 22 · FECHA DE LANZAMIENTO CONFIGURABLE (3 dic. 2026)
-- La fecha del lanzamiento vive en UN solo sitio: public.launch_config.launch_at.
--   · Vacía (null)  → la web dice «Muy pronto» y no se abre ninguna revelación.
--   · Con fecha     → la revelación n se abre en  launch_at − (10 − n) × reveal_every_days días − reveal_lead_hours horas
--                     (con los valores por defecto: cada 3 días a las 20:00 si el lanzamiento es a medianoche).
-- Para fijar la fecha (hora de Madrid):
--   update public.launch_config set launch_at = '2027-03-01 00:00 Europe/Madrid';
-- Para volver a pausar:
--   update public.launch_config set launch_at = null;
-- La columna launch_reveals.unlock_at desaparece: ya no hay fechas sueltas por la base de datos.
-- Se puede ejecutar más de una vez sin problema.
-- ============================================================================================

create table if not exists public.launch_config (
  id int primary key default 1 check (id = 1),
  launch_at timestamptz,
  reveal_every_days int not null default 3 check (reveal_every_days between 1 and 30),
  reveal_lead_hours int not null default 4 check (reveal_lead_hours between 0 and 72),
  updated_at timestamptz not null default now()
);
insert into public.launch_config (id, launch_at) values (1, null) on conflict (id) do nothing;

alter table public.launch_config enable row level security;
revoke all on public.launch_config from public, anon, authenticated;
grant select on public.launch_config to anon, authenticated;
drop policy if exists launch_config_read on public.launch_config;
create policy launch_config_read on public.launch_config for select using (true);

create or replace function public.kinet_launch_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists launch_config_touch on public.launch_config;
create trigger launch_config_touch before update on public.launch_config for each row execute function public.kinet_launch_touch();

-- Hora a la que se abre la revelación n (null mientras no haya fecha)
create or replace function public.kinet_reveal_at(p_n int)
returns timestamptz
language sql
stable
security definer
set search_path = public
as $$
  select c.launch_at - make_interval(days => (10 - p_n) * c.reveal_every_days, hours => c.reveal_lead_hours)
  from public.launch_config c where c.id = 1 and c.launch_at is not null;
$$;
revoke all on function public.kinet_reveal_at(int) from public;
grant execute on function public.kinet_reveal_at(int) to anon, authenticated;

-- Las revelaciones se leen solo cuando les toca, según la fecha de arriba
drop policy if exists reveals_open on public.launch_reveals;
create policy reveals_open on public.launch_reveals for select using (public.kinet_reveal_at(n) <= now());
alter table public.launch_reveals drop column if exists unlock_at;

-- Textos sin fecha fija
update public.launch_reveals set body = 'Los juegos de KINET ya tienen clasificación. Con el lanzamiento empieza la oficial: el número 1 de cada juego se lleva un mes de KINET Pro.' where n = 3;
