import { Card, Notice } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getLiveFactory } from "@/lib/factory";
import { can } from "@/lib/permissions";
import { getSetting } from "@/lib/settings";
import { siteUrl } from "@/lib/site";
import { FactorySettingsForm } from "./FactoryControls";
import { LiveFactory } from "./LiveFactory";

export const metadata = { title: "Fábrica" };

export default async function FactoryPage() {
  const user = await requireUser();
  const [live, cfg] = await Promise.all([getLiveFactory(), getSetting("factory")]);

  return (
    <>
      <LiveFactory initial={live} canRun={can(user.role, "factory:run")} />

      <div className="mt-10 grid gap-5 lg:grid-cols-3">
        <Card title="Reglas de la fábrica" subtitle="Ritmo y filtros de calidad">
          <FactorySettingsForm cfg={cfg} canEdit={can(user.role, "settings:write")} />
        </Card>
        <Card title="Cómo trabaja" className="lg:col-span-2">
          <ol className="space-y-2.5 text-sm text-ink-2">
            <li><strong className="text-ink">1 · En cola.</strong> Elige la siguiente lista posible del catálogo. Da prioridad a los géneros cuyas listas más visitas han traído en los últimos 30 días.</li>
            <li><strong className="text-ink">2 · Construyendo.</strong> Redacta la introducción y la ficha de cada película con los datos del catálogo.</li>
            <li><strong className="text-ink">3 · Comprobando.</strong> Puntúa la calidad (tamaño de la lista, extensión de los textos). Si no llega al mínimo, la descarta.</li>
            <li><strong className="text-ink">4 · Revisando.</strong> Compara con las páginas existentes. Si comparte demasiadas películas con otra, la descarta para no duplicar contenido.</li>
            <li><strong className="text-ink">5 · Publicada.</strong> Entra en la web y en el sitemap, y avisa a Bing por IndexNow. Si desactivas la publicación automática, espera tu aprobación.</li>
          </ol>
          <p className="mt-4 text-xs text-ink-3">
            Una tarea programada de Hostinger llama cada minuto a <code className="text-[#f6874f]">{siteUrl()}/api/factory/run</code> con el token secreto, y cada llamada hace avanzar un paso a cada página en curso. Con el ritmo «repartido», el cupo diario se distribuye a lo largo de las 24 horas.
          </p>
        </Card>
      </div>
      <div className="mt-5">
        <Notice tone="info">
          <strong>Por qué no son miles al día:</strong> cada página nace de una combinación real del catálogo ({live.kpis.pending} posibles ahora mismo) y Google penaliza el contenido masivo. Para producir más, hay que ampliar el catálogo de películas.
        </Notice>
      </div>
    </>
  );
}
