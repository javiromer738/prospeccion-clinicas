import "server-only";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("Falta la variable de entorno DATABASE_URL");
  // En Hostinger, "localhost" puede resolver a IPv6 (::1) y el usuario de MySQL solo tiene permiso por IPv4.
  const url = raw.replace("@localhost:", "@127.0.0.1:").replace(/@localhost\//, "@127.0.0.1:3306/");
  return new PrismaClient({ adapter: new PrismaMariaDb(url) });
}

export const db = globalForPrisma.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
