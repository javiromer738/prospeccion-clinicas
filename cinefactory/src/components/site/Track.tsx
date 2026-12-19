"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** Cuenta una visita por página vista. Sin cookies ni identificadores: solo ruta y origen. */
export function Track() {
  const pathname = usePathname();
  useEffect(() => {
    const body = JSON.stringify({ p: pathname, r: document.referrer });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/t", new Blob([body], { type: "application/json" }));
    else fetch("/api/t", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } });
  }, [pathname]);
  return null;
}
