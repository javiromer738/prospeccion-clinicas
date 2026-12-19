import { LegalPage, pending } from "@/components/site/LegalPage";
import { getSetting } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Política de privacidad" };

export default async function Page() {
  const [l, ads] = await Promise.all([getSetting("legal"), getSetting("ads")]);
  return (
    <LegalPage title="Política de privacidad">
      <p>Responsable del tratamiento: {pending(l.owner, "titular")} ({pending(l.email, "correo")}).</p>
      <h2>Estadísticas de visitas</h2>
      <p>Para saber qué páginas se visitan, contamos de forma agregada la página vista, el sitio de procedencia (por ejemplo, un buscador) y el país aproximado. No usamos cookies para ello, no guardamos direcciones IP ni ningún identificador personal, y los datos no permiten identificarte.</p>
      <h2>Publicidad</h2>
      {ads.adsenseClient ? (
        <p>Este sitio muestra anuncios de Google AdSense. Google y sus socios pueden usar cookies para mostrar anuncios según tus visitas a este y otros sitios. Antes de hacerlo te pedimos tu consentimiento mediante el aviso de cookies, y puedes cambiar tu elección en cualquier momento. Más información en policies.google.com/technologies/ads.</p>
      ) : (
        <p>Actualmente este sitio no muestra publicidad.</p>
      )}
      <h2>Tus derechos</h2>
      <p>Puedes ejercer tus derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo al correo indicado. También puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>
    </LegalPage>
  );
}
