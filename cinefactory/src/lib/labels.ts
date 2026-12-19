// Etiquetas, géneros gramaticales y frases para construir títulos naturales en español.

export type GenreKey =
  | "ACTION" | "COMEDY" | "HORROR" | "THRILLER" | "SCIFI" | "DRAMA" | "ROMANCE" | "FANTASY" | "ADVENTURE" | "MYSTERY"
  | "PSYCH_THRILLER" | "ANIMATION" | "DOCUMENTARY" | "FAMILY" | "HISTORICAL" | "WAR" | "WESTERN" | "CRIME" | "MUSICAL";

type GenreDef = { key: GenreKey; label: string; slug: string; noun: string; gender: "f" | "m"; blurb: string };

export const GENRES: GenreDef[] = [
  { key: "ACTION", label: "Acción", slug: "accion", noun: "películas de acción", gender: "f", blurb: "persecuciones, combates y adrenalina" },
  { key: "COMEDY", label: "Comedia", slug: "comedia", noun: "comedias", gender: "f", blurb: "humor de todas las épocas y estilos" },
  { key: "HORROR", label: "Terror", slug: "terror", noun: "películas de terror", gender: "f", blurb: "miedo, monstruos y casas que crujen" },
  { key: "THRILLER", label: "Suspense", slug: "suspense", noun: "películas de suspense", gender: "f", blurb: "tensión que no te deja apartar la vista" },
  { key: "SCIFI", label: "Ciencia ficción", slug: "ciencia-ficcion", noun: "películas de ciencia ficción", gender: "f", blurb: "futuros posibles, viajes espaciales e inteligencias artificiales" },
  { key: "DRAMA", label: "Drama", slug: "drama", noun: "dramas", gender: "m", blurb: "historias humanas que dejan huella" },
  { key: "ROMANCE", label: "Romance", slug: "romanticas", noun: "películas románticas", gender: "f", blurb: "historias de amor posibles e imposibles" },
  { key: "FANTASY", label: "Fantasía", slug: "fantasia", noun: "películas de fantasía", gender: "f", blurb: "mundos mágicos y criaturas imposibles" },
  { key: "ADVENTURE", label: "Aventura", slug: "aventuras", noun: "películas de aventuras", gender: "f", blurb: "expediciones, tesoros y viajes épicos" },
  { key: "MYSTERY", label: "Misterio", slug: "misterio", noun: "películas de misterio", gender: "f", blurb: "enigmas, detectives y giros inesperados" },
  { key: "PSYCH_THRILLER", label: "Thriller psicológico", slug: "thriller-psicologico", noun: "thrillers psicológicos", gender: "m", blurb: "mentes al límite y realidades que se resquebrajan" },
  { key: "ANIMATION", label: "Animación", slug: "animacion", noun: "películas de animación", gender: "f", blurb: "dibujos, stop-motion y animación digital para todas las edades" },
  { key: "DOCUMENTARY", label: "Documental", slug: "documentales", noun: "documentales", gender: "m", blurb: "historias reales que superan a la ficción" },
  { key: "FAMILY", label: "Familiar", slug: "familiares", noun: "películas familiares", gender: "f", blurb: "títulos para ver con niños y mayores" },
  { key: "HISTORICAL", label: "Histórico", slug: "historicas", noun: "películas históricas", gender: "f", blurb: "épocas, personajes y acontecimientos que cambiaron el mundo" },
  { key: "WAR", label: "Bélico", slug: "belicas", noun: "películas bélicas", gender: "f", blurb: "trincheras, frentes y el coste humano de la guerra" },
  { key: "WESTERN", label: "Western", slug: "westerns", noun: "westerns", gender: "m", blurb: "forajidos, duelos y horizontes infinitos" },
  { key: "CRIME", label: "Crimen", slug: "crimen", noun: "películas de crimen y gánsteres", gender: "f", blurb: "mafias, atracos y policías al borde" },
  { key: "MUSICAL", label: "Musical", slug: "musicales", noun: "musicales", gender: "m", blurb: "canciones, coreografías y grandes números" },
];
export const GENRE_BY_KEY = Object.fromEntries(GENRES.map((g) => [g.key, g])) as Record<GenreKey, GenreDef>;
export const GENRE_BY_SLUG = Object.fromEntries(GENRES.map((g) => [g.slug, g])) as Record<string, GenreDef>;

type CountryDef = { code: string; name: string; f: string; m: string };
export const COUNTRIES: CountryDef[] = [
  { code: "ES", name: "España", f: "españolas", m: "españoles" },
  { code: "US", name: "Estados Unidos", f: "estadounidenses", m: "estadounidenses" },
  { code: "GB", name: "Reino Unido", f: "británicas", m: "británicos" },
  { code: "FR", name: "Francia", f: "francesas", m: "franceses" },
  { code: "IT", name: "Italia", f: "italianas", m: "italianos" },
  { code: "JP", name: "Japón", f: "japonesas", m: "japoneses" },
  { code: "KR", name: "Corea del Sur", f: "coreanas", m: "coreanos" },
  { code: "MX", name: "México", f: "mexicanas", m: "mexicanos" },
  { code: "DE", name: "Alemania", f: "alemanas", m: "alemanes" },
  { code: "SE", name: "Suecia", f: "suecas", m: "suecos" },
  { code: "AR", name: "Argentina", f: "argentinas", m: "argentinos" },
  { code: "HK", name: "Hong Kong", f: "de Hong Kong", m: "de Hong Kong" },
  { code: "SU", name: "Unión Soviética", f: "soviéticas", m: "soviéticos" },
];
export const COUNTRY_BY_CODE = Object.fromEntries(COUNTRIES.map((c) => [c.code, c])) as Record<string, CountryDef>;
const EXTRA_COUNTRY_NAMES: Record<string, string> = {
  AU: "Australia", NZ: "Nueva Zelanda", CN: "China", TW: "Taiwán", ID: "Indonesia", CA: "Canadá", BR: "Brasil", DK: "Dinamarca",
  NO: "Noruega", PL: "Polonia", NL: "Países Bajos", AT: "Austria", CH: "Suiza", CU: "Cuba", CO: "Colombia", CL: "Chile",
  PE: "Perú", IR: "Irán", IN: "India", ZA: "Sudáfrica", MK: "Macedonia del Norte", UA: "Ucrania", GR: "Grecia", VE: "Venezuela", EC: "Ecuador", UY: "Uruguay", PT: "Portugal", BE: "Bélgica", IE: "Irlanda", ZZ: "Desconocido",
};
export const countryName = (code: string) => COUNTRY_BY_CODE[code]?.name ?? EXTRA_COUNTRY_NAMES[code] ?? code;

/** Temas que generan páginas propias. La clave es la etiqueta del catálogo. */
export const THEMES: Record<string, { title: string; slug: string; angle: string }> = {
  "basada-en-hechos-reales": { title: "películas basadas en hechos reales", slug: "basadas-en-hechos-reales", angle: "historias que ocurrieron de verdad" },
  "viajes-en-el-tiempo": { title: "películas de viajes en el tiempo", slug: "viajes-en-el-tiempo", angle: "bucles, paradojas y saltos temporales" },
  espacio: { title: "películas sobre el espacio", slug: "espacio", angle: "naves, estaciones orbitales y planetas lejanos" },
  "robots-e-ia": { title: "películas de robots e inteligencia artificial", slug: "robots-e-inteligencia-artificial", angle: "máquinas que piensan, sienten o se rebelan" },
  zombis: { title: "películas de zombis", slug: "zombis", angle: "muertos que caminan y supervivientes al límite" },
  atracos: { title: "películas de atracos", slug: "atracos", angle: "golpes perfectos que casi nunca salen como se planearon" },
  venganza: { title: "películas de venganza", slug: "venganza", angle: "personajes que no olvidan ni perdonan" },
  "segunda-guerra-mundial": { title: "películas sobre la Segunda Guerra Mundial", slug: "segunda-guerra-mundial", angle: "el conflicto que marcó el siglo XX desde todos sus frentes" },
  navidad: { title: "películas de Navidad", slug: "navidad", angle: "títulos para ver en las fiestas, de los clásicos a los inesperados" },
  "para-ver-en-familia": { title: "películas para ver en familia", slug: "para-ver-en-familia", angle: "títulos que funcionan igual de bien con niños que con adultos" },
  "giro-final": { title: "películas con giro final", slug: "con-giro-final", angle: "finales que obligan a ver la película de nuevo" },
  "blanco-y-negro": { title: "películas en blanco y negro", slug: "en-blanco-y-negro", angle: "clásicos que demuestran que el color no es imprescindible" },
  "cine-mudo": { title: "películas del cine mudo", slug: "cine-mudo", angle: "la época en la que las imágenes lo contaban todo" },
  "asesinos-en-serie": { title: "películas de asesinos en serie", slug: "asesinos-en-serie", angle: "investigaciones que se adentran en las mentes más oscuras" },
  "amor-imposible": { title: "películas de amores imposibles", slug: "amores-imposibles", angle: "historias de amor que el destino se empeña en impedir" },
  aliens: { title: "películas de extraterrestres", slug: "extraterrestres", angle: "visitantes de otros mundos, amistosos o letales" },
  mafia: { title: "películas de mafia", slug: "mafia", angle: "familias, lealtades y traiciones del crimen organizado" },
  supervivencia: { title: "películas de supervivencia", slug: "supervivencia", angle: "personajes que se aferran a la vida contra todo pronóstico" },
  "ganadora-del-oscar": { title: "películas ganadoras del Óscar a la mejor película", slug: "ganadoras-del-oscar-a-mejor-pelicula", angle: "las favoritas de la Academia de Hollywood" },
  distopia: { title: "películas distópicas", slug: "distopicas", angle: "futuros oscuros que sirven de advertencia" },
  musica: { title: "películas sobre música", slug: "sobre-musica", angle: "músicos, canciones y escenarios" },
  deporte: { title: "películas de deportes", slug: "deportes", angle: "competición, sacrificio y superación" },
  vietnam: { title: "películas sobre la guerra de Vietnam", slug: "guerra-de-vietnam", angle: "el conflicto que cambió a una generación" },
  "guerra-civil-espanola": { title: "películas sobre la Guerra Civil española", slug: "guerra-civil-espanola", angle: "la guerra y sus heridas contadas por el cine" },
  "casas-encantadas": { title: "películas de casas encantadas", slug: "casas-encantadas", angle: "hogares donde algo no quiere irse" },
  magia: { title: "películas de magia y hechicería", slug: "magia", angle: "hechizos, varitas y mundos encantados" },
  superheroes: { title: "películas de superhéroes", slug: "superheroes", angle: "héroes enmascarados más allá del cómic" },
  "artes-marciales": { title: "películas de artes marciales", slug: "artes-marciales", angle: "coreografías imposibles y combates legendarios" },
  "spaghetti-western": { title: "spaghetti westerns", slug: "spaghetti-western", angle: "el oeste visto desde Europa" },
  "cine-negro": { title: "películas de cine negro", slug: "cine-negro", angle: "detectives, sombras y mujeres fatales" },
  amistad: { title: "películas sobre la amistad", slug: "sobre-la-amistad", angle: "vínculos que lo resisten todo" },
};

export function decadeLabel(d: number) {
  return d >= 2000 ? `de los ${d}` : `de los años ${String(d).slice(2)}`;
}

export function genreNounForCountry(g: GenreDef, c: CountryDef) {
  return `${g.noun} ${g.gender === "f" ? c.f : c.m}`;
}

export const SOURCE_LABEL: Record<string, string> = {
  google: "Google", bing: "Bing", social: "Redes sociales", direct: "Directo", other: "Otros sitios",
};

export const CATEGORY_LABEL: Record<string, string> = {
  ADSENSE: "Google AdSense", AFFILIATE: "Afiliación", SPONSORSHIP: "Patrocinios", OTHER_INCOME: "Otros ingresos",
  HOSTING: "Hosting", DOMAIN: "Dominio", CONTENT: "Contenido / redacción", MARKETING: "Marketing", OTHER_EXPENSE: "Otros gastos",
};
export const INCOME_CATEGORIES = ["ADSENSE", "AFFILIATE", "SPONSORSHIP", "OTHER_INCOME"] as const;
export const EXPENSE_CATEGORIES = ["HOSTING", "DOMAIN", "CONTENT", "MARKETING", "OTHER_EXPENSE"] as const;

export const PAGE_STATUS_LABEL: Record<string, string> = {
  QUEUED: "En cola", BUILDING: "Construyendo", CHECKING: "Comprobando", REVIEWING: "Revisando",
  REVIEW: "Pendiente de tu aprobación", PUBLISHED: "Publicada", REJECTED: "Rechazada", UNPUBLISHED: "Despublicada",
};
export const PAGE_KIND_LABEL: Record<string, string> = {
  GENRE: "Género", GENRE_DECADE: "Género × década", GENRE_COUNTRY: "Género × país", DECADE: "Década",
  COUNTRY: "País", THEME: "Temática", DIRECTOR: "Director/a", SIMILAR: "Parecidas a", GENRE_PAIR: "Mezcla de géneros", YEAR: "Año",
};

/** Nombre corto de cada género para combinarlos: «películas de terror y ciencia ficción». */
export const GENRE_SHORT: Partial<Record<GenreKey, string>> = {
  ACTION: "acción", COMEDY: "comedia", HORROR: "terror", THRILLER: "suspense", SCIFI: "ciencia ficción", DRAMA: "drama",
  ROMANCE: "romance", FANTASY: "fantasía", ADVENTURE: "aventuras", MYSTERY: "misterio", PSYCH_THRILLER: "thriller psicológico",
  ANIMATION: "animación", HISTORICAL: "historia", WAR: "guerra", WESTERN: "western", CRIME: "crimen", MUSICAL: "musical",
};

/** Combinaciones con nombre propio en español. Clave: los dos géneros en el orden de GENRES. */
export const GENRE_PAIR_NAMES: Record<string, { noun: string; gender: "f" | "m" }> = {
  "ACTION+COMEDY": { noun: "comedias de acción", gender: "f" },
  "COMEDY+HORROR": { noun: "comedias de terror", gender: "f" },
  "COMEDY+DRAMA": { noun: "comedias dramáticas", gender: "f" },
  "COMEDY+ROMANCE": { noun: "comedias románticas", gender: "f" },
  "COMEDY+CRIME": { noun: "comedias policíacas", gender: "f" },
  "HORROR+SCIFI": { noun: "películas de terror y ciencia ficción", gender: "f" },
  "DRAMA+ROMANCE": { noun: "dramas románticos", gender: "m" },
  "DRAMA+HISTORICAL": { noun: "dramas históricos", gender: "m" },
  "DRAMA+WAR": { noun: "dramas bélicos", gender: "m" },
  "ROMANCE+MUSICAL": { noun: "musicales románticos", gender: "m" },
  "ANIMATION+FAMILY": { noun: "películas de animación para toda la familia", gender: "f" },
  "DRAMA+CRIME": { noun: "dramas criminales", gender: "m" },
};
