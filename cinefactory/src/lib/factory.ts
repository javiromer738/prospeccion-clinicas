import "server-only";
import type { PageKind, RunTrigger } from "@/generated/prisma/enums";
import { db } from "./db";
import { syncCatalog } from "./catalog";
import { buildBlurb, buildIntro, wordCount, type Mov } from "./content";
import { slugify } from "./format";
import { COUNTRIES, decadeLabel, GENRES, genreNounForCountry, THEMES } from "./labels";
import { getSetting } from "./settings";
import { pingIndexNow, siteUrl } from "./site";

export type Candidate = {
  slug: string; kind: PageKind; criteria: Record<string, string | number>; topic: string; topicShort: string; angle: string;
  gender: "f" | "m"; movies: Mov[]; priority: number;
};

const KIND_PRIORITY: Record<PageKind, number> = { GENRE: 0, THEME: 1, DECADE: 2, COUNTRY: 3, GENRE_DECADE: 4, GENRE_COUNTRY: 5, DIRECTOR: 6 };

/** Genera todas las páginas posibles a partir del catálogo actual. */
export function buildCandidates(movies: Mov[], cfg: { minItems: number; maxItems: number }): Candidate[] {
  const out: Candidate[] = [];
  const add = (c: Omit<Candidate, "movies" | "priority">, pool: Mov[]) => {
    if (pool.length < cfg.minItems) return;
    c.slug = slugify(`mejores ${c.topic}`);
    const sorted = [...pool].sort((a, b) => b.editorialScore - a.editorialScore || a.year - b.year).slice(0, cfg.maxItems);
    const avg = sorted.reduce((s, m) => s + m.editorialScore, 0) / sorted.length;
    out.push({ ...c, movies: sorted, priority: KIND_PRIORITY[c.kind] * 1000 - avg });
  };
  const decadeOf = (m: Mov) => Math.floor(m.year / 10) * 10;
  const decades = [...new Set(movies.map(decadeOf))].sort();
  const inCountry = (m: Mov, code: string) => m.countries.split(",").map((c) => c.trim()).includes(code);

  for (const g of GENRES) {
    const pool = movies.filter((m) => m.genres.includes(g.key));
    add({ slug: "", kind: "GENRE", criteria: { genre: g.key }, topic: `${g.noun} de todos los tiempos`, topicShort: g.noun, angle: g.blurb, gender: g.gender }, pool);
    for (const d of decades) {
      add({ slug: "", kind: "GENRE_DECADE", criteria: { genre: g.key, decade: d }, topic: `${g.noun} ${decadeLabel(d)}`, topicShort: g.noun, angle: "", gender: g.gender }, pool.filter((m) => decadeOf(m) === d));
    }
    for (const c of COUNTRIES) {
      add({ slug: "", kind: "GENRE_COUNTRY", criteria: { genre: g.key, country: c.code }, topic: genreNounForCountry(g, c), topicShort: g.noun, angle: "", gender: g.gender }, pool.filter((m) => inCountry(m, c.code)));
    }
  }
  for (const d of decades) {
    add({ slug: "", kind: "DECADE", criteria: { decade: d }, topic: `películas ${decadeLabel(d)}`, topicShort: "películas de esa década", angle: "", gender: "f" }, movies.filter((m) => decadeOf(m) === d));
  }
  for (const c of COUNTRIES) {
    add({ slug: "", kind: "COUNTRY", criteria: { country: c.code }, topic: `películas ${c.f}`, topicShort: `películas ${c.f}`, angle: "", gender: "f" }, movies.filter((m) => inCountry(m, c.code)));
  }
  for (const [tag, t] of Object.entries(THEMES)) {
    add({ slug: "", kind: "THEME", criteria: { tag }, topic: t.title, topicShort: t.title, angle: t.angle, gender: t.title.startsWith("spaghetti") ? "m" : "f" }, movies.filter((m) => m.tags.includes(tag)));
  }
  const directors = new Map<string, Mov[]>();
  movies.forEach((m) => m.directors.split(",").forEach((d) => { const k = d.trim(); directors.set(k, [...(directors.get(k) ?? []), m]); }));
  for (const [d, pool] of directors) {
    add({ slug: "", kind: "DIRECTOR", criteria: { director: d }, topic: `películas de ${d}`, topicShort: `películas de ${d}`, angle: "", gender: "f" }, pool);
  }
  return out.sort((a, b) => a.priority - b.priority);
}

const jaccard = (a: Set<string>, b: Set<string>) => {
  let inter = 0;
  a.forEach((x) => b.has(x) && inter++);
  return inter / (a.size + b.size - inter);
};

export function titleFor(c: Candidate) {
  return `${c.gender === "m" ? "Los" : "Las"} ${c.movies.length} mejores ${c.topic}`;
}

export function qualityOf(c: Candidate, intro: string) {
  let score = 0;
  const reasons: string[] = [];
  const n = c.movies.length;
  score += n >= 10 ? 40 : n >= 8 ? 30 : n >= 6 ? 20 : 10; // tamaño de la lista
  if (c.movies.length < 8) reasons.push(`lista corta (${c.movies.length} películas)`);
  const avgSyn = c.movies.reduce((s, m) => s + m.synopsis.length, 0) / c.movies.length;
  score += avgSyn >= 140 ? 30 : avgSyn >= 90 ? 20 : 5;
  if (avgSyn < 90) reasons.push("sinopsis demasiado breves");
  const words = wordCount(intro);
  score += words >= 140 ? 30 : words >= 100 ? 20 : 5;
  if (words < 100) reasons.push("introducción breve");
  return { score: Math.min(100, score), reasons };
}

export async function getFactoryState() {
  const cfg = await getSetting("factory");
  if ((await db.movie.count()) === 0) await syncCatalog(db); // primer arranque: carga el catálogo base
  const movies = (await db.movie.findMany()) as unknown as Mov[];
  const candidates = buildCandidates(movies, cfg);
  const existing = new Set((await db.page.findMany({ select: { slug: true } })).map((p) => p.slug));
  const pending = candidates.filter((c) => !existing.has(c.slug));
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);
  const createdToday = await db.page.count({ where: { createdAt: { gte: startOfDay }, runId: { not: null } } });
  return { cfg, totalCandidates: candidates.length, pending, createdToday, remainingToday: Math.max(0, cfg.pagesPerDay - createdToday) };
}

/** Ejecuta la fábrica: crea como máximo el cupo diario restante de páginas nuevas. */
export async function runFactory(trigger: RunTrigger) {
  const run = await db.factoryRun.create({ data: { trigger, log: "" } });
  const log: string[] = [];
  try {
    const { cfg, pending, remainingToday } = await getFactoryState();
    if (!cfg.enabled && trigger === "CRON") {
      log.push("La fábrica está en pausa (Configuración → Fábrica). No se ha generado nada.");
      return await finish(run.id, { candidates: pending.length, created: 0, published: 0, rejected: 0 }, log);
    }
    if (remainingToday === 0) {
      log.push(`Cupo diario alcanzado (${cfg.pagesPerDay} páginas/día). Vuelve mañana o sube el cupo en Configuración.`);
      return await finish(run.id, { candidates: pending.length, created: 0, published: 0, rejected: 0 }, log);
    }

    const existingPages = await db.page.findMany({ where: { status: { not: "REJECTED" } }, select: { slug: true, items: { select: { movieId: true } } } });
    const existingSets = existingPages.map((p) => ({ slug: p.slug, set: new Set(p.items.map((i) => i.movieId)) }));
    let created = 0, published = 0, rejected = 0;
    const publishedUrls: string[] = [];

    for (const c of pending) {
      if (created >= remainingToday) break;
      const set = new Set(c.movies.map((m) => m.id));
      const dup = existingSets.find((e) => jaccard(e.set, set) >= cfg.maxOverlap);
      const intro = buildIntro(c.slug, c.topic, c.angle, c.movies);
      const q = qualityOf(c, intro);
      const title = titleFor(c);
      const h1 = title.charAt(0).toUpperCase() + title.slice(1);
      const status = dup || q.score < cfg.minQuality ? "REJECTED" : cfg.autoPublish ? "PUBLISHED" : "REVIEW";
      const rejectReason = dup
        ? `Demasiado parecida a /${dup.slug} (${Math.round(jaccard(dup.set, set) * 100)} % de películas en común)`
        : q.score < cfg.minQuality ? `Calidad ${q.score}/100 < ${cfg.minQuality}: ${q.reasons.join(", ")}` : null;
      const items = c.movies.map((m, i) => ({ movieId: m.id, rank: i + 1, blurb: buildBlurb(m, i + 1, c.topicShort, c.slug) }));
      const words = wordCount(intro) + items.reduce((s, it) => s + wordCount(it.blurb), 0);
      await db.page.create({
        data: {
          slug: c.slug, kind: c.kind, criteria: c.criteria, title: `${h1} (lista ${new Date().getFullYear()})`, h1,
          metaDescription: `${h1}: ${c.movies.slice(0, 3).map((m) => `${m.title} (${m.year})`).join(", ")} y más. Sinopsis, dirección y por qué verlas.`.slice(0, 300),
          intro, status, qualityScore: q.score, wordCount: words, rejectReason,
          publishedAt: status === "PUBLISHED" ? new Date() : null, runId: run.id, items: { create: items },
        },
      });
      if (status === "REJECTED") { rejected++; log.push(`✗ /${c.slug} — ${rejectReason}`); continue; }
      created++;
      existingSets.push({ slug: c.slug, set });
      if (status === "PUBLISHED") { published++; publishedUrls.push(`${siteUrl()}/${c.slug}`); log.push(`✔ Publicada /${c.slug} (calidad ${q.score})`); }
      else log.push(`• En revisión /${c.slug} (calidad ${q.score})`);
    }
    if (publishedUrls.length) log.push(await pingIndexNow(publishedUrls));
    if (!created && !rejected) log.push("No quedan páginas nuevas posibles con el catálogo actual. Añade películas para que la fábrica pueda seguir.");
    return await finish(run.id, { candidates: pending.length, created, published, rejected }, log);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await db.factoryRun.update({ where: { id: run.id }, data: { finishedAt: new Date(), error: msg, log: log.join("\n") } });
    throw e;
  }
}

async function finish(id: string, counts: { candidates: number; created: number; published: number; rejected: number }, log: string[]) {
  return db.factoryRun.update({ where: { id }, data: { ...counts, finishedAt: new Date(), log: log.join("\n") } });
}
