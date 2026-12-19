"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertPermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { slugify } from "@/lib/format";
import { GENRES } from "@/lib/labels";

export type ActionState = { ok?: string; error?: string } | undefined;

const schema = z.object({
  title: z.string().trim().min(1, "Falta el título").max(180),
  originalTitle: z.string().trim().max(180).optional().default(""),
  year: z.coerce.number().int().min(1888).max(new Date().getFullYear() + 1),
  directors: z.string().trim().min(2, "Falta la dirección").max(180),
  countries: z.string().trim().regex(/^[A-Za-z]{2}(\s*,\s*[A-Za-z]{2})*$/, "Países: códigos de 2 letras separados por comas (ES, US…)"),
  tags: z.string().trim().max(300).optional().default(""),
  editorialScore: z.coerce.number().int().min(0).max(100),
  synopsis: z.string().trim().min(80, "La sinopsis debe tener al menos 80 caracteres (escrita por ti, sin copiar de otras webs)").max(800),
});

export async function addMovie(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await assertPermission("catalog:write");
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const genres = fd.getAll("genres").map(String).filter((g) => GENRES.some((x) => x.key === g));
  if (!genres.length) return { error: "Elige al menos un género." };
  const d = parsed.data;
  const slug = slugify(`${d.title}-${d.year}`);
  if (await db.movie.findUnique({ where: { slug } })) return { error: "Esa película ya está en el catálogo." };
  const movie = await db.movie.create({
    data: {
      slug, title: d.title, originalTitle: d.originalTitle || d.title, year: d.year, directors: d.directors,
      countries: d.countries.toUpperCase().replace(/\s/g, ""), genres, editorialScore: d.editorialScore, synopsis: d.synopsis,
      tags: d.tags ? d.tags.split(",").map((t) => slugify(t)).filter(Boolean) : [],
    },
  });
  await audit(user.id, "movie.create", "movie", movie.id, movie.title);
  revalidatePath("/panel/catalogo");
  return { ok: `«${movie.title}» añadida. La fábrica la tendrá en cuenta en la próxima ejecución.` };
}

export async function deleteMovie(fd: FormData) {
  const user = await assertPermission("catalog:write");
  const id = String(fd.get("id"));
  const m = await db.movie.delete({ where: { id } });
  await audit(user.id, "movie.delete", "movie", id, m.title);
  revalidatePath("/", "layout");
}
