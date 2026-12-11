import { redirect } from "next/navigation";
import { Suspense } from "react";
import { obtenerSesion } from "@/lib/sesion";
import { FormularioContrasena } from "./formulario";

async function Contenido() {
  const sesion = await obtenerSesion();
  if (!sesion) redirect("/login");
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="tarjeta w-full max-w-sm space-y-4">
        <div>
          <h1 className="text-xl font-semibold">Cambia tu contraseña</h1>
          <p className="text-sm text-slate-500">
            Hola {sesion.user.name}. Antes de continuar, elige una contraseña que solo tú conozcas.
          </p>
        </div>
        <FormularioContrasena />
      </div>
    </main>
  );
}

export default function CambiarContrasenaPage() {
  return (
    <Suspense>
      <Contenido />
    </Suspense>
  );
}
