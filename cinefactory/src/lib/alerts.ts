import "server-only";
import { db } from "./db";
import { getFactoryState } from "./factory";
import { getSetting } from "./settings";
import { siteUrl } from "./site";

export type Alert = { id: string; level: "success" | "warning" | "danger" | "info"; title: string; detail: string; href?: string };

/** Alertas calculadas en el momento a partir de los datos reales (no se guardan). */
export async function computeAlerts(): Promise<Alert[]> {
  const out: Alert[] = [];
  const [cfg, ads, lastRun, review, published, state] = await Promise.all([
    getSetting("alerts"), getSetting("ads"),
    db.factoryRun.findFirst({ orderBy: { startedAt: "desc" } }),
    db.page.count({ where: { status: "REVIEW" } }),
    db.page.count({ where: { status: "PUBLISHED" } }),
    getFactoryState(),
  ]);

  if (process.env.NODE_ENV === "production" && siteUrl().includes("localhost"))
    out.push({ id: "siteurl", level: "danger", title: "Falta configurar SITE_URL", detail: "El sitemap y las URLs canónicas apuntan a localhost. Configura la variable con tu dominio.", href: "/panel/seo" });
  if (lastRun?.error)
    out.push({ id: "run-error", level: "danger", title: "La última ejecución de la fábrica falló", detail: lastRun.error.slice(0, 160), href: "/panel/fabrica" });
  if (!lastRun)
    out.push({ id: "never", level: "info", title: "La fábrica todavía no se ha ejecutado", detail: "Pulsa «Ejecutar ahora» en Fábrica para crear las primeras páginas.", href: "/panel/fabrica" });
  if (state.pending.length === 0)
    out.push({ id: "exhausted", level: "warning", title: "Catálogo agotado", detail: "Ya se han creado todas las páginas posibles. Añade películas al catálogo para seguir produciendo.", href: "/panel/catalogo" });
  else if (state.remainingToday === 0)
    out.push({ id: "quota", level: "info", title: `Cupo diario completado (${state.cfg.pagesPerDay} páginas)`, detail: `Quedan ${state.pending.length} páginas posibles para los próximos días.`, href: "/panel/fabrica" });
  if (review > 0)
    out.push({ id: "review", level: "warning", title: `${review} página(s) esperando revisión`, detail: "No se publican hasta que las apruebes.", href: "/panel/paginas?estado=REVIEW" });

  if (published > 0) {
    const since = new Date(Date.now() - cfg.noTrafficDays * 86_400_000);
    const recent = await db.pageViewDaily.count({ where: { date: { gte: since } } });
    if (!recent)
      out.push({ id: "notraffic", level: "warning", title: `Sin visitas registradas en ${cfg.noTrafficDays} días`, detail: "Es normal al principio (Google tarda semanas). Si la web ya tenía tráfico, comprueba que esté online.", href: "/panel/visitas" });
  }

  const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
  const month = await db.transaction.groupBy({ by: ["type"], _sum: { amount: true }, where: { date: { gte: monthStart } } });
  const inc = Number(month.find((m) => m.type === "INCOME")?._sum.amount ?? 0);
  const exp = Number(month.find((m) => m.type === "EXPENSE")?._sum.amount ?? 0);
  if (exp > inc && exp > 0)
    out.push({ id: "loss", level: "warning", title: "Este mes los gastos superan a los ingresos", detail: `Gastos ${exp.toFixed(2)} € frente a ingresos ${inc.toFixed(2)} €.`, href: "/panel/finanzas" });
  if (!ads.adsenseClient)
    out.push({ id: "noads", level: "info", title: "Publicidad sin configurar", detail: "Cuando Google AdSense apruebe la web, añade tu ID de editor en Configuración.", href: "/panel/configuracion#publicidad" });

  const order = { danger: 0, warning: 1, success: 2, info: 3 };
  return out.sort((a, b) => order[a.level] - order[b.level]);
}
