"use client";

import { useActionState } from "react";
import { Notice } from "@/components/ui";
import { createUser, demoData, saveSettings, type ActionState } from "./actions";

function Feedback({ state }: { state: ActionState }) {
  if (state?.ok) return <Notice tone="success">{state.ok}</Notice>;
  if (state?.error) return <Notice tone="danger">{state.error}</Notice>;
  return null;
}

type Field = { name: string; label: string; value: string; placeholder?: string; type?: string; help?: string };

export function SettingsForm({ section, fields, disabled }: { section: string; fields: Field[]; disabled?: boolean }) {
  const [state, action, pending] = useActionState(saveSettings, undefined);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="section" value={section} />
      <fieldset disabled={disabled || pending} className="space-y-3">
        {fields.map((f) => (
          <div key={f.name}>
            <label className="label" htmlFor={`${section}-${f.name}`}>{f.label}</label>
            <input id={`${section}-${f.name}`} name={f.name} type={f.type ?? "text"} defaultValue={f.value} placeholder={f.placeholder} className="input" />
            {f.help && <p className="mt-1 text-xs text-ink-3">{f.help}</p>}
          </div>
        ))}
        <button className="btn btn-ghost w-full">{pending ? "Guardando…" : "Guardar"}</button>
      </fieldset>
      <Feedback state={state} />
    </form>
  );
}

export function NewUserForm() {
  const [state, action, pending] = useActionState(createUser, undefined);
  return (
    <form action={action} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label" htmlFor="nu-name">Nombre</label><input id="nu-name" name="name" required className="input" /></div>
        <div><label className="label" htmlFor="nu-email">Correo</label><input id="nu-email" name="email" type="email" required className="input" /></div>
        <div><label className="label" htmlFor="nu-role">Rol</label>
          <select id="nu-role" name="role" className="input"><option value="ANALYST">Analista (solo lectura)</option><option value="EDITOR">Editor/a</option><option value="ADMIN">Administración</option></select>
        </div>
        <div><label className="label" htmlFor="nu-pass">Contraseña inicial</label><input id="nu-pass" name="password" type="password" minLength={10} required autoComplete="new-password" className="input" /></div>
      </div>
      <button disabled={pending} className="btn btn-gold">{pending ? "Creando…" : "Crear usuario"}</button>
      <Feedback state={state} />
    </form>
  );
}

export function DemoControls({ hasDemo }: { hasDemo: boolean }) {
  const [state, action, pending] = useActionState(demoData, undefined);
  return (
    <form action={action} className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button name="op" value="load" disabled={pending} className="btn btn-ghost">Cargar datos DEMO</button>
        <button name="op" value="clear" disabled={pending || !hasDemo} className="btn btn-danger" onClick={(e) => { if (!confirm("¿Borrar todos los datos DEMO?")) e.preventDefault(); }}>Borrar datos DEMO</button>
      </div>
      <Feedback state={state} />
    </form>
  );
}
