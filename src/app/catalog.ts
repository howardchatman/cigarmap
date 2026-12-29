import { archive } from "./archive";
export const venues = archive.flatMap((a) =>
  a.rows.map(([name, address]) => ({
    name,
    address,
    city: a.name,
    slug: a.slug,
    id: a.slug + "-" + address.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
  })),
);
export const rooms = ["All cities", ...archive.map((a) => a.name)];
export const venueById = (id: string) => venues.find((v) => v.id === id);
