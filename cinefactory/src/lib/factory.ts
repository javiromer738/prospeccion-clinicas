import "server-only";
import type { PageKind, RunTrigger } from "@/generated/prisma/enums";
import { db } from "./db";
import { CATALOG_VERSION, syncCatalog } from "./catalog";
import { buildBlurb, buildIntro, wordCount, type Mov } from "./content";
import { slugify } from "./format";
import { COUNTRIES, decadeLabel, GENRE_PAIR_NAMES, GENRE_SHORT, GENRES, genreNounForCountry, THEMES } from "./labels";
import { getSetting } from "./settings";
import { pingIndexNow, siteUrl } from "./site";
import { posterStep, TmdbAuthError } from "./tmdb";

export type Candidate = {
  slug: string; kind: PageKind; criteria: Record<string, string | number>; topic: string; topicShort: string; angle: string;
  gender: "f" | "m"; movies: Mov[]; priority: number;
};

const KIND_PRIORITY: Record<PageKind, number> = { GENRE: 0, THEME: 1, GENRE_PAIR: 2, DECADE: 3, COUNTRY: 4, GENRE_DECADE: 5, GENRE_COUNTRY: 6, YEAR: 7, DIRECTOR: 8, SIMILAR: 9 };

/** Genera todas las páginas posibles a partir del catálogo actual. */
export function buildCandidates(movies: Mov[], cfg: { minItems: number; maxItems: number }): Candidate[] {
  const out: Candidate[] = [];
  const slugs = new Set<string>();
  const add = (c: Omit<Candidate, "movies" | "priority">, pool: Mov[], opts: { presorted?: boolean; max?: number } = {}) => {
    if (pool.length < cfg.minItems) return;
    c.slug = slugify(`mejores ${c.topic}`);
    if (slugs.has(c.slug)) c.slug = `${c.slug}-${slugs.size}`;
    slugs.add(c.slug);
    const ordered = opts.presorted ? pool : [...pool].sort((a, b) => b.editorialScore - a.editorialScore || a.year - b.year);
    const sorted = ordered.slice(0, opts.max ?? cfg.maxItems);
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
  // Mezcla de dos géneros: «comedias de terror», «películas de acción y ciencia ficción»…
  GENRES.forEach((a, i) => GENRES.slice(i + 1).forEach((b) => {
    if (!GENRE_SHORT[a.key] || !GENRE_SHORT[b.key]) return;
    const named = GENRE_PAIR_NAMES[`${a.key}+${b.key}`];
    const noun = named?.noun ?? `películas de ${GENRE_SHORT[a.key]} y ${GENRE_SHORT[b.key]}`;
    add({ slug: "", kind: "GENRE_PAIR", criteria: { genre: a.key, genre2: b.key }, topic: noun, topicShort: noun, angle: "", gender: named?.gender ?? "f" },
      movies.filter((m) => m.genres.includes(a.key) && m.genres.includes(b.key)));
  }));
  // Por año
  for (const y of [...new Set(movies.map((m) => m.year))]) {
    add({ slug: "", kind: "YEAR", criteria: { year: y }, topic: `películas de ${y}`, topicShort: `películas de ${y}`, angle: "", gender: "f" }, movies.filter((m) => m.year === y));
  }
  // «Películas parecidas a X»: para cada película destacada, las más afines por género, temas, época y dirección
  const GENERIC_TAGS = new Set(["blanco-y-negro", "ganadora-del-oscar"]);
  const ownTags = (x: Mov) => x.tags.filter((t) => !GENERIC_TAGS.has(t));
  for (const m of movies.filter((x) => x.editorialScore >= 80)) {
    const primary = m.genres[0];
    const mTags = ownTags(m);
    const scored = movies
      .filter((o) => o.id !== m.id && o.genres.includes(primary))
      .map((o) => {
        const g = o.genres.filter((x) => m.genres.includes(x)).length;
        const t = ownTags(o).filter((x) => mTags.includes(x)).length;
        const era = Math.abs(o.year - m.year) <= 15 ? 1 : 0;
        const dir = o.directors.split(",").some((d) => m.directors.includes(d.trim())) ? 1 : 0;
        const country = o.countries.split(",")[0] === m.countries.split(",")[0] ? 1 : 0;
        // Afinidad real: además del género principal, otro género, una temática o la misma dirección
        const related = (g >= 2 && primary !== "DRAMA") || t >= 1 || dir === 1;
        return { o, related, sim: 3 * (g - 1) + 2 * t + era + 2 * dir + country };
      })
      .filter((x) => x.related && x.sim >= 3)
      .sort((a, b) => b.sim - a.sim || b.o.editorialScore - a.o.editorialScore);
    add({ slug: "", kind: "SIMILAR", criteria: { similarTo: m.id, similarTitle: m.title }, topic: `películas parecidas a «${m.title}»`, topicShort: `películas parecidas a «${m.title}»`, angle: "", gender: "f" },
      scored.map((x) => x.o), { presorted: true, max: 10 });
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

const IN_FLIGHT = ["QUEUED", "BUILDING", "CHECKING", "REVIEWING"] as const;
const startOfTodayUTC = () => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); return d; };

/** Texto corto para las tarjetas: «Terror · años 80», «Westerns · Italia»… */
export function subtitleFor(kind: PageKind, criteria: Record<string, string | number>) {
  const g = criteria.genre ? GENRES.find((x) => x.key === criteria.genre)?.label : undefined;
  const c = criteria.country ? COUNTRIES.find((x) => x.code === criteria.country)?.name : undefined;
  const d = criteria.decade ? `años ${String(criteria.decade).slice(2)}` : undefined;
  if (kind === "THEME") return "Temática";
  if (kind === "SIMILAR") return `Si te gustó «${criteria.similarTitle}»`;
  if (kind === "YEAR") return `Año ${criteria.year}`;
  if (kind === "GENRE_PAIR") {
    const g2 = GENRES.find((x) => x.key === criteria.genre2)?.label;
    return [g, g2].filter(Boolean).join(" + ");
  }
  if (kind === "DIRECTOR") return "Director/a";
  return [g, d, c].filter(Boolean).join(" · ") || "Todas las películas";
}

/** Prioridad: primero los géneros de las listas que más visitas traen; luego el orden por defecto. */
async function genreBoost(): Promise<Map<string, number>> {
  const since = new Date(Date.now() - 30 * 86_400_000);
  const rows = await db.pageViewDaily.groupBy({ by: ["pageId"], _sum: { views: true }, where: { pageId: { not: null }, date: { gte: since }, isDemo: false } });
  if (!rows.length) return new Map();
  const pages = await db.page.findMany({ where: { id: { in: rows.map((r) => r.pageId!) } }, select: { id: true, criteria: true } });
  const byGenre = new Map<string, number>();
  for (const r of rows) {
    const g = (pages.find((p) => p.id === r.pageId)?.criteria as { genre?: string } | undefined)?.genre;
    if (g) byGenre.set(g, (byGenre.get(g) ?? 0) + (r._sum.views ?? 0));
  }
  return byGenre;
}

export async function getFactoryState() {
  const cfg = await getSetting("factory");
  // Carga el catálogo base en el primer arranque y añade los lotes nuevos cuando cambia de versión
  const synced = await db.setting.findUnique({ where: { key: "catalogVersion" } });
  if (Number(synced?.value ?? 0) < CATALOG_VERSION || (await db.movie.count()) === 0) {
    const r = await syncCatalog(db);
    await db.setting.upsert({ where: { key: "catalogVersion" }, create: { key: "catalogVersion", value: CATALOG_VERSION }, update: { value: CATALOG_VERSION } });
    if (r.created) await logEvent(null, `Catálogo ampliado: ${r.created} películas nuevas`, "CATALOG", `${r.total} en total`);
  }
  const movies = (await db.movie.findMany()) as unknown as Mov[];
  const candidates = buildCandidates(movies, cfg);
  const existing = new Set((await db.page.findMany({ select: { slug: true } })).map((p) => p.slug));
  const boost = await genreBoost();
  const pending = candidates
    .filter((c) => !existing.has(c.slug))
    .map((c) => ({ c, b: boost.get(String(c.criteria.genre ?? "")) ?? 0 }))
    .sort((a, b) => b.b - a.b || a.c.priority - b.c.priority)
    .map((x) => x.c);
  const createdToday = await db.page.count({ where: { createdAt: { gte: startOfTodayUTC() }, runId: { not: null }, status: { not: "REJECTED" } } });
  const remainingToday = Math.max(0, cfg.pagesPerDay - createdToday);
  // Ritmo repartido: el cupo diario se reparte en huecos iguales a lo largo del día (hora del servidor, UTC).
  const minutes = (Date.now() - startOfTodayUTC().getTime()) / 60_000;
  const allowedNow = cfg.pace === "spread" ? Math.min(cfg.pagesPerDay, Math.ceil((cfg.pagesPerDay * (minutes + 1)) / 1440)) : cfg.pagesPerDay;
  const nextSlot = cfg.pace === "spread" && createdToday < cfg.pagesPerDay && createdToday >= allowedNow
    ? new Date(startOfTodayUTC().getTime() + Math.ceil((createdToday * 1440) / cfg.pagesPerDay) * 60_000)
    : null;
  return { cfg, totalCandidates: candidates.length, pending, createdToday, remainingToday, allowedNow, nextSlot, boostedGenres: [...boost.keys()] };
}

async function logEvent(pageId: string | null, title: string, status: string, message = "") {
  await db.factoryEvent.create({ data: { pageId, title, status, message: message.slice(0, 190) } });
}

async function setStage(id: string, status: (typeof IN_FLIGHT)[number] | "PUBLISHED" | "REVIEW" | "REJECTED", data: Record<string, unknown> = {}) {
  return db.page.update({ where: { id }, data: { status, stageAt: new Date(), ...data } });
}

/**
 * Un paso de la fábrica: cada página en curso avanza UNA fase, y entra en cola la siguiente si el cupo lo permite.
 * Se procesa del final al principio para que una página no salte varias fases en el mismo paso.
 * `manual` ignora el ritmo repartido (pero nunca el cupo diario).
 */
export async function factoryTick(trigger: RunTrigger, manual = false) {
  const state = await getFactoryState();
  const { cfg } = state;
  const done: string[] = [];
  if (!cfg.enabled && !manual) return { done: ["La fábrica está en pausa."], state };

  // 4) Revisando → Publicada (o a revisión humana / rechazada si se parece demasiado a otra)
  const reviewing = await db.page.findFirst({ where: { status: "REVIEWING" }, orderBy: { stageAt: "asc" }, include: { items: { select: { movieId: true } } } });
  if (reviewing) {
    const set = new Set(reviewing.items.map((i) => i.movieId));
    const others = await db.page.findMany({ where: { id: { not: reviewing.id }, status: { in: ["PUBLISHED", "REVIEW"] } }, select: { slug: true, items: { select: { movieId: true } } } });
    const dup = others.map((o) => ({ slug: o.slug, j: jaccard(new Set(o.items.map((i) => i.movieId)), set) })).find((o) => o.j >= cfg.maxOverlap);
    if (dup) {
      const reason = `Demasiado parecida a /${dup.slug} (${Math.round(dup.j * 100)} % de películas en común)`;
      await setStage(reviewing.id, "REJECTED", { rejectReason: reason });
      await logEvent(reviewing.id, reviewing.h1, "REJECTED", reason);
      done.push(`✗ ${reviewing.h1}: ${reason}`);
    } else if (cfg.autoPublish) {
      await setStage(reviewing.id, "PUBLISHED", { publishedAt: new Date() });
      const ping = await pingIndexNow([`${siteUrl()}/${reviewing.slug}`]);
      await logEvent(reviewing.id, reviewing.h1, "PUBLISHED", ping);
      done.push(`✔ Publicada ${reviewing.h1}`);
    } else {
      await setStage(reviewing.id, "REVIEW");
      await logEvent(reviewing.id, reviewing.h1, "REVIEW", "Esperando tu aprobación");
      done.push(`• ${reviewing.h1} espera tu revisión`);
    }
  }

  // 3) Comprobando → Revisando (o rechazada por calidad)
  const checking = await db.page.findFirst({ where: { status: "CHECKING" }, orderBy: { stageAt: "asc" }, include: { items: { include: { movie: true } } } });
  if (checking) {
    const movies = checking.items.map((i) => i.movie) as unknown as Mov[];
    const q = qualityOf({ movies } as Candidate, checking.intro);
    if (q.score < cfg.minQuality) {
      const reason = `Calidad ${q.score}/100 < ${cfg.minQuality}: ${q.reasons.join(", ")}`;
      await setStage(checking.id, "REJECTED", { qualityScore: q.score, rejectReason: reason });
      await logEvent(checking.id, checking.h1, "REJECTED", reason);
      done.push(`✗ ${checking.h1}: ${reason}`);
    } else {
      await setStage(checking.id, "REVIEWING", { qualityScore: q.score });
      await logEvent(checking.id, checking.h1, "REVIEWING", `Calidad ${q.score}/100`);
      done.push(`Comprobada ${checking.h1} (${q.score}/100)`);
    }
  }

  // 2) Construyendo → Comprobando: redacta la introducción y las fichas
  const building = await db.page.findFirst({ where: { status: "BUILDING" }, orderBy: { stageAt: "asc" } });
  if (building) {
    const crit = building.criteria as { movieIds?: string[]; topic?: string; topicShort?: string; angle?: string };
    const found = (await db.movie.findMany({ where: { id: { in: crit.movieIds ?? [] } } })) as unknown as Mov[];
    const movies = (crit.movieIds ?? []).map((id) => found.find((m) => m.id === id)).filter((m): m is Mov => !!m);
    const intro = buildIntro(building.slug, crit.topic ?? "", crit.angle ?? "", movies);
    const items = movies.map((m, i) => ({ movieId: m.id, rank: i + 1, blurb: buildBlurb(m, i + 1, crit.topicShort ?? "", building.slug) }));
    const words = wordCount(intro) + items.reduce((t, it) => t + wordCount(it.blurb), 0);
    await db.pageItem.deleteMany({ where: { pageId: building.id } });
    await setStage(building.id, "CHECKING", { intro, wordCount: words, items: { create: items } });
    await logEvent(building.id, building.h1, "CHECKING", `${movies.length} películas · ${words} palabras`);
    done.push(`Redactada ${building.h1}`);
  }

  // 1) En cola → Construyendo
  const queued = await db.page.findFirst({ where: { status: "QUEUED" }, orderBy: { stageAt: "asc" } });
  if (queued) {
    await setStage(queued.id, "BUILDING");
    await logEvent(queued.id, queued.h1, "BUILDING");
    done.push(`Construyendo ${queued.h1}`);
  }

  // 0) Llenar la cola (máximo 3 esperando) respetando el cupo diario y el ritmo
  const inQueue = await db.page.count({ where: { status: "QUEUED" } });
  const fresh = await getFactoryState();
  const limit = manual ? fresh.cfg.pagesPerDay : fresh.allowedNow;
  const room = Math.min(3 - inQueue, limit - fresh.createdToday, fresh.pending.length);
  if (room > 0) {
    const run = await db.factoryRun.create({ data: { trigger, log: "", candidates: fresh.pending.length } });
    for (const c of fresh.pending.slice(0, room)) {
      const title = titleFor(c);
      const h1 = title.charAt(0).toUpperCase() + title.slice(1);
      const page = await db.page.create({
        data: {
          slug: c.slug, kind: c.kind, h1, title: `${h1} (lista ${new Date().getFullYear()})`, status: "QUEUED", runId: run.id, intro: "",
          criteria: { ...c.criteria, movieIds: c.movies.map((m) => m.id), topic: c.topic, topicShort: c.topicShort, angle: c.angle },
          metaDescription: `${h1}: ${c.movies.slice(0, 3).map((m) => `${m.title} (${m.year})`).join(", ")} y más. Sinopsis, dirección y por qué verlas.`.slice(0, 300),
        },
      });
      await logEvent(page.id, h1, "QUEUED", subtitleFor(c.kind, c.criteria));
      done.push(`En cola ${h1}`);
    }
    await db.factoryRun.update({ where: { id: run.id }, data: { created: room, finishedAt: new Date(), log: done.join("\n") } });
  }
  // Portadas: unas pocas películas por paso (TMDB), si hay clave configurada
  try {
    const p = await posterStep(5);
    if (!p.skipped && p.found + p.missing > 0) done.push(`Portadas: ${p.found} encontradas, ${p.missing} sin portada`);
  } catch (e) {
    const msg = e instanceof TmdbAuthError ? e.message : `Error buscando portadas: ${e instanceof Error ? e.message : e}`;
    const last = await db.factoryEvent.findFirst({ where: { status: "CATALOG" }, orderBy: { createdAt: "desc" } });
    if (last?.title !== msg) await logEvent(null, msg, "CATALOG"); // no repetir el mismo aviso cada minuto
    done.push(msg);
  }
  return { done, state: fresh };
}

/** Estado completo para la vista en directo del panel. */
export async function getLiveFactory() {
  const state = await getFactoryState();
  const today = startOfTodayUTC();
  const d30 = new Date(today.getTime() - 29 * 86_400_000);
  const [columns, publishedToday, totalPublished, publishedDates, events, review, viewsToday, views30, topToday] = await Promise.all([
    db.page.findMany({ where: { status: { in: [...IN_FLIGHT] } }, orderBy: { stageAt: "asc" }, select: { id: true, h1: true, kind: true, criteria: true, status: true, stageAt: true } }),
    db.page.count({ where: { status: "PUBLISHED", publishedAt: { gte: today } } }),
    db.page.count({ where: { status: "PUBLISHED" } }),
    db.page.findMany({ where: { publishedAt: { not: null } }, select: { publishedAt: true } }),
    db.factoryEvent.findMany({ orderBy: { createdAt: "desc" }, take: 12 }),
    db.page.findMany({ where: { status: { in: ["PUBLISHED", "REVIEW"] } }, orderBy: { stageAt: "desc" }, take: 3, select: { id: true, h1: true, kind: true, criteria: true, status: true, stageAt: true, slug: true } }),
    db.pageViewDaily.aggregate({ _sum: { views: true }, where: { date: { gte: today } } }),
    db.pageViewDaily.aggregate({ _sum: { views: true }, where: { date: { gte: d30 } } }),
    db.pageViewDaily.groupBy({ by: ["pageId"], _sum: { views: true }, where: { date: { gte: today }, pageId: { not: null } }, orderBy: { _sum: { views: "desc" } }, take: 5 }),
  ]);
  const viewsByPage = await db.pageViewDaily.groupBy({ by: ["pageId"], _sum: { views: true }, where: { pageId: { in: review.map((r) => r.id) } } });
  const topPages = await db.page.findMany({ where: { id: { in: topToday.map((t) => t.pageId!) } }, select: { id: true, h1: true, slug: true } });
  const perHour = new Map<string, number>();
  publishedDates.forEach((p) => { const k = p.publishedAt!.toISOString().slice(0, 13); perHour.set(k, (perHour.get(k) ?? 0) + 1); });
  const card = (p: { id: string; h1: string; kind: PageKind; criteria: unknown; status: string; stageAt: Date; slug?: string }) => ({
    id: p.id, title: p.h1, subtitle: subtitleFor(p.kind, p.criteria as Record<string, string | number>), status: p.status, since: p.stageAt.toISOString(), slug: p.slug,
    views: viewsByPage.find((v) => v.pageId === p.id)?._sum.views ?? 0,
  });
  const working = columns.length > 0;
  const status: "paused" | "working" | "exhausted" | "quota" | "waiting" = !state.cfg.enabled ? "paused" : working ? "working" : state.pending.length === 0 ? "exhausted" : state.remainingToday === 0 ? "quota" : "waiting";
  return {
    status, nextSlot: state.nextSlot?.toISOString() ?? null,
    kpis: {
      publishedToday, totalPublished, recordHour: Math.max(0, ...perHour.values()), pending: state.pending.length, quota: state.cfg.pagesPerDay, createdToday: state.createdToday,
      viewsToday: viewsToday._sum.views ?? 0, views30: views30._sum.views ?? 0,
    },
    topToday: topToday.map((t) => ({ title: topPages.find((p) => p.id === t.pageId)?.h1 ?? "", slug: topPages.find((p) => p.id === t.pageId)?.slug ?? "", views: t._sum.views ?? 0 })),
    columns: {
      QUEUED: columns.filter((c) => c.status === "QUEUED").map(card),
      BUILDING: columns.filter((c) => c.status === "BUILDING").map(card),
      CHECKING: columns.filter((c) => c.status === "CHECKING").map(card),
      REVIEWING: columns.filter((c) => c.status === "REVIEWING").map(card),
      DONE: review.map(card),
    },
    events: events.map((e) => ({ id: e.id, title: e.title, status: e.status, message: e.message, at: e.createdAt.toISOString() })),
    boostedGenres: state.boostedGenres.map((g) => GENRES.find((x) => x.key === g)?.label ?? g),
    serverTime: new Date().toISOString(),
  };
}
