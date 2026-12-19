import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

// Cifra secretos guardados en la base de datos (p. ej. la clave de TMDB) con AES-256-GCM.
// La clave de cifrado se deriva de FACTORY_CRON_TOKEN, que solo existe en el servidor.
function key() {
  const base = process.env.FACTORY_CRON_TOKEN;
  if (!base) throw new Error("Falta FACTORY_CRON_TOKEN para cifrar secretos");
  return createHash("sha256").update(`secretos:${base}`).digest();
}

export function encrypt(plain: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString("base64")).join(".");
}

export function decrypt(blob: string): string | null {
  try {
    const [iv, tag, data] = blob.split(".").map((p) => Buffer.from(p, "base64"));
    const d = createDecipheriv("aes-256-gcm", key(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(data), d.final()]).toString("utf8");
  } catch {
    return null; // cambió el token o el dato está dañado: hay que volver a introducir la clave
  }
}
