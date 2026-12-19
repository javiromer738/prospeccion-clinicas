import { LegalPage, pending } from "@/components/site/LegalPage";
import { getSetting } from "@/lib/settings";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata = { title: "Aviso legal" };

export default async function Page() {
  const [l, site] = await Promise.all([getSetting("legal"), getSetting("site")]);
  return (
    <LegalPage title="Aviso legal">
      <p>En cumplimiento de la Ley 34/2002, de Servicios de la Sociedad de la Información y de Comercio Electrónico (LSSI-CE), se informa de los datos del titular de {site.name} ({siteUrl()}):</p>
      <ul className="list-disc pl-5">
        <li>Titular: {pending(l.owner, "nombre o razón social")}</li>
        <li>NIF/CIF: {pending(l.taxId, "NIF")}</li>
        <li>Domicilio: {pending(l.address, "domicilio")}</li>
        <li>Correo de contacto: {pending(l.email, "correo")}</li>
      </ul>
      <h2>Objeto</h2>
      <p>Este sitio publica listas y fichas informativas sobre películas con fines de recomendación. Las valoraciones son opiniones editoriales propias.</p>
      <h2>Propiedad intelectual</h2>
      <p>Los textos, la selección y la ordenación de las listas son propiedad del titular. Los títulos de las películas y los nombres citados pertenecen a sus respectivos titulares y se mencionan con fines informativos. Este sitio no aloja ni enlaza copias no autorizadas de ninguna obra.</p>
      <h2>Responsabilidad</h2>
      <p>El titular procura que la información sea correcta, pero no garantiza la ausencia de errores. Si detectas alguno, escríbenos al correo indicado.</p>
    </LegalPage>
  );
}
