import { LegalPage } from "@/components/site/LegalPage";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Cómo elaboramos las listas", description: "Criterios y método con los que elaboramos nuestras listas de películas." };

export default async function Page() {
  const movies = await db.movie.count();
  return (
    <LegalPage title="Cómo elaboramos las listas">
      <p>Nuestro catálogo reúne {movies} películas. Cada una tiene una ficha con datos verificables (título, año, dirección y país), una sinopsis escrita por nuestro equipo y una valoración editorial de 0 a 100.</p>
      <h2>La valoración</h2>
      <p>Tiene en cuenta la calidad cinematográfica, la influencia en su género y lo bien que ha envejecido. Es una opinión editorial, no una media de votos de usuarios.</p>
      <h2>Las listas</h2>
      <p>Cada lista agrupa las películas del catálogo que cumplen un criterio (un género, una década, un país o una temática) y las ordena según su valoración. Las revisamos con regularidad y las actualizamos cuando ampliamos el catálogo.</p>
      <h2>Sin spoilers</h2>
      <p>Las sinopsis cuentan el punto de partida de cada historia y nunca el desenlace.</p>
    </LegalPage>
  );
}
