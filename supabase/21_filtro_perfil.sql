-- ============================================================================================
-- 21 · FILTRO DE TEXTO OFENSIVO EN EL PERFIL
-- La «posición» es texto libre y se ve en la Red KINET, el analizador y el ojeador.
-- Si alguien escribe ahí un insulto o algo sexual, el servidor la deja vacía (no rechaza el guardado,
-- para no romper la sincronización del resto del perfil). También limpia la copia en user_state.
-- Se puede ejecutar más de una vez.
-- ============================================================================================
create or replace function public.kinet_texto_ofensivo(t text)
returns boolean
language sql
immutable
as $$
  select coalesce(t, '') ~* '(^|[^a-záéíóúñ])(culo|cul[o0]s|polla|pollas|coñ[oa]|cono|puta|putas|puto|putos|put[a@]|zorra|zorras|follar|follo|folla|mierda|cabr[oó]n|cabrona|maric[oó]n|marica|gilipollas|subnormal|retrasad[oa]|hijo ?de ?puta|hdp|pene|vagina|tetas|chupa(la|mela|pollas)|mamada|porno|sexo|fuck|shit|bitch|dick|cock|pussy|nigg[ae]r?|negrata|sudaca|moro de mierda|nazi|hitler)([^a-záéíóúñ]|$)'
$$;

create or replace function public.kinet_limpia_perfil()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if public.kinet_texto_ofensivo(new.position) then new.position := null; end if;
  if new.user_state is not null and new.user_state ? 'kinet_position' and public.kinet_texto_ofensivo(new.user_state->>'kinet_position') then
    new.user_state := new.user_state - 'kinet_position';
  end if;
  return new;
end $$;

drop trigger if exists kinet_limpia_perfil on public.profiles;
create trigger kinet_limpia_perfil before insert or update on public.profiles
for each row execute function public.kinet_limpia_perfil();
