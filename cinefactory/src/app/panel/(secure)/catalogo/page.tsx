import Link from "next/link";
import { ConfirmButton } from "@/components/buttons";
import { Card, Empty, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { GENRE_BY_KEY, GENRES, type GenreKey } from "@/lib/labels";
import { can } from "@/lib/permissions";
import { deleteMovie } from "./actions";
import { MovieForm } from "./MovieForm";

export const metadata = { title: "Catálogo" };

export default async function CatalogPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = sp.q?.trim();
  const genre = sp.genero && GENRE_BY_KEY[sp.genero as GenreKey] ? (sp.genero as GenreKey) : undefined;
  const all = await db.movie.findMany({
    where: q ? { OR: [{ title: { contains: q } }, { originalTitle: { contains: q } }, { directors: { contains: q } }] } : undefined,
    orderBy: [{ editorialScore: "desc" }, { year: "asc" }],
    include: { _count: { select: { items: true } } },
  });
  const movies = genre ? all.filter((m) => (m.genres as string[]).includes(genre)) : all;
  const editable = can(user.role, "catalog:write");

  return (
    <>
      <PageHeader eyebrow="Materia prima" title="Catálogo de películas" subtitle={`${all.length} películas reales. Cada película nueva permite a la fábrica crear listas nuevas. Usa solo datos verificados y sinopsis escritas por ti.`} />
      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <div>
          <form className="mb-4 flex flex-wrap gap-2">
            <input name="q" defaultValue={q} placeholder="Título o director…" className="input !w-56 !py-1.5" />
            <select name="genero" defaultValue={genre ?? ""} className="input !w-48 !py-1.5">
              <option value="">Todos los géneros</option>
              {GENRES.map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}
            </select>
            <button className="btn btn-ghost btn-sm">Filtrar</button>
            {(q || genre) && <Link href="/panel/catalogo" className="btn btn-ghost btn-sm">Quitar filtros</Link>}
          </form>
          <Card>
            {movies.length ? (
              <div className="-mx-5 -my-5 overflow-x-auto">
                <table className="table">
                  <thead><tr><th>Película</th><th>Año</th><th>Dirección</th><th>Géneros</th><th className="num">Valoración</th><th className="num">En listas</th>{editable && <th />}</tr></thead>
                  <tbody>
                    {movies.map((m) => (
                      <tr key={m.id}>
                        <td><p className="font-medium">{m.title}</p>{m.originalTitle !== m.title && <p className="text-xs text-ink-3">{m.originalTitle}</p>}</td>
                        <td className="tabular-nums text-ink-2">{m.year}</td>
                        <td className="max-w-[180px] truncate text-ink-2">{m.directors}</td>
                        <td className="max-w-[200px] text-xs text-ink-2">{(m.genres as GenreKey[]).map((g) => GENRE_BY_KEY[g]?.label ?? g).join(", ")}</td>
                        <td className="num">{m.editorialScore}</td>
                        <td className="num">{m._count.items}</td>
                        {editable && (
                          <td><form action={deleteMovie}><input type="hidden" name="id" value={m.id} /><ConfirmButton message={`¿Quitar «${m.title}» del catálogo? Desaparecerá de todas las listas.`}>Quitar</ConfirmButton></form></td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty title="Ninguna película coincide" />
            )}
          </Card>
        </div>
        {editable && (
          <Card title="Añadir película" subtitle="Datos factuales + sinopsis propia">
            <MovieForm />
          </Card>
        )}
      </div>
    </>
  );
}
