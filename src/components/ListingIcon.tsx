"use client";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { TierIcon } from "./TierIcon";
export type ListingPlan = {
  subscription_status?: string | null;
  subscription_plan_id?: string | null;
  subscription_ends_at?: string | null;
};
export function ListingIcon({ listing }: { listing: ListingPlan }) {
  const active =
    listing.subscription_status === "active" &&
    !!listing.subscription_plan_id &&
    (!listing.subscription_ends_at ||
      Date.parse(listing.subscription_ends_at) > Date.now());
  const { data } = useQuery({
    queryKey: ["public-tier-icons"],
    enabled: active,
    staleTime: 300000,
    retry: false,
    queryFn: async () => {
      const { data, error } = await createClient()
        .from("subscription_plans")
        .select("id,slug");
      if (error) throw error;
      return data as { id: string; slug: string }[];
    },
  });
  const slug = active
    ? data
        ?.find((p) => p.id === listing.subscription_plan_id)
        ?.slug?.toLowerCase()
    : "";
  return (
    <TierIcon
      tier={
        slug === "gold" || slug === "premium"
          ? "Gold"
          : slug === "silver" || slug === "pro"
            ? "Silver"
            : "Basic"
      }
    />
  );
}
