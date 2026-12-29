"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowLeft, Search } from "lucide-react";
import gold from "./cigar_map_icons_gold.webp";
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
        <p className="cm-label">2025 directory</p>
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
                src={gold}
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
  const rows = area.rows.filter((row) =>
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
        <p className="cm-label">2025 directory · {area.state}</p>
        <h1 style={{ fontSize: "clamp(42px,6vw,80px)" }}>
          {area.name} <em>area</em>
        </h1>
        <p className="text-[#e1d8c7]">
          Cigar lounges and shops from our 2025 records. Check the address and
          hours before visiting.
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
              className="rounded-xl bg-[#1b201f] border border-white/10 p-6"
            >
              <Image src={blue} alt="" width={34} height={34} />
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
