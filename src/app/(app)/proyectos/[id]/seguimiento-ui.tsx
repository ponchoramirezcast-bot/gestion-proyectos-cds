"use client";

import { useActionState, useRef, useTransition, type ReactNode } from "react";
import type { Resultado } from "./seguimiento-acciones";

/** Formulario que muestra el resultado y se limpia al guardar bien. */
export function FormularioSimple({
  accion,
  boton,
  children,
  className = "",
}: {
  accion: (p: Resultado, f: FormData) => Promise<Resultado>;
  boton: string;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const [r, enviar, pendiente] = useActionState(async (p: Resultado, f: FormData) => {
    const res = await accion(p, f);
    if (res?.ok) ref.current?.reset();
    return res;
  }, null);
  return (
    <form ref={ref} action={enviar} className={className}>
      {children}
      <div className="flex items-center gap-3">
        <button className="boton" disabled={pendiente}>{pendiente ? "Guardando…" : boton}</button>
        {r?.mensaje && <p className={`text-sm ${r.ok ? "text-green-700" : "text-red-600"}`}>{r.mensaje}</p>}
      </div>
    </form>
  );
}

/** Botón que ejecuta una acción del servidor sin formulario. */
export function BotonAccion({
  accion,
  children,
  confirmar,
  className = "boton-secundario",
}: {
  accion: () => Promise<void>;
  children: ReactNode;
  confirmar?: string;
  className?: string;
}) {
  const [pendiente, iniciar] = useTransition();
  return (
    <button
      type="button"
      className={className}
      disabled={pendiente}
      onClick={() => {
        if (confirmar && !window.confirm(confirmar)) return;
        iniciar(() => accion());
      }}
    >
      {children}
    </button>
  );
}

export function SelectorAccion({
  valor,
  opciones,
  accion,
}: {
  valor: string;
  opciones: readonly string[];
  accion: (v: string) => Promise<void>;
}) {
  const [pendiente, iniciar] = useTransition();
  return (
    <select
      className="campo py-1"
      value={valor}
      disabled={pendiente}
      onChange={(e) => iniciar(() => accion(e.target.value))}
    >
      {opciones.map((o) => <option key={o}>{o}</option>)}
    </select>
  );
}
