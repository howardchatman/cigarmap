"use client";
import { board } from "./actions";
import { venues } from "./catalog";
import { photos } from "./photos";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowLeft, Search } from "lucide-react";
import { TierIcon } from "@/components/TierIcon";
import blue from "./cigar_map_icons_blue.webp";
import { archive } from "./archive";
import { destinations } from "./destinations";
import "./lounge.css";

export const areas = archive.map((a) => ({
  id: a.slug,
  slug: a.slug,
  name: a.name,
  heroImage:
    destinations.find((d) => d.name === a.name)?.image || "/lounge-night.webp",
  isFeatured: false,
  loungeCount: a.rows.length,
}));

export function AreaGrid() {
  return (
    <section className="cm">
      <div className="cm-wrap cm-cities">
        <p className="cm-label">Lounge guide</p>
        <h1 style={{ fontSize: "clamp(42px,6vw,78px)" }}>Explore cities</h1>
        <p className="mb-9 text-[#dfd8ca]">
          Browse cigar lounges and shops in each metro area. Confirm details
          before visiting.
        </p>
        <div className="cm-grid">
          {areas.map((a) => (
            <Link
              key={a.slug}
              href={"/cities/" + a.slug}
              className="group relative overflow-hidden rounded-xl bg-cover bg-center aspect-[1.5] flex flex-col justify-end p-6 hover:ring-1 hover:ring-[#efb477]"
              style={{
                backgroundImage:
                  'linear-gradient(transparent,#000e),url("' +
                  a.heroImage +
                  '"),url("/lounge-night.webp")',
              }}
            >
              <Image
                src={blue}
                width={36}
                height={36}
                alt=""
                className="absolute right-5 top-5"
              />
              <h2 style={{ fontSize: 32 }}>{a.name}</h2>
              <span className="mt-2 flex items-center gap-2 text-[#ffd298]">
                {a.loungeCount} listings <ArrowRight size={17} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Directory({ area }: { area: (typeof archive)[number] }) {
  const [q, setQ] = useState("");
  const { data } = useQuery({
    queryKey: ["club", "All cities"],
    queryFn: () => board("All cities"),
    staleTime: 60000,
  });
  const item = (address: string) => venues.find((v) => v.address === address)!;
  const owner = (address: string) =>
    data?.owners.find((o) => o.venue === item(address).id);
  const rank = (address: string) =>
    owner(address)?.tier === "Gold"
      ? 2
      : owner(address)?.tier === "Silver"
        ? 1
        : 0;
  const rows = [...area.rows]
    .sort(
      (a, b) =>
        rank(b[1]) - rank(a[1]) ||
        Number(!!photos[b[1]]) - Number(!!photos[a[1]]),
    )
    .filter((row) =>
      row.join(" ").toLowerCase().includes(q.trim().toLowerCase()),
    );
  return (
    <section className="cm min-h-screen">
      <div className="cm-wrap cm-cities">
        <Link
          href="/cities"
          className="inline-flex items-center gap-2 text-[#efb477] mb-9"
        >
          <ArrowLeft size={17} /> All cities
        </Link>
        <p className="cm-label">Lounge guide · {area.state}</p>
        <h1 style={{ fontSize: "clamp(42px,6vw,80px)" }}>
          {area.name} <em>area</em>
        </h1>
        <p className="text-[#e1d8c7]">
          Cigar lounges and shops in the area. Check the address and hours
          before visiting.
        </p>
        <label className="cm-search" style={{ padding: "14px 18px" }}>
          <Search size={19} />
          <input
            type="search"
            aria-label="Filter listings"
            placeholder="Name, street, city or ZIP"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <p role="status" className="mb-5 text-[#efb477]">
          {rows.length} of {area.rows.length} listings
        </p>
        <div className="cm-grid">
          {rows.map(([name, address]) => (
            <article
              key={address}
              id={item(address).id}
              style={{ scrollMarginTop: 100 }}
              className="rounded-xl bg-[#1b201f] border border-white/10 p-6"
            >
              {photos[address] && (
                <a
                  href={photos[address][2]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block mb-4"
                >
                  <img
                    className={
                      photos[address][1]
                        ? "h-40 w-full rounded-lg object-cover"
                        : "h-36 w-full object-contain rounded-lg bg-[#8e8980] p-4"
                    }
                    src={photos[address][0]}
                    alt={name + (photos[address][1] ? " exterior" : " logo")}
                    loading="lazy"
                  />
                </a>
              )}
              <div className="flex items-center justify-between gap-2">
                <TierIcon
                  tier={
                    rank(address) === 2
                      ? "Gold"
                      : rank(address) === 1
                        ? "Silver"
                        : "Basic"
                  }
                />
                {owner(address) ? (
                  <span className="text-[#efb477]">Claimed</span>
                ) : (
                  <Link
                    className="text-[#efb477] hover:underline text-sm"
                    href={"/?view=account&venue=" + item(address).id}
                  >
                    Claim for free →
                  </Link>
                )}
              </div>
              <h2
                style={{
                  fontSize: 27,
                  lineHeight: 1.18,
                  letterSpacing: "-.02em",
                  margin: "15px 0 10px",
                }}
              >
                {name}
              </h2>
              <address className="not-italic text-[#dbd7cd]">{address}</address>
              {owner(address)?.description && (
                <p className="my-4">{owner(address)?.description}</p>
              )}
              <Link
                className="inline-block mt-4 text-sm text-[#7ed4ca]"
                href={"/?view=events&venue=" + item(address).id}
              >
                Post an event →
              </Link>
            </article>
          ))}
        </div>
        {!rows.length && (
          <button className="underline cursor-pointer" onClick={() => setQ("")}>
            Clear search
          </button>
        )}
      </div>
    </section>
  );
}
