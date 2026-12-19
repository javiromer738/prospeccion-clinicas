import { Suspense } from "react";
import { ConfirmButton } from "@/components/buttons";
import { HBars, MoneyChart } from "@/components/charts";
import { RangeFilter } from "@/components/RangeFilter";
import { Card, DemoBadge, Empty, Kpi, Notice, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { date, isoDay, money, toNum } from "@/lib/format";
import { CATEGORY_LABEL } from "@/lib/labels";
import { getMoney, getTraffic } from "@/lib/metrics";
import { can } from "@/lib/permissions";
import { endExclusive, parseRange } from "@/lib/range";
import { deleteTransaction } from "./actions";
import { TxForm } from "./TxForm";

export const metadata = { title: "Ingresos y gastos" };

export default async function FinancePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const range = parseRange(await searchParams);
  const [m, t, txs] = await Promise.all([
    getMoney(range), getTraffic(range),
    db.transaction.findMany({ where: { date: { gte: range.from, lt: endExclusive(range) } }, orderBy: { date: "desc" }, take: 200 }),
  ]);
  const editable = can(user.role, "finance:write");
  const qs = `from=${isoDay(range.from)}&to=${isoDay(range.to)}`;
  const rpm = t.total ? (m.income / t.total) * 1000 : null;
  const margin = m.income ? m.profit / m.income : null;

  return (
    <>
      <PageHeader
        eyebrow="Dinero"
        title="Ingresos y gastos"
        subtitle="Registro de todo lo que gana y cuesta la web. Solo se muestran cifras que alguien ha registrado: nada se inventa."
        actions={<>
          <Suspense><RangeFilter current={range.key} from={isoDay(range.from)} to={isoDay(range.to)} /></Suspense>
          <a href={`/api/export/finanzas?format=csv&${qs}`} className="btn btn-ghost btn-sm">CSV</a>
          <a href={`/api/export/finanzas?format=pdf&${qs}`} className="btn btn-ghost btn-sm">Informe PDF</a>
        </>}
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Kpi accent label="Ingresos" value={money(m.income)} hint={range.label} />
        <Kpi label="Gastos" value={money(m.expense)} />
        <Kpi accent label="Beneficio neto" value={money(m.profit)} hint={margin !== null ? `Margen ${(margin * 100).toFixed(1)} %` : undefined} />
        <Kpi label="RPM" value={rpm !== null ? money(rpm) : "—"} hint="ingresos por cada 1.000 visitas" />
        <Kpi label="Histórico" value={money(m.incomeAll - m.expenseAll)} hint={`${money(m.incomeAll)} ingresos · ${money(m.expenseAll)} gastos`} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Card title="Ingresos y gastos por mes" action={m.hasDemo ? <DemoBadge /> : undefined}>
            {m.income + m.expense > 0 ? <MoneyChart data={m.series} /> : <Empty title="No hay movimientos en este periodo" />}
          </Card>
          <Card title="Movimientos" subtitle={`${txs.length} en el periodo${txs.length === 200 ? " (se muestran los 200 últimos)" : ""}`}>
            {txs.length ? (
              <div className="-mx-5 -mb-5 overflow-x-auto">
                <table className="table">
                  <thead><tr><th>Fecha</th><th>Concepto</th><th>Categoría</th><th className="num">Importe</th>{editable && <th />}</tr></thead>
                  <tbody>
                    {txs.map((x) => (
                      <tr key={x.id}>
                        <td className="whitespace-nowrap text-ink-2">{date(x.date)}</td>
                        <td>{x.description || "—"} {x.isDemo && <DemoBadge className="ml-1" />}</td>
                        <td className="text-ink-2">{CATEGORY_LABEL[x.category]}</td>
                        <td className={`num font-semibold ${x.type === "INCOME" ? "text-[#4fd463]" : "text-ink"}`}>{x.type === "INCOME" ? "+" : "−"}{money(toNum(x.amount))}</td>
                        {editable && <td><form action={deleteTransaction}><input type="hidden" name="id" value={x.id} /><ConfirmButton message="¿Borrar este movimiento?">Borrar</ConfirmButton></form></td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <Empty title="Sin movimientos" />}
          </Card>
        </div>
        <div className="space-y-5">
          {editable && <Card title="Registrar movimiento"><TxForm /></Card>}
          <Card title="Por categoría">
            {m.byCategory.length ? <HBars format="money" rows={m.byCategory.map((c) => ({ label: `${c.type === "INCOME" ? "↑" : "↓"} ${CATEGORY_LABEL[c.category]}`, value: c.amount }))} /> : <Empty title="Sin datos" />}
          </Card>
          <Notice tone="info">Siguiente fase: importar automáticamente los ingresos desde la API de Google AdSense (requiere tu autorización OAuth).</Notice>
        </div>
      </div>
    </>
  );
}
