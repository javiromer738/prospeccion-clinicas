import Link from "next/link";
import { Suspense } from "react";
import { HBars, PagesChart, ViewsChart } from "@/components/charts";
import { RangeFilter } from "@/components/RangeFilter";
import { AlertRow, Card, DemoBadge, Empty, Kpi, Notice, PageHeader } from "@/components/ui";
import { computeAlerts } from "@/lib/alerts";
import { requireUser } from "@/lib/auth";
import { isoDay, money, num } from "@/lib/format";
import { countryName, SOURCE_LABEL } from "@/lib/labels";
import { getFactoryStats, getMoney, getTraffic, getViewsSince } from "@/lib/metrics";
import { parseRange } from "@/lib/range";

export const metadata = { title: "Dashboard" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const range = parseRange(sp);
  const [traffic, moneyData, factory, alerts, today, last30] = await Promise.all([
    getTraffic(range), getMoney(range), getFactoryStats(range), computeAlerts(), getViewsSince(1), getViewsSince(30),
  ]);
  const rpm = traffic.total > 0 ? (moneyData.income / traffic.total) * 1000 : null;

  return (
    <>
      <PageHeader
        eyebrow="Centro de control"
        title="Dashboard"
        subtitle={`Visitas, ingresos y producción de la fábrica · ${range.label}`}
        actions={
          <Suspense>
            <RangeFilter current={range.key} from={isoDay(range.from)} to={isoDay(range.to)} />
          </Suspense>
        }
      />
      {sp.denegado && <div className="mb-5"><Notice tone="danger">Tu rol no tiene permiso para esa sección.</Notice></div>}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-4">
        <Kpi accent label="Páginas publicadas" value={num(factory.published)} hint={`${factory.publishedInRange} en el periodo · ${factory.review} en revisión`} />
        <Kpi label="Visitas en el periodo" value={num(traffic.total)} hint={`Hoy ${num(today)} · 30 días ${num(last30)}`} />
        <Kpi label="Visitas desde Google" value={num(traffic.google)} hint={traffic.total ? `${Math.round((traffic.google / traffic.total) * 100)} % del total` : "Aún sin visitas"} />
        <Kpi accent label="Ingresos en el periodo" value={money(moneyData.income)} hint={rpm !== null ? `RPM ${money(rpm)} por 1.000 visitas` : "Sin ingresos registrados"} />
        <Kpi label="Gastos en el periodo" value={money(moneyData.expense)} />
        <Kpi label="Beneficio en el periodo" value={money(moneyData.profit)} hint={`Histórico: ${money(moneyData.incomeAll - moneyData.expenseAll)}`} />
        <Kpi label="Películas en catálogo" value={num(factory.movies)} />
        <Kpi label="Última ejecución" value={factory.lastRun ? new Date(factory.lastRun.startedAt).toLocaleDateString("es-ES", { day: "numeric", month: "short" }) : "Nunca"} hint={factory.lastRun ? `${factory.lastRun.published} publicadas · ${factory.lastRun.rejected} descartadas` : undefined} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2" title="Evolución de visitas" subtitle={range.granularity === "day" ? "Por día" : "Por mes"} action={traffic.hasDemo ? <DemoBadge /> : undefined}>
          {traffic.total ? <ViewsChart data={traffic.series} /> : <Empty title="Todavía no hay visitas registradas">Se cuentan automáticamente cuando alguien entra en la web pública.</Empty>}
        </Card>
        <Card title="Alertas" subtitle={`${alerts.length} activas`}>
          {alerts.length ? <div className="-mx-2 max-h-80 space-y-0.5 overflow-y-auto">{alerts.map((a) => <AlertRow key={a.id} {...a} />)}</div> : <Empty title="Todo en orden" />}
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card title="Páginas más vistas" action={<Link href="/panel/visitas" className="text-xs text-gold hover:underline">Ver todo</Link>}>
          {traffic.topPages.length ? <HBars rows={traffic.topPages.slice(0, 8).map((p) => ({ label: p.title, value: p.views }))} /> : <Empty title="Sin datos" />}
        </Card>
        <Card title="De dónde llegan" subtitle="Fuente de la visita">
          {traffic.bySource.length ? <HBars rows={traffic.bySource.map((s) => ({ label: SOURCE_LABEL[s.key] ?? s.key, value: s.views }))} /> : <Empty title="Sin datos" />}
        </Card>
        <Card title="Países" subtitle="Aproximado">
          {traffic.byCountry.length ? <HBars rows={traffic.byCountry.slice(0, 8).map((c) => ({ label: countryName(c.key), value: c.views }))} /> : <Empty title="Sin datos" />}
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card title="Producción de la fábrica" subtitle="Páginas publicadas en el periodo" action={<Link href="/panel/fabrica" className="text-xs text-gold hover:underline">Ir a la fábrica</Link>}>
          {factory.publishedInRange ? <PagesChart data={factory.series} /> : <Empty title="No se han publicado páginas en este periodo" />}
        </Card>
        <Card title="Ingresos por categoría" action={moneyData.hasDemo ? <DemoBadge /> : <Link href="/panel/finanzas" className="text-xs text-gold hover:underline">Registrar</Link>}>
          {moneyData.byCategory.some((c) => c.type === "INCOME") ? (
            <HBars format="money" rows={moneyData.byCategory.filter((c) => c.type === "INCOME").map((c) => ({ label: { ADSENSE: "Google AdSense", AFFILIATE: "Afiliación", SPONSORSHIP: "Patrocinios", OTHER_INCOME: "Otros" }[c.category as "ADSENSE"] ?? c.category, value: c.amount }))} />
          ) : (
            <Empty title="No hay ingresos registrados">Los ingresos se registran en «Ingresos y gastos» o se importan desde el informe de AdSense.</Empty>
          )}
        </Card>
      </div>
    </>
  );
}
