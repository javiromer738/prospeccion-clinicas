"use server";

import { timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth";
import { audit } from "@/lib/audit";

const schema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) });

// Limitador sencillo en memoria contra fuerza bruta (por IP). En varios servidores usar Redis.
const attempts = new Map<string, { n: number; until: number }>();

export async function login(_prev: { error?: string; email?: string } | undefined, formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const a = attempts.get(ip);
  if (a && a.n >= 5 && a.until > Date.now()) return { error: "Demasiados intentos. Espera 10 minutos.", email };

  const parsed = schema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "Introduce un correo y una contraseña válidos.", email };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  const ok = user?.active && (await bcrypt.compare(parsed.data.password, user.passwordHash));
  if (!user || !ok) {
    const cur = attempts.get(ip);
    attempts.set(ip, { n: (cur && cur.until > Date.now() ? cur.n : 0) + 1, until: Date.now() + 10 * 60_000 });
    return { error: "Correo o contraseña incorrectos.", email };
  }
  attempts.delete(ip);
  await createSession(user.id);
  await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  await audit(user.id, "login", "user", user.id);
  redirect("/panel");
}

export async function logout() {
  await destroySession();
  redirect("/panel/login");
}

const setupSchema = z.object({
  name: z.string().trim().min(2, "Escribe tu nombre").max(80),
  email: z.string().trim().toLowerCase().email("Correo no válido"),
  password: z.string().min(10, "La contraseña debe tener al menos 10 caracteres"),
});

/** Primer arranque: crea la cuenta de administración solo si todavía no existe ningún usuario. */
export async function createFirstAdmin(_prev: { error?: string } | undefined, formData: FormData) {
  // Código de instalación = FACTORY_CRON_TOKEN: impide que un desconocido cree la cuenta antes que el dueño.
  const expected = process.env.FACTORY_CRON_TOKEN;
  const code = String(formData.get("setupCode") ?? "");
  if (!expected || code.length !== expected.length || !timingSafeEqual(Buffer.from(code), Buffer.from(expected)))
    return { error: "Código de instalación incorrecto." };
  const parsed = setupSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const user = await db.$transaction(async (tx) => {
    if ((await tx.user.count()) > 0) return null;
    return tx.user.create({ data: { name: parsed.data.name, email: parsed.data.email, passwordHash: await bcrypt.hash(parsed.data.password, 12), role: "ADMIN" } });
  });
  if (!user) return { error: "La cuenta de administración ya existe. Inicia sesión." };
  await createSession(user.id);
  await audit(user.id, "setup.admin", "user", user.id);
  redirect("/panel");
}
