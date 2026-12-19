"use client";

import { useActionState } from "react";
import { Play } from "lucide-react";
import { Notice } from "@/components/ui";
import { runNow, saveFactorySettings } from "./actions";

export function RunButton({ disabled, reason }: { disabled: boolean; reason?: string }) {
  const [state, action, pending] = useActionState(runNow, undefined);
  return (
    <div className="space-y-3">
      <form action={action}>
        <button disabled={disabled || pending} className="btn btn-gold w-full py-3 text-sm" title={reason}>
          <Play size={16} /> {pending ? "Fabricando páginas…" : "Ejecutar ahora"}
        </button>
      </form>
      {disabled && reason && <p className="text-xs text-ink-3">{reason}</p>}
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      {state?.error && <Notice tone="danger">{state.error}</Notice>}
    </div>
  );
}

type Cfg = { enabled: boolean; pagesPerDay: number; autoPublish: boolean; minItems: number; maxItems: number; minQuality: number; maxOverlap: number };

export function FactorySettingsForm({ cfg, canEdit }: { cfg: Cfg; canEdit: boolean }) {
  const [state, action, pending] = useActionState(saveFactorySettings, undefined);
  return (
    <form action={action} className="space-y-4">
      <fieldset disabled={!canEdit || pending} className="space-y-4">
        <label className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface-2 px-3 py-2.5 text-sm">
          <span><span className="font-medium">Fábrica activa</span><span className="block text-xs text-ink-3">Si está en pausa, la tarea programada no genera nada.</span></span>
          <input type="checkbox" name="enabled" defaultChecked={cfg.enabled} className="h-4 w-4 accent-[#c29436]" />
        </label>
        <label className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface-2 px-3 py-2.5 text-sm">
          <span><span className="font-medium">Publicar automáticamente</span><span className="block text-xs text-ink-3">Desactívalo para revisar cada página antes de publicarla.</span></span>
          <input type="checkbox" name="autoPublish" defaultChecked={cfg.autoPublish} className="h-4 w-4 accent-[#c29436]" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="ppd">Páginas al día</label><input id="ppd" name="pagesPerDay" type="number" min={1} max={100} defaultValue={cfg.pagesPerDay} className="input" /></div>
          <div><label className="label" htmlFor="mq">Calidad mínima</label><input id="mq" name="minQuality" type="number" min={0} max={100} defaultValue={cfg.minQuality} className="input" /></div>
          <div><label className="label" htmlFor="mi">Mín. películas</label><input id="mi" name="minItems" type="number" min={3} max={20} defaultValue={cfg.minItems} className="input" /></div>
          <div><label className="label" htmlFor="ma">Máx. películas</label><input id="ma" name="maxItems" type="number" min={5} max={30} defaultValue={cfg.maxItems} className="input" /></div>
          <div className="col-span-2"><label className="label" htmlFor="mo">Parecido máximo con otra página</label>
            <select id="mo" name="maxOverlap" defaultValue={String(cfg.maxOverlap)} className="input">
              <option value="0.6">60 % (muy estricto)</option><option value="0.7">70 %</option><option value="0.8">80 % (recomendado)</option><option value="0.9">90 % (permisivo)</option>
            </select>
          </div>
        </div>
        {cfg.pagesPerDay > 25 && <Notice tone="warning">Más de 25 páginas al día aumenta el riesgo de que Google lo considere contenido masivo de poco valor.</Notice>}
        <button className="btn btn-ghost w-full">{pending ? "Guardando…" : "Guardar configuración"}</button>
      </fieldset>
      {!canEdit && <p className="text-xs text-ink-3">Solo un administrador puede cambiar esta configuración.</p>}
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      {state?.error && <Notice tone="danger">{state.error}</Notice>}
    </form>
  );
}
