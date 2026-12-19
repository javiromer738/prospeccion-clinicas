import "server-only";
import { db } from "./db";
import { decrypt } from "./secret";
import { getSetting } from "./settings";

// Portadas desde TMDB (The Movie Database). Se enlazan desde su CDN oficial, con la atribución que exige TMDB.
const API = "https://api.themoviedb.org/3";
export const posterUrl = (path: string | null | undefined, size: "w185" | "w342" | "w500" = "w342") =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null;

export async function getTmdbKey() {
  const s = await getSetting("tmdb");
  return s.keyEnc ? decrypt(s.keyEnc) : null;
}

/** Acepta la «clave de API» (v3) o el «token de acceso de lectura» (v4, empieza por eyJ). */
async function tmdb(key: string, path: string, params: Record<string, string> = {}) {
  const url = new URL(API + path);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const headers: Record<string, string> = { Accept: "application/json" };
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
  else url.searchParams.set("api_key", key);
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
  if (res.status === 401) throw new TmdbAuthError();
  if (!res.ok) throw new Error(`TMDB respondió ${res.status}`);
  return res.json();
}

export class TmdbAuthError extends Error {
  constructor() { super("La clave de TMDB no es válida o ha caducado."); }
}

/** Comprueba la clave con una petición ligera. */
export async function testTmdbKey(key: string) {
  await tmdb(key, "/configuration");
}

type Result = { id: number; title?: string; original_title?: string; release_date?: string; poster_path?: string | null; popularity?: number };

async function findMovie(key: string, m: { title: string; originalTitle: string; year: number }) {
  const attempts: Record<string, string>[] = [
    { query: m.originalTitle, year: String(m.year) },
    { query: m.title, year: String(m.year) },
    { query: m.originalTitle, primary_release_year: String(m.year) },
  ];
  for (const a of attempts) {
    const data = (await tmdb(key, "/search/movie", { ...a, language: "es-ES", include_adult: "false" })) as { results?: Result[] };
    const results = (data.results ?? []).filter((r) => r.poster_path);
    const year = (r: Result) => Number(r.release_date?.slice(0, 4) ?? 0);
    const best = results.find((r) => year(r) === m.year) ?? results.find((r) => Math.abs(year(r) - m.year) <= 1);
    if (best) return best;
  }
  return null;
}

/** Busca portadas para unas pocas películas. Primero las que ya salen en páginas publicadas. */
export async function posterStep(limit = 5) {
  const key = await getTmdbKey();
  if (!key) return { found: 0, missing: 0, skipped: true as const };
  let movies = await db.movie.findMany({
    where: { posterCheckedAt: null, items: { some: { page: { status: "PUBLISHED" } } } },
    orderBy: { editorialScore: "desc" }, take: limit,
  });
  if (!movies.length) movies = await db.movie.findMany({ where: { posterCheckedAt: null }, orderBy: { editorialScore: "desc" }, take: limit });
  let found = 0, missing = 0;
  for (const m of movies) {
    const r = await findMovie(key, m); // un TmdbAuthError se propaga y detiene el paso
    await db.movie.update({ where: { id: m.id }, data: { posterCheckedAt: new Date(), tmdbId: r?.id ?? null, posterPath: r?.poster_path ?? null } });
    if (r?.poster_path) found++; else missing++;
  }
  return { found, missing, skipped: false as const };
}

export async function posterStats() {
  const [total, withPoster, checked] = await Promise.all([
    db.movie.count(), db.movie.count({ where: { posterPath: { not: null } } }), db.movie.count({ where: { posterCheckedAt: { not: null } } }),
  ]);
  return { total, withPoster, checked };
}
