import { Card, Empty, Kpi, Notice, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getFactoryState, titleFor } from "@/lib/factory";
import { PAGE_KIND_LABEL } from "@/lib/labels";
import { can } from "@/lib/permissions";
import { siteUrl } from "@/lib/site";
import { FactorySettingsForm, RunButton } from "./FactoryControls";

export const metadata = { title: "Fábrica" };

export default async function FactoryPage() {
  const user = await requireUser();
  const [state, runs] = await Promise.all([getFactoryState(), db.factoryRun.findMany({ orderBy: { startedAt: "desc" }, take: 12 })]);
  const canRun = can(user.role, "factory:run");
  const blockReason = !canRun ? "Tu rol no puede ejecutar la fábrica." : state.pending.length === 0 ? "No quedan páginas posibles: amplía el catálogo." : state.remainingToday === 0 ? `Cupo de hoy completado (${state.cfg.pagesPerDay}). Puedes subirlo en la configuración.` : undefined;
  const cronUrl = `${siteUrl()}/api/factory/run?token=TU_FACTORY_CRON_TOKEN`;

  return (
    <>
      <PageHeader eyebrow="Producción" title="Fábrica de páginas" subtitle="Combina el catálogo de películas para crear listas nuevas, comprueba su calidad, descarta duplicados y publica a ritmo controlado." />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi accent label="Estado" value={state.cfg.enabled ? "Activa" : "En pausa"} hint={state.cfg.autoPublish ? "Publica automáticamente" : "Requiere revisión humana"} />
        <Kpi label="Hoy" value={`${state.createdToday} / ${state.cfg.pagesPerDay}`} hint="páginas creadas / cupo diario" />
        <Kpi label="Páginas posibles pendientes" value={String(state.pending.length)} hint={`de ${state.totalCandidates} combinaciones con el catálogo actual`} />
        <Kpi label="Días de producción restantes" value={String(Math.ceil(state.pending.length / Math.max(1, state.cfg.pagesPerDay)))} hint="al ritmo actual" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <div className="space-y-5">
          <Card title="Ejecutar">
            <RunButton disabled={!!blockReason} reason={blockReason} />
          </Card>
          <Card title="Configuración" subtitle="Ritmo y filtros de calidad">
            <FactorySettingsForm cfg={state.cfg} canEdit={can(user.role, "settings:write")} />
          </Card>
          <Card title="Ejecución automática diaria">
            <p className="text-sm text-ink-2">Para que la fábrica trabaje sola, crea una tarea programada (cron) en Hostinger que llame una vez al día a:</p>
            <code className="mt-2 block break-all rounded-lg border border-line bg-surface-2 p-2 text-[11px] text-gold">{cronUrl}</code>
            <p className="mt-2 text-xs text-ink-3">Sustituye el token por el valor de la variable FACTORY_CRON_TOKEN. Sin token válido la URL no hace nada.</p>
          </Card>
        </div>

        <Card className="xl:col-span-2" title="Próximas páginas en la cola" subtitle={`Las ${Math.min(25, state.pending.length)} siguientes por prioridad (primero géneros y temas, luego combinaciones)`}>
          {state.pending.length ? (
            <div className="-mx-5 overflow-x-auto">
              <table className="table">
                <thead><tr><th>Título previsto</th><th>Tipo</th><th className="num">Películas</th><th>URL</th></tr></thead>
                <tbody>
                  {state.pending.slice(0, 25).map((c) => (
                    <tr key={c.slug}>
                      <td className="font-medium">{titleFor(c)}</td>
                      <td className="text-ink-2">{PAGE_KIND_LABEL[c.kind]}</td>
                      <td className="num">{c.movies.length}</td>
                      <td className="max-w-[220px] truncate font-mono text-xs text-ink-3">/{c.slug}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title="La cola está vacía">Añade películas al catálogo: cada película nueva abre combinaciones nuevas.</Empty>
          )}
        </Card>
      </div>

      <Card className="mt-5" title="Historial de ejecuciones">
        {runs.length ? (
          <div className="space-y-2">
            {runs.map((r) => (
              <details key={r.id} className="rounded-lg border border-line bg-surface-2 px-4 py-3">
                <summary className="flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <span className="font-medium">{new Date(r.startedAt).toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short" })}</span>
                  <span className="text-xs text-ink-3">{r.trigger === "CRON" ? "Automática" : "Manual"}</span>
                  <span className="text-xs text-[#4fd463]">{r.published} publicadas</span>
                  <span className="text-xs text-gold">{r.created - r.published} en revisión</span>
                  <span className="text-xs text-ink-3">{r.rejected} descartadas</span>
                  {r.error && <span className="text-xs text-critical">Error</span>}
                </summary>
                <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap text-xs leading-relaxed text-ink-2">{r.error ? `ERROR: ${r.error}\n\n` : ""}{r.log || "(sin detalles)"}</pre>
              </details>
            ))}
          </div>
        ) : (
          <Empty title="Aún no hay ejecuciones" />
        )}
      </Card>
      <div className="mt-5">
        <Notice tone="info">
          <strong>Por qué hay un cupo diario:</strong> Google penaliza los sitios que publican cientos de páginas generadas en serie de golpe («contenido masivo»). Publicar un número moderado de páginas útiles cada día es lo que permite que la web crezca en Google sin riesgo.
        </Notice>
      </div>
    </>
  );
}
