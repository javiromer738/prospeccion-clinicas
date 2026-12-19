// Parser del catálogo base y utilidades. Sin "server-only": lo usa también el seed (tsx).
import type { PrismaClient } from "@/generated/prisma/client";
import { CATALOG } from "@/data/catalog";
import { slugify } from "./format";
import type { GenreKey } from "./labels";

export type CatalogMovie = {
  slug: string; title: string; originalTitle: string; year: number; directors: string; countries: string;
  genres: GenreKey[]; tags: string[]; editorialScore: number; synopsis: string;
};

export function parseCatalog(raw = CATALOG): CatalogMovie[] {
  const out: CatalogMovie[] = [];
  const seen = new Set<string>();
  for (const line of raw.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const p = line.split("|");
    if (p.length !== 9) throw new Error(`Línea de catálogo inválida (${p.length} campos): ${line.slice(0, 60)}`);
    const [title, originalTitle, year, directors, countries, genres, tags, score, synopsis] = p.map((s) => s.trim());
    let slug = slugify(`${title}-${year}`);
    if (seen.has(slug)) slug = slugify(`${title}-${originalTitle}-${year}`);
    seen.add(slug);
    out.push({
      slug, title, originalTitle, year: Number(year), directors, countries,
      genres: genres.split(",").map((g) => g.trim()) as GenreKey[],
      tags: tags ? tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
      editorialScore: Number(score), synopsis,
    });
  }
  return out;
}

/** Versión del catálogo base: cambia cuando se añaden lotes, y la fábrica sincroniza sola. */
export const CATALOG_VERSION = 1;

/** Inserta o actualiza el catálogo base. Devuelve cuántas películas había nuevas. */
export async function syncCatalog(client: PrismaClient) {
  const movies = parseCatalog();
  const existing = new Set((await client.movie.findMany({ select: { slug: true } })).map((m) => m.slug));
  let created = 0;
  for (const m of movies) {
    const data = { ...m, genres: m.genres, tags: m.tags };
    if (existing.has(m.slug)) await client.movie.update({ where: { slug: m.slug }, data });
    else { await client.movie.create({ data }); created++; }
  }
  return { total: movies.length, created };
}
