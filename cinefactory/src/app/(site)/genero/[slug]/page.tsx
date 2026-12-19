import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { GENRE_BY_SLUG } from "@/lib/labels";

export const revalidate = 600;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = GENRE_BY_SLUG[(await params).slug];
  if (!g) return {};
  return { title: `Las mejores ${g.noun}: todas nuestras listas`, description: `Listas de las mejores ${g.noun}: ${g.blurb}.`, alternates: { canonical: `/genero/${g.slug}` } };
}

export default async function GenreHub({ params }: { params: Promise<{ slug: string }> }) {
  const g = GENRE_BY_SLUG[(await params).slug];
  if (!g) notFound();
  const pages = await db.page.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, h1: true, criteria: true, kind: true }, orderBy: { publishedAt: "asc" } });
  const mine = pages.filter((p) => (p.criteria as { genre?: string }).genre === g.key);
  return (
    <main className="mx-auto max-w-4xl px-4 pt-10">
      <nav aria-label="Migas de pan" className="text-xs text-ink-3"><Link href="/" className="hover:text-gold">Inicio</Link> <span aria-hidden>›</span> <span>{g.label}</span></nav>
      <h1 className="mt-4 font-display text-4xl font-semibold">{g.label}</h1>
      <p className="mt-3 text-ink-2">Todas nuestras listas de {g.noun}: {g.blurb}.</p>
      {mine.length ? (
        <ul className="mt-8 space-y-2">
          {mine.map((p) => <li key={p.slug}><Link href={`/${p.slug}`} className="block rounded-lg border border-white/5 bg-surface px-4 py-3 hover:border-gold/30 hover:text-gold">{p.h1}</Link></li>)}
        </ul>
      ) : (
        <p className="mt-8 rounded-lg border border-dashed border-white/10 p-6 text-center text-sm text-ink-3">Estamos preparando las listas de este género. Vuelve pronto.</p>
      )}
    </main>
  );
}
