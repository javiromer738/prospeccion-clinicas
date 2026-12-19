import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { factoryTick } from "@/lib/factory";

// Endpoint para la tarea programada (cron) de Hostinger, cada minuto: avanza la fábrica un paso.
// GET /api/factory/run con cabecera Authorization: Bearer FACTORY_CRON_TOKEN (o ?token=)
export const dynamic = "force-dynamic";

function validToken(given: string | null) {
  const expected = process.env.FACTORY_CRON_TOKEN;
  if (!expected || expected.length < 12 || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token") ?? req.headers.get("authorization")?.replace(/^Bearer /, "") ?? null;
  if (!validToken(token)) return Response.json({ error: "No autorizado" }, { status: 401 });
  try {
    const { done } = await factoryTick("CRON");
    if (done.some((d) => d.startsWith("✔"))) revalidatePath("/", "layout");
    return Response.json({ ok: true, done });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
