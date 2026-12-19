import { LegalPage } from "@/components/site/LegalPage";
import { getSetting } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Política de cookies" };

export default async function Page() {
  const ads = await getSetting("ads");
  return (
    <LegalPage title="Política de cookies">
      <p>Nuestra analítica de visitas no utiliza cookies.</p>
      {ads.adsenseClient ? (
        <p>Cuando aceptas la publicidad en el aviso de consentimiento, Google AdSense puede instalar cookies propias y de terceros con fines publicitarios. Puedes retirar el consentimiento desde ese mismo aviso o bloquear las cookies en la configuración de tu navegador.</p>
      ) : (
        <p>Este sitio no instala cookies de publicidad ni de seguimiento. Solo el panel privado de administración usa una cookie técnica de sesión, imprescindible para iniciar sesión.</p>
      )}
    </LegalPage>
  );
}
