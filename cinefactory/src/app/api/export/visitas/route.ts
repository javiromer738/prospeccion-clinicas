import { getCurrentUser } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { db } from "@/lib/db";
import { endExclusive, parseRange } from "@/lib/range";

export async function GET(req: Request) {
  if (!(await getCurrentUser())) return new Response("No autorizado", { status: 401 });
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const range = parseRange({ range: "custom", ...sp });
  const rows = await db.pageViewDaily.findMany({ where: { date: { gte: range.from, lt: endExclusive(range) } }, orderBy: [{ date: "asc" }, { views: "desc" }] });
  const csv = toCsv([["fecha", "ruta", "fuente", "pais", "visitas", "demo"], ...rows.map((r) => [r.date.toISOString().slice(0, 10), r.path, r.source, r.country, r.views, r.isDemo ? "DEMO" : ""])]);
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="visitas_${sp.from}_${sp.to}.csv"` } });
}
