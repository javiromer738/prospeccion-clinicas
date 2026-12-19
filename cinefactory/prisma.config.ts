import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Igual que en src/lib/db.ts: forzar IPv4 en Hostinger
    url: env("DATABASE_URL").replace("@localhost:", "@127.0.0.1:"),
  },
});
