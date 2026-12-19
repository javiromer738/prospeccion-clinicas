import Link from "next/link";
import { Sidebar } from "@/components/Sidebar";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/permissions";
import { getSetting } from "@/lib/settings";

export const metadata = { title: { default: "Panel", template: "%s · Panel" }, robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [site, demoViews, demoTx, inFlight] = await Promise.all([
    getSetting("site"),
    db.pageViewDaily.count({ where: { isDemo: true } }),
    db.transaction.count({ where: { isDemo: true } }),
    db.page.count({ where: { status: { in: ["QUEUED", "BUILDING", "CHECKING", "REVIEWING"] } } }),
  ]);
  return (
    <div className="panel-theme min-h-dvh">
      <Sidebar user={{ name: user.name, email: user.email, roleLabel: ROLE_LABEL[user.role] }} company={{ name: site.name, tagline: "Panel de la fábrica" }} factoryWorking={inFlight > 0} />
      <div className="lg:pl-64">
        {demoViews + demoTx > 0 && (
          <div className="border-b border-[#7c5cff]/25 bg-[#7c5cff]/[0.08] px-4 py-2 text-center text-xs text-[#c9bcff] md:px-8">
            <strong className="font-semibold">Datos DEMO cargados:</strong> las visitas e ingresos marcados como DEMO son simulados, no reales.{" "}
            {user.role === "ADMIN" ? <Link href="/panel/configuracion#demo" className="underline underline-offset-2 hover:text-white">Borrarlos</Link> : "Un administrador puede borrarlos."}
          </div>
        )}
        <main className="mx-auto max-w-[1500px] px-4 py-7 md:px-8 md:py-9">{children}</main>
      </div>
    </div>
  );
}
