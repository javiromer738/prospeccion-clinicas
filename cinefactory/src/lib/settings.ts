import "server-only";
import { db } from "./db";

export const DEFAULTS = {
  site: { name: "CineTop", tagline: "Las mejores películas de cada género, elegidas una a una" },
  factory: { enabled: true, pagesPerDay: 30, autoPublish: true, minItems: 6, maxItems: 15, minQuality: 60, maxOverlap: 0.8, pace: "spread" as "spread" | "asap" },
  legal: { owner: "", taxId: "", email: "", address: "" },
  ads: { adsenseClient: "", adsenseSlot: "" },
  alerts: { noTrafficDays: 3 },
  tmdb: { keyEnc: "", hint: "" },
};
type Key = keyof typeof DEFAULTS;

export async function getSetting<K extends Key>(key: K): Promise<(typeof DEFAULTS)[K]> {
  const row = await db.setting.findUnique({ where: { key } });
  return { ...DEFAULTS[key], ...((row?.value as object) ?? {}) } as (typeof DEFAULTS)[K];
}

export async function setSetting<K extends Key>(key: K, value: (typeof DEFAULTS)[K]) {
  await db.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
}
