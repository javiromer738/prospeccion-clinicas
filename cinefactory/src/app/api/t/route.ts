import { db } from "@/lib/db";

// Contador de visitas propio: sin cookies, sin IP, sin identificadores. Solo ruta, fuente y país aproximado.
const BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|headless|lighthouse|preview|python|curl|wget|axios|node-fetch/i;
const SOCIAL = /(facebook|instagram|t\.co|twitter|x\.com|reddit|pinterest|tiktok|youtube|linkedin|whatsapp|telegram)\./i;

function classify(referrer: string, host: string) {
  if (!referrer) return "direct";
  let h = "";
  try { h = new URL(referrer).hostname; } catch { return "other"; }
  if (h === host) return "internal";
  if (/(^|\.)google\./i.test(h)) return "google";
  if (/(^|\.)bing\.com$/i.test(h)) return "bing";
  if (SOCIAL.test(h + ".")) return "social";
  return "other";
}

export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return new Response(null, { status: 204 });
  let body: { p?: unknown; r?: unknown };
  try { body = await req.json(); } catch { return new Response(null, { status: 400 }); }
  const path = typeof body.p === "string" ? body.p.split("?")[0].slice(0, 190) : "";
  if (!path.startsWith("/") || path.startsWith("/panel") || path.startsWith("/api")) return new Response(null, { status: 204 });
  const host = new URL(req.url).hostname;
  const source = classify(typeof body.r === "string" ? body.r : "", host);
  const geo = req.headers.get("cf-ipcountry") ?? req.headers.get("x-vercel-ip-country") ?? req.headers.get("x-country-code");
  const lang = req.headers.get("accept-language")?.match(/^[a-z]{2}-([A-Z]{2})/)?.[1];
  const country = (geo && /^[A-Z]{2}$/.test(geo) ? geo : lang ?? "ZZ").slice(0, 2);
  const slug = path.slice(1);
  const page = slug && !slug.includes("/") ? await db.page.findUnique({ where: { slug }, select: { id: true } }) : null;
  const date = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");

  await db.pageViewDaily.upsert({
    where: { date_path_source_country_isDemo: { date, path, source, country, isDemo: false } },
    create: { date, path, source, country, pageId: page?.id ?? null, views: 1 },
    update: { views: { increment: 1 } },
  });
  return new Response(null, { status: 204 });
}
