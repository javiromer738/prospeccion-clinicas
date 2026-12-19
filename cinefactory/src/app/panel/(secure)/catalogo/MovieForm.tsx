"use client";

import { useActionState, useRef, useEffect } from "react";
import { Notice } from "@/components/ui";
import { GENRES } from "@/lib/labels";
import { addMovie } from "./actions";

export function MovieForm() {
  const [state, action, pending] = useActionState(addMovie, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-3">
      <div><label className="label" htmlFor="t">Título en España</label><input id="t" name="title" required className="input" /></div>
      <div><label className="label" htmlFor="ot">Título original</label><input id="ot" name="originalTitle" className="input" /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="y">Año</label><input id="y" name="year" type="number" required className="input" /></div>
        <div><label className="label" htmlFor="s">Valoración (0-100)</label><input id="s" name="editorialScore" type="number" min={0} max={100} required defaultValue={75} className="input" /></div>
      </div>
      <div><label className="label" htmlFor="d">Dirección</label><input id="d" name="directors" required placeholder="Nombre Apellido, Otro Nombre" className="input" /></div>
      <div><label className="label" htmlFor="c">Países (códigos)</label><input id="c" name="countries" required placeholder="ES, FR" className="input" /></div>
      <fieldset>
        <legend className="label">Géneros</legend>
        <div className="grid grid-cols-2 gap-1.5">
          {GENRES.map((g) => (
            <label key={g.key} className="flex items-center gap-2 text-xs text-ink-2"><input type="checkbox" name="genres" value={g.key} className="accent-[#e76624]" />{g.label}</label>
          ))}
        </div>
      </fieldset>
      <div><label className="label" htmlFor="tg">Etiquetas (opcional)</label><input id="tg" name="tags" placeholder="basada-en-hechos-reales, navidad" className="input" /></div>
      <div><label className="label" htmlFor="sy">Sinopsis propia</label><textarea id="sy" name="synopsis" required minLength={80} rows={4} className="input" placeholder="Escrita con tus palabras: no copies sinopsis de otras webs." /></div>
      <button disabled={pending} className="btn btn-gold w-full">{pending ? "Añadiendo…" : "Añadir al catálogo"}</button>
      {state?.ok && <Notice tone="success">{state.ok}</Notice>}
      {state?.error && <Notice tone="danger">{state.error}</Notice>}
    </form>
  );
}
