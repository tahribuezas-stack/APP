-- KINET OS · 16 · Nadie puede publicar con el @ de otra persona (1-dic-2026)
-- Antes el servidor solo comprobaba author_id: el nombre y el @ que se ven en la Red los ponía el navegador,
-- así que se podía publicar como "@otro". Ahora el servidor los rellena siempre con los de tu perfil.
-- También arranca cada publicación con 0 "me gusta" (antes se podía crear ya con miles).

create or replace function public.kinet_posts_author() returns trigger
language plpgsql security definer set search_path = public as $$
declare me record;
begin
  if coalesce(auth.role(), '') = 'service_role' or current_setting('kinet.admin_override', true) = 'on' then
    return new;
  end if;
  select handle, full_name into me from public.profiles where id::text = auth.uid()::text;
  if me.handle is null or btrim(me.handle) = '' then
    raise exception 'Elige tu @usuario en tu perfil antes de publicar' using errcode = 'P0001';
  end if;
  new.author_handle := me.handle;
  if coalesce(btrim(me.full_name), '') <> '' then new.author_name := me.full_name; end if;
  new.likes_count := 0;
  return new;
end $$;

drop trigger if exists kinet_a_posts_author on public.posts;   -- "a" para que vaya antes que los de baneo y ritmo
create trigger kinet_a_posts_author before insert on public.posts
for each row execute function public.kinet_posts_author();
