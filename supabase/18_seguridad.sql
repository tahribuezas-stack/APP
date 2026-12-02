-- ============================================================================================
-- 18 · SEGURIDAD (v90, 2 dic 2026)
-- 1) profiles_public pasa a ser SOLO LECTURA. Al ser una vista que se ejecuta con los permisos de su
--    propietario, cualquier usuario con sesión podía cambiar el perfil público de OTRA persona (nombre,
--    foto, bio, club, posición, @usuario…) e incluso crear perfiles falsos a través de ella.
-- 2) Menores: en el perfil público no se ven su ciudad ni su club, no aparecen como abiertos a ofertas,
--    su cuenta figura como privada y ya no se publica que son menores (antes se podía filtrar a todos).
--    Lo mismo para cualquier adulto que haya elegido ocultar ciudad y club.
-- 3) «Respetos» (me gusta): ya no se puede escribir cualquier número en el contador de una publicación.
--    Cada persona da o quita un único respeto con la función kinet_like_post, que lleva la cuenta.
-- 4) El aviso del servidor al escribir a un menor deja de decir que la cuenta es de un menor.
-- Se puede ejecutar más de una vez sin problema.
-- ============================================================================================

-- 1 y 2 · Perfil público
create or replace view public.profiles_public with (security_invoker = false) as
select
  id,
  handle,
  full_name,
  avatar_url,
  bio,
  case when coalesce(is_minor, false) or (user_state ->> 'kinet_hide_city_club') = 'true' then null else club end as club,
  "position",
  category,
  active_role,
  active_sport,
  is_verified,
  case when coalesce(is_minor, false) then false else market_open end as market_open,
  pinned_post_id,
  updated_at,
  jsonb_strip_nulls(jsonb_build_object(
    'kinet_user_avatar', user_state -> 'kinet_user_avatar',
    'kinet_custom_card_stats', user_state -> 'kinet_custom_card_stats',
    'kinet_followed_handles', user_state -> 'kinet_followed_handles',
    'kinet_private_account', case when coalesce(is_minor, false) then to_jsonb('true'::text) else user_state -> 'kinet_private_account' end,
    'kinet_user_city', case when coalesce(is_minor, false) or (user_state ->> 'kinet_hide_city_club') = 'true' then null else user_state -> 'kinet_user_city' end
  )) as user_state
from public.profiles
where coalesce(is_banned, false) = false;

revoke all on public.profiles_public from public, anon, authenticated;
grant select on public.profiles_public to authenticated;

-- 3 · Respetos: uno por persona y publicación
create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
alter table public.post_likes enable row level security;
revoke all on public.post_likes from public, anon, authenticated;   -- solo se toca desde kinet_like_post

create or replace function public.kinet_like_post(p_post uuid, p_like boolean)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare me uuid := auth.uid(); n int;
begin
  if me is null then raise exception 'Inicia sesión para dar respeto' using errcode = '42501'; end if;
  if p_like then
    insert into public.post_likes (post_id, user_id) values (p_post, me) on conflict do nothing;
    get diagnostics n = row_count;
    if n > 0 then update public.posts set likes_count = coalesce(likes_count, 0) + 1 where id = p_post; end if;
  else
    delete from public.post_likes where post_id = p_post and user_id = me;
    get diagnostics n = row_count;
    if n > 0 then update public.posts set likes_count = greatest(0, coalesce(likes_count, 0) - 1) where id = p_post; end if;
  end if;
  return (select likes_count from public.posts where id = p_post);
end $$;

revoke all on function public.kinet_like_post(uuid, boolean) from public, anon;
grant execute on function public.kinet_like_post(uuid, boolean) to authenticated;

revoke update (likes_count) on public.posts from anon, authenticated;
drop policy if exists posts_like on public.posts;

-- 4 · Mensajes directos: mismo bloqueo, aviso neutro
create or replace function public.kinet_guard_dm()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare s record; r record;
begin
  if coalesce(auth.role(), '') = 'service_role' then return new; end if;
  select is_minor, active_role into s from public.profiles where id::text = auth.uid()::text;
  select is_minor, active_role into r from public.profiles where lower(handle) = lower(new.receiver_handle) or lower('@' || handle) = lower(new.receiver_handle) limit 1;
  if r is null then return new; end if;                                   -- bot de soporte u otros no registrados
  if coalesce(r.is_minor, false) and not coalesce(s.is_minor, false) then
    raise exception 'Esta cuenta no admite mensajes directos' using errcode = 'P0001';
  end if;
  if coalesce(s.is_minor, false) and not coalesce(r.is_minor, false) and coalesce(r.active_role, '') in ('scout', 'staff') then
    raise exception 'Protección de menores: los mensajes con ojeadores y entrenadores adultos los gestiona tu tutor' using errcode = 'P0001';
  end if;
  return new;
end $$;
