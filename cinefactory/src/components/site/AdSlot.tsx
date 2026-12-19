"use client";

import { useEffect } from "react";

declare global { interface Window { adsbygoogle?: unknown[] } }

/** Bloque de AdSense. Solo se renderiza si hay ID de editor y de bloque configurados. */
export function AdSlot({ client, slot }: { client: string; slot: string }) {
  useEffect(() => {
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch {}
  }, []);
  if (!client || !slot) return null;
  return (
    <div className="my-8 min-h-[100px]" aria-label="Publicidad">
      <p className="mb-1 text-center text-[10px] uppercase tracking-widest text-ink-3">Publicidad</p>
      <ins className="adsbygoogle block" data-ad-client={client} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" />
    </div>
  );
}
