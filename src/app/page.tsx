"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { CityCard } from "@/components/CityCard";
import { LeadCapturePopup } from "@/components/LeadCapturePopup";
import { createClient } from "@/lib/supabase/client";
import { MapPin, Search, ArrowRight, ArrowUpRight } from "lucide-react";
import "./lounge.css";
import { destinations } from "./destinations";
const backup = destinations.map(({ name, state, image }) => ({
  id: name + state,
  name,
  slug: encodeURIComponent(name + ", " + state),
  heroImage: image,
  isFeatured: false,
  loungeCount: 0,
}));

type City = {
  id: string;
  name: string;
  slug: string;
  heroImage: string;
  isFeatured: boolean;
  loungeCount: number;
};
export default function Home() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const {
    data: cities = [],

    isError,
    refetch,
  } = useQuery<City[]>({
    retry: 1,
    queryKey: ["home-directory"],
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("cities")
        .select("id,name,slug,hero_image,is_featured,lounges(count)")
        .order("name");
      if (error) throw error;
      return (
        data as unknown as {
          id: string;
          name: string;
          slug: string;
          hero_image: string | null;
          is_featured: boolean;
          lounges: { count: number }[];
        }[]
      ).map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        heroImage: c.hero_image || "/lounge-night.webp",
        isFeatured: c.is_featured,
        loungeCount: c.lounges?.[0]?.count || 0,
      }));
    },
  });
  const term = query.trim().toLowerCase();
  const fallback = !cities.length;
  const available = fallback ? backup : cities;
  const href = (city: City) =>
    fallback
      ? "https://www.google.com/maps/search/?api=1&query=cigar+lounges+in+" +
        city.slug
      : "/cities/" + city.slug;
  const matches = available.filter((c) => c.name.toLowerCase().includes(term));
  const picks = [...available]
    .sort(
      (a, b) =>
        Number(b.isFeatured) - Number(a.isFeatured) ||
        b.loungeCount - a.loungeCount,
    )
    .slice(0, 6);
  return (
    <Layout>
      <div className="cm">
        <section className="cm-hero">
          <div className="cm-wrap">
            <p className="cm-label">Cigar lounge directory</p>
            <h1>
              Find your next
              <br />
              <em>cigar lounge.</em>
            </h1>
            <p className="cm-intro">
              Explore cigar bars and lounges, city by city.
            </p>
            <form
              role="search"
              className="cm-search"
              onKeyDown={(e) => {
                if (e.key === "Escape") setOpen(false);
              }}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
              }}
              onSubmit={(e) => {
                e.preventDefault();
                if (!term) return router.push("/cities");
                const city =
                  matches.find((c) => c.name.toLowerCase() === term) ||
                  (matches.length === 1 ? matches[0] : null);
                if (city) {
                  if (fallback) window.location.assign(href(city));
                  else router.push(href(city));
                } else setOpen(true);
              }}
            >
              <MapPin size={22} color="#875329" />
              <input
                type="search"
                placeholder="Search by city"
                aria-label="Search by city"
                autoComplete="off"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setOpen(true);
                }}
                onFocus={() => setOpen(true)}
              />
              <button aria-label="Find lounges">
                <Search size={18} />
                <span>Find Lounges</span>
              </button>
              {open && term && (
                <div className="cm-results">
                  {!matches.length
                    ? "No matching cities yet."
                    : matches.map((c) => (
                        <Link key={c.id} href={href(c)}>
                          {c.name}
                          {fallback ? " · Google Maps" : ""}
                          <ArrowUpRight size={17} />
                        </Link>
                      ))}
                  <Link href="/cities">
                    Explore all cities <ArrowRight size={18} />
                  </Link>
                </div>
              )}
            </form>
            <div className="cm-links">
              {picks.length ? (
                <>
                  <span>{fallback ? "Google Maps" : "Explore"}</span>
                  {picks.slice(0, 3).map((c) => (
                    <Link key={c.id} href={href(c)}>
                      {c.name}
                    </Link>
                  ))}
                </>
              ) : (
                <Link href="/cities">Browse all cities →</Link>
              )}
            </div>
          </div>
        </section>
        <section className="cm-wrap cm-cities">
          <div className="cm-row">
            <h2>Featured cities</h2>
            <Link href="/cities">
              All cities <ArrowRight size={19} />
            </Link>
          </div>
          {fallback && isError && (
            <p className="mb-5 text-[#dedad1]">
              Live listings are unavailable. City links open in Google Maps.{" "}
              <button
                className="underline cursor-pointer"
                onClick={() => refetch()}
              >
                Retry
              </button>
            </p>
          )}
          {picks.length ? (
            <div className="cm-grid">
              {picks.map((city) =>
                fallback ? (
                  <a
                    key={city.id}
                    href={href(city)}
                    className="flex flex-col justify-end rounded-xl aspect-[1.48] bg-cover bg-center p-6 hover:ring-1 hover:ring-[#efb477]"
                    style={{
                      backgroundImage:
                        'linear-gradient(transparent,#000e), url("' +
                        city.heroImage +
                        '"),url("/lounge-night.webp")',
                    }}
                  >
                    <h3
                      className="text-3xl"
                      style={{ fontFamily: "Georgia,serif" }}
                    >
                      {city.name}
                    </h3>
                    <span className="flex gap-1 items-center text-[#ffd298] text-sm">
                      Google Maps <ArrowUpRight size={16} />
                    </span>
                  </a>
                ) : (
                  <CityCard key={city.id} city={city} />
                ),
              )}
            </div>
          ) : (
            <Link href="/cities">See where CigarMap is launching next →</Link>
          )}
        </section>
        <section className="cm-owners">
          <div className="cm-wrap cm-row">
            <div>
              <p className="cm-label">For owners</p>
              <h2>Own a cigar lounge?</h2>
              <p>
                Help visitors find your lounge, check hours and plan a visit.
              </p>
            </div>
            <Link href="/add-lounge">
              Claim your listing <ArrowUpRight size={19} />
            </Link>
          </div>
        </section>
      </div>
      <LeadCapturePopup />
    </Layout>
  );
}
