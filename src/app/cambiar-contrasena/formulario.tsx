"use client";

import { useActionState } from "react";
import { CampoContrasena } from "@/components/campo-contrasena";
import { cambiarContrasena } from "./acciones";

export function FormularioContrasena() {
  const [error, accion, pendiente] = useActionState(cambiarContrasena, null);
  return (
    <form action={accion} className="space-y-4">
      {[
        ["actual", "Contraseña actual (la temporal)", "current-password"],
        ["nueva", "Nueva contraseña", "new-password"],
        ["confirmar", "Confirmar nueva contraseña", "new-password"],
      ].map(([name, label, ac]) => (
        <div key={name}>
          <label className="etiqueta" htmlFor={name}>{label}</label>
          <CampoContrasena id={name} name={name} required autoComplete={ac} />
        </div>
      ))}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button className="boton w-full" disabled={pendiente}>
        {pendiente ? "Guardando…" : "Guardar"}
      </button>
    </form>
  );
}
