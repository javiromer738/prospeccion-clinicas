"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { RANGE_OPTIONS } from "@/lib/range";

export function RangeFilter({ current, from, to }: { current: string; from: string; to: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [showCustom, setShowCustom] = useState(current === "custom");
  const [f, setF] = useState(from);
  const [t, setT] = useState(to);

  const go = (range: string, extra: Record<string, string> = {}) => {
    const p = new URLSearchParams(params.toString());
    p.set("range", range);
    p.delete("from"); p.delete("to");
    Object.entries(extra).forEach(([k, v]) => p.set(k, v));
    router.push(`${pathname}?${p.toString()}`, { scroll: false });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="group" aria-label="Periodo" className="flex flex-wrap rounded-xl border border-line bg-surface p-1">
        {RANGE_OPTIONS.map((o) => {
          const active = current === o.key;
          return (
            <button
              key={o.key}
              type="button"
              aria-pressed={active}
              onClick={() => (o.key === "custom" ? setShowCustom((v) => !v) : (setShowCustom(false), go(o.key)))}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${active ? "bg-gold/15 text-gold" : "text-ink-2 hover:text-ink"}`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      {showCustom && (
        <form onSubmit={(e) => { e.preventDefault(); go("custom", { from: f, to: t }); }} className="flex items-center gap-2">
          <input type="date" value={f} onChange={(e) => setF(e.target.value)} required aria-label="Desde" className="input !w-auto !py-1.5 text-xs" />
          <span className="text-ink-3">→</span>
          <input type="date" value={t} onChange={(e) => setT(e.target.value)} required aria-label="Hasta" className="input !w-auto !py-1.5 text-xs" />
          <button className="btn btn-gold btn-sm">Aplicar</button>
        </form>
      )}
    </div>
  );
}
