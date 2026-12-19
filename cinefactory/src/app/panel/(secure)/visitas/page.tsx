import { Suspense } from "react";
import { HBars, ViewsChart } from "@/components/charts";
import { RangeFilter } from "@/components/RangeFilter";
import { Card, DemoBadge, Empty, Kpi, Notice, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { isoDay, num } from "@/lib/format";
import { countryName, SOURCE_LABEL } from "@/lib/labels";
import { getTraffic } from "@/lib/metrics";
import { parseRange } from "@/lib/range";

export const metadata = { title: "Visitas" };

export default async function VisitsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const range = parseRange(await searchParams);
  const t = await getTraffic(range);
  const days = Math.round((range.to.getTime() - range.from.getTime()) / 86_400_000) + 1;
  const exportHref = `/api/export/visitas?from=${isoDay(range.from)}&to=${isoDay(range.to)}`;

  return (
    <>
      <PageHeader
        eyebrow="Audiencia"
        title="Visitas"
        subtitle="Analítica propia: cuenta visitas por página, fuente y país sin cookies ni datos personales. Los robots se descartan."
        actions={<><Suspense><RangeFilter current={range.key} from={isoDay(range.from)} to={isoDay(range.to)} /></Suspense><a href={exportHref} className="btn btn-ghost btn-sm">Exportar CSV</a></>}
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi accent label="Visitas" value={num(t.total)} hint={range.label} />
        <Kpi label="Media diaria" value={num(Math.round(t.total / days))} />
        <Kpi label="Desde Google" value={num(t.google)} hint={t.total ? `${Math.round((t.google / t.total) * 100)} %` : undefined} />
        <Kpi label="Páginas con visitas" value={num(t.topPages.length)} hint="top 15 mostradas" />
      </div>
      <Card className="mt-5" title="Evolución" action={t.hasDemo ? <DemoBadge /> : undefined}>
        {t.total ? <ViewsChart data={t.series} /> : <Empty title="Sin visitas en este periodo" />}
      </Card>
      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card title="Páginas más vistas" className="lg:col-span-2">
          {t.topPages.length ? (
            <div className="-mx-5 -mb-5 overflow-x-auto">
              <table className="table">
                <thead><tr><th>#</th><th>Página</th><th className="num">Visitas</th><th className="num">% del total</th></tr></thead>
                <tbody>
                  {t.topPages.map((p, i) => (
                    <tr key={p.path}>
                      <td className="text-ink-3">{i + 1}</td>
                      <td><a href={p.path} target="_blank" className="font-medium hover:text-gold">{p.title}</a><p className="font-mono text-[11px] text-ink-3">{p.path}</p></td>
                      <td className="num">{num(p.views)}</td>
                      <td className="num text-ink-2">{((p.views / t.total) * 100).toFixed(1)} %</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty title="Sin datos" />}
        </Card>
        <div className="space-y-5">
          <Card title="Fuentes">{t.bySource.length ? <HBars rows={t.bySource.map((s) => ({ label: SOURCE_LABEL[s.key] ?? s.key, value: s.views }))} /> : <Empty title="Sin datos" />}</Card>
          <Card title="Países" subtitle="Aproximado por cabecera del servidor o idioma del navegador">{t.byCountry.length ? <HBars rows={t.byCountry.slice(0, 10).map((c) => ({ label: countryName(c.key), value: c.views }))} /> : <Empty title="Sin datos" />}</Card>
        </div>
      </div>
      <div className="mt-5">
        <Notice tone="info">
          Estas cifras son de la analítica propia del sitio. Para ver las <strong>búsquedas de Google</strong> (impresiones, clics y posición media) conecta Google Search Console a tu dominio; ver la sección «Google y SEO».
        </Notice>
      </div>
    </>
  );
}
