export type RangeKey = "today" | "7d" | "30d" | "90d" | "12m" | "year" | "custom";

export const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: "today", label: "Hoy" },
  { key: "7d", label: "7 días" },
  { key: "30d", label: "30 días" },
  { key: "90d", label: "90 días" },
  { key: "12m", label: "12 meses" },
  { key: "year", label: "Año completo" },
  { key: "custom", label: "Personalizado" },
];

export type DateRange = {
  key: RangeKey;
  from: Date; // inclusive, 00:00 UTC
  to: Date; // inclusive, 00:00 UTC del último día
  label: string;
  granularity: "day" | "month";
};

const startOfDayUTC = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

export function parseRange(params: { range?: string; from?: string; to?: string }, now = new Date()): DateRange {
  const today = startOfDayUTC(now);
  const key = (RANGE_OPTIONS.some((o) => o.key === params.range) ? params.range : "30d") as RangeKey;
  const label = RANGE_OPTIONS.find((o) => o.key === key)!.label;
  switch (key) {
    case "today":
      return { key, from: today, to: today, label, granularity: "day" };
    case "7d":
      return { key, from: addDays(today, -6), to: today, label, granularity: "day" };
    case "90d":
      return { key, from: addDays(today, -89), to: today, label, granularity: "day" };
    case "12m":
      return { key, from: new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 11, 1)), to: today, label, granularity: "month" };
    case "year":
      return { key, from: new Date(Date.UTC(today.getUTCFullYear(), 0, 1)), to: new Date(Date.UTC(today.getUTCFullYear(), 11, 31)), label: `Año ${today.getUTCFullYear()}`, granularity: "month" };
    case "custom": {
      const f = params.from ? new Date(params.from + "T00:00:00Z") : addDays(today, -29);
      const t = params.to ? new Date(params.to + "T00:00:00Z") : today;
      const [from, to] = isNaN(f.getTime()) || isNaN(t.getTime()) ? [addDays(today, -29), today] : f <= t ? [f, t] : [t, f];
      const days = (to.getTime() - from.getTime()) / 86_400_000;
      return { key, from, to, label: `${params.from ?? ""} → ${params.to ?? ""}`, granularity: days > 120 ? "month" : "day" };
    }
    default:
      return { key: "30d", from: addDays(today, -29), to: today, label, granularity: "day" };
  }
}

/** Fin exclusivo para consultas con DateTime (día siguiente a `to`). */
export const endExclusive = (r: DateRange) => addDays(r.to, 1);

export function buckets(r: DateRange): string[] {
  const out: string[] = [];
  if (r.granularity === "day") {
    for (let d = r.from; d <= r.to; d = addDays(d, 1)) out.push(d.toISOString().slice(0, 10));
  } else {
    let y = r.from.getUTCFullYear();
    let m = r.from.getUTCMonth();
    while (y < r.to.getUTCFullYear() || (y === r.to.getUTCFullYear() && m <= r.to.getUTCMonth())) {
      out.push(`${y}-${String(m + 1).padStart(2, "0")}`);
      m++;
      if (m > 11) { m = 0; y++; }
    }
  }
  return out;
}

export const bucketOf = (d: Date, g: "day" | "month") => d.toISOString().slice(0, g === "day" ? 10 : 7);
