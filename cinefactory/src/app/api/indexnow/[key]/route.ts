// Sirve el archivo de verificación de IndexNow en /<INDEXNOW_KEY>.txt (ver rewrites en next.config.ts).
export async function GET(_: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const expected = process.env.INDEXNOW_KEY;
  if (!expected || key !== expected) return new Response("Not found", { status: 404 });
  return new Response(expected, { headers: { "Content-Type": "text/plain" } });
}
