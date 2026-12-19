"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Clapperboard, ExternalLink, Eye, Factory, Files, LayoutDashboard, LogOut, Menu, Search, Settings, Wallet, X } from "lucide-react";
import { NAV } from "./nav";
import { logout } from "@/app/panel/login/actions";

const ICONS = { Clapperboard, Eye, Factory, Files, LayoutDashboard, Search, Settings, Wallet };

export function Sidebar({ user, company, factoryWorking = false }: { user: { name: string; email: string; roleLabel: string }; company: { name: string; tagline: string }; factoryWorking?: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) => (href === "/panel" ? pathname === "/panel" : pathname.startsWith(href));

  const nav = (
    <nav className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 pb-6 pt-6">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-gold/30 bg-gradient-to-b from-[#2a2112] to-[#120f08]">
          <span className="font-display text-lg font-bold text-gold">{company.name.charAt(0)}</span>
        </div>
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-semibold leading-tight">{company.name}</p>
          <p className="truncate text-[10px] uppercase tracking-[0.25em] text-ink-3">{company.tagline}</p>
        </div>
      </div>
      <div className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {NAV.map((g) => (
          <div key={g.group}>
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-3">{g.group}</p>
            <ul className="space-y-0.5">
              {g.items.map((it) => {
                const Icon = ICONS[it.icon as keyof typeof ICONS];
                const active = isActive(it.href);
                return (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                        active ? "bg-gradient-to-r from-gold/15 to-transparent text-ink" : "text-ink-2 hover:bg-white/[0.03] hover:text-ink"
                      }`}
                    >
                      {active && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-gold" />}
                      <Icon size={17} strokeWidth={1.75} className={active ? "text-gold" : "text-ink-3 group-hover:text-ink-2"} />
                      <span className="flex-1 truncate">{it.label}</span>
                      {it.href === "/panel/fabrica" && factoryWorking && <span title="La fábrica está trabajando" className="pulse-dot h-1.5 w-1.5 rounded-full bg-good" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="px-3 pb-2">
        <a href="/" target="_blank" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-2 transition hover:bg-white/[0.03] hover:text-ink">
          <ExternalLink size={17} strokeWidth={1.75} className="text-ink-3" /> Ver la web pública
        </a>
      </div>
      <div className="border-t border-line p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface-3 text-sm font-semibold text-gold">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-ink-3">{user.roleLabel}</p>
          </div>
          <form action={logout}>
            <button type="submit" title="Cerrar sesión" aria-label="Cerrar sesión" className="rounded-md p-2 text-ink-3 transition hover:bg-white/5 hover:text-ink">
              <LogOut size={16} />
            </button>
          </form>
        </div>
      </div>
    </nav>
  );

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg/85 px-4 py-3 backdrop-blur lg:hidden">
        <span className="font-display text-lg font-semibold">{company.name}</span>
        <button onClick={() => setOpen(true)} aria-label="Abrir menú" className="rounded-md p-2 text-ink-2 hover:bg-white/5">
          <Menu size={20} />
        </button>
      </header>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-line bg-[#0d0c0b]/95 backdrop-blur lg:block">{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-line bg-[#0d0c0b]">
            <button onClick={() => setOpen(false)} aria-label="Cerrar menú" className="absolute right-3 top-5 rounded-md p-2 text-ink-2 hover:bg-white/5">
              <X size={18} />
            </button>
            {nav}
          </aside>
        </div>
      )}
    </>
  );
}
