"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CampoContrasena } from "@/components/campo-contrasena";
import { authClient } from "@/lib/auth-client";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function entrar(formData: FormData) {
    setCargando(true);
    setError(null);
    const { error } = await authClient.signIn.email({
      email: String(formData.get("email")),
      password: String(formData.get("password")),
    });
    setCargando(false);
    if (error) {
      setError("Correo o contraseña incorrectos.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form action={entrar} className="tarjeta w-full max-w-sm space-y-4">
        <div>
          <h1 className="text-xl font-semibold">Proyectos | CDS</h1>
          <p className="text-sm text-slate-500">Cadena de Suministro</p>
        </div>
        <div>
          <label className="etiqueta" htmlFor="email">Correo</label>
          <input id="email" name="email" type="email" required className="campo" autoComplete="email" />
        </div>
        <div>
          <label className="etiqueta" htmlFor="password">Contraseña</label>
          <CampoContrasena id="password" name="password" required autoComplete="current-password" />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="boton w-full" disabled={cargando}>
          {cargando ? "Entrando…" : "Entrar"}
        </button>
        <Link href="/recuperar" className="block text-center text-sm text-slate-600 hover:underline">
          ¿Olvidaste tu contraseña?
        </Link>
      </form>
    </main>
  );
}
