"use server";

import { revalidatePath } from "next/cache";
import { assertPermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";

export async function setPageStatus(fd: FormData) {
  const user = await assertPermission("pages:write");
  const id = String(fd.get("id"));
  const status = String(fd.get("status")) as "PUBLISHED" | "REJECTED" | "UNPUBLISHED";
  if (!["PUBLISHED", "REJECTED", "UNPUBLISHED"].includes(status)) throw new Error("Estado no válido");
  const page = await db.page.findUniqueOrThrow({ where: { id } });
  await db.page.update({
    where: { id },
    data: { status, publishedAt: status === "PUBLISHED" ? (page.publishedAt ?? new Date()) : page.publishedAt, rejectReason: status === "REJECTED" ? "Rechazada manualmente" : page.rejectReason },
  });
  await audit(user.id, `page.${status.toLowerCase()}`, "page", id, page.slug);
  revalidatePath("/", "layout");
}

export async function deletePage(fd: FormData) {
  const user = await assertPermission("pages:write");
  const id = String(fd.get("id"));
  const page = await db.page.delete({ where: { id } });
  await audit(user.id, "page.delete", "page", id, page.slug);
  revalidatePath("/", "layout");
}
