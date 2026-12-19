import { getCurrentUser } from "@/lib/auth";
import { getLiveFactory } from "@/lib/factory";

export const dynamic = "force-dynamic";

/** Estado en directo de la fábrica para el panel (requiere sesión). */
export async function GET() {
  if (!(await getCurrentUser())) return Response.json({ error: "No autorizado" }, { status: 401 });
  return Response.json(await getLiveFactory(), { headers: { "Cache-Control": "no-store" } });
}
