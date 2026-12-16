-- KINET OS · 28 · IA solo para mayores de 18 (16-dic-2026)
-- La edad se decide en el SERVIDOR con las fechas que la cuenta ha declarado. Se puede ejecutar más de una vez.
--  1) edad_declarada: guarda la fecha con la que una cuenta dijo ser menor. El usuario no puede verla ni cambiarla.
--     Cambiar después la fecha en el perfil no convierte a un menor en adulto: deja de serlo al cumplir 18 según esa fecha.
--  2) kinet_ai_edad(uid) → 'ok' | 'menor' | 'sin-fecha'. La usan kinet-ai-chat, kinet-vision-lab y kinet-image.
--  3) kinet_sync_minor: igual que en 04_menores.sql, pero respetando lo anterior.
--  4) kinet_corregir_fecha(correo, fecha): para errores reales. Solo desde el SQL Editor.

create table if not exists public.edad_declarada (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  fecha      date not null,
  creada     timestamptz not null default now(),
  corregida  timestamptz
);
alter table public.edad_declarada enable row level security;   -- sin políticas: nadie desde la app
revoke all on public.edad_declarada from public, anon, authenticated;

-- Años cumplidos hoy (hora de Madrid)
create or replace function public.kinet_anios(f date) returns int
language sql stable set search_path = public as $$
  select date_part('year', age((now() at time zone 'Europe/Madrid')::date, f))::int
$$;
-- Texto → fecha, sin fallar nunca (solo AAAA-MM-DD, con o sin hora detrás)
create or replace function public.kinet_fecha(t text) returns date
language plpgsql immutable set search_path = public as $$
begin
  if t ~ '^\d{4}-\d{2}-\d{2}' then return left(t, 10)::date; end if;
  return null;
exception when others then return null;
end $$;

-- Apunta una fecha de menor (entre 10 y 17 años: por debajo suele ser un error al teclear). Se queda la más joven.
create or replace function public.kinet_apunta_menor(p_user uuid, p_fecha date) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_user is null or p_fecha is null or kinet_anios(p_fecha) not between 10 and 17 then return; end if;
  insert into edad_declarada (user_id, fecha) values (p_user, p_fecha)
  on conflict (user_id) do update set fecha = excluded.fecha, corregida = null where excluded.fecha > edad_declarada.fecha;
exception when others then return;   -- nunca impide guardar el perfil
end $$;

create or replace function public.kinet_sync_minor() returns trigger
language plpgsql security definer set search_path = public as $$
declare bd date; us jsonb; dec date;
begin
  us := coalesce(new.user_state, '{}'::jsonb);
  begin bd := nullif(us->>'kinet_user_birthdate','')::date; exception when others then bd := null; end;
  if bd is not null then new.birthdate := bd; end if;
  perform kinet_apunta_menor(new.id::text::uuid, new.birthdate);
  select fecha into dec from edad_declarada where user_id::text = new.id::text;
  if new.birthdate is not null then
    new.is_minor := kinet_anios(greatest(new.birthdate, dec)) < 18;
  elsif dec is not null and kinet_anios(dec) < 18 then
    new.is_minor := true;
  elsif (us->>'kinet_minor_protection') = 'true' then
    new.is_minor := true;
  end if;
  -- el usuario no puede marcarse como verificado: solo la función guardian-consent (service role)
  if coalesce(auth.role(),'') <> 'service_role' then
    if tg_op = 'UPDATE' then new.guardian_status := old.guardian_status;
    else new.guardian_status := case when new.is_minor then 'pending' else 'none' end; end if;
    if new.is_minor and new.guardian_status = 'none' then new.guardian_status := 'pending'; end if;
  end if;
  return new;
end $$;

create or replace function public.kinet_ai_edad(p_user uuid) returns text
language plpgsql security definer set search_path = public as $$
declare pf date; mf date; d edad_declarada; prot boolean; f date; a int;
begin
  select birthdate, (user_state->>'kinet_minor_protection') = 'true' into pf, prot from profiles where id::text = p_user::text;
  select coalesce(kinet_fecha(raw_user_meta_data->>'birthdate'), kinet_fecha(raw_user_meta_data->>'birth_date')) into mf from auth.users where id = p_user;
  select * into d from edad_declarada where user_id = p_user;
  if d.corregida is not null then mf := null; prot := false;   -- el jefe ya revisó esta cuenta: manda su corrección
  else perform kinet_apunta_menor(p_user, mf); end if;
  f := greatest(pf, mf, d.fecha);                              -- greatest ignora los nulos: cuenta la fecha más joven
  if f is null then return case when prot then 'menor' else 'sin-fecha' end; end if;
  a := kinet_anios(f);
  if a < 0 or a > 110 then return 'sin-fecha'; end if;
  return case when a < 18 then 'menor' else 'ok' end;
end $$;

create or replace function public.kinet_corregir_fecha(p_correo text, p_fecha date) returns text
language plpgsql security definer set search_path = public as $$
declare u uuid;
begin
  select id into u from auth.users where lower(email) = lower(trim(p_correo));
  if u is null then return 'No existe ninguna cuenta con ese correo'; end if;
  insert into edad_declarada (user_id, fecha, corregida) values (u, p_fecha, now())
  on conflict (user_id) do update set fecha = excluded.fecha, corregida = now();
  update profiles set birthdate = p_fecha,
    user_state = coalesce(user_state, '{}'::jsonb) || jsonb_build_object('kinet_user_birthdate', p_fecha::text, 'kinet_birth_date', p_fecha::text, 'kinet_minor_protection', case when kinet_anios(p_fecha) < 18 then 'true' else 'false' end)
  where id::text = u::text;
  return 'Corregida. La IA responde ahora: ' || kinet_ai_edad(u);
end $$;

revoke all on function public.kinet_anios(date), public.kinet_fecha(text), public.kinet_apunta_menor(uuid, date), public.kinet_ai_edad(uuid), public.kinet_corregir_fecha(text, date) from public, anon, authenticated;
grant execute on function public.kinet_ai_edad(uuid) to service_role;

-- Cuentas que ya habían dicho ser menores
select public.kinet_apunta_menor(id::text::uuid, birthdate) from public.profiles where birthdate is not null;
