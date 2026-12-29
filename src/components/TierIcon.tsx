import Image from "next/image";
import basic from "./cigar_map_icons_orange.webp";
import silver from "./cigar_map_icons_silver.webp";
import gold from "../app/cigar_map_icons_gold.webp";
const icons = { Basic: basic, Silver: silver, Gold: gold };
export function TierIcon({
  tier,
  size = 34,
}: {
  tier: keyof typeof icons;
  size?: number;
}) {
  return (
    <Image
      src={icons[tier]}
      alt={tier + " listing"}
      title={tier + " listing"}
      width={size}
      height={size}
      unoptimized
      className="shrink-0"
    />
  );
}
