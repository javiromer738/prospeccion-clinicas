export type NavItem = { href: string; label: string; icon: string };

export const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Fábrica",
    items: [
      { href: "/panel", label: "Dashboard", icon: "LayoutDashboard" },
      { href: "/panel/fabrica", label: "Fábrica", icon: "Factory" },
      { href: "/panel/paginas", label: "Páginas", icon: "Files" },
      { href: "/panel/catalogo", label: "Catálogo de películas", icon: "Clapperboard" },
    ],
  },
  {
    group: "Audiencia",
    items: [
      { href: "/panel/visitas", label: "Visitas", icon: "Eye" },
      { href: "/panel/seo", label: "Google y SEO", icon: "Search" },
    ],
  },
  { group: "Dinero", items: [{ href: "/panel/finanzas", label: "Ingresos y gastos", icon: "Wallet" }] },
  { group: "Sistema", items: [{ href: "/panel/configuracion", label: "Configuración", icon: "Settings" }] },
];
