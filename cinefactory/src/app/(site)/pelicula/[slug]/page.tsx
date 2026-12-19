import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Poster } from "@/components/site/Poster";
import { db } from "@/lib/db";
import { countryName, GENRE_BY_KEY, type GenreKey } from "@/lib/labels";
import { siteUrl } from "@/lib/site";

export const revalidate = 600;

/** Solo existen fichas de películas que aparecen en alguna lista publicada (evita páginas huérfanas). */
async function getMovie(slug: string) {
  return db.movie.findFirst({
    where: { slug, items: { some: { page: { status: "PUBLISHED" } } } },
    include: { items: { where: { page: { status: "PUBLISHED" } }, include: { page: { select: { slug: true, h1: true } } }, orderBy: { rank: "asc" } } },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const m = await getMovie((await params).slug);
  if (!m) return {};
  const description = `${m.title} (${m.year}), dirigida por ${m.directors}. ${m.synopsis}`.slice(0, 300);
  return {
    title: `${m.title} (${m.year}): sinopsis y por qué verla`, description, alternates: { canonical: `/pelicula/${m.slug}` },
    ...(m.posterPath ? { openGraph: { images: [`https://image.tmdb.org/t/p/w500${m.posterPath}`] } } : {}),
  };
}

export default async function MoviePage({ params }: { params: Promise<{ slug: string }> }) {
  const m = await getMovie((await params).slug);
  if (!m) notFound();
  const genres = (m.genres as GenreKey[]).map((g) => GENRE_BY_KEY[g]).filter(Boolean);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Movie",
    name: m.title,
    alternateName: m.originalTitle !== m.title ? m.originalTitle : undefined,
    url: `${siteUrl()}/pelicula/${m.slug}`,
    dateCreated: String(m.year),
    director: m.directors.split(",").map((d) => ({ "@type": "Person", name: d.trim() })),
    countryOfOrigin: m.countries.split(",").map((c) => ({ "@type": "Country", name: countryName(c.trim()) })),
    genre: genres.map((g) => g.label),
    description: m.synopsis,
    ...(m.posterPath ? { image: `https://image.tmdb.org/t/p/w500${m.posterPath}` } : {}),
  };
  return (
    <main className="mx-auto max-w-4xl px-4 pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Migas de pan" className="text-xs text-ink-3"><Link href="/" className="hover:text-gold">Inicio</Link> <span aria-hidden>›</span> <span>{m.title}</span></nav>
      <div className="mt-6 flex flex-col gap-8 sm:flex-row">
        <Poster title={m.title} year={m.year} size="lg" posterPath={m.posterPath} />
        <div>
          <h1 className="font-display text-4xl font-semibold leading-tight">{m.title}</h1>
          {m.originalTitle !== m.title && <p className="mt-1 italic text-ink-3">{m.originalTitle}</p>}
          <dl className="mt-5 grid grid-cols-[110px_1fr] gap-y-2 text-sm">
            <dt className="text-ink-3">Año</dt><dd>{m.year}</dd>
            <dt className="text-ink-3">Dirección</dt><dd>{m.directors}</dd>
            <dt className="text-ink-3">País</dt><dd>{m.countries.split(",").map(countryName).join(", ")}</dd>
            <dt className="text-ink-3">Géneros</dt><dd className="flex flex-wrap gap-1.5">{genres.map((g) => <Link key={g.key} href={`/genero/${g.slug}`} className="rounded-full border border-white/10 px-2 py-0.5 text-xs hover:border-gold/40 hover:text-gold">{g.label}</Link>)}</dd>
          </dl>
          <h2 className="mt-7 text-xs font-semibold uppercase tracking-widest text-ink-3">Sinopsis</h2>
          <p className="mt-2 leading-relaxed text-ink-2">{m.synopsis}</p>
        </div>
      </div>
      <section className="mt-12">
        <h2 className="font-display text-2xl font-semibold">Aparece en estas listas</h2>
        <ul className="mt-4 space-y-2">
          {m.items.map((it) => (
            <li key={it.id}>
              <Link href={`/${it.page.slug}#${m.slug}`} className="flex items-center justify-between rounded-lg border border-white/5 bg-surface px-4 py-3 text-sm hover:border-gold/30">
                <span>{it.page.h1}</span><span className="font-display text-lg text-gold">#{it.rank}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
