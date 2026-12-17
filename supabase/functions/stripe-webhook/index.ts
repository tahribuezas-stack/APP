// Webhook de Stripe: es lo ÚNICO que concede planes y minutos bonus.
// Despliegue: supabase functions deploy stripe-webhook --no-verify-jwt
// Secretos: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, PRICE_PRO, PRICE_CLUB, PRICE_PRO_YEAR, PRICE_CLUB_YEAR
//           (cada uno admite varios price_ separados por comas, p. ej. los precios antiguos de quien ya estaba suscrito),
// Bonos: pago ÚNICO; los minutos van en el propio precio de Stripe (metadata kinet_min). BONUS_PRICES='{"price_xxx":15}' solo para los precios antiguos.
// Planes: cada precio de suscripción lleva metadata kinet_plan = pro | club; los PRICE_* de arriba solo hacen falta para un precio sin esa etiqueta.
// Eventos del destino en Stripe: checkout.session.completed, checkout.session.async_payment_succeeded, customer.subscription.updated, customer.subscription.deleted.
import Stripe from "https://esm.sh/stripe@14?target=denonext";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const clean = (v?: string | null) => (v ?? "").trim().replace(/^["']|["']$/g, "");   // quita espacios y comillas pegadas por error
const stripe = new Stripe(clean(Deno.env.get("STRIPE_SECRET_KEY")), { apiVersion: "2023-10-16" });
const cryptoProvider = Stripe.createSubtleCryptoProvider();
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

const ids = (...names: string[]) => names.flatMap((n) => clean(Deno.env.get(n)).split(",").map((x) => x.trim()).filter(Boolean));
// Plan que da un precio. Un bono o cualquier otro producto no da ninguno
function planDePrecio(p?: Stripe.Price | null): "pro" | "club" | null {
  const m = p?.metadata?.kinet_plan;
  if (m === "pro" || m === "club") return m;
  if (p?.id && ids("PRICE_CLUB", "PRICE_CLUB_YEAR").includes(p.id)) return "club";
  if (p?.id && ids("PRICE_PRO", "PRICE_PRO_YEAR").includes(p.id)) return "pro";
  return null;
}
const planDe = (s: Stripe.Subscription) => {
  const planes = s.items.data.map((i) => planDePrecio(i.price));
  return planes.includes("club") ? "club" : planes.includes("pro") ? "pro" : null;
};
const mejorPlan = (subs: Stripe.Subscription[]) => subs.some((s) => planDe(s) === "club") ? "club" : subs.length ? "pro" : "free";

// Suscripciones de plan EN VIGOR de una cuenta, leídas de Stripe ahora mismo: los avisos pueden llegar desordenados y con otro formato.
// Se miran los clientes conocidos y la etiqueta; lo que lleve la etiqueta de otra cuenta no cuenta. Si Stripe no contesta, lanza el error.
async function planesEnVigor(uid: string | null, customers: (string | null | undefined)[]) {
  const subs = new Map<string, Stripe.Subscription>();
  for (const c of new Set(customers.filter(Boolean) as string[])) {
    try { for (const s of (await stripe.subscriptions.list({ customer: c, limit: 100 })).data) subs.set(s.id, s); }
    catch (e) { if ((e as { code?: string }).code !== "resource_missing") throw e; }
  }
  if (uid) for (const s of (await stripe.subscriptions.search({ query: `metadata['kinet_uid']:'${uid}'`, limit: 100 })).data) if (!subs.has(s.id)) subs.set(s.id, s);
  return [...subs.values()].filter((s) => (s.status === "active" || s.status === "trialing") && planDe(s) &&
    (!uid || !s.metadata?.kinet_uid || s.metadata.kinet_uid === uid));
}
// Para que Stripe repita el aviso más tarde
async function reintentar(eventId: string, que: string, e: unknown) {
  console.error(`${que}:`, (e as Error)?.message ?? e);
  await db.from("stripe_events").delete().eq("id", eventId);
  return new Response("reintentar", { status: 500 });
}

Deno.serve(async (req) => {
  const sig = req.headers.get("stripe-signature");
  const body = await req.text();
  const whsec = clean(Deno.env.get("STRIPE_WEBHOOK_SECRET"));
  // Diagnóstico claro en Logs (nunca se escribe el secreto)
  if (!whsec) { console.error("FALTA el secreto STRIPE_WEBHOOK_SECRET"); return new Response("Falta STRIPE_WEBHOOK_SECRET", { status: 500 }); }
  if (!whsec.startsWith("whsec_")) { console.error("STRIPE_WEBHOOK_SECRET no empieza por whsec_ (copiaste otra clave)"); return new Response("STRIPE_WEBHOOK_SECRET incorrecto", { status: 500 }); }
  if (!sig) { console.error("Petición sin cabecera stripe-signature (no viene de Stripe)"); return new Response("Sin firma", { status: 400 }); }
  console.log("Webhook recibido de Stripe, comprobando firma…");
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, sig, whsec, undefined, cryptoProvider);
  } catch (e) {
    console.error(`Firma no válida. whsec guardado: empieza por ${whsec.slice(0, 10)}… y mide ${whsec.length} caracteres (uno real mide ~38). Cabecera de Stripe recibida: ${sig.slice(0, 24)}… Detalle: ${(e as Error).message}`);
    return new Response("Firma no válida", { status: 400 });
  }

  console.log("Firma OK. Evento:", event.type);
  const seen = await db.from("stripe_events").insert({ id: event.id });
  if (seen.error) {
    if (!/duplicate|unique|23505/i.test(seen.error.message + (seen.error.code ?? ""))) {
      console.error("Tabla stripe_events:", seen.error.message);   // "relation does not exist" → falta ejecutar 01_seguridad.sql
      return new Response("error de base de datos", { status: 500 });   // 500 para que Stripe reintente en vez de perder el pago
    }
    return new Response("ya procesado", { status: 200 });
  }

  // async_payment_succeeded: métodos que se confirman horas o días después (el «completed» llegó como «unpaid» y no dio nada)
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const s = event.data.object as Stripe.Checkout.Session;
    const uid = s.client_reference_id;
    if (!uid || s.payment_status === "unpaid") return new Response("sin usuario", { status: 200 });
    const subId = s.subscription ? String(s.subscription) : "";

    // Cuenta eliminada con el pago a medias: se cancela la suscripción para que no se siga cobrando. La devolución la decide el jefe en Stripe.
    const cuenta = await db.from("profiles").select("id").eq("id", uid).maybeSingle();
    if (!cuenta.error && !cuenta.data) {
      console.error(`PAGO SIN CUENTA: sesión ${s.id}. Revisar en Stripe si hay que devolverlo.`);
      try { if (subId) await stripe.subscriptions.cancel(subId); }
      catch (e) {
        console.error("No se pudo cancelar:", (e as Error).message);
        await db.from("stripe_events").delete().eq("id", event.id);   // para que Stripe lo reintente
        return new Response("reintentar", { status: 500 });
      }
      return new Response("cuenta inexistente", { status: 200 });
    }
    // Etiqueta con la cuenta: al eliminarla se encuentran todas sus suscripciones, aunque cambie de cliente en Stripe
    if (subId) { try { await stripe.subscriptions.update(subId, { metadata: { kinet_uid: uid } }); } catch (e) { console.error("Etiqueta de suscripción:", (e as Error).message); } }

    const items = await stripe.checkout.sessions.listLineItems(s.id);
    const bonusMap = JSON.parse(Deno.env.get("BONUS_PRICES") || "{}");
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (s.customer) patch.stripe_customer_id = String(s.customer);

    const comprados = items.data.map((i) => planDePrecio(i.price));
    if (comprados.includes("club")) patch.account_tier = "club";
    else if (comprados.includes("pro")) patch.account_tier = "pro";

    // Red de seguridad: la app cambia de plan sobre la MISMA suscripción, pero con dos pestañas o un enlace viejo se puede pagar otra.
    // A la anterior se le quita la renovación (no se vuelve a cobrar) y sigue hasta donde ya está pagada. Devolver dinero lo decide el jefe.
    if (patch.account_tier && subId) {
      try {
        const previo = await db.from("profiles").select("stripe_customer_id").eq("id", uid).maybeSingle();
        const otras = (await planesEnVigor(uid, [s.customer ? String(s.customer) : null, previo.data?.stripe_customer_id])).filter((x) => x.id !== subId);
        for (const x of otras.filter((x) => !x.cancel_at_period_end)) {
          if (x.schedule) await stripe.subscriptionSchedules.release(typeof x.schedule === "string" ? x.schedule : x.schedule.id);
          await stripe.subscriptions.update(x.id, { cancel_at_period_end: true, metadata: { kinet_uid: uid } });
          console.error(`DOBLE PLAN: la cuenta pagó ${subId} teniendo ${x.id}. A ${x.id} se le ha quitado la renovación. Revisar en Stripe si hay que devolver algo.`);
        }
        if (otras.some((x) => planDe(x) === "club")) patch.account_tier = "club";   // lo ya pagado se respeta hasta que acabe
      } catch (e) { return await reintentar(event.id, "Suscripciones anteriores", e); }
    }

    // Promo de bienvenida (SQL 27): la primera suscripción pagada de la cuenta duplica sus minutos de bono. La base impide repetirla.
    if (patch.account_tier && s.payment_status === "paid") {
      const x2 = await db.rpc("kinet_bono_bienvenida", { p_uid: uid });
      if (x2.error) {
        console.error("Promo de bienvenida:", x2.error.message);
        await db.from("stripe_events").delete().eq("id", event.id);   // para que Stripe lo reintente
        return new Response("reintentar", { status: 500 });
      }
    }

    const mins = items.data.reduce((t, i) => t + (Number(i.price?.metadata?.kinet_min) || Number(bonusMap[i.price?.id ?? ""]) || 0) * (i.quantity || 1), 0);
    if (mins > 0) {
      const { data } = await db.from("profiles").select("bonus_video_mins").eq("id", uid).single();
      patch.bonus_video_mins = Math.min(595, (Number(data?.bonus_video_mins) || 0) + mins);
    }
    await db.from("profiles").update(patch).eq("id", uid);
  }

  // Cambio de plan (al momento, o una bajada que llega a su fecha) y fin de una suscripción
  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const sub = event.data.object as Stripe.Subscription;
    const fin = event.type === "customer.subscription.deleted";
    if (!fin) {
      // Renovaciones, etiquetas, cancelaciones programadas…: solo interesa si cambia el precio (no pisa un plan puesto a mano en Gestión)
      const precios = (x?: { data?: Stripe.SubscriptionItem[] }) => (x?.data ?? []).map((i) => i.price?.id).sort().join();
      const antes = (event.data.previous_attributes as Partial<Stripe.Subscription> | undefined)?.items;
      if (!antes || precios(antes) === precios(sub.items)) return new Response("sin cambio de plan", { status: 200 });
    }
    const uid = sub.metadata?.kinet_uid || null, cliente = String(sub.customer);
    try {
      // También el cliente guardado en la cuenta: el buscador por etiqueta de Stripe puede ir con un minuto de retraso
      const cuenta = uid ? await db.from("profiles").select("stripe_customer_id").eq("id", uid).maybeSingle() : null;
      const enVigor = (await planesEnVigor(uid, [cliente, cuenta?.data?.stripe_customer_id])).filter((x) => !fin || x.id !== sub.id);
      // Si al cambiar de precio no queda ninguna en vigor (un cobro fallido), no se toca el plan: lo decide el aviso de fin de suscripción
      if (fin || enVigor.length) {
        // Por cuenta si la suscripción lleva la etiqueta (el cliente guardado puede ser el de una compra posterior); si no, por cliente
        const q = db.from("profiles").update({ account_tier: mejorPlan(enVigor), updated_at: new Date().toISOString() });
        const r = await (uid ? q.eq("id", uid) : q.eq("stripe_customer_id", cliente));
        if (r.error) throw r.error;
      }
    } catch (e) { return await reintentar(event.id, "Plan de la cuenta", e); }
  }
  return new Response("ok", { status: 200 });
});
