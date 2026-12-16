// KINET OS · Eliminar cuenta de verdad.  POST { confirm: "ELIMINAR" } con la sesión de la persona. Solo borra la cuenta de esa sesión.
// Orden: 1) cancela TODAS sus suscripciones en Stripe  2) borra sus vídeos de R2  3) borra datos y acceso en una sola operación (SQL 26)  4) correo.
// Si un paso falla, se para ahí, no se toca lo siguiente y se puede repetir sin riesgo.
// Las facturas y los pagos NO se borran: se quedan en Stripe (obligación legal).
// SQL previo: supabase/26_eliminar_cuenta.sql · Secretos: los que ya usan stripe-webhook, video-upload-url y guardian-consent.
import Stripe from "https://esm.sh/stripe@14?target=denonext";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { AwsClient } from "https://esm.sh/aws4fetch@1.0.20";

const ALLOWED_ORIGINS = ["https://kinetos.es", "https://www.kinetos.es"];
const cors = (req: Request) => {
  const o = req.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(o) ? o : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Vary": "Origin",
  };
};
const clean = (v?: string | null) => (v ?? "").trim().replace(/^["']|["']$/g, "");
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const falta = (e: unknown) => (e as { code?: string })?.code === "resource_missing";

// Suscripciones de ESTA cuenta. El webhook solo guarda el último cliente de Stripe, así que se busca también por correo y por etiqueta;
// las encontradas por correo solo valen si el pago se hizo con el id de esta cuenta (otra cuenta puede haber pagado con el mismo correo).
async function suscripciones(stripe: Stripe, uid: string, customerId: string | null, email: string | null) {
  const customers = new Set<string>(), subs = new Map<string, Stripe.Subscription>();
  if (customerId) customers.add(customerId);
  if (email) {
    for await (const c of stripe.customers.list({ email, limit: 100 })) {
      if (customers.has(c.id)) continue;
      for await (const s of stripe.checkout.sessions.list({ customer: c.id, limit: 100 })) {
        if (s.client_reference_id === uid) { customers.add(c.id); break; }
      }
    }
  }
  for (const id of customers) {
    try { for await (const s of stripe.subscriptions.list({ customer: id, status: "all", limit: 100 })) subs.set(s.id, s); }
    catch (e) { if (!falta(e)) throw e; }          // cliente que ya no existe en Stripe: no hay nada que cancelar
  }
  for await (const s of stripe.subscriptions.search({ query: `metadata['kinet_uid']:'${uid}'`, limit: 100 })) subs.set(s.id, s);
  return [...subs.values()].filter((s) => s.status !== "canceled" && s.status !== "incomplete_expired");
}

async function borrarVideos(uid: string) {
  const { data, error } = await db.from("video_uploads").select("key").eq("user_id", uid).is("deleted_at", null).limit(1000);
  if (error) throw error;
  if (!data?.length) return;
  const r2 = new AwsClient({ accessKeyId: Deno.env.get("R2_ACCESS_KEY_ID")!, secretAccessKey: Deno.env.get("R2_SECRET_ACCESS_KEY")!, service: "s3", region: "auto" });
  const base = `https://${Deno.env.get("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com/${Deno.env.get("R2_BUCKET")}/`;
  for (const { key } of data) {
    if (key) {
      const r = await r2.fetch(base + key, { method: "DELETE" });
      if (!r.ok && r.status !== 404) throw new Error(`R2 ${r.status}`);
    }
    const q = db.from("video_uploads").update({ deleted_at: new Date().toISOString() }).eq("user_id", uid);
    const u = await (key ? q.eq("key", key) : q.is("key", null));
    if (u.error) throw u.error;
  }
  if (data.length === 1000) await borrarVideos(uid);
}

async function correo(to: string, subs: number) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: Deno.env.get("MAIL_FROM") ?? "KINET OS <no-reply@kinetos.es>", to: [to], subject: "Tu cuenta de KINET OS se ha eliminado",
      html: `<p>Hola:</p><p>Hemos eliminado tu cuenta de KINET OS y tus datos. Ya no puedes entrar con ella.</p>` +
        (subs ? `<p>También hemos cancelado tu suscripción: no se te volverá a cobrar.</p>` : "") +
        `<p>Conservamos solo lo que la ley obliga a guardar, como las facturas de tus pagos.</p>` +
        `<p>Si no has sido tú o tienes alguna duda, escribe a <a href="mailto:alfacommunity.contact@gmail.com">alfacommunity.contact@gmail.com</a>.</p>`,
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}`);
}

Deno.serve(async (req) => {
  const C = cors(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: C });
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...C, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json({ error: "metodo" }, 405);

  let uid = "", paso = "inicio", subs = 0;
  const nota = async (p: Record<string, unknown>) => {
    const { error } = await db.from("account_deletions").upsert({ user_id: uid, ...p }, { onConflict: "user_id" });
    if (error) throw error;
  };
  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
    const { data: u } = await sb.auth.getUser();
    if (!u?.user) return json({ error: "sin-sesion" }, 401);
    const body = await req.json().catch(() => ({}));
    if (body?.confirm !== "ELIMINAR") return json({ error: "confirmar" }, 400);
    uid = u.user.id;
    const email = u.user.email ?? null;

    const { data: p, error: pe } = await db.from("profiles").select("stripe_customer_id, staff_role").eq("id", uid).maybeSingle();
    if (pe) throw pe;
    if (p?.staff_role === "superadmin") return json({ error: "cuenta-jefe" }, 403);   // la cuenta del jefe no se borra desde la app

    paso = "stripe"; await nota({ paso, error: null });
    const key = clean(Deno.env.get("STRIPE_SECRET_KEY"));
    if (!key) throw new Error("Falta STRIPE_SECRET_KEY");
    const stripe = new Stripe(key, { apiVersion: "2023-10-16" });
    for (const s of await suscripciones(stripe, uid, p?.stripe_customer_id ?? null, email)) {
      try { await stripe.subscriptions.cancel(s.id, { prorate: false, invoice_now: false }); subs++; }
      catch (e) { if (!falta(e)) throw e; }
    }
    if (subs) {
      const t = await db.from("profiles").update({ account_tier: "free" }).eq("id", uid);
      if (t.error) throw t.error;
    }

    paso = "videos"; await nota(subs ? { paso, subs } : { paso });
    await borrarVideos(uid);

    paso = "datos"; await nota({ paso });
    const del = await db.rpc("kinet_delete_account", { p_uid: uid });
    if (del.error) throw del.error;

    if (email) { try { await correo(email, subs); } catch (e) { console.error("Correo de borrado no enviado:", (e as Error).message); } }
    return json({ ok: true, subs });
  } catch (e) {
    const msg = String((e as Error)?.message ?? e).slice(0, 300);
    console.error(`Borrado parado en «${paso}»:`, msg);
    if (uid) { try { await nota({ paso, error: msg }); } catch (_e) { /* sin registro */ } }
    return json({ error: "fallo", paso, subs }, 502);
  }
});
