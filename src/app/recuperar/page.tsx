"use client";

import Link from "next/link";
import { useActionState } from "react";
import { solicitarRecuperacion } from "./acciones";

export default function RecuperarPage() {
  const [r, accion, pendiente] = useActionState(solicitarRecuperacion, null);
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="tarjeta w-full max-w-sm space-y-4">
        <div>
          <h1 className="text-xl font-semibold">Recuperar contraseña</h1>
          <p className="text-sm text-slate-500">
            Escribe tu correo. Le avisaremos al administrador para que te asigne una contraseña temporal.
          </p>
        </div>
        {r === "ok" ? (
          <p className="rounded-md bg-green-50 p-3 text-sm text-green-800">
            Listo. Si el correo tiene cuenta, el administrador ya ve tu solicitud. Él te compartirá una contraseña
            temporal y al entrar se te pedirá cambiarla.
          </p>
        ) : (
          <form action={accion} className="space-y-4">
            <div>
              <label className="etiqueta" htmlFor="email">Correo</label>
              <input id="email" name="email" type="email" required className="campo" autoComplete="email" />
            </div>
            {r && <p className="text-sm text-red-600">{r}</p>}
            <button className="boton w-full" disabled={pendiente}>
              {pendiente ? "Enviando…" : "Pedir recuperación"}
            </button>
          </form>
        )}
        <Link href="/login" className="block text-center text-sm text-slate-600 hover:underline">
          Regresar a iniciar sesión
        </Link>
      </div>
    </main>
  );
}
