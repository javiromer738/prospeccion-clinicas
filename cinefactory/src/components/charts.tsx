"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const GRID = "#26262c";
const AXIS = { fill: "#8d8a84", fontSize: 11 };
const S1 = "#e76624"; // serie 1 (naranja, validado sobre fondo oscuro)
const S2 = "#338ced"; // serie 2 (azul)

const nf = new Intl.NumberFormat("es-ES", { notation: "compact", maximumFractionDigits: 1 });
const ef = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function fmtBucket(b: string) {
  const [y, m, d] = b.split("-");
  return d ? `${Number(d)} ${MONTHS[Number(m) - 1]}` : `${MONTHS[Number(m) - 1]} ${y.slice(2)}`;
}

function TooltipBox({ active, payload, label, money }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; money?: boolean }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-[#0f0f12]/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <p className="mb-1 font-medium text-ink-2">{label ? fmtBucket(label) : ""}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-ink">
          <span className="inline-block h-2 w-2 rounded-sm" style={{ background: p.color }} />
          <span className="text-ink-2">{p.name}:</span>
          <span className="font-semibold tabular-nums">{money ? ef.format(p.value) : new Intl.NumberFormat("es-ES").format(p.value)}</span>
        </p>
      ))}
    </div>
  );
}

const interval = (n: number) => (n > 16 ? Math.ceil(n / 8) - 1 : 0);

export function ViewsChart({ data }: { data: { bucket: string; views: number }[] }) {
  return (
    <div className="h-72" role="img" aria-label="Evolución de visitas">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id="gViews" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={S1} stopOpacity={0.35} />
              <stop offset="100%" stopColor={S1} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="bucket" tickFormatter={fmtBucket} tick={AXIS} axisLine={false} tickLine={false} interval={interval(data.length)} />
          <YAxis tickFormatter={(v) => nf.format(v)} tick={AXIS} axisLine={false} tickLine={false} width={48} />
          <Tooltip content={<TooltipBox />} cursor={{ stroke: "#55555e", strokeDasharray: "3 3" }} />
          <Area type="monotone" dataKey="views" name="Visitas" stroke={S1} strokeWidth={2} fill="url(#gViews)" activeDot={{ r: 5, stroke: "#141417", strokeWidth: 2 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PagesChart({ data }: { data: { bucket: string; pages: number }[] }) {
  return (
    <div className="h-56" role="img" aria-label="Páginas publicadas por periodo">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="bucket" tickFormatter={fmtBucket} tick={AXIS} axisLine={false} tickLine={false} interval={interval(data.length)} />
          <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} width={40} />
          <Tooltip content={<TooltipBox />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
          <Bar dataKey="pages" name="Páginas publicadas" fill={S1} radius={[4, 4, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MoneyChart({ data }: { data: { bucket: string; income: number; expense: number }[] }) {
  return (
    <div className="h-72" role="img" aria-label="Ingresos y gastos por mes">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -4, bottom: 0 }} barGap={2}>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="bucket" tickFormatter={fmtBucket} tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={(v) => ef.format(v)} tick={AXIS} axisLine={false} tickLine={false} width={64} />
          <Tooltip content={<TooltipBox money />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
          <Legend itemSorter={null} iconType="square" iconSize={9} wrapperStyle={{ fontSize: 12, color: "#a19d96", paddingTop: 8 }} />
          <Bar dataKey="income" name="Ingresos" fill={S1} radius={[4, 4, 0, 0]} maxBarSize={30} />
          <Bar dataKey="expense" name="Gastos" fill={S2} radius={[4, 4, 0, 0]} maxBarSize={30} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Barras horizontales accesibles en HTML (una sola serie: siempre dorado, el texto en tinta). */
export function HBars({ rows, format = "num" }: { rows: { label: string; value: number; hint?: string }[]; format?: "num" | "money" }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const f = (v: number) => (format === "money" ? ef.format(v) : new Intl.NumberFormat("es-ES").format(v));
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="group" title={`${r.label}: ${f(r.value)}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
            <span className="truncate text-ink-2 group-hover:text-ink">{r.label}</span>
            <span className="shrink-0 font-semibold tabular-nums">{f(r.value)}{r.hint && <span className="ml-1.5 font-normal text-ink-3">{r.hint}</span>}</span>
          </div>
          <div className="h-1.5 rounded-full bg-surface-3">
            <div className="h-full rounded-full bg-[#e76624] transition-all duration-500" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
