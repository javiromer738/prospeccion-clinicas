import Link from "next/link";
import { ConfirmButton } from "@/components/buttons";
import { Card, Empty, PageHeader, StatusBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { date, num } from "@/lib/format";
import { PAGE_KIND_LABEL, PAGE_STATUS_LABEL } from "@/lib/labels";
import { can } from "@/lib/permissions";
import { deletePage, setPageStatus } from "./actions";

export const metadata = { title: "Páginas" };
const PER_PAGE = 50;

export default async function PagesList({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const status = sp.estado && sp.estado in PAGE_STATUS_LABEL ? sp.estado : undefined;
  const q = sp.q?.trim();
  const pageNum = Math.max(1, Number(sp.p) || 1);
  const where = { ...(status ? { status: status as "PUBLISHED" } : {}), ...(q ? { h1: { contains: q } } : {}) };
  const [pages, total, counts, views] = await Promise.all([
    db.page.findMany({ where, orderBy: { createdAt: "desc" }, skip: (pageNum - 1) * PER_PAGE, take: PER_PAGE, include: { _count: { select: { items: true } } } }),
    db.page.count({ where }),
    db.page.groupBy({ by: ["status"], _count: true }),
    db.pageViewDaily.groupBy({ by: ["pageId"], _sum: { views: true }, where: { pageId: { not: null } } }),
  ]);
  const editable = can(user.role, "pages:write");
  const viewsOf = (id: string) => views.find((v) => v.pageId === id)?._sum.views ?? 0;
  const qs = (o: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ estado: status, q, ...o }).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <>
      <PageHeader eyebrow="Contenido" title="Páginas" subtitle="Todas las páginas que ha creado la fábrica. Solo las publicadas son visibles en la web y aparecen en el sitemap." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Link href="/panel/paginas" className={`btn btn-sm ${!status ? "btn-gold" : "btn-ghost"}`}>Todas ({counts.reduce((s, c) => s + c._count, 0)})</Link>
        {Object.entries(PAGE_STATUS_LABEL).map(([k, l]) => (
          <Link key={k} href={qs({ estado: k, p: undefined })} className={`btn btn-sm ${status === k ? "btn-gold" : "btn-ghost"}`}>
            {l} ({counts.find((c) => c.status === k)?._count ?? 0})
          </Link>
        ))}
        <form className="ml-auto flex gap-2">
          {status && <input type="hidden" name="estado" value={status} />}
          <input name="q" defaultValue={q} placeholder="Buscar por título…" className="input !w-56 !py-1.5" />
          <button className="btn btn-ghost btn-sm">Buscar</button>
        </form>
      </div>
      <Card>
        {pages.length ? (
          <div className="-mx-5 -my-5 overflow-x-auto">
            <table className="table">
              <thead><tr><th>Página</th><th>Tipo</th><th>Estado</th><th className="num">Calidad</th><th className="num">Palabras</th><th className="num">Visitas</th><th>Creada</th><th /></tr></thead>
              <tbody>
                {pages.map((p) => (
                  <tr key={p.id}>
                    <td className="max-w-[380px]">
                      <details>
                        <summary className="cursor-pointer font-medium">{p.h1}</summary>
                        <p className="mt-1 font-mono text-[11px] text-ink-3">/{p.slug} · {p._count.items} películas</p>
                        {p.rejectReason && <p className="mt-1 text-xs text-[#ff9b9b]">{p.rejectReason}</p>}
                        <p className="mt-2 whitespace-pre-line text-xs text-ink-2">{p.intro}</p>
                      </details>
                    </td>
                    <td className="text-ink-2">{PAGE_KIND_LABEL[p.kind]}</td>
                    <td><StatusBadge status={p.status} /></td>
                    <td className="num">{p.qualityScore}</td>
                    <td className="num">{num(p.wordCount)}</td>
                    <td className="num">{num(viewsOf(p.id))}</td>
                    <td className="whitespace-nowrap text-ink-2">{date(p.createdAt)}</td>
                    <td>
                      <div className="flex justify-end gap-1.5">
                        {p.status === "PUBLISHED" && <a href={`/${p.slug}`} target="_blank" className="btn btn-ghost btn-sm">Ver</a>}
                        {editable && p.status !== "PUBLISHED" && (
                          <form action={setPageStatus}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="PUBLISHED" /><button className="btn btn-gold btn-sm">Publicar</button></form>
                        )}
                        {editable && p.status === "PUBLISHED" && (
                          <form action={setPageStatus}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="UNPUBLISHED" /><button className="btn btn-ghost btn-sm">Despublicar</button></form>
                        )}
                        {editable && p.status === "REVIEW" && (
                          <form action={setPageStatus}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value="REJECTED" /><button className="btn btn-ghost btn-sm">Rechazar</button></form>
                        )}
                        {editable && (
                          <form action={deletePage}><input type="hidden" name="id" value={p.id} /><ConfirmButton message={`¿Borrar definitivamente «${p.h1}»? La fábrica podrá volver a generarla.`}>Borrar</ConfirmButton></form>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No hay páginas con este filtro">{!total && <>Ve a <Link href="/panel/fabrica" className="text-gold underline">Fábrica</Link> y pulsa «Ejecutar ahora».</>}</Empty>
        )}
      </Card>
      {total > PER_PAGE && (
        <div className="mt-4 flex items-center justify-center gap-3 text-sm">
          {pageNum > 1 && <Link className="btn btn-ghost btn-sm" href={qs({ p: String(pageNum - 1) })}>← Anterior</Link>}
          <span className="text-ink-3">Página {pageNum} de {Math.ceil(total / PER_PAGE)}</span>
          {pageNum * PER_PAGE < total && <Link className="btn btn-ghost btn-sm" href={qs({ p: String(pageNum + 1) })}>Siguiente →</Link>}
        </div>
      )}
    </>
  );
}
