import "server-only";
import { db } from "./db";

/** Registra una acción. Nunca debe romper la acción que la llama. */
export async function audit(userId: string | null, action: string, entity: string, entityId?: string, details = "") {
  try {
    await db.auditLog.create({ data: { userId, action: action.slice(0, 190), entity: entity.slice(0, 190), entityId, details: details.slice(0, 190) } });
  } catch (e) {
    console.error("No se pudo guardar el registro de actividad:", e);
  }
}
