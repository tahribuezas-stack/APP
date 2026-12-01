-- KINET OS · 15 · Alta de usuarios sin fallos (1-dic-2026)
-- Problema: había DOS triggers al crear un usuario. El antiguo (on_auth_user_created) ponía el @usuario
-- "@atleta_pro" a quien no traía uno (todos los de Google). Desde que un usuario lo tiene, el guardián de
-- @usuarios rechaza el siguiente y Supabase no puede crear la cuenta ("Database error saving new user").
-- Solución: un único trigger que elige un @usuario libre (el pedido si está libre; si no, uno generado)
-- y que nunca bloquea el alta (si algo falla, la app completa el perfil al entrar).

create or replace function public.kinet_handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  want text := lower(nullif(trim(coalesce(meta->>'handle', '')), ''));
  nm text := coalesce(nullif(meta->>'full_name', ''), nullif(meta->>'name', ''), '');
  base text; cand text; i int := 0;
begin
  if want is not null and left(want, 1) <> '@' then want := '@' || want; end if;
  if want is not null and want ~ '^@[a-z0-9_.]{3,20}$'
     and want not in ('@kinet','@kinet_official','@kinetos','@admin','@administrador','@soporte','@support','@staff','@moderacion','@moderador','@oficial','@invitado_kinet')
     and not exists (select 1 from public.profiles p where lower(p.handle) = want) then
    cand := want;
  else
    base := lower(regexp_replace(translate(coalesce(nullif(nm, ''), split_part(coalesce(new.email, ''), '@', 1), 'atleta'),
            'áéíóúüñçÁÉÍÓÚÜÑÇàèìòùÀÈÌÒÙ', 'aeiouuncAEIOUUNCaeiouAEIOU'), '[^a-zA-Z0-9]', '', 'g'));
    base := left(base, 14);
    if length(base) < 3 then base := 'atleta'; end if;
    cand := '@' || base;
    while exists (select 1 from public.profiles p where lower(p.handle) = cand) and i < 25 loop
      cand := '@' || base || (floor(random() * 9000) + 1000)::int; i := i + 1;
    end loop;
  end if;
  insert into public.profiles (id, email, full_name, handle)
  values (new.id, lower(new.email), nm, cand)
  on conflict do nothing;
  return new;
exception when others then
  return new; -- nunca impedir el alta por el perfil
end $$;

drop trigger if exists on_auth_user_created on auth.users;   -- el trigger antiguo (y su "@atleta_pro")
drop trigger if exists kinet_on_auth_user_created on auth.users;
create trigger kinet_on_auth_user_created after insert on auth.users
for each row execute function public.kinet_handle_new_user();
