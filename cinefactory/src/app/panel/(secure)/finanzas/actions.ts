"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertPermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/labels";

export type ActionState = { ok?: string; error?: string } | undefined;

const schema = z.object({
  type: z.enum(["INCOME", "EXPENSE"]),
  category: z.enum([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES]),
  amount: z.coerce.number().positive("El importe debe ser mayor que 0").max(10_000_000),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida"),
  description: z.string().trim().max(300).optional().default(""),
});

export async function addTransaction(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await assertPermission("finance:write");
  const parsed = schema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const isIncomeCat = (INCOME_CATEGORIES as readonly string[]).includes(d.category);
  if ((d.type === "INCOME") !== isIncomeCat) return { error: "La categoría no corresponde al tipo de movimiento." };
  const tx = await db.transaction.create({ data: { ...d, date: new Date(d.date + "T00:00:00Z"), createdById: user.id } });
  await audit(user.id, "tx.create", "transaction", tx.id, `${d.type} ${d.amount}`);
  revalidatePath("/panel", "layout");
  return { ok: "Movimiento registrado." };
}

export async function deleteTransaction(fd: FormData) {
  const user = await assertPermission("finance:write");
  const id = String(fd.get("id"));
  await db.transaction.delete({ where: { id } });
  await audit(user.id, "tx.delete", "transaction", id);
  revalidatePath("/panel", "layout");
}
