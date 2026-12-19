import "server-only";

export const siteUrl = () => (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** IndexNow: protocolo abierto de Bing, Yandex, Seznam y Naver. Google NO lo usa (Google descubre por sitemap y enlaces). */
export async function pingIndexNow(urls: string[]) {
  const key = process.env.INDEXNOW_KEY;
  if (!key) return "IndexNow no configurado (opcional): las URLs se descubrirán por el sitemap.";
  const host = new URL(siteUrl()).host;
  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key, keyLocation: `${siteUrl()}/${key}.txt`, urlList: urls }),
    });
    return `IndexNow: ${urls.length} URL(s) enviadas (respuesta ${res.status}).`;
  } catch (e) {
    return `IndexNow falló: ${e instanceof Error ? e.message : e}`;
  }
}
