// KINET OS · Ver, cancelar o reanudar la suscripción.  POST { action: "status" | "cancel" | "resume" } con la sesión de la persona.
// «cancel» quita la RENOVACIÓN en Stripe: el plan sigue hasta el final del periodo pagado (legal.html, «Planes y pagos») y entonces el webhook
// lo pasa a gratis. Si el último cobro falló, no hay periodo pagado y se cancela al momento. Nunca devuelve dinero ni toca los minutos de bono.
// Devuelve { subs, renueva, hasta (segundos o null), tier }.  Secreto: STRIPE_SECRET_KEY.
import Stripe from "https://esm.sh/stripe@14?target=denonext";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

const pagada = (s: Stripe.Subscription) => s.status === "active" || s.status === "trialing";

Deno.serve(async (req) => {
  const C = cors(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: C });
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...C, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json({ error: "metodo" }, 405);
  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
    const { data: u } = await sb.auth.getUser();
    if (!u?.user) return json({ error: "sin-sesion" }, 401);
    const action = String((await req.json().catch(() => ({})))?.action ?? "");
    if (!["status", "cancel", "resume"].includes(action)) return json({ error: "accion" }, 400);
    const uid = u.user.id;

    const { data: p, error } = await db.from("profiles").select("stripe_customer_id, account_tier").eq("id", uid).maybeSingle();
    if (error) throw error;
    const key = clean(Deno.env.get("STRIPE_SECRET_KEY"));
    if (!key) throw new Error("Falta STRIPE_SECRET_KEY");
    const stripe = new Stripe(key, { apiVersion: "2023-10-16" });

    let subs = await suscripciones(stripe, uid, p?.stripe_customer_id ?? null, u.user.email ?? null);
    let tier = p?.account_tier ?? "free";
    if (action === "cancel" && subs.length) {
      const quedan: Stripe.Subscription[] = [];
      for (const s of subs) {
        if (!pagada(s)) await stripe.subscriptions.cancel(s.id, { prorate: false, invoice_now: false });
        else quedan.push(s.cancel_at_period_end ? s : await stripe.subscriptions.update(s.id, { cancel_at_period_end: true, metadata: { kinet_uid: uid } }));
      }
      subs = quedan;
      if (!subs.length) {
        const t = await db.from("profiles").update({ account_tier: "free" }).eq("id", uid);
        if (t.error) throw t.error;
        tier = "free";
      }
    }
    if (action === "resume") {
      // Solo la que termina más tarde: si hubiera dos, reanudar ambas sería cobrar dos veces
      const s = subs.filter(pagada).sort((a, b) => b.current_period_end - a.current_period_end)[0];
      if (!s) return json({ error: "sin-suscripcion" }, 409);
      if (s.cancel_at_period_end) {
        const n = await stripe.subscriptions.update(s.id, { cancel_at_period_end: false, metadata: { kinet_uid: uid } });
        subs = subs.map((x) => (x.id === n.id ? n : x));
      }
    }
    const vivas = subs.filter(pagada);
    return json({
      ok: true, tier, subs: subs.length,
      renueva: subs.some((s) => !s.cancel_at_period_end),
      hasta: vivas.length ? Math.max(...vivas.map((s) => s.current_period_end)) : null,
    });
  } catch (e) {
    console.error("Suscripción:", String((e as Error)?.message ?? e).slice(0, 300));
    return json({ error: "fallo" }, 502);
  }
});
