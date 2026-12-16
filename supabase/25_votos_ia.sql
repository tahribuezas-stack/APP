-- KINET OS · 25 · Me gusta / No me gusta en las respuestas de la IA (P12)
-- Ejecutar UNA vez en Supabase › SQL Editor. Es seguro repetirlo. No toca ninguna tabla anterior.
-- Guarda SOLO: usuario, fecha de la respuesta, especialista, tipo de respuesta, motor, versión de las instrucciones y el voto.
-- NUNCA el texto de la pregunta ni de la respuesta. Las respuestas a una señal de alarma no se pueden valorar (sería un dato de salud).
-- Los votos de más de 180 días se borran solos cada vez que alguien vota o se consulta el resumen (no depende de pg_cron).

create table if not exists public.ai_feedback (
  user_id uuid not null references auth.users(id) on delete cascade,
  fecha   timestamptz not null,
  agente  text not null check (agente in ('group','fisico_nutri','psicologia','tecnico_video','agente_marketing')),
  tipo    text not null check (tipo in ('charla','duda','ejercicio','consejo','formulario','entrega','ajuste')),
  motor   text not null check (motor in ('rapido','potente')),
  version text not null check (version ~ '^[0-9a-z.-]{1,20}$'),
  voto    smallint not null check (voto in (1, -1)),
  primary key (user_id, fecha)
);
create index if not exists ai_feedback_fecha on public.ai_feedback (fecha);
alter table public.ai_feedback enable row level security;          -- sin políticas: nadie la lee ni la escribe desde la web
revoke all on public.ai_feedback from public, anon, authenticated;

-- Votar, cambiar el voto (1 / -1) o quitarlo (0). Solo en nombre propio.
create or replace function public.kinet_ai_vote(p_fecha timestamptz, p_agente text, p_tipo text, p_motor text, p_version text, p_voto int)
returns int language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sin sesión' using errcode = '42501'; end if;
  if p_voto is null or p_voto not in (-1, 0, 1) then raise exception 'Voto no válido'; end if;
  if p_fecha is null or p_fecha > now() + interval '10 minutes' or p_fecha < now() - interval '180 days' then raise exception 'Fecha no válida'; end if;
  delete from public.ai_feedback where fecha < now() - interval '180 days';
  if p_voto = 0 then delete from public.ai_feedback where user_id = me and fecha = p_fecha; return 0; end if;
  if (select count(*) from public.ai_feedback where user_id = me) >= 2000 then raise exception 'Demasiados votos'; end if;
  insert into public.ai_feedback as f (user_id, fecha, agente, tipo, motor, version, voto)
    values (me, p_fecha, p_agente, p_tipo, p_motor, p_version, p_voto)
    on conflict (user_id, fecha) do update set voto = excluded.voto;
  return p_voto;
end $$;
revoke all on function public.kinet_ai_vote(timestamptz, text, text, text, text, int) from public, anon;
grant execute on function public.kinet_ai_vote(timestamptz, text, text, text, text, int) to authenticated;

-- Resumen para el jefe: solo recuentos, sin usuarios
create or replace function public.admin_ai_votos(p_days int default 90) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  perform public.kinet_require(array[]::text[]);
  delete from public.ai_feedback where fecha < now() - interval '180 days';
  select coalesce(jsonb_agg(x), '[]'::jsonb) into r from (
    select jsonb_build_object('agente', agente, 'tipo', tipo, 'motor', motor, 'version', version,
      'bien', count(*) filter (where voto = 1), 'mal', count(*) filter (where voto = -1)) as x
    from public.ai_feedback where fecha >= now() - make_interval(days => least(greatest(coalesce(p_days, 90), 1), 180))
    group by agente, tipo, motor, version order by count(*) filter (where voto = -1) desc, count(*) desc limit 60) s;
  return r;
end $$;
revoke all on function public.admin_ai_votos(int) from public, anon;
grant execute on function public.admin_ai_votos(int) to authenticated;
