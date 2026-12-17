// KINET OS · Ver, cancelar, reanudar o cambiar la suscripción.  POST { action: "status" | "cancel" | "resume" | "change" | "undo" } con la sesión de la persona.
// «cancel» quita la RENOVACIÓN en Stripe: el plan sigue hasta el final del periodo pagado (legal.html, «Planes y pagos») y entonces el webhook
// lo pasa a gratis. Si el último cobro falló, no hay periodo pagado y se cancela al momento. Nunca devuelve dinero ni toca los minutos de bono.
// «change» { plan: "pro"|"club", ciclo: "month"|"year" } NO cobra ni cambia nada: dice qué toca hacer en `paso` y, si hace falta, da la página de Stripe:
//   comprar (no tiene plan: enlace de pago normal) · cambiar (url: confirmar el cambio sobre la MISMA suscripción) · pagar (url: hay un cobro pendiente) ·
//   pendiente (ya hay un cambio programado) · igual (ya tiene ese plan).  «undo» anula el cambio programado.
// Los precios se buscan por lookup_key kinet_<plan>_<ciclo> y el portal por metadata kinet=cambio-plan: al pasar a cobros reales hay que crearlos igual.
// Devuelve { subs, renueva, hasta (segundos o null), tier, plan, ciclo, cambio: { plan, ciclo, desde } | null }.  Secreto: STRIPE_SECRET_KEY.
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

const ids = (...names: string[]) => names.flatMap((n) => clean(Deno.env.get(n)).split(",").map((x) => x.trim()).filter(Boolean));
function planDePrecio(p?: Stripe.Price | null): "pro" | "club" | null {
  const m = p?.metadata?.kinet_plan;
  if (m === "pro" || m === "club") return m;
  if (p?.id && ids("PRICE_CLUB", "PRICE_CLUB_YEAR").includes(p.id)) return "club";
  if (p?.id && ids("PRICE_PRO", "PRICE_PRO_YEAR").includes(p.id)) return "pro";
  return null;
}
const precioDe = (s: Stripe.Subscription) => s.items.data.map((i) => i.price).find((p) => planDePrecio(p)) ?? null;
// La suscripción de plan que manda: la que se renueva y, si hay varias, la que acaba más tarde
const principal = (subs: Stripe.Subscription[]) => subs.filter((s) => pagada(s) && precioDe(s))
  .sort((a, b) => Number(a.cancel_at_period_end) - Number(b.cancel_at_period_end) || b.current_period_end - a.current_period_end)[0] ?? null;

const idCal = (s: Stripe.Subscription) => s.schedule ? (typeof s.schedule === "string" ? s.schedule : s.schedule.id) : null;
// Cambio programado (una bajada de plan espera al final del periodo pagado) o null
async function cambioPendiente(stripe: Stripe, s: Stripe.Subscription | null) {
  const cal = s && idCal(s);
  if (!cal) return null;
  const c = await stripe.subscriptionSchedules.retrieve(cal, { expand: ["phases.items.price"] });
  const fase = c.phases.find((f) => f.start_date >= (c.current_phase?.end_date ?? Infinity));
  const precio = fase?.items[0]?.price as Stripe.Price | undefined;
  const plan = planDePrecio(precio);
  return fase && plan ? { plan, ciclo: precio?.recurring?.interval ?? "month", desde: fase.start_date } : null;
}
// Con un cambio programado Stripe no deja cancelar ni cambiar: se quita el cambio y la suscripción sigue como estaba
async function soltar(stripe: Stripe, s: Stripe.Subscription) {
  const cal = idCal(s);
  if (cal) await stripe.subscriptionSchedules.release(cal);
  return cal ? { ...s, schedule: null } as Stripe.Subscription : s;
}

Deno.serve(async (req) => {
  const C = cors(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: C });
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...C, "Content-Type": "application/json" } });
  if (req.method !== "POST") return json({ error: "metodo" }, 405);
  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
    const { data: u } = await sb.auth.getUser();
    if (!u?.user) return json({ error: "sin-sesion" }, 401);
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");
    if (!["status", "cancel", "resume", "change", "undo"].includes(action)) return json({ error: "accion" }, 400);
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
        else if (s.cancel_at_period_end) quedan.push(s);
        else {
          await soltar(stripe, s);
          quedan.push(await stripe.subscriptions.update(s.id, { cancel_at_period_end: true, metadata: { kinet_uid: uid } }));
        }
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
    if (action === "undo") subs = await Promise.all(subs.map((s) => soltar(stripe, s)));

    const actual = principal(subs), precio = actual && precioDe(actual);
    const cambio = await cambioPendiente(stripe, actual);
    let extra: Record<string, unknown> = {};
    if (action === "change") {
      const plan = String(body?.plan ?? ""), ciclo = String(body?.ciclo ?? "");
      if (!["pro", "club"].includes(plan) || !["month", "year"].includes(ciclo)) return json({ error: "accion" }, 400);
      const volver = `${C["Access-Control-Allow-Origin"]}/despacho.html`;
      const debe = subs.find((s) => (s.status === "past_due" || s.status === "unpaid") && precioDe(s));
      const portal = async (datos: Partial<Stripe.BillingPortal.SessionCreateParams> & { customer: string }) => {
        const conf = (await stripe.billingPortal.configurations.list({ active: true, limit: 100 })).data.find((c) => c.metadata?.kinet === "cambio-plan");
        if (!conf) throw new Error("Falta en Stripe la configuración del portal con metadata kinet=cambio-plan");
        return (await stripe.billingPortal.sessions.create({ configuration: conf.id, locale: "es", return_url: volver, ...datos })).url;
      };
      if (!actual) extra = debe ? { paso: "pagar", url: await portal({ customer: String(debe.customer) }) } : { paso: "comprar" };
      else if (cambio) extra = { paso: "pendiente" };
      else if (planDePrecio(precio) === plan && precio?.recurring?.interval === ciclo) extra = { paso: "igual" };
      else {
        if (actual.items.data.length !== 1) throw new Error(`La suscripción ${actual.id} tiene varios productos: cambiar a mano en Stripe`);
        const nuevo = (await stripe.prices.list({ lookup_keys: [`kinet_${plan}_${ciclo}`], active: true, limit: 1 })).data[0];
        if (!nuevo) throw new Error(`Falta en Stripe el precio con lookup_key kinet_${plan}_${ciclo}`);
        // El webhook encuentra la cuenta por esta etiqueta cuando Stripe avisa del cambio
        if (actual.metadata?.kinet_uid !== uid) await stripe.subscriptions.update(actual.id, { metadata: { kinet_uid: uid } });
        extra = {
          paso: "cambiar",
          url: await portal({
            customer: String(actual.customer),
            flow_data: {
              type: "subscription_update_confirm",
              after_completion: { type: "redirect", redirect: { return_url: `${volver}?cambio=${plan}` } },
              subscription_update_confirm: { subscription: actual.id, items: [{ id: actual.items.data[0].id, price: nuevo.id, quantity: 1 }] },
            },
          }),
        };
      }
    }
    const vivas = subs.filter(pagada);
    return json({
      ok: true, tier, subs: subs.length, plan: planDePrecio(precio), ciclo: precio?.recurring?.interval ?? null, cambio, ...extra,
      renueva: subs.some((s) => !s.cancel_at_period_end),
      hasta: vivas.length ? Math.max(...vivas.map((s) => s.current_period_end)) : null,
    });
  } catch (e) {
    console.error("Suscripción:", String((e as Error)?.message ?? e).slice(0, 300));
    return json({ error: "fallo" }, 502);
  }
});
