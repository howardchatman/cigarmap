import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getStripe } from "@/lib/stripe";
import type Stripe from "stripe";
export const store = () =>
  createClient(
    process.env.NEXT_PUBLIC_CM_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_CM_SUPABASE_URL ? process.env.CM_SUPABASE_SECRET_KEY! : process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
export async function syncPlan(sub: Stripe.Subscription) {
  const id = sub.metadata.cm_claim;
  if (!id) return;
  const item = sub.items.data[0],
    paid = sub.status === "active" && item?.price.currency === "usd";
  const tier =
    paid && item.price.unit_amount === 9900
      ? "Gold"
      : paid && item.price.unit_amount === 4900
        ? "Silver"
        : "Basic";
  const db = store();
  const { data, error } = await db
    .from("cm_claims")
    .select("subscription")
    .eq("id", id)
    .eq("state", "approved")
    .single();
  if (error) throw error;
  if (data.subscription && data.subscription !== sub.id) return;
  const { error: e } = await db
    .from("cm_claims")
    .update({
      subscription: sub.status === "canceled" ? null : sub.id,
      customer:
        typeof sub.customer === "string" ? sub.customer : sub.customer.id,
      tier,
      expires: item
        ? new Date(item.current_period_end * 1000).toISOString()
        : null,
    })
    .eq("id", id);
  if (e) throw e;
}
export async function complete(session: Stripe.Checkout.Session) {
  if (session.status !== "complete" || session.payment_status !== "paid")
    return;
  if (
    session.metadata?.cm_event &&
    session.amount_total === 500 &&
    session.currency === "usd" &&
    session.mode === "payment"
  ) {
    const { error } = await store()
      .from("cm_events")
      .update({ checkout: session.id, paid: true })
      .eq("id", session.metadata.cm_event)
      .eq("account", session.metadata.cm_user);
    if (error) throw error;
  }
  if (session.metadata?.cm_claim && typeof session.subscription === "string")
    await syncPlan(
      await getStripe().subscriptions.retrieve(session.subscription),
    );
}

