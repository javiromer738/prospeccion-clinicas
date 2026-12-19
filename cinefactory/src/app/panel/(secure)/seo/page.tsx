import { CheckCircle2, Circle } from "lucide-react";
import { Card, Kpi, Notice, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { num } from "@/lib/format";
import { getSetting } from "@/lib/settings";
import { siteUrl } from "@/lib/site";

export const metadata = { title: "Google y SEO" };

function Step({ done, title, children }: { done: boolean; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3 border-b border-line/60 py-3 last:border-0">
      {done ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-good" aria-label="Hecho" /> : <Circle size={18} className="mt-0.5 shrink-0 text-ink-3" aria-label="Pendiente" />}
      <div><p className="text-sm font-medium">{title}</p><div className="mt-0.5 text-xs leading-relaxed text-ink-2">{children}</div></div>
    </li>
  );
}

export default async function SeoPage() {
  await requireUser();
  const url = siteUrl();
  const isLocal = url.includes("localhost");
  const [published, movieCount, ads, legal, googleVisits] = await Promise.all([
    db.page.count({ where: { status: "PUBLISHED" } }),
    db.movie.count({ where: { items: { some: { page: { status: "PUBLISHED" } } } } }),
    getSetting("ads"), getSetting("legal"),
    db.pageViewDaily.aggregate({ _sum: { views: true }, where: { source: "google", isDemo: false } }),
  ]);
  const sitemapCount = published + movieCount + 1;

  return (
    <>
      <PageHeader eyebrow="Posicionamiento" title="Google y SEO" subtitle="Qué hace el sistema automáticamente y qué pasos tienes que dar tú para que Google encuentre e indexe las páginas." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi accent label="URLs en el sitemap" value={num(sitemapCount)} hint={`${published} listas + ${movieCount} fichas + portada`} />
        <Kpi label="Visitas reales desde Google" value={num(googleVisits._sum.views ?? 0)} hint="sin contar DEMO" />
        <Kpi label="IndexNow (Bing/Yandex)" value={process.env.INDEXNOW_KEY ? "Activo" : "No configurado"} />
        <Kpi label="Dominio" value={isLocal ? "Sin configurar" : new URL(url).host} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card title="Lo que ya hace la web sola">
          <ul>
            <Step done title="Sitemap automático"><a className="text-gold underline" href="/sitemap.xml" target="_blank">/sitemap.xml</a> se actualiza en cuanto se publica una página.</Step>
            <Step done title="robots.txt">Permite rastrear la web pública y bloquea el panel privado. <a className="text-gold underline" href="/robots.txt" target="_blank">Ver</a>.</Step>
            <Step done title="Títulos, descripciones y URL canónica">Cada página tiene un título y una meta descripción únicos, y una URL canónica.</Step>
            <Step done title="Datos estructurados">Las listas usan ItemList y cada ficha usa Movie (schema.org). Con portadas de TMDB configuradas (Configuración → Portadas), las listas y fichas incluyen imagen, que Google necesita para mostrar el carrusel de películas.</Step>
            <Step done title="Enlazado interno">Portada → géneros → listas → fichas → listas relacionadas. Así Google descubre las páginas nuevas.</Step>
            <Step done title="Páginas legales">Aviso legal, privacidad y cookies (necesarias para AdSense).</Step>
          </ul>
        </Card>
        <Card title="Lo que tienes que hacer tú (una sola vez)">
          <ul>
            <Step done={!isLocal} title="1. Publicar la web en tu dominio">Despliegue en Hostinger con la variable SITE_URL apuntando a tu dominio.</Step>
            <Step done={false} title="2. Dar de alta el dominio en Google Search Console">Entra en search.google.com/search-console, añade la propiedad de dominio y verifícala con el registro DNS TXT que te dan (en Hostinger: Dominios → DNS).</Step>
            <Step done={false} title="3. Enviar el sitemap">En Search Console → Sitemaps, envía <code className="text-gold">{url}/sitemap.xml</code>. Solo hace falta una vez: Google lo vuelve a leer solo.</Step>
            <Step done={!!legal.owner} title="4. Completar los datos legales">En Configuración → Datos legales (titular, NIF y correo). Son obligatorios por la LSSI en España.</Step>
            <Step done={!!ads.adsenseClient} title="5. Solicitar Google AdSense">Cuando la web tenga contenido y algo de tráfico, solicítalo en adsense.google.com y pega tu ID de editor en Configuración. Para visitas de la UE, activa el mensaje de consentimiento de Google (CMP certificada) en AdSense → Privacidad y mensajes.</Step>
            <Step done={!!process.env.INDEXNOW_KEY} title="6. (Opcional) IndexNow para Bing">Pon una clave aleatoria en la variable INDEXNOW_KEY: cada página publicada se notificará al instante a Bing y Yandex.</Step>
          </ul>
        </Card>
      </div>
      <div className="mt-5 space-y-3">
        <Notice tone="warning">
          <strong>Expectativas realistas:</strong> Google decide qué indexa y cuándo. En un dominio nuevo es normal que pasen de 2 a 8 semanas hasta ver visitas desde Google, y que no indexe todas las páginas. No existe una forma legítima de forzar la indexación instantánea (la API de indexación de Google solo sirve para ofertas de empleo y emisiones en directo).
        </Notice>
        <Notice tone="info">
          Siguiente fase: conectar la API de Search Console (con tu autorización OAuth) para ver aquí las impresiones, los clics, la posición media y el estado de indexación de cada página.
        </Notice>
      </div>
    </>
  );
}
