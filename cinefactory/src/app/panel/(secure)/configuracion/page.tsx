import { Card, Notice, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { can, ROLE_LABEL } from "@/lib/permissions";
import { getSetting } from "@/lib/settings";
import { updateUser } from "./actions";
import { posterStats } from "@/lib/tmdb";
import { DemoControls, NewUserForm, SettingsForm, TmdbForm } from "./forms";

export const metadata = { title: "Configuración" };

export default async function SettingsPage() {
  const me = await requireUser();
  const [site, legal, ads, alerts, users, demo, logs, tmdb, posters] = await Promise.all([
    getSetting("site"), getSetting("legal"), getSetting("ads"), getSetting("alerts"),
    db.user.findMany({ orderBy: { createdAt: "asc" } }),
    db.pageViewDaily.count({ where: { isDemo: true } }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 15, include: { user: { select: { name: true } } } }),
    getSetting("tmdb"), posterStats(),
  ]);
  const editable = can(me.role, "settings:write");

  return (
    <>
      <PageHeader eyebrow="Sistema" title="Configuración" />
      {!editable && <div className="mb-5"><Notice tone="info">Tu rol permite consultar la configuración, pero no cambiarla.</Notice></div>}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Web pública">
          <SettingsForm section="site" disabled={!editable} fields={[
            { name: "name", label: "Nombre de la web", value: site.name },
            { name: "tagline", label: "Lema", value: site.tagline },
          ]} />
        </Card>
        <Card title="Datos legales" subtitle="Aparecen en el aviso legal (obligatorio por la LSSI)">
          <SettingsForm section="legal" disabled={!editable} fields={[
            { name: "owner", label: "Titular (nombre o empresa)", value: legal.owner },
            { name: "taxId", label: "NIF / CIF", value: legal.taxId },
            { name: "email", label: "Correo de contacto", value: legal.email, type: "email" },
            { name: "address", label: "Domicilio", value: legal.address },
          ]} />
        </Card>
        <div id="publicidad">
          <Card title="Publicidad (Google AdSense)" subtitle="Vacío = no se muestra ningún anuncio">
            <SettingsForm section="ads" disabled={!editable} fields={[
              { name: "adsenseClient", label: "ID de editor", value: ads.adsenseClient, placeholder: "ca-pub-1234567890123456", help: "Lo verás en AdSense → Cuenta. También genera /ads.txt automáticamente." },
              { name: "adsenseSlot", label: "ID del bloque de anuncios", value: ads.adsenseSlot, placeholder: "1234567890" },
            ]} />
          </Card>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Usuarios y permisos">
          <div className="-mx-5 overflow-x-auto">
            <table className="table">
              <thead><tr><th>Usuario</th><th>Rol</th><th>Último acceso</th><th>Estado</th><th /></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><p className="font-medium">{u.name}{u.id === me.id && <span className="ml-1 text-xs text-ink-3">(tú)</span>}</p><p className="text-xs text-ink-3">{u.email}</p></td>
                    <td>
                      {can(me.role, "users:manage") ? (
                        <form action={updateUser} className="flex gap-1.5">
                          <input type="hidden" name="id" value={u.id} /><input type="hidden" name="op" value="role" />
                          <select name="role" defaultValue={u.role} className="input !w-auto !py-1 text-xs">
                            {Object.entries(ROLE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                          </select>
                          <button className="btn btn-ghost btn-sm">Cambiar</button>
                        </form>
                      ) : ROLE_LABEL[u.role]}
                    </td>
                    <td className="text-xs text-ink-2">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" }) : "Nunca"}</td>
                    <td className={u.active ? "text-[#4fd463]" : "text-ink-3"}>{u.active ? "Activo" : "Desactivado"}</td>
                    <td>
                      {can(me.role, "users:manage") && u.id !== me.id && (
                        <form action={updateUser}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="op" value="toggle" /><button className="btn btn-ghost btn-sm">{u.active ? "Desactivar" : "Activar"}</button></form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {can(me.role, "users:manage") && <div className="mt-5 border-t border-line pt-5"><p className="mb-3 text-sm font-semibold">Nuevo usuario</p><NewUserForm /></div>}
          <p className="mt-4 text-xs text-ink-3">Administración: todo. Editor/a: fábrica, páginas y catálogo. Analista: solo consulta.</p>
        </Card>
        <div className="space-y-5">
          <div id="portadas">
            <Card title="Portadas de películas (TMDB)" subtitle={`${posters.withPoster} de ${posters.total} películas con portada · ${posters.checked} revisadas`}>
              <TmdbForm hint={tmdb.hint} disabled={!editable} />
            </Card>
          </div>
          <Card title="Alertas">
            <SettingsForm section="alerts" disabled={!editable} fields={[{ name: "noTrafficDays", label: "Avisar si no hay visitas durante (días)", value: String(alerts.noTrafficDays), type: "number" }]} />
          </Card>
          <div id="demo">
            <Card title="Datos de demostración" subtitle={demo ? `${demo.toLocaleString("es-ES")} registros DEMO cargados` : "No hay datos DEMO"}>
              <p className="mb-3 text-xs text-ink-2">Simula visitas e ingresos de 90 días para ver el panel funcionando. Todo queda marcado como DEMO y se borra con un clic. No afecta a las páginas ni al catálogo.</p>
              {can(me.role, "demo:manage") ? <DemoControls hasDemo={demo > 0} /> : <p className="text-xs text-ink-3">Solo administración.</p>}
            </Card>
          </div>
        </div>
      </div>

      <Card className="mt-5" title="Registro de actividad" subtitle="Últimas 15 acciones">
        <ul className="divide-y divide-line/60 text-sm">
          {logs.map((l) => (
            <li key={l.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span><span className="font-medium">{l.user?.name ?? "Sistema"}</span> <span className="text-ink-2">· {l.action}</span> {l.details && <span className="text-ink-3">· {l.details.slice(0, 80)}</span>}</span>
              <span className="text-xs text-ink-3">{new Date(l.createdAt).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })}</span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
