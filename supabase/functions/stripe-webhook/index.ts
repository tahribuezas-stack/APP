// Webhook de Stripe: es lo ÚNICO que concede planes y minutos bonus.
// Despliegue: supabase functions deploy stripe-webhook --no-verify-jwt
// Secretos: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, PRICE_PRO, PRICE_CLUB, PRICE_PRO_YEAR, PRICE_CLUB_YEAR
//           (cada uno admite varios price_ separados por comas, p. ej. los precios antiguos de quien ya estaba suscrito),
// Bonos: pago ÚNICO; los minutos van en el propio precio de Stripe (metadata kinet_min). BONUS_PRICES='{"price_xxx":15}' solo para los precios antiguos.
// Eventos del destino en Stripe: checkout.session.completed, checkout.session.async_payment_succeeded, customer.subscription.deleted.
import Stripe from "https://esm.sh/stripe@14?target=denonext";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const clean = (v?: string | null) => (v ?? "").trim().replace(/^["']|["']$/g, "");   // quita espacios y comillas pegadas por error
const stripe = new Stripe(clean(Deno.env.get("STRIPE_SECRET_KEY")), { apiVersion: "2023-10-16" });
const cryptoProvider = Stripe.createSubtleCryptoProvider();
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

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
    const priceIds = items.data.map((i) => i.price?.id).filter(Boolean) as string[];
    const bonusMap = JSON.parse(Deno.env.get("BONUS_PRICES") || "{}");
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (s.customer) patch.stripe_customer_id = String(s.customer);

    const ids = (...names: string[]) => names.flatMap((n) => (Deno.env.get(n) || "").split(",").map((x) => x.trim()).filter(Boolean));
    const clubIds = ids("PRICE_CLUB", "PRICE_CLUB_YEAR"), proIds = ids("PRICE_PRO", "PRICE_PRO_YEAR");
    if (priceIds.some((p) => clubIds.includes(p))) patch.account_tier = "club";
    else if (priceIds.some((p) => proIds.includes(p))) patch.account_tier = "pro";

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

  if (event.type === "customer.subscription.deleted") {
    const sub = event.data.object as Stripe.Subscription;
    const uid = sub.metadata?.kinet_uid;
    // Si le queda otra suscripción en vigor (p. ej. subió de Pro a Club), no se le quita el plan
    let otra = false;
    try {
      const viva = (s: Stripe.Subscription) => s.id !== sub.id && (s.status === "active" || s.status === "trialing");
      otra = (await stripe.subscriptions.list({ customer: String(sub.customer), limit: 100 })).data.some(viva) ||
        (!!uid && (await stripe.subscriptions.search({ query: `metadata['kinet_uid']:'${uid}'`, limit: 100 })).data.some(viva));
    } catch (e) { console.error("Otras suscripciones:", (e as Error).message); }
    if (!otra) {
      // Por cuenta si la suscripción lleva la etiqueta (el cliente guardado puede ser el de una compra posterior); si no, por cliente
      const q = db.from("profiles").update({ account_tier: "free", updated_at: new Date().toISOString() });
      const r = await (uid ? q.eq("id", uid) : q.eq("stripe_customer_id", String(sub.customer)));
      if (r.error) {
        console.error("No se pudo pasar a gratis:", r.error.message);
        await db.from("stripe_events").delete().eq("id", event.id);   // para que Stripe lo reintente
        return new Response("reintentar", { status: 500 });
      }
    }
  }
  return new Response("ok", { status: 200 });
});
