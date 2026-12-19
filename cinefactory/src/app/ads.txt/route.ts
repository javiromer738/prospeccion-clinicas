import { getSetting } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const ads = await getSetting("ads");
  if (!ads.adsenseClient) return new Response("# AdSense todavía no configurado\n", { headers: { "Content-Type": "text/plain" } });
  const pub = ads.adsenseClient.replace("ca-", "");
  return new Response(`google.com, ${pub}, DIRECT, f08c47fec0942fa0\n`, { headers: { "Content-Type": "text/plain" } });
}
