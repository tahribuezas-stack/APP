-- KINET OS · 17 · Nadie puede averiguar el email de otro a partir de su @usuario (1-dic-2026)
-- email_from_handle(h) devolvía el correo de cualquier @usuario a quien lo pidiera (incluso sin sesión).
-- Se usaba para "entrar con @usuario"; ahora se entra solo con correo o Google, así que se elimina.
revoke execute on function public.email_from_handle(text) from anon, authenticated, public;
drop function if exists public.email_from_handle(text);
