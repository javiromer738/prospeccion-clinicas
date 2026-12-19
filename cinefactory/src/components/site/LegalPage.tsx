export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl px-4 pt-10">
      <h1 className="font-display text-4xl font-semibold">{title}</h1>
      <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-ink-2 [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink">{children}</div>
    </main>
  );
}
export const pending = (v: string, label: string) => v || `[${label}: pendiente de completar en el panel]`;
