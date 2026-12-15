-- KINET OS · 24 · Gestión solo para el jefe (superadmin)
-- Ejecuta este archivo UNA vez en Supabase › SQL Editor. Es seguro repetirlo. No borra datos.
-- Antes: cualquier rango de equipo (admin, subadmin, moderator, scout_verifier, marketing) pasaba alguna comprobación.
-- Ahora: todas las funciones admin_* exigen superadmin, y nadie más lee perfiles completos de otros.
-- Si algún día hay moderadores: en kinet_require, volver a aceptar  me = any(roles)  (la lista de cada función se conserva).

create or replace function public.kinet_require(roles text[]) returns text
language plpgsql security definer set search_path = public as $$
declare me text := coalesce(public.kinet_my_staff_role(), '');
begin
  if me = 'superadmin' then return me; end if;
  raise exception 'Acceso denegado' using errcode = '42501';
end $$;
revoke all on function public.kinet_require(text[]) from public, anon;
grant execute on function public.kinet_require(text[]) to authenticated;

create or replace function public.admin_update_user(target text, tier text default null, bonus numeric default null, staff text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.kinet_require(array[]::text[]);
  if tier is not null and tier not in ('free','pro','club') then raise exception 'Plan no válido'; end if;
  if staff is not null and staff <> '' and staff not in ('superadmin','admin','subadmin','moderator','scout_verifier','marketing') then raise exception 'Rango no válido'; end if;
  perform set_config('kinet.admin_override', 'on', true);
  update public.profiles set
    account_tier = coalesce(tier, account_tier),
    bonus_video_mins = least(595, greatest(0, coalesce(bonus, bonus_video_mins))),
    staff_role = case when staff is null then staff_role when staff = '' then null else staff end,
    updated_at = now()
  where lower(email) = lower(target)
     or lower(handle) = lower(case when target like '@%' then target else '@' || target end);
  perform public.kinet_audit('user.update', target, jsonb_build_object('tier', tier, 'bonus', bonus, 'staff', staff));
end $$;
revoke all on function public.admin_update_user(text, text, numeric, text) from public, anon;
grant execute on function public.admin_update_user(text, text, numeric, text) to authenticated;

-- Perfil completo: solo su dueño y el jefe (los demás usan profiles_public)
alter policy profiles_select on public.profiles
  using (auth.uid()::text = id::text or coalesce(public.kinet_my_staff_role(), '') = 'superadmin');
