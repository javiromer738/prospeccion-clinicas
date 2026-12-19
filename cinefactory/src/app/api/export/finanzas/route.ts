import PDFDocument from "pdfkit";
import { getCurrentUser } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { db } from "@/lib/db";
import { toNum } from "@/lib/format";
import { CATEGORY_LABEL } from "@/lib/labels";
import { getMoney } from "@/lib/metrics";
import { endExclusive, parseRange } from "@/lib/range";
import { getSetting } from "@/lib/settings";

const eur = (v: number) => new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(v);

export async function GET(req: Request) {
  if (!(await getCurrentUser())) return new Response("No autorizado", { status: 401 });
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const range = parseRange({ range: "custom", ...sp });
  const txs = await db.transaction.findMany({ where: { date: { gte: range.from, lt: endExclusive(range) } }, orderBy: { date: "asc" } });
  const name = `finanzas_${sp.from}_${sp.to}`;

  if (sp.format !== "pdf") {
    const csv = toCsv([
      ["fecha", "tipo", "categoria", "concepto", "importe_eur", "demo"],
      ...txs.map((t) => [t.date.toISOString().slice(0, 10), t.type === "INCOME" ? "ingreso" : "gasto", CATEGORY_LABEL[t.category], t.description, toNum(t.amount).toFixed(2).replace(".", ","), t.isDemo ? "DEMO" : ""]),
    ]);
    return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}.csv"` } });
  }

  const [m, site] = await Promise.all([getMoney(range), getSetting("site")]);
  const doc = new PDFDocument({ size: "A4", margin: 50 });
  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((res) => doc.on("end", () => res(Buffer.concat(chunks))));

  doc.fontSize(20).text(`${site.name} — Informe financiero`);
  doc.moveDown(0.3).fontSize(10).fillColor("#666").text(`Periodo: ${sp.from} a ${sp.to} · Generado el ${new Date().toLocaleString("es-ES")}`);
  if (txs.some((t) => t.isDemo)) doc.moveDown(0.3).fillColor("#7c3aed").text("Atención: este informe incluye movimientos DEMO (simulados).");
  doc.moveDown().fillColor("#000").fontSize(12);
  [["Ingresos", m.income], ["Gastos", m.expense], ["Beneficio neto", m.profit]].forEach(([l, v]) => doc.text(`${l}: ${eur(v as number)}`));
  doc.moveDown().fontSize(13).text("Por categoría");
  doc.fontSize(10);
  m.byCategory.forEach((c) => doc.text(`${c.type === "INCOME" ? "Ingreso" : "Gasto"} · ${CATEGORY_LABEL[c.category]}: ${eur(c.amount)}`));
  doc.moveDown().fontSize(13).text("Por mes");
  doc.fontSize(10);
  m.series.forEach((s) => doc.text(`${s.bucket}: ingresos ${eur(s.income)} · gastos ${eur(s.expense)} · beneficio ${eur(s.profit)}`));
  doc.moveDown().fontSize(13).text("Movimientos");
  doc.fontSize(9);
  txs.forEach((t) => doc.text(`${t.date.toISOString().slice(0, 10)}  ${t.type === "INCOME" ? "+" : "-"}${eur(toNum(t.amount))}  ${CATEGORY_LABEL[t.category]}  ${t.description}${t.isDemo ? " [DEMO]" : ""}`));
  if (!txs.length) doc.text("No hay movimientos registrados en este periodo.");
  doc.end();
  const pdf = await done;
  return new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${name}.pdf"` } });
}
