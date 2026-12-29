import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
interface CityCardProps {
  city: {
    id: string;
    name: string;
    slug: string;
    description?: string;
    heroImage?: string;
    loungeCount?: number;
  };
}

export function CityCard({ city }: CityCardProps) {
  const loungeCount = city.loungeCount || 0;

  const photo =
    city.heroImage && !city.heroImage.includes("1582562124811")
      ? city.heroImage
      : "/lounge-night.webp";
  return (
    <Link
      href={"/cities/" + city.slug}
      className="relative isolate flex overflow-hidden aspect-[1.48] items-end p-6 group rounded-xl bg-[#211b15] text-white"
    >
      <div
        className="absolute inset-0 -z-20 bg-cover bg-center motion-safe:transition-transform duration-700 group-hover:scale-105"
        style={{
          backgroundImage: 'url("' + photo + '"),url("/lounge-night.webp")',
        }}
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/95 via-black/25 to-transparent" />
      <div className="flex-1">
        <h3 style={{ fontFamily: "Georgia,serif" }} className="text-3xl mb-1">
          {city.name}
        </h3>
        <span className="text-[#ffd298] text-sm">
          {loungeCount
            ? loungeCount + (loungeCount === 1 ? " lounge" : " lounges")
            : "Explore city"}
        </span>
      </div>
      <ArrowUpRight
        className="rounded-full border border-white/50 p-2 group-hover:bg-white group-hover:text-black"
        size={38}
      />
    </Link>
  );
}
