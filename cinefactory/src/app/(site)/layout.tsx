import Link from "next/link";
import { Track } from "@/components/site/Track";
import { GENRES } from "@/lib/labels";
import { getSetting } from "@/lib/settings";
import { siteUrl } from "@/lib/site";

export async function generateMetadata() {
  const site = await getSetting("site");
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${site.name} · ${site.tagline}`, template: `%s | ${site.name}` },
    description: site.tagline,
    robots: { index: true, follow: true },
    openGraph: { siteName: site.name, locale: "es_ES", type: "website" },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [site, ads, tmdb] = await Promise.all([getSetting("site"), getSetting("ads"), getSetting("tmdb")]);
  return (
    <div className="flex min-h-dvh flex-col">
      {ads.adsenseClient && (
        // Etiqueta tal cual la pide AdSense: React 19 la coloca en el <head> del HTML servido, donde la busca el verificador
        <script async crossOrigin="anonymous" src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ads.adsenseClient}`} />
      )}
      <header className="sticky top-0 z-30 border-b border-white/5 bg-[#0a0a0c]/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3.5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg border border-gold/30 bg-gradient-to-b from-[#2a2112] to-[#120f08] font-display font-bold text-gold">{site.name.charAt(0)}</span>
            <span className="font-display text-lg font-semibold">{site.name}</span>
          </Link>
          <nav aria-label="Géneros" className="flex flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">
            {GENRES.slice(0, 7).map((g) => (
              <Link key={g.key} href={`/genero/${g.slug}`} className="whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm text-ink-2 transition hover:bg-white/5 hover:text-ink">{g.label}</Link>
            ))}
            <Link href="/#generos" className="whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm text-gold hover:bg-white/5">Todos →</Link>
          </nav>
        </div>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="mt-20 border-t border-white/5">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm md:grid-cols-3">
          <div>
            <p className="font-display text-lg font-semibold">{site.name}</p>
            <p className="mt-1 text-ink-3">{site.tagline}</p>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-ink-3">Géneros</p>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {GENRES.map((g) => <Link key={g.key} href={`/genero/${g.slug}`} className="text-ink-2 hover:text-gold">{g.label}</Link>)}
            </div>
          </div>
          <div className="space-y-1">
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-ink-3">Información</p>
            <Link href="/metodologia" className="block text-ink-2 hover:text-gold">Cómo elaboramos las listas</Link>
            <Link href="/aviso-legal" className="block text-ink-2 hover:text-gold">Aviso legal</Link>
            <Link href="/privacidad" className="block text-ink-2 hover:text-gold">Política de privacidad</Link>
            <Link href="/cookies" className="block text-ink-2 hover:text-gold">Política de cookies</Link>
          </div>
        </div>
        <p className="pb-2 text-center text-xs text-ink-3">© {new Date().getFullYear()} {site.name}. Los títulos y portadas de las películas pertenecen a sus respectivos titulares.</p>
        {tmdb.keyEnc && (
          <p className="pb-8 text-center text-xs text-ink-3">
            Portadas e identificación de películas: <a href="https://www.themoviedb.org/" target="_blank" rel="noopener" className="underline hover:text-gold">TMDB</a>. Este producto usa la API de TMDB, pero no está avalado ni certificado por TMDB.
          </p>
        )}
      </footer>
      <Track />
    </div>
  );
}
