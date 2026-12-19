import "server-only";
import { db } from "./db";
import { toNum } from "./format";
import { bucketOf, buckets, endExclusive, type DateRange } from "./range";

export async function getTraffic(range: DateRange) {
  const end = endExclusive(range);
  const where = { date: { gte: range.from, lt: end } };
  const [byDay, bySource, byCountry, byPath, demo] = await Promise.all([
    db.pageViewDaily.groupBy({ by: ["date"], _sum: { views: true }, where }),
    db.pageViewDaily.groupBy({ by: ["source"], _sum: { views: true }, where }),
    db.pageViewDaily.groupBy({ by: ["country"], _sum: { views: true }, where }),
    db.pageViewDaily.groupBy({ by: ["path"], _sum: { views: true }, where, orderBy: { _sum: { views: "desc" } }, take: 15 }),
    db.pageViewDaily.count({ where: { ...where, isDemo: true } }),
  ]);
  const series = new Map(buckets(range).map((b) => [b, 0]));
  for (const r of byDay) {
    const b = bucketOf(r.date, range.granularity);
    if (series.has(b)) series.set(b, series.get(b)! + (r._sum.views ?? 0));
  }
  const total = byDay.reduce((s, r) => s + (r._sum.views ?? 0), 0);
  const google = bySource.find((r) => r.source === "google")?._sum.views ?? 0;
  const titles = await db.page.findMany({ where: { slug: { in: byPath.map((p) => p.path.slice(1)) } }, select: { slug: true, h1: true } });
  return {
    total,
    google,
    series: [...series.entries()].map(([bucket, views]) => ({ bucket, views })),
    bySource: bySource.map((r) => ({ key: r.source, views: r._sum.views ?? 0 })).sort((a, b) => b.views - a.views),
    byCountry: byCountry.map((r) => ({ key: r.country, views: r._sum.views ?? 0 })).sort((a, b) => b.views - a.views),
    topPages: byPath.map((r) => ({ path: r.path, title: titles.find((t) => `/${t.slug}` === r.path)?.h1 ?? (r.path === "/" ? "Portada" : r.path), views: r._sum.views ?? 0 })),
    hasDemo: demo > 0,
  };
}

export async function getViewsSince(days: number) {
  const from = new Date();
  from.setUTCHours(0, 0, 0, 0);
  from.setUTCDate(from.getUTCDate() - (days - 1));
  const r = await db.pageViewDaily.aggregate({ _sum: { views: true }, where: { date: { gte: from } } });
  return r._sum.views ?? 0;
}

export async function getMoney(range: DateRange) {
  const end = endExclusive(range);
  const where = { date: { gte: range.from, lt: end } };
  const [rows, byCat, allTime, demo] = await Promise.all([
    db.transaction.findMany({ where, select: { date: true, type: true, amount: true } }),
    db.transaction.groupBy({ by: ["type", "category"], _sum: { amount: true }, where }),
    db.transaction.groupBy({ by: ["type"], _sum: { amount: true } }),
    db.transaction.count({ where: { ...where, isDemo: true } }),
  ]);
  // Ingresos/gastos siempre por mes: los cobros de AdSense y los gastos son mensuales.
  const monthRange = { ...range, granularity: "month" as const };
  const series = new Map(buckets(monthRange).map((b) => [b, { income: 0, expense: 0 }]));
  for (const r of rows) {
    const b = bucketOf(r.date, "month");
    const cur = series.get(b);
    if (!cur) continue;
    if (r.type === "INCOME") cur.income += toNum(r.amount);
    else cur.expense += toNum(r.amount);
  }
  const income = rows.filter((r) => r.type === "INCOME").reduce((s, r) => s + toNum(r.amount), 0);
  const expense = rows.filter((r) => r.type === "EXPENSE").reduce((s, r) => s + toNum(r.amount), 0);
  return {
    income, expense, profit: income - expense,
    incomeAll: toNum(allTime.find((r) => r.type === "INCOME")?._sum.amount),
    expenseAll: toNum(allTime.find((r) => r.type === "EXPENSE")?._sum.amount),
    series: [...series.entries()].map(([bucket, v]) => ({ bucket, ...v, profit: v.income - v.expense })),
    byCategory: byCat.map((r) => ({ type: r.type, category: r.category, amount: toNum(r._sum.amount) })),
    hasDemo: demo > 0,
  };
}

export async function getFactoryStats(range: DateRange) {
  const end = endExclusive(range);
  const [byStatus, published, movies, lastRun] = await Promise.all([
    db.page.groupBy({ by: ["status"], _count: true }),
    db.page.findMany({ where: { status: "PUBLISHED", publishedAt: { gte: range.from, lt: end } }, select: { publishedAt: true } }),
    db.movie.count(),
    db.factoryRun.findFirst({ orderBy: { startedAt: "desc" } }),
  ]);
  const series = new Map(buckets(range).map((b) => [b, 0]));
  for (const p of published) {
    const b = bucketOf(p.publishedAt!, range.granularity);
    if (series.has(b)) series.set(b, series.get(b)! + 1);
  }
  const count = (s: string) => byStatus.find((r) => r.status === s)?._count ?? 0;
  return {
    published: count("PUBLISHED"), review: count("REVIEW"), rejected: count("REJECTED"), unpublished: count("UNPUBLISHED"),
    publishedInRange: published.length, movies, lastRun,
    series: [...series.entries()].map(([bucket, pages]) => ({ bucket, pages })),
  };
}
