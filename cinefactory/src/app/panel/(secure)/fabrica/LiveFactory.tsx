"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, CheckCircle2, Clock, Eye, Factory, FileText, Hammer, Play, Rocket, Search, ShieldCheck, Timer, Trophy } from "lucide-react";
import { runNow } from "./actions";

type Card = { id: string; title: string; subtitle: string; status: string; since: string; slug?: string; views: number };
type Live = {
  status: "working" | "waiting" | "quota" | "paused" | "exhausted";
  nextSlot: string | null;
  kpis: { publishedToday: number; totalPublished: number; recordHour: number; pending: number; quota: number; createdToday: number; viewsToday: number; views30: number };
  topToday: { title: string; slug: string; views: number }[];
  columns: { QUEUED: Card[]; BUILDING: Card[]; CHECKING: Card[]; REVIEWING: Card[]; DONE: Card[] };
  events: { id: string; title: string; status: string; message: string; at: string }[];
  boostedGenres: string[];
  serverTime: string;
};

const TZ = "Europe/Madrid";
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("es-ES", { timeZone: TZ, hour: "2-digit", minute: "2-digit", second: "2-digit" });
const nf = new Intl.NumberFormat("es-ES");

function ago(iso: string, now: number) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return `hace ${s} s`;
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  return `hace ${Math.floor(s / 86400)} d`;
}

const STATUS_PILL: Record<Live["status"], { text: string; cls: string; dot: string }> = {
  working: { text: "Trabajando", cls: "border-good/30 bg-good/10 text-[#4fd463]", dot: "bg-good pulse-dot" },
  waiting: { text: "Esperando turno", cls: "border-line bg-white/[0.03] text-ink-2", dot: "bg-ink-3" },
  quota: { text: "Cupo de hoy completado", cls: "border-line bg-white/[0.03] text-ink-2", dot: "bg-ink-3" },
  paused: { text: "En pausa", cls: "border-warning/30 bg-warning/10 text-warning", dot: "bg-warning" },
  exhausted: { text: "Catálogo agotado", cls: "border-warning/30 bg-warning/10 text-warning", dot: "bg-warning" },
};

const EVENT_PILL: Record<string, { text: string; cls: string }> = {
  QUEUED: { text: "En cola", cls: "bg-white/[0.06] text-ink-2" },
  BUILDING: { text: "Construyendo", cls: "bg-[#e76624]/15 text-[#f6a172]" },
  CHECKING: { text: "Redactada", cls: "bg-[#e76624]/15 text-[#f6a172]" },
  REVIEWING: { text: "Comprobada", cls: "bg-[#e76624]/15 text-[#f6a172]" },
  PUBLISHED: { text: "Publicada", cls: "bg-good/15 text-[#4fd463]" },
  REVIEW: { text: "Por aprobar", cls: "bg-warning/15 text-warning" },
  REJECTED: { text: "Descartada", cls: "bg-critical/15 text-[#ff8b8b]" },
  CATALOG: { text: "Catálogo", cls: "bg-[#338ced]/15 text-[#7db6f5]" },
};

const COLUMNS: { key: keyof Live["columns"]; label: string; active: boolean; working: string }[] = [
  { key: "QUEUED", label: "En cola", active: false, working: "Esperando" },
  { key: "BUILDING", label: "Construyendo", active: true, working: "Construyendo…" },
  { key: "CHECKING", label: "Comprobando", active: true, working: "Comprobando…" },
  { key: "REVIEWING", label: "Revisando", active: true, working: "Revisando…" },
  { key: "DONE", label: "Publicada", active: false, working: "" },
];

function FactoryCard({ c, col }: { c: Card; col: (typeof COLUMNS)[number] }) {
  if (col.key === "DONE") {
    const pending = c.status === "REVIEW";
    return (
      <div className={`rounded-xl border p-3.5 ${pending ? "border-warning/30 bg-warning/[0.06]" : "border-good/30 bg-good/[0.07]"}`}>
        <p className="text-sm font-semibold leading-snug">{c.title}</p>
        <p className="mt-1 text-xs text-ink-3">{c.subtitle}</p>
        {pending ? (
          <Link href="/panel/paginas?estado=REVIEW" className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-warning hover:underline"><Clock size={13} /> Pendiente de tu aprobación</Link>
        ) : (
          <div className="mt-2 flex items-center justify-between gap-2">
            <a href={`/${c.slug}`} target="_blank" className="flex items-center gap-1.5 text-xs font-semibold text-[#4fd463] hover:underline"><CheckCircle2 size={13} /> En la web</a>
            <span className="flex items-center gap-1 text-xs text-ink-2" title="Visitas totales de esta página"><Eye size={12} /> {nf.format(c.views)}</span>
          </div>
        )}
      </div>
    );
  }
  return (
    <div className={`relative rounded-xl border bg-surface-2 p-3.5 ${col.active ? "border-[#e76624]/30" : "border-line"}`}>
      <p className="text-sm font-semibold leading-snug">{c.title}</p>
      <p className="mt-1 text-xs text-ink-3">{c.subtitle}</p>
      <p className={`mt-2 text-xs font-semibold ${col.active ? "text-[#f6874f]" : "text-ink-3"}`}>{col.working}</p>
      {col.active && <span aria-hidden className="factory-progress" />}
    </div>
  );
}

export function LiveFactory({ initial, canRun }: { initial: Live; canRun: boolean }) {
  const [data, setData] = useState(initial);
  // Se parte de la hora del servidor para que el primer render coincida en servidor y navegador
  const [fetchedAt, setFetchedAt] = useState(() => new Date(initial.serverTime).getTime());
  const [now, setNow] = useState(() => new Date(initial.serverTime).getTime());
  const [state, action, pending] = useActionState(runNow, undefined);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const r = await fetch("/api/factory/state", { cache: "no-store" });
        if (r.ok && alive) { setData(await r.json()); setFetchedAt(Date.now()); }
      } catch {}
    };
    const poll = setInterval(load, 5000);
    const clock = setInterval(() => setNow(Date.now()), 1000);
    if (state) load();
    return () => { alive = false; clearInterval(poll); clearInterval(clock); };
  }, [state]);

  const pill = STATUS_PILL[data.status];
  const k = data.kpis;
  const steps = [
    { icon: Search, text: data.boostedGenres.length ? `Mira qué listas traen visitas (${data.boostedGenres.slice(0, 2).join(", ")})` : "Mira qué listas traen visitas" },
    { icon: BarChart3, text: "Elige la siguiente lista del catálogo" },
    { icon: Hammer, text: "La redacta y comprueba su calidad" },
    { icon: Rocket, text: "La publica y avisa a los buscadores" },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-xs text-ink-3">
            Panel <span aria-hidden>›</span> Fábrica <span aria-hidden>·</span> <Timer size={12} /> Actualizado {ago(new Date(fetchedAt).toISOString(), now)}
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight md:text-[1.7rem]">Fábrica de páginas</h1>
        </div>
        <div className="flex items-center gap-2">
          {canRun && (
            <form action={action}>
              <button disabled={pending} className="btn btn-ghost btn-sm" title="Avanza un paso ahora sin esperar a la tarea programada">
                <Play size={14} /> {pending ? "Trabajando…" : "Avanzar un paso"}
              </button>
            </form>
          )}
          <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${pill.cls}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${pill.dot}`} /> {pill.text}
          </span>
        </div>
      </div>
      {state?.ok && <p className="mb-4 rounded-lg border border-line bg-surface px-4 py-2.5 text-xs text-ink-2">{state.ok}</p>}
      {state?.error && <p className="mb-4 rounded-lg border border-critical/40 bg-critical/10 px-4 py-2.5 text-xs text-[#ff9b9b]">{state.error}</p>}

      <div className="grid overflow-hidden rounded-2xl border border-line bg-surface sm:grid-cols-2 lg:grid-cols-4">
        <div className="border-b border-line p-5 lg:border-b-0 lg:border-r">
          <p className="flex items-center gap-2 text-sm text-ink-2"><Rocket size={15} /> Publicadas hoy</p>
          <p className="mt-2 text-4xl font-semibold tabular-nums text-[#f47a3c]">{nf.format(k.publishedToday)}</p>
          <p className="mt-1.5 text-xs text-ink-3">{k.createdToday} de {k.quota} del cupo diario</p>
        </div>
        <div className="border-b border-line p-5 lg:border-b-0 lg:border-r">
          <p className="flex items-center gap-2 text-sm text-ink-2"><FileText size={15} /> Páginas en la web</p>
          <p className="mt-2 flex items-baseline gap-2 text-4xl font-semibold tabular-nums">
            {nf.format(k.totalPublished)}
            {k.publishedToday > 0 && <span className="rounded-md bg-good/15 px-1.5 py-0.5 text-xs font-semibold text-[#4fd463]">▲ +{k.publishedToday}</span>}
          </p>
          <p className="mt-1.5 text-xs text-ink-3">todas en el sitemap para Google</p>
        </div>
        <div className="border-b border-line p-5 lg:border-b-0 lg:border-r">
          <p className="flex items-center gap-2 text-sm text-ink-2"><Eye size={15} /> Visitas hoy</p>
          <p className="mt-2 text-4xl font-semibold tabular-nums text-[#f47a3c]">{nf.format(k.viewsToday)}</p>
          <p className="mt-1.5 text-xs text-ink-3">{nf.format(k.views30)} en los últimos 30 días · <Link href="/panel/visitas" className="underline hover:text-ink">detalle</Link></p>
        </div>
        <div className="p-5">
          <p className="flex items-center gap-2 text-sm text-ink-2"><Trophy size={15} /> Récord en una hora</p>
          <p className="mt-2 text-4xl font-semibold tabular-nums">{nf.format(k.recordHour)}</p>
          <p className="mt-1.5 text-xs text-ink-3">páginas publicadas · quedan {nf.format(k.pending)} posibles</p>
        </div>
      </div>

      <section className="mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-semibold"><Factory size={17} className="text-[#f47a3c]" /> La fábrica, en directo</h2>
          <span className="rounded-full border border-line px-3 py-1 text-xs text-ink-2">Automática, con tus reglas</span>
        </div>
        <ol className="mb-5 flex flex-wrap items-center gap-2 text-xs">
          {steps.map((s, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 ${i === 0 ? "border-[#e76624]/50 bg-[#e76624]/10 text-ink" : "border-line bg-surface text-ink-2"}`}>
                <s.icon size={14} className={i === 0 ? "text-[#f47a3c]" : "text-ink-3"} /> {s.text}
              </span>
              {i < steps.length - 1 && <span aria-hidden className="text-ink-3">→</span>}
            </li>
          ))}
        </ol>

        <div className="grid gap-3 overflow-x-auto md:grid-cols-5">
          {COLUMNS.map((col) => {
            const cards = data.columns[col.key];
            return (
              <div key={col.key} className={`min-h-64 rounded-2xl border border-line p-3 ${col.key === "DONE" ? "bg-good/[0.03]" : "bg-[#0f0e0e]"}`}>
                <div className="mb-3 flex items-center justify-between px-1">
                  <p className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${col.key === "DONE" ? "text-[#4fd463]" : "text-ink-3"}`}>{col.label}</p>
                  {col.active && cards.length > 0 && <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#f47a3c]"><span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#f47a3c]" /> Auto</span>}
                </div>
                <div className="space-y-2.5">
                  {cards.map((c) => <FactoryCard key={c.id} c={c} col={col} />)}
                  {!cards.length && <p className="px-1 pt-2 text-xs text-ink-3">{col.key === "QUEUED" && data.status === "waiting" && data.nextSlot ? `Siguiente página a las ${new Date(data.nextSlot).toLocaleTimeString("es-ES", { timeZone: TZ, hour: "2-digit", minute: "2-digit" })}` : "—"}</p>}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {data.topToday.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 flex items-center gap-2 font-semibold"><Eye size={17} className="text-[#f47a3c]" /> Las más vistas hoy</h2>
          <ul className="grid gap-2 md:grid-cols-5">
            {data.topToday.map((t) => (
              <li key={t.slug}><a href={`/${t.slug}`} target="_blank" className="block h-full rounded-xl border border-line bg-surface p-3 hover:border-[#e76624]/40">
                <p className="text-2xl font-semibold tabular-nums">{nf.format(t.views)}</p>
                <p className="mt-1 line-clamp-2 text-xs text-ink-2">{t.title}</p>
              </a></li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="mb-3 flex items-center gap-2 font-semibold"><ShieldCheck size={17} className="text-[#f47a3c]" /> Actividad</h2>
        {data.events.length ? (
          <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
            <table className="table">
              <thead><tr><th>Hora</th><th>Qué ha hecho</th><th>Estado</th><th className="num" /></tr></thead>
              <tbody>
                {data.events.map((e) => {
                  const p = EVENT_PILL[e.status] ?? { text: e.status, cls: "bg-white/[0.06] text-ink-2" };
                  return (
                    <tr key={e.id}>
                      <td className="whitespace-nowrap tabular-nums text-ink-2">{fmtTime(e.at)}</td>
                      <td><span className="font-medium">«{e.title}»</span>{e.message && <span className="text-ink-3"> · {e.message}</span>}</td>
                      <td><span className={`rounded-md px-2 py-1 text-[11px] font-semibold ${p.cls}`}>{p.text}</span></td>
                      <td className="num whitespace-nowrap text-xs text-ink-3">{ago(e.at, now)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-ink-3">Todavía no hay actividad. La tarea programada avanza la fábrica cada minuto.</p>
        )}
      </section>
    </div>
  );
}
