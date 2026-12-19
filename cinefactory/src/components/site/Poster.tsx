// Póster tipográfico generado (sin imágenes con derechos de autor).
function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}
const PALETTES = [
  ["#3b0d14", "#0e0a0b"], ["#1c2541", "#0b0c10"], ["#2d1e0f", "#0c0a08"], ["#0f2e2a", "#08100f"],
  ["#2b1236", "#0c090e"], ["#3a2a0a", "#0d0b07"], ["#13293d", "#090c10"], ["#331a12", "#0d0908"],
];

export function Poster({ title, year, rank, size = "md" }: { title: string; year: number; rank?: number; size?: "md" | "lg" }) {
  const [a, b] = PALETTES[hash(title) % PALETTES.length];
  return (
    <div
      aria-hidden
      className={`relative flex shrink-0 flex-col justify-end overflow-hidden rounded-lg border border-white/10 p-3 shadow-[0_12px_30px_-12px_rgba(0,0,0,0.8)] ${size === "lg" ? "h-64 w-44" : "h-36 w-24 sm:h-44 sm:w-30"}`}
      style={{ background: `radial-gradient(120% 80% at 20% 0%, ${a}, ${b})` }}
    >
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#d4a84b]/60 to-transparent" />
      {rank !== undefined && <span className="absolute left-2 top-1.5 font-display text-2xl font-bold text-[#d4a84b]/90">{rank}</span>}
      <p className={`font-display font-semibold leading-tight text-[#eeebe4] ${size === "lg" ? "text-xl" : "text-[13px]"}`}>{title}</p>
      <p className="mt-1 text-[10px] tracking-widest text-[#a19d96]">{year}</p>
    </div>
  );
}
