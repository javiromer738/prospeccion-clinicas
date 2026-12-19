import "dotenv/config";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../src/generated/prisma/client";
import { syncCatalog } from "../src/lib/catalog";
import { loadDemoData } from "../src/lib/demo";

const db = new PrismaClient({ adapter: new PrismaMariaDb(process.env.DATABASE_URL!) });

async function main() {
  const email = (process.env.ADMIN_EMAIL ?? "admin@panel.local").toLowerCase();
  if (!(await db.user.findUnique({ where: { email } }))) {
    const password = process.env.ADMIN_PASSWORD ?? randomBytes(12).toString("base64url");
    await db.user.create({ data: { email, name: "Administración", role: "ADMIN", passwordHash: await bcrypt.hash(password, 12) } });
    console.log(`✔ Administrador creado: ${email}`);
    if (!process.env.ADMIN_PASSWORD) console.log(`  Contraseña generada (guárdala, no se volverá a mostrar): ${password}`);
  } else console.log(`✔ El administrador ${email} ya existe.`);

  const c = await syncCatalog(db);
  console.log(`✔ Catálogo: ${c.total} películas (${c.created} nuevas).`);

  if (process.argv.includes("--demo")) {
    const r = await loadDemoData(db);
    console.log(r.error ? `✗ ${r.error}` : `✔ DEMO: ${r.views} visitas simuladas en ${r.pages} páginas.`);
  }
}

main().finally(() => db.$disconnect());
