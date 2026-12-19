import type { Role } from "@/generated/prisma/enums";

export type Permission = "pages:write" | "factory:run" | "catalog:write" | "finance:write" | "settings:write" | "users:manage" | "demo:manage";

const MATRIX: Record<Role, Permission[]> = {
  ADMIN: ["pages:write", "factory:run", "catalog:write", "finance:write", "settings:write", "users:manage", "demo:manage"],
  EDITOR: ["pages:write", "factory:run", "catalog:write"],
  ANALYST: [],
};

export const can = (role: Role, p: Permission) => MATRIX[role].includes(p);

export const ROLE_LABEL: Record<Role, string> = { ADMIN: "Administración", EDITOR: "Editor/a", ANALYST: "Analista (solo lectura)" };
