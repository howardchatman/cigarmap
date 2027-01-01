"use client";
import { useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Layout } from "@/components/Layout";
import { TierIcon } from "@/components/TierIcon";
import { getClient } from "@/lib/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { act, board } from "./actions";
import { rooms, venues, venueById } from "./catalog";
import "./club.css";
import { venueNow } from "./venueTime";

const plans = [
  [
    "Basic",
    "Free",
    "Claim your page and add a description. Let guests know what to expect before they arrive.",
    "$5 per calendar post",
  ],
  [
    "Silver",
    "$49/mo",
    "Stand out with a silver badge and appear above Basic listings. Promote every event at your lounge without a posting fee.",
    "10 posts would cost $50 on Basic.",
  ],
  [
    "Gold",
    "$99/mo",
    "Lead your city’s results with a gold badge. Put your lounge in the homepage spotlight and include every event at your venue.",
    "Top placement among city listings",
  ],
] as const;
export function Plans() {
  return (
    <div className="club">
      <div className="club-grid">
        {plans.map(([name, cost, copy, extra]) => (
          <article key={name}>
            <TierIcon tier={name} size={44} />
            <h2>{name}</h2>
            <b>{cost}</b>
            <p>{copy}</p>
            <p className="accent">{extra}</p>
            <Link className="cta" href={"/?view=account&tier=" + name}>
              {name === "Basic" ? "Claim for free" : "Choose " + name}
            </Link>
          </article>
        ))}
      </div>
      <p>
        Paid plans renew monthly until canceled. Start with a free ownership
        review. No card required to claim.
      </p>
    </div>
  );
}
export function Spotlight() {
  const { data } = useQuery({
    queryKey: ["club", "All cities"],
    queryFn: () => board("All cities"),
    staleTime: 60000,
  });
  const gold = data?.owners.filter((o) => o.tier === "Gold") || [];
  if (!gold.length) return null;
  return (
    <section className="cm-wrap club py-8">
      <h2>In the spotlight</h2>
      <div className="club-grid">
        {gold.map((o) => {
          const v = venueById(o.venue);
          return (
            v && (
              <Link
                className="cta"
                key={v.id}
                href={"/cities/" + v.slug + "#" + v.id}
              >
                {v.name} · {v.city}
              </Link>
            )
          );
        })}
      </div>
    </section>
  );
}
export function Club() {
  const params = useSearchParams(),
    view = params.get("view") || "account",
    session = params.get("session");
  const [pendingEmail, setPendingEmail] = useState("");
  const [cooldown, setCooldown] = useState(0);
  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(
      () => setCooldown((s) => Math.max(0, s - 1)),
      1000,
    );
    return () => clearTimeout(timer);
  }, [cooldown]);
  const [room, setRoom] = useState(rooms[0]),
    [venue, setVenue] = useState(params.get("venue") || ""),
    [user, setUser] = useState<any>(null),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [join, setJoin] = useState(true),
    [day, setDay] = useState(""),
    [filter, setFilter] = useState(""),
    [month, setMonth] = useState(
      () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    );
  const confirmed = useRef(false);
  useEffect(() => {
    const { data } = getClient().auth.onAuthStateChange((_, s) =>
      setUser(s?.user || null),
    );
    return () => data.subscription.unsubscribe();
  }, []);
  const feed = useQuery({
    queryKey: ["club", room],
    queryFn: () => board(room),
    refetchInterval: (q) =>
      q.state.data?.ready && view === "chat" ? 7500 : false,
  });
  const me = useQuery({
    queryKey: ["member", user?.id],
    queryFn: () => act("me"),
    enabled: !!user && !!feed.data?.ready,
  });
  const ready = !!feed.data?.ready,
    claims: any[] = me.data?.claims || [],
    mine = claims.find((c) => c.venue === venue),
    free = mine?.state === "approved" && mine.tier !== "Basic";
  async function run(op: string, fields: Record<string, string>, msg: string) {
    setNotice("");
    setBusy(true);
    try {
      const r = await act(op, fields);
      if (r.url) {
        window.location.assign(r.url);
        return false;
      }
      setNotice(r.error || msg);
      if (!r.error) {
        await feed.refetch();
        await me.refetch();
      }
      return !!r.ok;
    } catch {
      setNotice("Please try again in a moment.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (session && user && ready && !confirmed.current) {
      confirmed.current = true;
      void run(
        "confirm",
        { session },
        "Payment confirmed. Your account is updated.",
      );
    }
  }, [session, user, ready]);
  const redirectTo = () =>
    window.location.origin + "/?view=" + encodeURIComponent(view);
  async function resend(email: string) {
    if (busy || cooldown || !email) return;
    setBusy(true);
    try {
      const { error } = await getClient().auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: redirectTo() },
      });
      if (!error) {
        setPendingEmail(email);
        setCooldown(60);
      }
      setNotice(
        error?.message ||
          "Confirmation requested. Check your inbox and junk folder for the newest link.",
      );
    } catch {
      setNotice("Couldn’t request a new link. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  function submit(op: string, msg: string) {
    return async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = e.currentTarget;
      const x = Object.fromEntries(new FormData(form)) as Record<
        string,
        string
      >;
      if (op === "login") {
        setBusy(true);
        setNotice("");
        try {
          const auth = getClient().auth;
          const creds = { email: x.email.trim(), password: x.password };
          const r = join
            ? await auth.signUp({
                ...creds,
                options: {
                  data: { full_name: x.author },
                  emailRedirectTo: redirectTo(),
                },
              })
            : await auth.signInWithPassword(creds);
          if (
            (join && !r.error && !r.data.session) ||
            r.error?.code === "email_not_confirmed"
          ) {
            setPendingEmail(creds.email);
            setCooldown(r.error ? 0 : 60);
            form.reset();
            setNotice("");
            return;
          }
          setNotice(
            r.error
              ? r.error.message
              : r.data.session
                ? "Signed in."
                : "Check your inbox to confirm your account.",
          );
        } catch {
          setNotice("Account service unavailable.");
        } finally {
          setBusy(false);
        }
        return;
      }
      if (await run(op, { ...x, venue, room, free: free ? "yes" : "no" }, msg))
        form.reset();
    };
  }
  const authBox = !ready ? (
    <aside>
      {feed.isLoading
        ? "Connecting…"
        : "Member services are temporarily offline. Signups, posting and checkout are paused."}{" "}
      <button onClick={() => feed.refetch()}>Retry</button>
    </aside>
  ) : !user && pendingEmail ? (
    <article aria-live="polite">
      <h2>Check your email</h2>
      <p>
        Look for “Confirm your email address” from noreply@cigarmap.net in{" "}
        <strong>{pendingEmail}</strong>. Check Junk if you don’t see it. Open
        the newest link, then sign in here.
      </p>
      <button
        disabled={busy || cooldown > 0}
        onClick={() => resend(pendingEmail)}
      >
        {cooldown ? "Resend in " + cooldown + "s" : "Resend confirmation"}
      </button>
      <button
        className="light"
        onClick={() => {
          setJoin(false);
          setPendingEmail("");
          setNotice("");
        }}
      >
        Go to sign in
      </button>
    </article>
  ) : !user ? (
    <form onSubmit={submit("login", "")}>
      <h2>{join ? "Create a free account" : "Welcome back"}</h2>
      {join && (
        <input
          name="author"
          placeholder="Display name"
          required
          maxLength={36}
        />
      )}
      <input required type="email" name="email" placeholder="Email address" />
      <input
        required
        type="password"
        name="password"
        minLength={8}
        placeholder="Password (8+ characters)"
      />
      <button disabled={busy}>{join ? "Create account" : "Sign in"}</button>
      {!join && (
        <button
          type="button"
          disabled={busy || cooldown > 0}
          className="light"
          onClick={(e) => {
            const field = e.currentTarget.form?.elements.namedItem(
              "email",
            ) as HTMLInputElement;
            if (field?.reportValidity()) void resend(field.value.trim());
          }}
        >
          {cooldown
            ? "Resend in " + cooldown + "s"
            : "Resend confirmation email"}
        </button>
      )}
      <button
        type="button"
        className="light"
        onClick={() => {
          setNotice("");
          setJoin(!join);
        }}
      >
        {join ? "Already a member? Sign in" : "Create a free account"}
      </button>
    </form>
  ) : null;
  const [query, setQuery] = useState("");
  const earliest = venueNow(venueById(venue)?.slug).slice(0, 10);
  const selector = (
    <>
      <label>
        Find a venue
        <input
          type="search"
          value={query}
          placeholder="Lounge, city or street"
          onChange={(e) => {
            setQuery(e.target.value);
            setVenue("");
          }}
        />
      </label>
      <label>
        Venue
        <select
          required
          value={venue}
          onChange={(e) => setVenue(e.target.value)}
        >
          <option value="">Select a lounge or shop</option>
          {venues
            .filter((v) =>
              [v.name, v.city, v.address]
                .join(" ")
                .toLowerCase()
                .includes(query.trim().toLowerCase()),
            )
            .map((v) => (
              <option key={v.id} value={v.id}>
                {v.city} · {v.name} · {v.address}
              </option>
            ))}
        </select>
      </label>
    </>
  );
  const y = month.getFullYear(),
    m = month.getMonth(),
    prefix = y + "-" + String(m + 1).padStart(2, "0") + "-";
  const events = (feed.data?.events || []).filter(
    (e) =>
      e.day.startsWith(prefix) &&
      (!filter || venueById(e.venue)?.city === filter),
  );
  return (
    <Layout>
      <div className="club shell">
        <div className="wrap">
          <nav>
            {[
              ["chat", "Community"],
              ["events", "Calendar"],
              ["account", "My account"],
            ].map(([k, t]) => (
              <a
                key={k}
                aria-current={view === k ? "page" : undefined}
                href={"/?view=" + k}
              >
                {t}
              </a>
            ))}
            {user && (
              <button onClick={() => getClient().auth.signOut()}>
                Sign out
              </button>
            )}
          </nav>
          <h1>
            {view === "chat"
              ? "The lounge"
              : view === "events"
                ? "Event calendar"
                : "My CigarMap"}
          </h1>
          {notice && (
            <aside role="status">
              {notice}
              <button onClick={() => setNotice("")}>Dismiss</button>
            </aside>
          )}
          {view === "chat" ? (
            <>
              <p>
                Share a favorite spot, plan a meetup or ask the local crowd.
                Messages are public. No product sales or personal contact
                details.
              </p>
              <select
                aria-label="Chat room"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
              >
                {rooms.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
              {authBox || (
                <form onSubmit={submit("chat", "Posted.")}>
                  <input
                    required
                    name="author"
                    defaultValue={user?.user_metadata?.full_name || ""}
                    maxLength={36}
                    placeholder="Display name"
                  />
                  <textarea
                    required
                    name="body"
                    maxLength={700}
                    placeholder={"Message " + room}
                  />
                  <button disabled={busy}>Post message</button>
                </form>
              )}
              <div aria-live="polite">
                {ready && !feed.data?.posts.length && (
                  <p>Start the conversation in {room}.</p>
                )}
                {feed.data?.posts.map((p) => (
                  <article key={p.id}>
                    <strong>{p.author}</strong> ·{" "}
                    <small>{new Date(p.created).toLocaleString()}</small>
                    <p>{p.body}</p>
                    {user && (
                      <button
                        className="light"
                        onClick={() =>
                          run("report", { id: p.id }, "Reported for review.")
                        }
                      >
                        Report
                      </button>
                    )}
                  </article>
                ))}
              </div>
            </>
          ) : view === "events" ? (
            <>
              <p>
                Times are local to each venue. Anyone with an account can post
                for $5. Silver and Gold owners post for their own venues at no
                extra cost.
              </p>
              <select
                aria-label="Filter by city"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                {rooms.map((r, i) => (
                  <option key={r} value={i ? r : ""}>
                    {r}
                  </option>
                ))}
              </select>
              <div className="month">
                <button
                  aria-label="Previous month"
                  onClick={() => {
                    setDay("");
                    setMonth(new Date(y, m - 1, 1));
                  }}
                >
                  ‹
                </button>
                <h2>
                  {month.toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric",
                  })}
                </h2>
                <button
                  aria-label="Next month"
                  onClick={() => {
                    setDay("");
                    setMonth(new Date(y, m + 1, 1));
                  }}
                >
                  ›
                </button>
              </div>
              <div className="days">
                {"SMTWTFS".split("").map((l, i) => (
                  <span key={i}>{l}</span>
                ))}
                {Array.from(
                  { length: new Date(y, m + 1, 0).getDate() },
                  (_, i) => {
                    const date = prefix + String(i + 1).padStart(2, "0");
                    return (
                      <button
                        key={date}
                        style={
                          i === 0
                            ? { gridColumnStart: month.getDay() + 1 }
                            : undefined
                        }
                        aria-pressed={day === date}
                        onClick={() => setDay(day === date ? "" : date)}
                      >
                        {i + 1}
                        {events.some((e) => e.day === date) ? " •" : ""}
                      </button>
                    );
                  },
                )}
              </div>
              {day && (
                <button className="light" onClick={() => setDay("")}>
                  Show full month
                </button>
              )}
              {ready && !events.some((e) => !day || e.day === day) && (
                <p>No events listed for this selection.</p>
              )}
              {events
                .filter((e) => !day || e.day === day)
                .map((e) => (
                  <article key={e.id}>
                    <strong>
                      {e.day} · {e.local_time.slice(0, 5)}
                    </strong>
                    <h2>{e.title}</h2>
                    {venueById(e.venue)?.name} · {venueById(e.venue)?.address}
                    <p>{e.details}</p>
                  </article>
                ))}
              <h2>Post an event</h2>
              {authBox || (
                <form
                  onSubmit={submit("event", "Your event is on the calendar.")}
                >
                  {selector}
                  <input
                    name="title"
                    required
                    maxLength={100}
                    placeholder="Event title"
                  />
                  <label>
                    Event date
                    <input
                      name="day"
                      type="date"
                      required
                      key={day}
                      min={venue ? earliest : undefined}
                      defaultValue={day}
                    />
                  </label>
                  <label>
                    Local start time
                    <input name="time" type="time" required />
                  </label>
                  <textarea
                    name="details"
                    maxLength={550}
                    placeholder="What should guests know?"
                    required
                  />
                  <button disabled={busy}>
                    {free
                      ? "Publish · included with your plan"
                      : "Continue to checkout · $5"}
                  </button>
                </form>
              )}
            </>
          ) : (
            <>
              <p>
                Claim your listing for free. We review ownership before you can
                edit or upgrade a venue.
              </p>
              {authBox || (
                <>
                  <form
                    onSubmit={submit(
                      "claim",
                      "Claim submitted for ownership review.",
                    )}
                  >
                    {selector}
                    {mine ? (
                      <p>Claim status · {mine.state}</p>
                    ) : (
                      <>
                        <textarea
                          name="proof"
                          required
                          minLength={12}
                          maxLength={600}
                          placeholder="Your role, business email and public business contact for verification. Do not include passwords or ID numbers."
                        />
                        <button disabled={busy}>Request free claim</button>
                      </>
                    )}
                  </form>
                  {claims.map((c) => (
                    <article key={c.id}>
                      <h2>{venueById(c.venue)?.name}</h2>
                      <p>
                        {c.state} · {c.tier}
                      </p>
                      {c.state === "approved" && (
                        <>
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              await run(
                                "edit",
                                {
                                  venue: c.venue,
                                  description: String(
                                    new FormData(e.currentTarget).get(
                                      "description",
                                    ),
                                  ),
                                },
                                "Listing updated.",
                              );
                            }}
                          >
                            <textarea
                              name="description"
                              placeholder="Tell visitors about your lounge"
                              maxLength={350}
                              defaultValue={c.description || ""}
                            />
                            <button disabled={busy}>Save description</button>
                          </form>
                          {(c.subscription
                            ? ["Manage subscription"]
                            : ["Silver", "Gold"]
                          ).map((t) => (
                            <button
                              key={t}
                              disabled={busy}
                              onClick={() =>
                                run(
                                  "plan",
                                  { venue: c.venue, tier: t },
                                  "Opening Stripe…",
                                )
                              }
                            >
                              {t}
                              {c.subscription
                                ? ""
                                : t === "Silver"
                                  ? " · $49/month"
                                  : " · $99/month"}
                            </button>
                          ))}
                        </>
                      )}
                    </article>
                  ))}
                  {me.data?.admin && (
                    <>
                      <h2>Ownership review</h2>
                      {me.data.pending?.map((c: any) => (
                        <article key={c.id}>
                          {venueById(c.venue)?.name} ·{" "}
                          {venueById(c.venue)?.address}
                          <p>{c.proof}</p>
                          <button
                            onClick={() =>
                              run("approve", { id: c.id }, "Approved")
                            }
                          >
                            Approve verified owner
                          </button>
                          <button
                            onClick={() =>
                              run("reject", { id: c.id }, "Rejected")
                            }
                          >
                            Reject
                          </button>
                        </article>
                      ))}
                      {me.data.flags?.map((f: any) => (
                        <article key={f.post}>
                          {f.cm_posts?.body}
                          <button
                            onClick={() =>
                              run("remove", { id: f.post }, "Removed")
                            }
                          >
                            Remove reported message
                          </button>
                        </article>
                      ))}
                    </>
                  )}
                </>
              )}
              <h2>Choose your visibility</h2>
              <Plans />
            </>
          )}
        </div>
      </div>
    </Layout>
  );
}
