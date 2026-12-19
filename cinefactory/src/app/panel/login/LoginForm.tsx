"use client";

import { useActionState } from "react";
import { createFirstAdmin, login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">Correo</label>
        <input id="email" name="email" type="email" autoComplete="username" required defaultValue={state?.email} className="input" placeholder="tu@empresa.com" />
      </div>
      <div>
        <label className="label" htmlFor="password">Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
      </div>
      {state?.error && <p role="alert" className="rounded-lg border border-critical/40 bg-critical/10 px-3 py-2 text-sm text-[#ff9b9b]">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn btn-gold w-full py-2.5">{pending ? "Entrando…" : "Entrar al panel"}</button>
    </form>
  );
}

export function SetupForm() {
  const [state, action, pending] = useActionState(createFirstAdmin, undefined);
  return (
    <form action={action} className="space-y-4">
      <p className="text-sm text-ink-2">Primer arranque: crea la cuenta de administración. Solo se puede hacer una vez.</p>
      <div><label className="label" htmlFor="setupCode">Código de instalación</label><input id="setupCode" name="setupCode" type="password" required autoComplete="off" className="input" /><p className="mt-1 text-xs text-ink-3">Es el valor de la variable FACTORY_CRON_TOKEN del servidor.</p></div>
      <div><label className="label" htmlFor="name">Tu nombre</label><input id="name" name="name" required className="input" /></div>
      <div><label className="label" htmlFor="email">Correo</label><input id="email" name="email" type="email" autoComplete="username" required className="input" /></div>
      <div><label className="label" htmlFor="password">Contraseña (mín. 10 caracteres)</label><input id="password" name="password" type="password" minLength={10} autoComplete="new-password" required className="input" /></div>
      {state?.error && <p role="alert" className="rounded-lg border border-critical/40 bg-critical/10 px-3 py-2 text-sm text-[#ff9b9b]">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn btn-gold w-full py-2.5">{pending ? "Creando…" : "Crear cuenta y entrar"}</button>
    </form>
  );
}
