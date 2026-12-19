import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { runFactory } from "@/lib/factory";

// Endpoint para la tarea programada (cron) de Hostinger: GET /api/factory/run?token=FACTORY_CRON_TOKEN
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
    const run = await runFactory("CRON");
    revalidatePath("/", "layout");
    return Response.json({ ok: true, created: run.created, published: run.published, rejected: run.rejected, log: run.log });
  } catch (e) {
    return Response.json({ ok: false, error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
