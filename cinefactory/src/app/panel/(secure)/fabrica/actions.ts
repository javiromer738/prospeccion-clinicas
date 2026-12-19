"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertPermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { factoryTick } from "@/lib/factory";
import { DEFAULTS, getSetting, setSetting } from "@/lib/settings";

export type ActionState = { ok?: string; error?: string } | undefined;

export async function runNow(): Promise<ActionState> {
  const user = await assertPermission("factory:run");
  try {
    const { done } = await factoryTick("MANUAL", true);
    await audit(user.id, "factory.step", "factory", undefined, done.join(" | ").slice(0, 500));
    revalidatePath("/", "layout");
    return { ok: done.length ? done.join(" · ") : "No había nada que hacer: cola vacía y cupo de hoy completado." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Error desconocido" };
  }
}

const schema = z.object({
  pagesPerDay: z.coerce.number().int().min(1).max(100),
  minItems: z.coerce.number().int().min(3).max(20),
  maxItems: z.coerce.number().int().min(5).max(30),
  minQuality: z.coerce.number().int().min(0).max(100),
  maxOverlap: z.coerce.number().min(0.3).max(1),
  pace: z.enum(["spread", "asap"]),
});

export async function saveFactorySettings(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await assertPermission("settings:write");
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: "Revisa los valores: " + parsed.error.issues.map((i) => i.path.join(".")).join(", ") };
  if (parsed.data.minItems > parsed.data.maxItems) return { error: "El mínimo de películas no puede superar al máximo." };
  const cur = await getSetting("factory");
  await setSetting("factory", { ...DEFAULTS.factory, ...cur, ...parsed.data, enabled: fd.get("enabled") === "on", autoPublish: fd.get("autoPublish") === "on" });
  await audit(user.id, "settings.factory", "setting", "factory", JSON.stringify(parsed.data));
  revalidatePath("/panel/fabrica");
  return { ok: "Configuración de la fábrica guardada." };
}
