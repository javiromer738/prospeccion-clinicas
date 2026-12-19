"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertPermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { clearDemoData, loadDemoData } from "@/lib/demo";
import { encrypt } from "@/lib/secret";
import { getSetting, setSetting } from "@/lib/settings";
import { testTmdbKey, TmdbAuthError } from "@/lib/tmdb";

export type ActionState = { ok?: string; error?: string } | undefined;

const siteSchema = z.object({ name: z.string().trim().min(2).max(40), tagline: z.string().trim().max(120) });
const legalSchema = z.object({ owner: z.string().trim().max(120), taxId: z.string().trim().max(30), email: z.string().trim().max(120), address: z.string().trim().max(200) });
const adsSchema = z.object({
  adsenseClient: z.string().trim().regex(/^(ca-pub-\d{10,20})?$/, "El ID de editor tiene el formato ca-pub-1234567890123456"),
  adsenseSlot: z.string().trim().regex(/^\d*$/, "El ID de bloque es numérico"),
});

export async function saveSettings(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await assertPermission("settings:write");
  const section = String(fd.get("section"));
  const data = Object.fromEntries(fd);
  if (section === "site") {
    const p = siteSchema.safeParse(data);
    if (!p.success) return { error: "Nombre entre 2 y 40 caracteres." };
    await setSetting("site", p.data);
  } else if (section === "legal") {
    const p = legalSchema.safeParse(data);
    if (!p.success) return { error: "Revisa los datos legales." };
    await setSetting("legal", p.data);
  } else if (section === "ads") {
    const p = adsSchema.safeParse(data);
    if (!p.success) return { error: p.error.issues[0].message };
    await setSetting("ads", p.data);
  } else if (section === "alerts") {
    const n = Number(fd.get("noTrafficDays"));
    if (!Number.isInteger(n) || n < 1 || n > 60) return { error: "Días entre 1 y 60." };
    await setSetting("alerts", { ...(await getSetting("alerts")), noTrafficDays: n });
  } else return { error: "Sección desconocida" };
  await audit(user.id, `settings.${section}`, "setting", section);
  revalidatePath("/", "layout");
  return { ok: "Guardado." };
}

const userSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  role: z.enum(["ADMIN", "EDITOR", "ANALYST"]),
  password: z.string().min(10, "La contraseña debe tener al menos 10 caracteres"),
});

export async function createUser(_: ActionState, fd: FormData): Promise<ActionState> {
  const admin = await assertPermission("users:manage");
  const p = userSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  if (await db.user.findUnique({ where: { email: p.data.email } })) return { error: "Ya existe un usuario con ese correo." };
  const u = await db.user.create({ data: { name: p.data.name, email: p.data.email, role: p.data.role, passwordHash: await bcrypt.hash(p.data.password, 12) } });
  await audit(admin.id, "user.create", "user", u.id, `${u.email} (${u.role})`);
  revalidatePath("/panel/configuracion");
  return { ok: `Usuario ${u.email} creado.` };
}

export async function updateUser(fd: FormData) {
  const admin = await assertPermission("users:manage");
  const id = String(fd.get("id"));
  const op = String(fd.get("op"));
  if (id === admin.id && op !== "role") throw new Error("No puedes desactivarte a ti mismo.");
  if (op === "toggle") {
    const u = await db.user.findUniqueOrThrow({ where: { id } });
    await db.user.update({ where: { id }, data: { active: !u.active } });
    if (u.active) await db.session.deleteMany({ where: { userId: id } });
  } else if (op === "role") {
    const role = z.enum(["ADMIN", "EDITOR", "ANALYST"]).parse(fd.get("role"));
    if (id === admin.id && role !== "ADMIN") throw new Error("No puedes quitarte el rol de administrador.");
    await db.user.update({ where: { id }, data: { role } });
  }
  await audit(admin.id, `user.${op}`, "user", id);
  revalidatePath("/panel/configuracion");
}

export async function demoData(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await assertPermission("demo:manage");
  if (fd.get("op") === "load") {
    const r = await loadDemoData(db);
    if (r.error) return { error: r.error };
    await audit(user.id, "demo.load", "demo");
    revalidatePath("/", "layout");
    return { ok: `Cargadas ${r.views.toLocaleString("es-ES")} visitas DEMO en ${r.pages} páginas, más ingresos y gastos DEMO.` };
  }
  const r = await clearDemoData(db);
  await audit(user.id, "demo.clear", "demo");
  revalidatePath("/", "layout");
  return { ok: `Borrados ${r.views} registros de visitas y ${r.transactions} movimientos DEMO. Ya solo ves datos reales.` };
}

export async function saveTmdbKey(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await assertPermission("settings:write");
  const key = String(fd.get("tmdbKey") ?? "").trim();
  if (key.length < 20 || key.length > 600 || /\s/.test(key)) return { error: "Eso no parece una clave de TMDB. Copia la «Clave de la API» o el «Token de acceso de lectura» completos." };
  try {
    await testTmdbKey(key);
  } catch (e) {
    if (e instanceof TmdbAuthError) return { error: e.message };
    return { error: "No se pudo conectar con TMDB ahora mismo. Inténtalo de nuevo en unos minutos." };
  }
  await setSetting("tmdb", { keyEnc: encrypt(key), hint: key.slice(-4) });
  await audit(user.id, "settings.tmdb", "setting", "tmdb", "clave guardada");
  revalidatePath("/", "layout");
  return { ok: "Clave válida y guardada. La fábrica irá añadiendo portadas en cada paso (unas 5 por minuto)." };
}

export async function removeTmdbKey(): Promise<ActionState> {
  const user = await assertPermission("settings:write");
  await setSetting("tmdb", { keyEnc: "", hint: "" });
  await audit(user.id, "settings.tmdb", "setting", "tmdb", "clave eliminada");
  revalidatePath("/", "layout");
  return { ok: "Clave eliminada. Las portadas ya encontradas se siguen mostrando; no se buscarán más." };
}
