"use server";
import { venueNow } from "./venueTime";
import { createClient } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe";
import { store, complete, syncPlan } from "./store";
import { rooms, venueById } from "./catalog";
const origin = "https://www.cigarmap.net/";
const active = (c: any) =>
  c?.state === "approved" &&
  ["Silver", "Gold"].includes(c.tier) &&
  Date.parse(c.expires) > Date.now();
export async function board(room: string) {
  try {
    const db = store();
    const [events, posts, owners] = await Promise.all([
      db
        .from("cm_events")
        .select("id,title,venue,day,local_time,details")
        .eq("paid", true)
        .gte("day", new Date(Date.now() - 86400000).toISOString().slice(0, 10))
        .order("day")
        .order("local_time")
        .limit(500),
      db
        .from("cm_posts")
        .select("id,author,body,created")
        .eq("room", rooms.includes(room) ? room : rooms[0])
        .order("created", { ascending: false })
        .limit(60),
      db
        .from("cm_claims")
        .select("venue,state,tier,expires,description")
        .eq("state", "approved"),
    ]);
    if (events.error || posts.error || owners.error) throw Error();
    return {
      ready: true,
      events: events.data.filter(
        (e) => e.day >= venueNow(venueById(e.venue)?.slug).slice(0, 10),
      ),
      posts: posts.data,
      owners: owners.data.map((c) => ({
        venue: c.venue,
        description: c.description,
        tier: active(c) ? c.tier : "Basic",
      })),
    };
  } catch {
    return { ready: false, posts: [], events: [], owners: [] };
  }
}
export async function act(
  op: string,
  x: Record<string, string> = {},
): Promise<any> {
  try {
    const auth = await createClient(),
      {
        data: { user },
      } = await auth.auth.getUser();
    if (!user || !user.email_confirmed_at)
      return { error: "Sign in with a confirmed email first." };
    const db = store(),
      uid = user.id,
      admin = user.app_metadata?.role === "admin";
    const val = (s: string, n = 120) =>
      typeof x[s] === "string" ? x[s].trim().slice(0, n) : "";
    const id = val("id"),
      venue = val("venue", 220);
    if (op === "me") {
      const { data, error } = await db
        .from("cm_claims")
        .select("id,state,venue,tier,expires,description,subscription")
        .eq("account", uid);
      if (error) throw error;
      return {
        admin,
        claims: data.map((c) => ({ ...c, tier: active(c) ? c.tier : "Basic" })),
        pending: admin
          ? (
              await db
                .from("cm_claims")
                .select("id,venue,proof")
                .eq("state", "pending")
            ).data
          : [],
        flags: admin
          ? (await db.from("cm_flags").select("post,cm_posts(body)")).data
          : [],
      };
    }
    if (admin && ["approve", "reject"].includes(op)) {
      const { error } = await db
        .from("cm_claims")
        .update({ state: op === "approve" ? "approved" : "rejected" })
        .eq("state", "pending")
        .eq("id", id);
      return error
        ? { error: "This location may already have an owner." }
        : { ok: true };
    }
    if (op === "report" || op === "remove") {
      const result =
        op === "report"
          ? await db.from("cm_flags").upsert({ post: id, account: uid })
          : admin
            ? await db.from("cm_posts").delete().eq("id", id)
            : await db
                .from("cm_posts")
                .delete()
                .eq("id", id)
                .eq("account", uid);
      return result.error
        ? { error: "Unable to update this message." }
        : { ok: true };
    }
    if (op === "chat") {
      const body = val("body", 700),
        author = val("author", 36),
        room = val("room");
      if (!body || !author || !rooms.includes(room))
        return { error: "Enter your name and message." };
      const { data: last, error } = await db
        .from("cm_posts")
        .select("created")
        .eq("account", uid)
        .order("created", { ascending: false })
        .limit(1);
      if (error) throw error;
      if (last?.[0] && Date.now() - Date.parse(last[0].created) < 2500)
        return { error: "Please wait a moment between messages." };
      const r = await db
        .from("cm_posts")
        .insert({ author, body, room, account: uid });
      if (r.error) throw r.error;
      return { ok: true };
    }
    if (op === "confirm") {
      const session = await getStripe().checkout.sessions.retrieve(
        val("session", 250),
      );
      if (
        session.metadata?.cm_user !== uid ||
        session.payment_status !== "paid"
      )
        return { error: "Payment has not been confirmed." };
      await complete(session);
      return { ok: true };
    }
    if (!venueById(venue)) return { error: "Choose a listed venue." };
    if (op === "claim") {
      const proof = val("proof", 600);
      if (proof.length < 12)
        return {
          error: "Include your role and a business contact for verification.",
        };
      const { error } = await db
        .from("cm_claims")
        .insert({ account: uid, venue, proof });
      return error
        ? { error: "Check your existing claim or contact support." }
        : { ok: true };
    }
    const { data: c, error } = await db
      .from("cm_claims")
      .select("*")
      .eq("state", "approved")
      .eq("venue", venue)
      .eq("account", uid)
      .maybeSingle();
    if (error) throw error;
    if (op === "edit" && c) {
      const r = await db
        .from("cm_claims")
        .update({ description: val("description", 350) })
        .eq("id", c.id)
        .eq("account", uid)
        .eq("state", "approved");
      if (r.error) throw r.error;
      return { ok: true };
    }
    const success_url = origin + "?view=account&session={CHECKOUT_SESSION_ID}",
      stripe = getStripe();
    if (op === "plan" && c) {
      if (c.subscription && c.customer)
        return {
          url: (
            await stripe.billingPortal.sessions.create({
              customer: c.customer,
              return_url: origin + "?view=account",
            })
          ).url,
        };
      const tier = val("tier");
      if (!["Silver", "Gold"].includes(tier)) throw Error();
      const metadata = { cm_claim: c.id, cm_user: uid };
      const session = await stripe.checkout.sessions.create(
        {
          mode: "subscription",
          customer_email: user.email,
          line_items: [
            {
              price_data: {
                currency: "usd",
                unit_amount: tier === "Gold" ? 9900 : 4900,
                recurring: { interval: "month" },
                product_data: { name: "CigarMap " + tier + " listing" },
              },
              quantity: 1,
            },
          ],
          metadata,
          subscription_data: { metadata },
          success_url,
          cancel_url: origin + "?view=account",
        },
        {
          idempotencyKey:
            "cm-" + c.id + "-" + tier + "-" + Math.floor(Date.now() / 1800000),
        },
      );
      return { url: session.url };
    }
    if (op === "event") {
      const title = val("title", 100),
        details = val("details", 550),
        day = val("day", 10),
        local_time = val("time", 5);
      if (
        !title ||
        !details ||
        !/^\d{4}-\d\d-\d\d$/.test(day) ||
        !/^\d\d:\d\d$/.test(local_time) ||
        !Number.isFinite(Date.parse(day)) ||
        new Date(day).toISOString().slice(0, 10) !== day ||
        Number(local_time.slice(0, 2)) > 23 ||
        Number(local_time.slice(3)) > 59 ||
        day + "T" + local_time <= venueNow(venueById(venue)?.slug)
      )
        return {
          error:
            "Add event details and choose a future start time in the venue’s local time zone.",
        };
      let free = false;
      if (c?.subscription) {
        const sub = await stripe.subscriptions.retrieve(c.subscription);
        await syncPlan(sub);
        free =
          sub.metadata.cm_claim === c.id &&
          sub.status === "active" &&
          sub.items.data[0]?.price.currency === "usd" &&
          [4900, 9900].includes(sub.items.data[0]?.price.unit_amount || 0) &&
          sub.items.data[0].current_period_end > Date.now() / 1000;
      }
      if (!free && x.free === "yes")
        return {
          error:
            "Your plan could not be verified. Check your subscription before posting.",
        };
      const { data: event, error: e } = await db
        .from("cm_events")
        .insert({
          account: uid,
          title,
          details,
          day,
          local_time,
          venue,
          paid: free,
        })
        .select("id")
        .single();
      if (e) throw e;
      if (free) return { ok: true };
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        payment_method_types: ["card"],
        customer_email: user.email,
        metadata: { cm_event: event.id, cm_user: uid },
        line_items: [
          {
            price_data: {
              currency: "usd",
              unit_amount: 500,
              product_data: { name: "One CigarMap calendar post" },
            },
            quantity: 1,
          },
        ],
        success_url: origin + "?view=events&session={CHECKOUT_SESSION_ID}",
        cancel_url: origin + "?view=events",
      });
      return { url: session.url };
    }
    return { error: "An approved ownership claim is required." };
  } catch {
    return {
      error:
        "Unable to complete this request. Please check your account and try again.",
    };
  }
}
