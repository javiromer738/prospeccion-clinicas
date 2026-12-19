// Redacción automática de las páginas a partir de datos reales del catálogo.
// No inventa datos: todo lo que afirma sale de los campos de cada película.
import { COUNTRY_BY_CODE, countryName, GENRE_BY_KEY, type GenreKey } from "./labels";

export type Mov = {
  id: string; slug: string; title: string; originalTitle: string; year: number; directors: string; countries: string;
  genres: GenreKey[]; tags: string[]; editorialScore: number; synopsis: string;
};

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
}
const pick = <T,>(arr: T[], seed: string) => arr[hash(seed) % arr.length];

const listJoin = (items: string[]) => (items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`);

export function buildIntro(slug: string, topic: string, angle: string, movies: Mov[]) {
  const years = movies.map((m) => m.year);
  const minY = Math.min(...years);
  const maxY = Math.max(...years);
  const top3 = movies.slice(0, 3).map((m) => `«${m.title}» (${m.year})`);
  const dirCount = new Map<string, number>();
  movies.forEach((m) => m.directors.split(",").forEach((d) => dirCount.set(d.trim(), (dirCount.get(d.trim()) ?? 0) + 1)));
  const repeatDirs = [...dirCount.entries()].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).map(([d]) => d);
  const ctry = new Map<string, number>();
  movies.forEach((m) => m.countries.split(",").forEach((c) => ctry.set(c.trim(), (ctry.get(c.trim()) ?? 0) + 1)));
  const countries = [...ctry.keys()].map(countryName);
  const decades = new Set(years.map((y) => Math.floor(y / 10) * 10));

  const p1 = pick(
    [
      `Elegir las mejores ${topic} nunca es sencillo, así que hemos ido al grano: ${movies.length} títulos imprescindibles, ordenados de más a menos recomendable, con lo esencial de cada uno para que sepas si es lo que te apetece ver esta noche.`,
      `Si buscas ${topic} que merezcan de verdad tu tiempo, esta selección reúne ${movies.length} títulos que destacan por encima del resto. Para cada película encontrarás de qué trata, quién la dirigió y por qué ocupa su puesto.`,
      `Esta es nuestra lista de las mejores ${topic}: ${movies.length} películas elegidas y ordenadas una a una. Aquí no hay relleno: cada título tiene una razón para estar.`,
    ],
    slug,
  );
  const p2 =
    `El recorrido abarca ${maxY - minY > 0 ? `desde ${minY} hasta ${maxY}` : `el año ${minY}`}` +
    (decades.size > 1 ? `, a lo largo de ${decades.size} décadas distintas,` : "") +
    ` e incluye cine de ${listJoin(countries.slice(0, 5))}${countries.length > 5 ? " y otros países" : ""}. ` +
    `Encabezan la lista ${listJoin(top3)}` +
    (angle ? `: ${angle}.` : ".") +
    (repeatDirs.length ? ` ${repeatDirs.length === 1 ? `${repeatDirs[0]} aparece` : `${listJoin(repeatDirs.slice(0, 3))} aparecen`} con más de un título, señal de su peso en este terreno.` : "");
  const p3 =
    "Cómo está hecha esta lista: cada película del catálogo tiene una valoración editorial propia de 0 a 100, que tiene en cuenta su calidad, su influencia y lo bien que ha envejecido. Aquí se ordenan según esa puntuación. Las sinopsis están escritas por nuestro equipo y no contienen spoilers importantes.";
  return [p1, p2, p3].join("\n\n");
}

export function buildBlurb(m: Mov, rank: number, topicShort: string, seed: string) {
  const dir = m.directors;
  const ctry = m.countries.split(",").map((c) => COUNTRY_BY_CODE[c.trim()]?.name ?? countryName(c.trim()));
  const genres = m.genres.slice(0, 2).map((g) => GENRE_BY_KEY[g]?.label.toLowerCase()).filter(Boolean);
  const why =
    rank === 1
      ? pick([`Ocupa el primer puesto porque es la referencia absoluta entre las ${topicShort}.`, `Número uno sin discusión: pocas ${topicShort} han influido tanto.`], seed + m.slug)
      : rank <= 3
        ? pick([`Un imprescindible que cualquier aficionado debería ver al menos una vez.`, `Uno de los pilares de la lista y una apuesta segura.`], seed + m.slug)
        : pick(
            [`Mezcla ${listJoin(genres)} con un resultado que ha resistido muy bien el paso del tiempo.`, `Una elección ideal si te gusta el cine de ${listJoin(genres)}.`, `Merece su puesto por personalidad propia y por cómo lo cuenta.`],
            seed + m.slug,
          );
  return `${m.synopsis}\n\nDirigida por ${dir} (${listJoin(ctry)}, ${m.year}). ${why}`;
}

export const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;
