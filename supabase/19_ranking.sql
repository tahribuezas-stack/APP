-- ============================================================================================
-- 19 · RANKING GLOBAL DE LOS JUEGOS (dic. 2026)
-- · Cada persona con cuenta puede guardar como mucho 5 partidas al día en el ranking de cada juego.
-- · Las puntuaciones imposibles se rechazan (límite por juego).
-- · El ranking muestra la mejor marca de cada persona, solo con su @usuario. En los menores se oculta parte del @usuario.
-- · Nadie puede leer ni escribir la tabla directamente: todo pasa por estas dos funciones.
-- Se puede ejecutar más de una vez sin problema.
-- ============================================================================================

create table if not exists public.game_scores (
  id bigserial primary key,
  user_id uuid not null,
  game text not null,
  sport text not null,
  score numeric not null,
  created_at timestamptz not null default now()
);
create index if not exists game_scores_board on public.game_scores (game, sport, score desc);
create index if not exists game_scores_user_day on public.game_scores (user_id, game, created_at desc);
alter table public.game_scores enable row level security;
revoke all on public.game_scores from public, anon, authenticated;

-- Puntuación máxima posible de cada juego (todo lo que pase de aquí es una trampa o un error)
create or replace function public.kinet_score_max(p_game text)
returns numeric language sql immutable as $$
  select case p_game
    when 'torre-de-niveles' then 30000
    when 'ojeador-de-fichas' then 50000
    when 'reflejos' then 200000
    when 'adivina-la-jugada' then 30000
    when 'sprint-60' then 1500
    when 'once-con-presupuesto' then 150
    when 'modo-carrera' then 100000
    else null end
$$;

create or replace function public.kinet_submit_score(p_game text, p_sport text, p_score numeric)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare me uuid := auth.uid(); mx numeric := public.kinet_score_max(p_game); used int; best numeric; pos int; banned boolean;
begin
  if me is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  if mx is null or p_sport not in ('futbol', 'baloncesto', 'tenis', 'running') then return jsonb_build_object('ok', false, 'reason', 'game'); end if;
  if p_score is null or p_score < 0 or p_score > mx then return jsonb_build_object('ok', false, 'reason', 'score'); end if;
  select coalesce(is_banned, false) into banned from public.profiles where id::text = me::text;
  if coalesce(banned, false) then return jsonb_build_object('ok', false, 'reason', 'banned'); end if;
  select count(*) into used from public.game_scores
   where user_id = me and game = p_game and created_at >= date_trunc('day', now() at time zone 'Europe/Madrid') at time zone 'Europe/Madrid';
  if used >= 5 then return jsonb_build_object('ok', false, 'reason', 'limit', 'left', 0); end if;
  insert into public.game_scores (user_id, game, sport, score) values (me, p_game, p_sport, round(p_score, 1));
  select max(score) into best from public.game_scores where user_id = me and game = p_game and sport = p_sport;
  select count(*) + 1 into pos from (
    select user_id, max(score) s from public.game_scores where game = p_game and sport = p_sport group by user_id
  ) t where t.s > best;
  return jsonb_build_object('ok', true, 'best', best, 'rank', pos, 'left', 4 - used);
end $$;

create or replace function public.kinet_leaderboard(p_game text, p_sport text, p_limit int default 10)
returns table (pos int, handle text, score numeric, is_me boolean)
language sql
stable
security definer
set search_path = public
as $$
  with best as (
    select distinct on (g.user_id) g.user_id, g.score s, g.created_at t0
    from public.game_scores g where g.game = p_game and g.sport = p_sport
    order by g.user_id, g.score desc, g.created_at asc
  ), ranked as (
    select b.user_id, b.s, rank() over (order by b.s desc, b.t0 asc)::int r from best b
  )
  select r.r,
         case when coalesce(p.is_minor, false) then left(coalesce(p.handle, '@jugador'), 3) || '•••' else coalesce(p.handle, '@jugador') end,
         r.s,
         (r.user_id = auth.uid())
  from ranked r join public.profiles p on p.id::text = r.user_id::text
  where coalesce(p.is_banned, false) = false and (r.r <= least(greatest(p_limit, 1), 50) or r.user_id = auth.uid())
  order by r.r
$$;

revoke all on function public.kinet_submit_score(text, text, numeric) from public, anon;
grant execute on function public.kinet_submit_score(text, text, numeric) to authenticated;
revoke all on function public.kinet_leaderboard(text, text, int) from public;
grant execute on function public.kinet_leaderboard(text, text, int) to anon, authenticated;
