-- KINET OS · 26 · Eliminar cuenta de verdad
-- Ejecutar en Supabase › SQL Editor. Es seguro repetirlo. Al ejecutarlo NO borra ninguna cuenta: solo crea las piezas.
-- Quién lo usa: la función delete-account, DESPUÉS de cancelar en Stripe y borrar los vídeos. Desde la web nadie puede llamarlo.
-- Todo va en una sola operación: si algo falla, la base se queda como estaba.

-- 1 · Registro de borrados (sin datos personales cuando termina: al acabar se quita el id de la cuenta)
create table if not exists public.account_deletions (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  user_id     uuid unique,
  paso        text not null default 'inicio',      -- inicio | stripe | videos | datos | hecho
  error       text,
  subs        int not null default 0,              -- suscripciones canceladas
  done_at     timestamptz
);
alter table public.account_deletions enable row level security;   -- sin políticas: solo el servidor
revoke all on public.account_deletions from public, anon, authenticated;

-- 2 · Un perfil, una puntuación, un «me gusta» o un aviso push no pueden existir sin su cuenta
--     (evita que otro dispositivo con la página abierta vuelva a crear el perfil tras borrarlo)
do $$
declare t record;
begin
  for t in select * from (values ('profiles','id'), ('game_scores','user_id'), ('push_subs','user_id'), ('post_likes','user_id')) v(tabla, col) loop
    if not exists (select 1 from pg_constraint where conname = 'kx_' || t.tabla || '_cuenta') then
      execute format('alter table public.%I add constraint %I foreign key (%I) references auth.users(id) on delete cascade',
                     t.tabla, 'kx_' || t.tabla || '_cuenta', t.col);
    end if;
  end loop;
end $$;

-- 3 · El borrado
create or replace function public.kinet_delete_account(p_uid uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  e text; h text; rango text; n bigint; r jsonb := '{}'::jsonb;
begin
  if p_uid is null then raise exception 'Falta la cuenta'; end if;
  select lower(email) into e from auth.users where id = p_uid for update;
  if not found then return jsonb_build_object('ok', true, 'ya_borrada', true); end if;
  select nullif(ltrim(lower(btrim(handle)), '@'), ''), staff_role into h, rango from public.profiles where id = p_uid for update;
  if coalesce(rango, '') = 'superadmin' then raise exception 'CUENTA_JEFE'; end if;
  if exists (select 1 from public.video_uploads where user_id = p_uid and deleted_at is null) then raise exception 'VIDEOS_PENDIENTES'; end if;

  -- «me gusta» que dio a otros: se descuentan del contador
  update public.posts p set likes_count = greatest(0, coalesce(p.likes_count, 0) - 1)
    from public.post_likes l where l.post_id = p.id and l.user_id = p_uid;
  delete from public.post_likes where user_id = p_uid;
  delete from public.posts where author_id = p_uid;
  get diagnostics n = row_count; r := r || jsonb_build_object('posts', n);

  -- mensajes enviados y recibidos (los recibidos van por @usuario: si quedaran, los leería quien lo cogiera después)
  delete from public.direct_messages
    where sender_id = p_uid or (h is not null and ltrim(lower(btrim(receiver_handle)), '@') = h);
  get diagnostics n = row_count; r := r || jsonb_build_object('mensajes', n);

  delete from public.video_uploads where user_id = p_uid;
  delete from public.game_scores where user_id = p_uid;
  delete from public.push_subs where user_id = p_uid;
  delete from public.ai_usage where user_id = p_uid;
  delete from public.img_usage where user_id = p_uid;
  delete from public.ai_feedback where user_id = p_uid;
  delete from public.guardian_tokens where user_id = p_uid;
  delete from public.support_tickets where user_id = p_uid or (e is not null and lower(email) = e);
  if e is not null then delete from public.launch_waitlist where lower(email) = e; end if;

  -- se conserva sin identificar a la persona
  update public.content_reports set reporter_id = null where reporter_id = p_uid;
  update public.board_ideas set author_id = null, author_name = null where author_id = p_uid;
  update public.board_ideas set votes = array_remove(votes, p_uid) where p_uid = any(votes);
  update public.app_config set updated_by = null where updated_by = p_uid;
  update public.admin_audit set actor_id = null, actor_email = null where actor_id = p_uid;
  update public.admin_audit set target = 'cuenta eliminada'
    where target = p_uid::text or lower(target) = e or (h is not null and ltrim(lower(target), '@') = h);
  update public.admin_audit set detail = null
    where strpos(lower(detail::text), p_uid::text) > 0
       or (e is not null and strpos(lower(detail::text), e) > 0)
       or (h is not null and strpos(lower(detail::text), '"@' || h || '"') > 0);

  delete from public.profiles where id = p_uid;
  delete from public.profile_state_backups where user_id = p_uid;       -- copias automáticas del estado (llevan datos de salud)
  delete from auth.users where id = p_uid;                              -- arrastra sesiones, accesos con Google y códigos
  if exists (select 1 from auth.users where id = p_uid) then raise exception 'ACCESO_NO_BORRADO'; end if;

  update public.account_deletions set paso = 'hecho', error = null, done_at = now(), user_id = null where user_id = p_uid;
  return r || jsonb_build_object('ok', true);
end $$;
revoke all on function public.kinet_delete_account(uuid) from public, anon, authenticated;
grant execute on function public.kinet_delete_account(uuid) to service_role;

-- 4 · ¿Esta cuenta ya no existe? (para que los demás dispositivos limpien sus datos). Solo responde sí o no a quien ya tiene el id.
create or replace function public.kinet_cuenta_borrada(p_id uuid) returns boolean
language sql security definer set search_path = public stable as $$
  select p_id is not null and not exists (select 1 from auth.users where id = p_id)
$$;
revoke all on function public.kinet_cuenta_borrada(uuid) from public;
grant execute on function public.kinet_cuenta_borrada(uuid) to anon, authenticated;

notify pgrst, 'reload schema';
