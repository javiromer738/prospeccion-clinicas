export function toNum(v: unknown): number {
  if (v === null || v === undefined) return 0;
  if (typeof v === "number") return v;
  return Number(v.toString());
}

export function money(v: number, currency = "EUR", compact = false) {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency,
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 2,
  }).format(v);
}

export function num(v: number, compact = false) {
  return new Intl.NumberFormat("es-ES", { notation: compact ? "compact" : "standard", maximumFractionDigits: 1 }).format(v);
}

export function pct(v: number | null) {
  if (v === null || !Number.isFinite(v)) return "—";
  return new Intl.NumberFormat("es-ES", { style: "percent", maximumFractionDigits: 1 }).format(v);
}

export function date(d: Date | string | null | undefined) {
  if (!d) return "—";
  return new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(d));
}

export function isoDay(d: Date) {
  return d.toISOString().slice(0, 10);
}

/** Rentabilidad = beneficio / coste. null si no hay coste registrado. */
export function roi(income: number, cost: number) {
  return cost > 0 ? (income - cost) / cost : null;
}

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}
