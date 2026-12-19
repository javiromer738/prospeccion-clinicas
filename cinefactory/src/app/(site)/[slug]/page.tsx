import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/site/AdSlot";
import { Poster } from "@/components/site/Poster";
import { db } from "@/lib/db";
import { countryName } from "@/lib/labels";
import { getSetting } from "@/lib/settings";
import { siteUrl } from "@/lib/site";

export const revalidate = 600;

async function getPage(slug: string) {
  return db.page.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: { items: { orderBy: { rank: "asc" }, include: { movie: true } } },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const page = await getPage((await params).slug);
  if (!page) return {};
  return {
    title: page.title,
    description: page.metaDescription,
    alternates: { canonical: `/${page.slug}` },
    openGraph: { title: page.h1, description: page.metaDescription, url: `/${page.slug}`, type: "article" },
  };
}

export default async function ListPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) notFound();
  const [ads, related] = await Promise.all([
    getSetting("ads"),
    db.page.findMany({
      where: { status: "PUBLISHED", id: { not: page.id }, items: { some: { movieId: { in: page.items.slice(0, 5).map((i) => i.movieId) } } } },
      select: { slug: true, h1: true }, take: 8, orderBy: { publishedAt: "desc" },
    }),
  ]);
  const url = siteUrl();
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: page.h1,
      numberOfItems: page.items.length,
      itemListElement: page.items.map((it) => ({ "@type": "ListItem", position: it.rank, url: `${url}/pelicula/${it.movie.slug}`, name: it.movie.title, ...(it.movie.posterPath ? { image: `https://image.tmdb.org/t/p/w500${it.movie.posterPath}` } : {}) })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: url },
        { "@type": "ListItem", position: 2, name: page.h1, item: `${url}/${page.slug}` },
      ],
    },
  ];

  return (
    <main className="mx-auto max-w-4xl px-4 pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Migas de pan" className="text-xs text-ink-3"><Link href="/" className="hover:text-gold">Inicio</Link> <span aria-hidden>›</span> <span>{page.h1}</span></nav>
      <h1 className="mt-4 font-display text-3xl font-semibold leading-tight md:text-5xl">{page.h1}</h1>
      <p className="mt-3 text-xs text-ink-3">Actualizada el {new Date(page.updatedAt).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })} · {page.items.length} películas</p>
      <div className="prose-intro mt-6 space-y-4 text-[15px] leading-relaxed text-ink-2">
        {page.intro.split("\n\n").map((p, i) => <p key={i}>{p}</p>)}
      </div>

      <AdSlot client={ads.adsenseClient} slot={ads.adsenseSlot} />

      <ol className="mt-10 space-y-6">
        {page.items.map((it, idx) => (
          <li key={it.id} id={it.movie.slug}>
            <article className="flex gap-4 rounded-2xl border border-white/5 bg-surface p-4 sm:gap-6 sm:p-5">
              <Poster title={it.movie.title} year={it.movie.year} rank={it.rank} posterPath={it.movie.posterPath} />
              <div className="min-w-0">
                <h2 className="font-display text-xl font-semibold leading-snug sm:text-2xl">
                  <span className="text-gold">{it.rank}.</span>{" "}
                  <Link href={`/pelicula/${it.movie.slug}`} className="hover:text-gold">{it.movie.title}</Link>{" "}
                  <span className="text-base font-normal text-ink-3">({it.movie.year})</span>
                </h2>
                {it.movie.originalTitle !== it.movie.title && <p className="text-xs italic text-ink-3">{it.movie.originalTitle}</p>}
                <p className="mt-1 text-xs text-ink-3">{it.movie.directors} · {it.movie.countries.split(",").map(countryName).join(", ")}</p>
                <div className="mt-3 space-y-2 text-sm leading-relaxed text-ink-2">{it.blurb.split("\n\n").map((p, i) => <p key={i}>{p}</p>)}</div>
              </div>
            </article>
            {idx === 4 && <AdSlot client={ads.adsenseClient} slot={ads.adsenseSlot} />}
          </li>
        ))}
      </ol>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-2xl font-semibold">Más listas que te pueden interesar</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {related.map((r) => <li key={r.slug}><Link href={`/${r.slug}`} className="block rounded-lg border border-white/5 bg-surface px-4 py-3 text-sm hover:border-gold/30 hover:text-gold">{r.h1}</Link></li>)}
          </ul>
        </section>
      )}
    </main>
  );
}
