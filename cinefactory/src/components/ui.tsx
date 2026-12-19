import Link from "next/link";
import { AlertTriangle, CheckCircle2, Info, OctagonAlert } from "lucide-react";
import { PAGE_STATUS_LABEL } from "@/lib/labels";

export function PageHeader({ title, subtitle, eyebrow, actions }: { title: string; subtitle?: string; eyebrow?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow && <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.25em] text-gold/80">{eyebrow}</p>}
        <h1 className="font-display text-3xl font-semibold tracking-wide md:text-[2.1rem]">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-ink-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, subtitle, action, children, className = "" }: { title?: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card fade-in p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-sm font-semibold tracking-wide">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-xs text-ink-3">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Kpi({ label, value, hint, accent = false, unavailable }: { label: string; value: string; hint?: string; accent?: boolean; unavailable?: string }) {
  return (
    <div className={`card fade-in relative overflow-hidden p-4 ${accent ? "border-gold/30" : ""}`}>
      {accent && <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/70 to-transparent" />}
      <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-3">{label}</p>
      {unavailable ? (
        <>
          <p className="mt-2 text-lg font-semibold text-ink-3">Sin datos</p>
          <p className="mt-1 text-xs text-ink-3">{unavailable}</p>
        </>
      ) : (
        <>
          <p className={`mt-2 text-2xl font-semibold tabular-nums tracking-tight ${accent ? "text-gold" : ""}`}>{value}</p>
          {hint && <p className="mt-1 text-xs text-ink-3">{hint}</p>}
        </>
      )}
    </div>
  );
}

export function DemoBadge({ className = "" }: { className?: string }) {
  return (
    <span title="Dato de demostración: no es real" className={`inline-flex items-center rounded border border-[#7c5cff]/40 bg-[#7c5cff]/10 px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-[#b9a8ff] ${className}`}>
      Demo
    </span>
  );
}

const STATUS_STYLE: Record<string, string> = {
  REVIEW: "border-gold/40 text-gold",
  PUBLISHED: "border-good/40 text-[#4fd463]",
  REJECTED: "border-critical/40 text-[#ff8b8b]",
  UNPUBLISHED: "border-line text-ink-3",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLE[status] ?? "border-line text-ink-2"}`}>
      {PAGE_STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function AlertRow({ level, title, detail, href }: { level: "success" | "warning" | "danger" | "info"; title: string; detail: string; href?: string }) {
  const map = {
    success: { Icon: CheckCircle2, color: "text-good", label: "Positivo" },
    info: { Icon: Info, color: "text-[#7db6f5]", label: "Información" },
    warning: { Icon: AlertTriangle, color: "text-warning", label: "Aviso" },
    danger: { Icon: OctagonAlert, color: "text-critical", label: "Crítico" },
  }[level];
  const body = (
    <div className="flex items-start gap-3 rounded-lg px-2 py-2.5 transition hover:bg-white/[0.03]">
      <map.Icon size={17} className={`mt-0.5 shrink-0 ${map.color}`} aria-label={map.label} />
      <div className="min-w-0">
        <p className="text-sm font-medium leading-snug">{title}</p>
        <p className="mt-0.5 text-xs text-ink-3">{detail}</p>
      </div>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-line px-6 py-10 text-center">
      <p className="text-sm font-medium text-ink-2">{title}</p>
      {children && <div className="mt-2 text-xs text-ink-3">{children}</div>}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warning" | "success" | "danger"; children: React.ReactNode }) {
  const style = {
    info: "border-[#338ced]/30 bg-[#338ced]/[0.07] text-[#a9cdf7]",
    warning: "border-warning/30 bg-warning/[0.07] text-[#f7d38a]",
    success: "border-good/30 bg-good/[0.07] text-[#8fe39b]",
    danger: "border-critical/40 bg-critical/10 text-[#ff9b9b]",
  }[tone];
  return <div className={`rounded-lg border px-4 py-3 text-sm ${style}`}>{children}</div>;
}
