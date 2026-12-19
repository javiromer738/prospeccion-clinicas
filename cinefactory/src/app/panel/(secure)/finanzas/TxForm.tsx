"use client";

import { useActionState, useState } from "react";
import { Notice } from "@/components/ui";
import { CATEGORY_LABEL, EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/labels";
import { addTransaction } from "./actions";

export function TxForm() {
  const [state, action, pending] = useActionState(addTransaction, undefined);
  const [type, setType] = useState<"INCOME" | "EXPENSE">("INCOME");
  const cats = type === "INCOME" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return (
    <form action={action} className="space-y-3">
      <div className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface-2 p-1">
        {(["INCOME", "EXPENSE"] as const).map((t) => (
          <button key={t} type="button" onClick={() => setType(t)} aria-pressed={type === t} className={`rounded-lg py-1.5 text-xs font-semibold ${type === t ? "bg-gold/15 text-gold" : "text-ink-2"}`}>
            {t === "INCOME" ? "Ingreso" : "Gasto"}
          </button>
        ))}
      </div>
      <input type="hidden" name="type" value={type} />
      <div><label className="label" htmlFor="cat">Categoría</label>
        <select id="cat" name="category" key={type} className="input">{cats.map((c) => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}</select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="amt">Importe (€)</label><input id="amt" name="amount" type="number" step="0.01" min="0.01" required className="input" /></div>
        <div><label className="label" htmlFor="dt">Fecha</label><input id="dt" name="date" type="date" required defaultValue={new Date().toISOString().slice(0, 10)} className="input" /></div>
      </div>
      <div><label className="label" htmlFor="desc">Concepto</label><input id="desc" name="description" placeholder="p. ej. Pago AdSense de noviembre" className="input" /></div>
      <button disabled={pending} className="btn btn-gold w-full">{pending ? "Guardando…" : "Registrar movimiento"}</button>
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      {state?.error && <Notice tone="danger">{state.error}</Notice>}
    </form>
  );
}
