"use client";
import Link from "next/link";
import Image from "next/image";
import { Menu, X, UserRound, Plus } from "lucide-react";
import { useState } from "react";
import { usePathname } from "next/navigation";

const links = [
  ["Explore Cities", "/cities"],
  ["About", "/about"],
  ["Pricing", "/pricing"],
  ["Contact", "/contact"],
];
export function Header() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpen(false);
      }}
      className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#0d100f] text-[#fff8e9]"
    >
      <div className="mx-auto flex w-[88%] max-w-[1320px] items-center justify-between h-20">
        <Link
          href="/"
          onClick={() => setOpen(false)}
          className="flex items-center text-[28px] tracking-[-.04em]"
        >
          <Image
            src="/cigar-pin.png"
            width={52}
            height={52}
            alt=""
            priority
            className="-ml-2 mr-1"
          />
          Cigar<span className="text-[#efb477]">Map</span>
        </Link>
        <nav
          aria-label="Main"
          id="cm-nav"
          onClick={() => setOpen(false)}
          className={
            (open ? "flex" : "hidden") +
            " absolute inset-x-0 top-20 flex-col bg-[#0d100f] px-[6%] pb-7 gap-6 lg:static lg:flex lg:flex-row lg:items-center lg:p-0 lg:gap-9"
          }
        >
          {links.map(([label, url]) => (
            <Link
              key={url}
              href={url}
              aria-current={path === url ? "page" : undefined}
              className="text-[#e6e3dc] hover:text-[#efb477] aria-[current]:text-[#efb477]"
            >
              {label}
            </Link>
          ))}
          <Link
            href="/login"
            className="flex items-center gap-2 lg:border-l lg:border-white/20 lg:pl-8 hover:text-[#efb477]"
          >
            <UserRound size={17} />
            Sign In
          </Link>
          <Link
            href="/add-lounge"
            className="flex justify-center items-center gap-2 text-[#f5c18a] border border-[#efb477]/70 rounded-lg px-5 py-2.5 hover:bg-[#efb477] hover:text-black"
          >
            <Plus size={17} />
            Add a Lounge
          </Link>
        </nav>
        <button
          type="button"
          aria-label="Toggle navigation"
          aria-expanded={open}
          aria-controls="cm-nav"
          onClick={() => setOpen(!open)}
          className="lg:hidden p-2"
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
