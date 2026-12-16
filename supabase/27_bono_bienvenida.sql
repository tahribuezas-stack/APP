-- KINET OS · 27 · Promo de bienvenida: la PRIMERA suscripción de una cuenta duplica sus minutos de bono (tope 595). Una vez por cuenta.
-- Decisión de Naim (16 dic 2026): se duplica una sola vez y al cancelar NO se recorta nada.
-- Ejecutar en Supabase › SQL Editor. Es seguro repetirlo. No cambia los minutos de nadie al ejecutarlo.
create table if not exists public.bono_bienvenida (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  antes      numeric not null default 0,
  despues    numeric not null default 0
);
alter table public.bono_bienvenida enable row level security;   -- sin políticas: solo el servidor
revoke all on public.bono_bienvenida from public, anon, authenticated;

-- La llama stripe-webhook cuando se paga una suscripción. Repetirla no hace nada: la fila de la cuenta ya existe.
create or replace function public.kinet_bono_bienvenida(p_uid uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a numeric; d numeric;
begin
  select least(595, greatest(0, coalesce(bonus_video_mins, 0))) into a from public.profiles where id = p_uid for update;
  if not found then raise exception 'SIN_PERFIL'; end if;
  d := least(595, a * 2);
  insert into public.bono_bienvenida(user_id, antes, despues) values (p_uid, a, d) on conflict (user_id) do nothing;
  if not found then return jsonb_build_object('aplicado', false); end if;
  perform set_config('kinet.admin_override', 'on', true);
  update public.profiles set bonus_video_mins = d, updated_at = now() where id = p_uid;
  perform set_config('kinet.admin_override', 'off', true);
  return jsonb_build_object('aplicado', true, 'antes', a, 'despues', d);
end $$;
revoke all on function public.kinet_bono_bienvenida(uuid) from public, anon, authenticated;
grant execute on function public.kinet_bono_bienvenida(uuid) to service_role;

-- ¿A la persona que pregunta le queda la promo? (para el texto de la ventana de pago)
create or replace function public.kinet_bono_disponible() returns boolean
language sql security definer set search_path = public stable as $$
  select auth.uid() is not null and not exists (select 1 from public.bono_bienvenida where user_id = auth.uid())
$$;
revoke all on function public.kinet_bono_disponible() from public, anon;
grant execute on function public.kinet_bono_disponible() to authenticated;

notify pgrst, 'reload schema';
