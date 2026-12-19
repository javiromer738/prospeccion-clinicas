import Link from "next/link";
import { db } from "@/lib/db";
import { GENRES } from "@/lib/labels";
import { getSetting } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [site, latest, byKind] = await Promise.all([
    getSetting("site"),
    db.page.findMany({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, take: 12, select: { slug: true, h1: true, kind: true, _count: { select: { items: true } } } }),
    db.page.findMany({ where: { status: "PUBLISHED", kind: "GENRE" }, select: { slug: true, criteria: true } }),
  ]);
  const genreListSlug = (key: string) => byKind.find((p) => (p.criteria as { genre?: string }).genre === key)?.slug;

  return (
    <main>
      <section className="relative overflow-hidden border-b border-white/5">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(900px_400px_at_50%_-10%,rgba(200,16,46,0.22),transparent_70%)]" />
        <div className="relative mx-auto max-w-6xl px-4 py-20 text-center md:py-28">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-gold">{site.name}</p>
          <h1 className="mx-auto mt-4 max-w-3xl font-display text-4xl font-semibold leading-tight md:text-6xl">Las mejores películas de cada género</h1>
          <p className="mx-auto mt-5 max-w-xl text-ink-2">{site.tagline}. Listas ordenadas, con sinopsis sin spoilers y el porqué de cada elección.</p>
        </div>
      </section>

      <section id="generos" className="mx-auto max-w-6xl px-4 pt-14">
        <h2 className="font-display text-2xl font-semibold">Explora por género</h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {GENRES.map((g) => (
            <Link key={g.key} href={genreListSlug(g.key) ? `/${genreListSlug(g.key)}` : `/genero/${g.slug}`} className="group rounded-xl border border-white/5 bg-surface p-4 transition hover:-translate-y-0.5 hover:border-gold/30">
              <p className="font-display text-lg font-semibold group-hover:text-gold">{g.label}</p>
              <p className="mt-1 line-clamp-2 text-xs text-ink-3">{g.blurb}</p>
            </Link>
          ))}
        </div>
      </section>

      {latest.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-14">
          <h2 className="font-display text-2xl font-semibold">Últimas listas</h2>
          <ul className="mt-6 grid gap-3 md:grid-cols-2">
            {latest.map((p) => (
              <li key={p.slug}>
                <Link href={`/${p.slug}`} className="flex items-center justify-between gap-4 rounded-xl border border-white/5 bg-surface px-5 py-4 transition hover:border-gold/30">
                  <span className="font-medium">{p.h1}</span>
                  <span className="shrink-0 text-xs text-ink-3">{p._count.items} películas →</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
