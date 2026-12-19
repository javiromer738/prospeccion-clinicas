// Datos DEMO de visitas e ingresos (para ver el panel funcionando antes de tener tráfico real).
// Todo lleva isDemo = true y se borra desde Configuración. Sin "server-only": lo usa también el seed.
import type { PrismaClient } from "@/generated/prisma/client";

function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

const SOURCES: [string, number][] = [["google", 0.62], ["direct", 0.14], ["social", 0.12], ["bing", 0.06], ["other", 0.06]];
const COUNTRIES: [string, number][] = [["ES", 0.45], ["MX", 0.2], ["AR", 0.1], ["CO", 0.09], ["US", 0.08], ["CL", 0.08]];

export async function loadDemoData(client: PrismaClient) {
  const pages = await client.page.findMany({ where: { status: "PUBLISHED" }, select: { id: true, slug: true } });
  if (!pages.length) return { pages: 0, views: 0, error: "Primero ejecuta la fábrica para tener páginas publicadas." };
  await clearDemoData(client);
  const rand = rng(7);
  const today = new Date();
  const day0 = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const rows: { date: Date; path: string; pageId: string | null; source: string; country: string; views: number; isDemo: boolean }[] = [];
  const weights = pages.map(() => 0.2 + rand() * rand() * 3); // pocas páginas concentran mucho tráfico
  let total = 0;
  for (let d = 89; d >= 0; d--) {
    const t = new Date(day0 - d * 86_400_000);
    const growth = 1 + (89 - d) / 25; // el tráfico orgánico crece poco a poco
    const weekday = [0.85, 1, 1, 1, 1, 1.1, 1.2][t.getUTCDay()];
    pages.forEach((p, i) => {
      const base = 6 * weights[i] * growth * weekday;
      for (const [source, sw] of SOURCES) {
        for (const [country, cw] of COUNTRIES) {
          const v = Math.round(base * sw * cw * (0.5 + rand()));
          if (v > 0) { rows.push({ date: t, path: `/${p.slug}`, pageId: p.id, source, country, views: v, isDemo: true }); total += v; }
        }
      }
    });
    rows.push({ date: t, path: "/", pageId: null, source: "direct", country: "ES", views: Math.round(20 * growth * (0.6 + rand())), isDemo: true });
  }
  for (let i = 0; i < rows.length; i += 2000) await client.pageViewDaily.createMany({ data: rows.slice(i, i + 2000) });

  // Ingresos y gastos DEMO (RPM hipotético de 3 € por 1.000 visitas en AdSense)
  const tx = [];
  for (let m = 2; m >= 0; m--) {
    const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - m, 1));
    const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - m + 1, 1));
    const monthViews = rows.filter((r) => r.date >= start && r.date < end).reduce((s, r) => s + r.views, 0);
    const date = new Date(Math.min(end.getTime() - 86_400_000, day0));
    tx.push({ type: "INCOME" as const, category: "ADSENSE" as const, amount: Math.round((monthViews / 1000) * 3 * 100) / 100, date, description: "AdSense (DEMO, RPM hipotético 3 €)", isDemo: true });
    tx.push({ type: "INCOME" as const, category: "AFFILIATE" as const, amount: Math.round(monthViews * 0.0008 * 100) / 100, date, description: "Afiliación (DEMO)", isDemo: true });
    tx.push({ type: "EXPENSE" as const, category: "HOSTING" as const, amount: 16.99, date: start, description: "Hosting (DEMO)", isDemo: true });
  }
  tx.push({ type: "EXPENSE" as const, category: "DOMAIN" as const, amount: 9.99, date: new Date(day0 - 80 * 86_400_000), description: "Dominio .com (DEMO)", isDemo: true });
  await client.transaction.createMany({ data: tx });
  return { pages: pages.length, views: total };
}

export async function clearDemoData(client: PrismaClient) {
  const v = await client.pageViewDaily.deleteMany({ where: { isDemo: true } });
  const t = await client.transaction.deleteMany({ where: { isDemo: true } });
  return { views: v.count, transactions: t.count };
}
