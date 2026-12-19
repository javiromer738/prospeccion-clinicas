import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getSetting } from "@/lib/settings";
import { db } from "@/lib/db";
import { LoginForm, SetupForm } from "./LoginForm";

export const metadata = { title: "Acceso", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/panel");
  const [site, users] = await Promise.all([getSetting("site"), db.user.count()]);
  return (
    <main className="panel-theme relative grid min-h-dvh place-items-center overflow-hidden px-4">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(800px_400px_at_50%_0%,rgba(200,16,46,0.18),transparent_70%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent" />
      <div className="fade-in relative w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-gold/30 bg-gradient-to-b from-[#2a2112] to-[#120f08] shadow-[0_10px_40px_-10px_rgba(212,168,75,0.5)]">
            <span className="font-display text-2xl font-bold text-gold">{site.name.charAt(0)}</span>
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-wide">{site.name}</h1>
          <p className="mt-1 text-xs uppercase tracking-[0.3em] text-ink-3">Panel de la fábrica</p>
        </div>
        <div className="card p-6">
          {users === 0 ? <SetupForm /> : <LoginForm />}
        </div>
        <p className="mt-6 text-center text-xs text-ink-3">Acceso restringido al personal autorizado. Toda actividad queda registrada.</p>
      </div>
    </main>
  );
}
