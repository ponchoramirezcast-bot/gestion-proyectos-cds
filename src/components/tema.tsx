"use client";

import { useSyncExternalStore } from "react";

/** Script que se ejecuta antes de pintar, para que no "parpadee" el modo oscuro. */
export const SCRIPT_TEMA = `try{if(localStorage.getItem("tema")==="oscuro")document.documentElement.classList.add("dark")}catch(e){}`;

function suscribir(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
}
const esOscuro = () => document.documentElement.classList.contains("dark");

/** Botón para cambiar entre modo claro y oscuro (se recuerda en este navegador). */
export function BotonTema({ className = "" }: { className?: string }) {
  const oscuro = useSyncExternalStore(suscribir, esOscuro, () => false);
  return (
    <button
      type="button"
      aria-label={oscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      title={oscuro ? "Modo claro" : "Modo oscuro"}
      className={`inline-flex size-11 items-center justify-center rounded-xl border transition-colors ${className}`}
      onClick={() => {
        const nuevo = !esOscuro();
        document.documentElement.classList.toggle("dark", nuevo);
        try {
          localStorage.setItem("tema", nuevo ? "oscuro" : "claro");
        } catch {}
      }}
    >
      {oscuro ? (
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
        </svg>
      )}
    </button>
  );
}
