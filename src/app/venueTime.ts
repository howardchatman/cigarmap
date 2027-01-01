export function venueNow(slug?: string, now = new Date()) {
  const timeZone =
    slug === "los-angeles"
      ? "America/Los_Angeles"
      : slug === "tampa" || slug === "columbus"
        ? "America/New_York"
        : "America/Chicago";
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const val = (k: string) => parts.find((p) => p.type === k)?.value;
  return (
    val("year") +
    "-" +
    val("month") +
    "-" +
    val("day") +
    "T" +
    val("hour") +
    ":" +
    val("minute")
  );
}
