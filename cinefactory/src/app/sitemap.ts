import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { GENRES } from "@/lib/labels";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = siteUrl();
  const [pages, movies] = await Promise.all([
    db.page.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true, criteria: true } }),
    db.movie.findMany({ where: { items: { some: { page: { status: "PUBLISHED" } } } }, select: { slug: true, updatedAt: true } }),
  ]);
  const genresWithPages = GENRES.filter((g) => pages.some((p) => (p.criteria as { genre?: string }).genre === g.key));
  return [
    { url, changeFrequency: "daily", priority: 1 },
    ...pages.map((p) => ({ url: `${url}/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...genresWithPages.map((g) => ({ url: `${url}/genero/${g.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...movies.map((m) => ({ url: `${url}/pelicula/${m.slug}`, lastModified: m.updatedAt, changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
}
