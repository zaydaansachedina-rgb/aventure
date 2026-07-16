// Display helpers. Money is stored as integer cents; times are timestamptz
// rendered in the venue's IANA timezone so the screen matches venue-local clock.
export const dollars = (cents: number) => "$" + (cents / 100).toLocaleString("en-US", { maximumFractionDigits: 0 });

export function timeParts(iso: string, tz: string) {
  const d = new Date(iso);
  const s = d.toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true });
  const [clock, ap] = s.split(" ") as [string, string];
  return { t: clock.replace(":00", ""), m: ap };
}

export function longDate(iso: string, tz: string) {
  return new Date(iso).toLocaleDateString("en-US", { timeZone: tz, weekday: "long", month: "long", day: "numeric" });
}

export function longDateTime(iso: string, tz: string) {
  const day = new Date(iso).toLocaleDateString("en-US", { timeZone: tz, weekday: "long", month: "long", day: "numeric" });
  const time = new Date(iso).toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true });
  return `${day} at ${time}`;
}

// Hour-of-day as a float in venue-local time (13.5 = 1:30 PM), for calendar placement.
export function localHourFloat(iso: string, tz: string) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date(iso));
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h + m / 60;
}
